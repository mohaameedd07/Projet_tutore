"""Test end-to-end complet : upload CSV réel + exécution ML réelle.

Couvre : inscription, login, upload dataset, aperçu CSV paginé, création
d'expérience avec les templates 'classification' et 'reseau_neurones',
exécution synchrone, vérification des métriques (matrice de confusion,
courbes epoch par epoch) et du modèle téléchargeable.

Lancement :
    .venv\\Scripts\\python.exe -m tests.test_e2e
"""
import asyncio
from pathlib import Path

from fastapi.testclient import TestClient

import main

SAMPLE_CSV = Path(__file__).resolve().parents[2] / "samples" / "iris.csv"


def setup():
    """Initialise la base et le stockage avant les tests."""
    main.ensure_storage_dirs()
    asyncio.run(main.init_db())
    asyncio.run(main._create_default_admin())


def run():
    client = TestClient(main.app)

    # Auth
    client.post("/api/auth/register", json={
        "nom": "Etu E2E", "email": "e2e@test.io", "password": "secret123"})
    r = client.post("/api/auth/login", json={"email": "e2e@test.io", "password": "secret123"})
    assert r.status_code == 200, r.text
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    print("[OK] Authentification")

    # Upload du CSV iris
    with open(SAMPLE_CSV, "rb") as f:
        r = client.post("/api/datasets/upload", headers=h,
                        files={"file": ("iris.csv", f, "text/csv")})
    assert r.status_code == 201, r.text
    ds_id = r.json()["id"]
    assert r.json()["type"] == "csv"
    print("[OK] Upload dataset CSV ->", round(r.json()["taille"], 4), "MB")

    # Aperçu CSV paginé
    r = client.get(f"/api/datasets/{ds_id}/preview", headers=h, params={"page": 1, "page_size": 5})
    assert r.status_code == 200 and len(r.json()["rows"]) == 5
    assert r.json()["total_rows"] == 60
    print("[OK] Apercu CSV paginate ->", r.json()["columns"])

    # Templates disponibles
    r = client.get("/api/experiments/templates", headers=h)
    templates = r.json()
    assert "classification" in templates and "reseau_neurones" in templates
    print("[OK] Templates ->", list(templates))

    # --- Test 1 : classification (RandomForest) ---
    r = client.post("/api/experiments", headers=h, json={
        "nom": "iris_rf", "dataset_id": ds_id, "script": templates["classification"]})
    exp_id = r.json()["id"]
    r = client.post(f"/api/experiments/{exp_id}/run", headers=h)
    assert r.status_code == 200, r.text
    status = client.get(f"/api/experiments/{exp_id}", headers=h).json()["status"]
    assert status == "success", f"statut={status} logs={client.get(f'/api/experiments/{exp_id}/logs', headers=h).json()}"
    metrics = client.get(f"/api/metrics/{exp_id}", headers=h).json()
    cm = metrics[-1]["custom_json"]
    assert cm and "confusion_matrix" in cm and "f1" in cm
    print(f"[OK] Classification -> accuracy={metrics[-1]['accuracy']:.3f} f1={cm['f1']:.3f}")

    # --- Test 2 : reseau de neurones (metriques epoch par epoch) ---
    r = client.post("/api/experiments", headers=h, json={
        "nom": "iris_mlp", "dataset_id": ds_id, "script": templates["reseau_neurones"]})
    exp2 = r.json()["id"]
    client.post(f"/api/experiments/{exp2}/run", headers=h)
    status = client.get(f"/api/experiments/{exp2}", headers=h).json()["status"]
    assert status == "success", f"statut={status}"
    m2 = client.get(f"/api/metrics/{exp2}", headers=h).json()
    assert len(m2) == 30, f"attendu 30 epochs, obtenu {len(m2)}"
    print(f"[OK] Reseau neurones -> {len(m2)} epochs, val_acc finale={m2[-1]['val_accuracy']:.3f}")

    # Modèles produits + téléchargement
    models = client.get("/api/models", headers=h).json()
    assert len(models) >= 2
    mid = models[0]["id"]
    r = client.get(f"/api/models/{mid}/download", headers=h)
    assert r.status_code == 200 and len(r.content) > 0
    print(f"[OK] {len(models)} modeles sauvegardes, telechargement OK ({len(r.content)} octets)")

    # Comparaison de modèles
    if len(models) >= 2:
        r = client.get(f"/api/models/{models[0]['id']}/compare", headers=h,
                       params={"other_id": models[1]["id"]})
        assert r.status_code == 200
        print("[OK] Comparaison de modeles")

    # Admin stats
    r = client.post("/api/auth/login", json={"email": "admin@espp.local", "password": "admin123"})
    ah = {"Authorization": f"Bearer {r.json()['access_token']}"}
    stats = client.get("/api/admin/stats", headers=ah).json()
    quotas = client.get("/api/admin/quotas", headers=ah).json()
    assert stats["totals"]["models"] >= 2 and len(quotas) >= 1
    print("[OK] Admin stats + quotas ->", stats["totals"])

    print("\n=== TOUS LES TESTS E2E PASSENT ===")


if __name__ == "__main__":
    setup()
    run()
