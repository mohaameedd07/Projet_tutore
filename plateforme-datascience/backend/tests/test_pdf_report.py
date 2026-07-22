"""Test de l'export PDF d'un rapport d'expérience.

Exécute une vraie expérience de classification puis vérifie que l'endpoint
/report renvoie un PDF valide (en-tête %PDF) et non vide, persisté dans exports/.

Lancement :
    .venv\\Scripts\\python.exe -m tests.test_pdf_report
"""
import asyncio
from pathlib import Path

from fastapi.testclient import TestClient

import main

SAMPLE_CSV = Path(__file__).resolve().parents[2] / "samples" / "iris.csv"


def setup():
    main.ensure_storage_dirs()
    asyncio.run(main.init_db())
    asyncio.run(main._create_default_admin())


def run():
    client = TestClient(main.app)
    client.post("/api/auth/register", json={
        "nom": "PDF User", "email": "pdf@test.io", "password": "secret123"})
    r = client.post("/api/auth/login", json={"email": "pdf@test.io", "password": "secret123"})
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}

    with open(SAMPLE_CSV, "rb") as f:
        ds_id = client.post("/api/datasets/upload", headers=h,
                            files={"file": ("iris.csv", f, "text/csv")}).json()["id"]

    templates = client.get("/api/experiments/templates", headers=h).json()
    exp_id = client.post("/api/experiments", headers=h, json={
        "nom": "rapport_demo", "dataset_id": ds_id,
        "script": templates["reseau_neurones"]}).json()["id"]
    client.post(f"/api/experiments/{exp_id}/run", headers=h)
    status = client.get(f"/api/experiments/{exp_id}", headers=h).json()["status"]
    assert status == "success", f"statut={status}"
    print("[OK] Experience executee ->", status)

    # Export PDF.
    r = client.get(f"/api/experiments/{exp_id}/report", headers=h)
    assert r.status_code == 200, r.text
    assert r.headers["content-type"] == "application/pdf"
    assert r.content[:5] == b"%PDF-", "en-tete PDF manquant"
    assert len(r.content) > 1500, f"PDF trop petit ({len(r.content)} octets)"
    print(f"[OK] PDF genere -> {len(r.content)} octets, content-type=application/pdf")

    # Persistance dans exports/.
    from utils.file_utils import STORAGE_ROOT
    saved = STORAGE_ROOT / "exports" / f"rapport_{exp_id}.pdf"
    assert saved.exists() and saved.stat().st_size > 1500
    print("[OK] Rapport persiste dans storage/exports/")

    print("\n=== TEST EXPORT PDF PASSE ===")


if __name__ == "__main__":
    setup()
    run()
