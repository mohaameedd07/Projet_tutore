"""Test des notebooks : CRUD + exécution avec état partagé entre cellules.

Lancement :
    .venv\\Scripts\\python.exe -m tests.test_notebook
"""
import asyncio

from fastapi.testclient import TestClient

import main


def setup():
    main.ensure_storage_dirs()
    asyncio.run(main.init_db())
    asyncio.run(main._create_default_admin())


def run():
    client = TestClient(main.app)
    client.post("/api/auth/register", json={
        "nom": "NB User", "email": "nb@test.io", "password": "secret123"})
    r = client.post("/api/auth/login", json={"email": "nb@test.io", "password": "secret123"})
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}

    # Création
    r = client.post("/api/notebooks", headers=h, json={"nom": "demo"})
    assert r.status_code == 201, r.text
    nb_id = r.json()["id"]
    assert len(r.json()["contenu"]) == 2
    print("[OK] Notebook cree avec cellules par defaut")

    # Mise à jour : 3 cellules de code qui partagent l'état (kernel partagé)
    cells = [
        {"type": "markdown", "source": "## Calcul"},
        {"type": "code", "source": "x = 21"},
        {"type": "code", "source": "y = x * 2"},
        {"type": "code", "source": "print('resultat =', y)"},
    ]
    r = client.patch(f"/api/notebooks/{nb_id}", headers=h, json={"contenu": cells})
    assert r.status_code == 200
    print("[OK] Cellules sauvegardees")

    # Exécution
    r = client.post(f"/api/notebooks/{nb_id}/run", headers=h, json={})
    assert r.status_code == 200, r.text
    content = r.json()["contenu"]
    code_cells = [c for c in content if c["type"] == "code"]
    # La 3e cellule de code doit afficher "resultat = 42" (etat partage).
    last = code_cells[-1]
    assert "resultat = 42" in (last["output"] or ""), last
    assert last["error"] is False
    print("[OK] Execution avec etat partage ->", last["output"].strip())

    # Test d'une erreur dans une cellule
    cells2 = [{"type": "code", "source": "1/0"}]
    client.patch(f"/api/notebooks/{nb_id}", headers=h, json={"contenu": cells2})
    r = client.post(f"/api/notebooks/{nb_id}/run", headers=h, json={})
    err_cell = r.json()["contenu"][0]
    assert err_cell["error"] is True and "ZeroDivisionError" in err_cell["output"]
    print("[OK] Capture d'erreur de cellule (ZeroDivisionError)")

    # Liste + suppression
    assert len(client.get("/api/notebooks", headers=h).json()) == 1
    assert client.delete(f"/api/notebooks/{nb_id}", headers=h).status_code == 204
    assert len(client.get("/api/notebooks", headers=h).json()) == 0
    print("[OK] Liste + suppression")

    print("\n=== TEST NOTEBOOKS PASSE ===")


if __name__ == "__main__":
    setup()
    run()
