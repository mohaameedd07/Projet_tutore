"""Endpoints de gestion des datasets : upload, listing, aperçu, suppression."""
import base64
import zipfile
from pathlib import Path

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from database import get_db
from deps import get_current_user
from models.dataset import Dataset, DatasetType
from models.user import User
from schemas.dataset import DatasetOut, DatasetPreview, DatasetUpdate
from utils import file_utils
from utils.file_utils import (
    bytes_to_mb,
    dataset_dir,
    detect_dataset_type,
    user_disk_usage_mb,
)

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])


@router.post("/upload", response_model=DatasetOut, status_code=status.HTTP_201_CREATED)
async def upload_dataset(
    file: UploadFile = File(...),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dataset:
    """Upload un fichier dataset (multipart). Valide le type, l'extension et le quota.

    Les fichiers simples (CSV, image, audio, vidéo) sont stockés tels quels.
    Une archive .zip est extraite : utile pour un dataset d'images organisé en
    sous-dossiers de classes (classification d'images).
    """
    filename = file.filename or ""
    is_archive = file_utils.is_zip(filename)
    if not is_archive and detect_dataset_type(filename) is None:
        raise HTTPException(status_code=400, detail="Type de fichier non supporté")

    # Création de l'enregistrement pour obtenir un id (et donc un dossier).
    dataset = Dataset(
        user_id=current.id,
        nom=filename,
        type=DatasetType.image,  # type provisoire, ajusté ci-dessous
        chemin="",
        mime_type=file.content_type,
    )
    db.add(dataset)
    await db.flush()  # alloue dataset.id

    target_dir = dataset_dir(current.id, dataset.id)
    target_path = target_dir / filename

    # Écriture par flux + contrôle de la taille maximale.
    size = 0
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    async with aiofiles.open(target_path, "wb") as out:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > max_bytes:
                await out.close()
                target_path.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail="Fichier trop volumineux")
            await out.write(chunk)

    # Vérification du quota disque.
    if user_disk_usage_mb(current.id) > current.quota_mb:
        target_path.unlink(missing_ok=True)
        raise HTTPException(status_code=413, detail="Quota disque dépassé")

    if is_archive:
        # Extraction de l'archive et détection du type à partir du contenu.
        extracted = target_dir / "extracted"
        extracted.mkdir(exist_ok=True)
        try:
            file_utils.safe_extract_zip(target_path, extracted)
        except (zipfile.BadZipFile, ValueError) as exc:
            target_path.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail=f"Archive invalide : {exc}")
        root = file_utils.normalize_dataset_root(extracted)
        dataset.type = file_utils.detect_dir_dataset_type(root)
        dataset.chemin = str(root)
        dataset.nom = filename.rsplit(".", 1)[0]
        dataset.taille = file_utils.dir_size_mb(root)
        target_path.unlink(missing_ok=True)  # on supprime le .zip d'origine
    else:
        dataset.type = detect_dataset_type(filename)
        dataset.chemin = str(target_path)
        dataset.taille = bytes_to_mb(size)

    await db.flush()
    await db.refresh(dataset)
    return dataset


