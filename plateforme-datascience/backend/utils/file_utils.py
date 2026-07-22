"""Utilitaires de gestion des fichiers et du stockage local.

Inclut la protection contre les attaques de type path traversal, la détection
du type de dataset, le calcul de l'espace disque utilisé par utilisateur, et la
gestion des archives ZIP (datasets d'images organisés en dossiers de classes).
"""
import os
import zipfile
from collections import Counter
from pathlib import Path

from config import settings
from models.dataset import DatasetType

# Extensions autorisées par catégorie de dataset.
EXTENSION_MAP: dict[str, DatasetType] = {
    ".csv": DatasetType.csv,
    ".txt": DatasetType.texte,
    ".jpg": DatasetType.image,
    ".jpeg": DatasetType.image,
    ".png": DatasetType.image,
    ".gif": DatasetType.image,
    ".mp3": DatasetType.audio,
    ".wav": DatasetType.audio,
    ".mp4": DatasetType.video,
    ".avi": DatasetType.video,
}

STORAGE_ROOT = Path(settings.STORAGE_PATH).resolve()


def ensure_storage_dirs() -> None:
    """Crée les répertoires de stockage de base s'ils n'existent pas."""
    for sub in ("datasets", "models", "logs", "exports"):
        (STORAGE_ROOT / sub).mkdir(parents=True, exist_ok=True)


def detect_dataset_type(filename: str) -> DatasetType | None:
    """Détermine le type de dataset à partir de l'extension du fichier."""
    ext = Path(filename).suffix.lower()
    return EXTENSION_MAP.get(ext)


def safe_join(base: Path, *paths: str) -> Path:
    """Joint des chemins en empêchant toute sortie du répertoire de base.

    Lève une ValueError en cas de tentative de path traversal.
    """
    base = base.resolve()
    target = base.joinpath(*paths).resolve()
    if not str(target).startswith(str(base)):
        raise ValueError("Chemin invalide (path traversal détecté)")
    return target


def dataset_dir(user_id: str, dataset_id: str) -> Path:
    """Retourne (et crée) le répertoire physique d'un dataset."""
    path = safe_join(STORAGE_ROOT / "datasets", user_id, dataset_id)
    path.mkdir(parents=True, exist_ok=True)
    return path


def models_dir(user_id: str) -> Path:
    """Retourne (et crée) le répertoire des modèles d'un utilisateur."""
    path = safe_join(STORAGE_ROOT / "models", user_id)
    path.mkdir(parents=True, exist_ok=True)
    return path


def logs_dir() -> Path:
    """Retourne (et crée) le répertoire des logs d'exécution."""
    path = STORAGE_ROOT / "logs"
    path.mkdir(parents=True, exist_ok=True)
    return path


def bytes_to_mb(size_bytes: int) -> float:
    """Convertit des octets en mégaoctets, arrondi à 4 décimales."""
    return round(size_bytes / (1024 * 1024), 4)


def user_disk_usage_mb(user_id: str) -> float:
    """Calcule l'espace disque (MB) utilisé par un utilisateur (datasets + modèles)."""
    total = 0
    for root in (STORAGE_ROOT / "datasets" / user_id, STORAGE_ROOT / "models" / user_id):
        if root.exists():
            for dirpath, _, filenames in os.walk(root):
                for f in filenames:
                    fp = Path(dirpath) / f
                    if fp.is_file():
                        total += fp.stat().st_size
    return bytes_to_mb(total)


# --- Gestion des archives ZIP (datasets d'images en dossiers de classes) ---

# Extensions reconnues par grande catégorie, pour analyser le contenu d'une archive.
_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".gif"}
_AUDIO_EXTS = {".mp3", ".wav"}
_VIDEO_EXTS = {".mp4", ".avi"}


def is_zip(filename: str) -> bool:
    """Indique si le fichier est une archive ZIP."""
    return Path(filename).suffix.lower() == ".zip"


def safe_extract_zip(zip_path: Path, dest: Path) -> None:
    """Extrait une archive ZIP en se protégeant des chemins malveillants (zip slip)."""
    dest = dest.resolve()
    with zipfile.ZipFile(zip_path) as zf:
        for member in zf.namelist():
            target = (dest / member).resolve()
            if not str(target).startswith(str(dest)):
                raise ValueError("Archive invalide (zip slip détecté)")
        zf.extractall(dest)


def normalize_dataset_root(extracted: Path) -> Path:
    """Si l'archive contient un unique dossier racine, descend dedans.

    Permet de pointer directement sur le répertoire contenant les dossiers de classes.
    """
    entries = [p for p in extracted.iterdir() if not p.name.startswith("__MACOSX")]
    dirs = [p for p in entries if p.is_dir()]
    files = [p for p in entries if p.is_file()]
    if len(dirs) == 1 and not files:
        return dirs[0]
    return extracted


def detect_dir_dataset_type(root: Path) -> DatasetType:
    """Détermine le type d'un dataset-dossier en analysant les extensions présentes."""
    counts: Counter[str] = Counter()
    for dirpath, _, filenames in os.walk(root):
        for f in filenames:
            ext = Path(f).suffix.lower()
            if ext in _IMAGE_EXTS:
                counts["image"] += 1
            elif ext in _AUDIO_EXTS:
                counts["audio"] += 1
            elif ext in _VIDEO_EXTS:
                counts["video"] += 1
            elif ext in (".csv",):
                counts["csv"] += 1
            elif ext in (".txt",):
                counts["texte"] += 1
    if not counts:
        return DatasetType.texte
    dominant = counts.most_common(1)[0][0]
    return DatasetType(dominant)


def list_classes(root: Path) -> list[dict]:
    """Liste les classes (sous-dossiers) et le nombre de fichiers de chacune."""
    classes = []
    for sub in sorted(p for p in root.iterdir() if p.is_dir()):
        n = sum(1 for _ in sub.rglob("*") if _.is_file())
        classes.append({"name": sub.name, "count": n})
    return classes


def dir_size_mb(root: Path) -> float:
    """Calcule la taille totale (MB) d'un répertoire."""
    total = 0
    for dirpath, _, filenames in os.walk(root):
        for f in filenames:
            fp = Path(dirpath) / f
            if fp.is_file():
                total += fp.stat().st_size
    return bytes_to_mb(total)
