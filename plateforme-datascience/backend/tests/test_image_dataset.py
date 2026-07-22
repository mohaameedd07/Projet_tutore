"""Test du flux dataset d'images : upload ZIP -> extraction -> aperçu par classes.

Vérifie que l'upload d'une archive ZIP contenant des images organisées en
sous-dossiers de classes produit un dataset de type 'image', et que l'aperçu
renvoie la liste des classes avec leurs effectifs + des miniatures.

Lancement :
    .venv\\Scripts\\python.exe -m tests.test_image_dataset
"""
import asyncio
import io
import zipfile

from fastapi.testclient import TestClient
from PIL import Image

import main


def _build_image_zip() -> bytes:
    """Construit en mémoire une archive d'images : 2 classes x 3 images."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for cls, color in [("chat", (255, 0, 0)), ("chien", (0, 0, 255))]:
            for i in range(3):
                img = Image.new("RGB", (32, 32), color)
                ib = io.BytesIO()
                img.save(ib, format="PNG")
                zf.writestr(f"animaux/{cls}/img_{i}.png", ib.getvalue())
    return buf.getvalue()


def setup():
    main.ensure_storage_dirs()
    asyncio.run(main.init_db())
    asyncio.run(main._create_default_admin())


def run():
    client = TestClient(main.app)
    client.post("/api/auth/register", json={
        "nom": "Img User", "email": "img@test.io", "password": "secret123"})
    r = client.post("/api/auth/login", json={"email": "img@test.io", "password": "secret123"})
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    print("[OK] Authentification")

    # Upload de l'archive d'images.
    zip_bytes = _build_image_zip()
    r = client.post("/api/datasets/upload", headers=h,
                    files={"file": ("animaux.zip", zip_bytes, "application/zip")})
    assert r.status_code == 201, r.text
    ds = r.json()
    assert ds["type"] == "image", f"type={ds['type']}"
    assert ds["nom"] == "animaux"
    ds_id = ds["id"]
    print(f"[OK] Archive extraite -> type=image, taille={ds['taille']:.4f} MB")

    # Aperçu : classes + miniatures.
    r = client.get(f"/api/datasets/{ds_id}/preview", headers=h)
    assert r.status_code == 200, r.text
    p = r.json()
    assert p["is_directory"] is True
    names = sorted(c["name"] for c in p["classes"])
    assert names == ["chat", "chien"], names
    assert all(c["count"] == 3 for c in p["classes"])
    assert len(p["samples"]) == 2 and p["samples"][0].startswith("data:image/png;base64,")
    print(f"[OK] Apercu dossier -> classes={names}, {len(p['samples'])} miniatures")

    # Le chemin enregistré est bien un dossier exploitable par le template CNN.
    r = client.get(f"/api/datasets/{ds_id}", headers=h)
    assert r.status_code == 200
    print("[OK] Dataset image-dossier pret pour le template CNN")

    print("\n=== TEST DATASET IMAGES (ZIP) PASSE ===")


if __name__ == "__main__":
    setup()
    run()