@router.get("", response_model=list[DatasetOut])
async def list_datasets(
    current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[Dataset]:
    """Liste les datasets de l'utilisateur ainsi que les datasets publics."""
    result = await db.execute(
        select(Dataset).where(
            or_(Dataset.user_id == current.id, Dataset.is_public.is_(True))
        ).order_by(Dataset.uploaded_at.desc())
    )
    return list(result.scalars().all())


async def _get_owned_or_public(db: AsyncSession, dataset_id: str, user: User) -> Dataset:
    """Récupère un dataset accessible par l'utilisateur (sien ou public)."""
    dataset = await db.get(Dataset, dataset_id)
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset introuvable")
    if dataset.user_id != user.id and not dataset.is_public:
        raise HTTPException(status_code=403, detail="Accès refusé")
    return dataset


@router.get("/{dataset_id}", response_model=DatasetOut)
async def get_dataset(
    dataset_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Dataset:
    """Retourne le détail d'un dataset."""
    return await _get_owned_or_public(db, dataset_id, current)


@router.get("/{dataset_id}/preview", response_model=DatasetPreview)
async def preview_dataset(
    dataset_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DatasetPreview:
    """Génère un aperçu adapté au type : CSV paginé, image base64, ou média."""
    dataset = await _get_owned_or_public(db, dataset_id, current)
    path = Path(dataset.chemin)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Fichier physique introuvable")

    # --- Dataset-dossier (archive extraite : images en classes) ---
    if path.is_dir():
        classes = file_utils.list_classes(path)
        samples: list[str] = []
        # Quelques miniatures d'exemple (1 par classe, max 8).
        try:
            from PIL import Image  # type: ignore

            for cls in classes[:8]:
                cls_dir = path / cls["name"]
                imgs = [p for p in cls_dir.rglob("*") if p.suffix.lower() in
                        {".jpg", ".jpeg", ".png", ".gif"}]
                if imgs:
                    with Image.open(imgs[0]) as img:
                        img.thumbnail((96, 96))
                        import io

                        buf = io.BytesIO()
                        img.convert("RGB").save(buf, format="PNG")
                        b64 = base64.b64encode(buf.getvalue()).decode()
                        samples.append(f"data:image/png;base64,{b64}")
        except Exception:
            pass
        return DatasetPreview(
            type=dataset.type,
            is_directory=True,
            classes=classes,
            samples=samples,
        )

    if dataset.type == DatasetType.csv:
        import pandas as pd

        df = pd.read_csv(path)
        total = len(df)
        start = (page - 1) * page_size
        page_df = df.iloc[start : start + page_size]
        stats = df.describe(include="all").fillna("").astype(str).to_dict()
        return DatasetPreview(
            type=dataset.type,
            columns=[str(c) for c in df.columns],
            rows=page_df.fillna("").to_dict(orient="records"),
            total_rows=total,
            page=page,
            page_size=page_size,
            stats=stats,
        )

    if dataset.type == DatasetType.image:
        data = path.read_bytes()
        b64 = base64.b64encode(data).decode()
        width = height = None
        try:
            from PIL import Image  # type: ignore

            with Image.open(path) as img:
                width, height = img.size
        except Exception:
            pass
        return DatasetPreview(
            type=dataset.type,
            content_base64=f"data:{dataset.mime_type};base64,{b64}",
            width=width,
            height=height,
        )

    # Audio / vidéo / texte : on renvoie une URL de streaming.
    return DatasetPreview(
        type=dataset.type,
        media_url=f"/api/datasets/{dataset.id}/raw",
    )


@router.get("/{dataset_id}/raw")
async def stream_dataset(
    dataset_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> FileResponse:
    """Sert le fichier brut (utilisé par les lecteurs audio/vidéo HTML5)."""
    dataset = await _get_owned_or_public(db, dataset_id, current)
    path = Path(dataset.chemin)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Fichier introuvable")
    return FileResponse(path, media_type=dataset.mime_type, filename=dataset.nom)


@router.patch("/{dataset_id}", response_model=DatasetOut)
async def update_dataset(
    dataset_id: str,
    data: DatasetUpdate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dataset:
    """Renomme un dataset ou modifie sa visibilité (public/privé)."""
    dataset = await db.get(Dataset, dataset_id)
    if dataset is None or dataset.user_id != current.id:
        raise HTTPException(status_code=404, detail="Dataset introuvable")
    if data.nom is not None:
        dataset.nom = data.nom
    if data.is_public is not None:
        dataset.is_public = data.is_public
    await db.flush()
    await db.refresh(dataset)
    return dataset


@router.delete("/{dataset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_dataset(
    dataset_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> None:
    """Supprime un dataset (enregistrement + fichiers physiques)."""
    dataset = await db.get(Dataset, dataset_id)
    if dataset is None or dataset.user_id != current.id:
        raise HTTPException(status_code=404, detail="Dataset introuvable")

    # Suppression du dossier physique.
    import shutil

    folder = dataset_dir(current.id, dataset.id)
    shutil.rmtree(folder, ignore_errors=True)

    await db.delete(dataset)
