"""Endpoints des notebooks : CRUD + exécution des cellules (kernel partagé)."""
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from deps import get_current_user
from models.dataset import Dataset
from models.notebook import Notebook
from models.user import User
from schemas.notebook import NotebookCreate, NotebookOut, NotebookRun, NotebookUpdate
from utils.notebook_exec import run_notebook

router = APIRouter(prefix="/api/notebooks", tags=["Notebooks"])


async def _get_owned(db: AsyncSession, notebook_id: str, user: User) -> Notebook:
    """Récupère un notebook appartenant à l'utilisateur."""
    nb = await db.get(Notebook, notebook_id)
    if nb is None or nb.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notebook introuvable")
    return nb


def _serialize_cells(cells) -> list[dict]:
    """Convertit les cellules Pydantic en liste de dicts JSON-sérialisables."""
    return [c.model_dump() if hasattr(c, "model_dump") else c for c in (cells or [])]


@router.post("", response_model=NotebookOut, status_code=status.HTTP_201_CREATED)
async def create_notebook(
    data: NotebookCreate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Notebook:
    """Crée un nouveau notebook (avec des cellules initiales optionnelles)."""
    cells = _serialize_cells(data.contenu)
    if not cells:
        # Notebook par défaut : une cellule markdown + une cellule de code.
        cells = [
            {"type": "markdown", "source": "# Mon notebook\nDécrivez votre analyse ici."},
            {"type": "code", "source": "print('Bonjour depuis le notebook')"},
        ]
    nb = Notebook(user_id=current.id, nom=data.nom, contenu=cells)
    db.add(nb)
    await db.flush()
    await db.refresh(nb)
    return nb


@router.get("", response_model=list[NotebookOut])
async def list_notebooks(
    current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[Notebook]:
    """Liste les notebooks de l'utilisateur."""
    result = await db.execute(
        select(Notebook).where(Notebook.user_id == current.id).order_by(Notebook.updated_at.desc())
    )
    return list(result.scalars().all())


@router.get("/{notebook_id}", response_model=NotebookOut)
async def get_notebook(
    notebook_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Notebook:
    """Retourne le détail d'un notebook."""
    return await _get_owned(db, notebook_id, current)


@router.patch("/{notebook_id}", response_model=NotebookOut)
async def update_notebook(
    notebook_id: str,
    data: NotebookUpdate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Notebook:
    """Met à jour le nom et/ou les cellules d'un notebook (sauvegarde)."""
    nb = await _get_owned(db, notebook_id, current)
    if data.nom is not None:
        nb.nom = data.nom
    if data.contenu is not None:
        nb.contenu = _serialize_cells(data.contenu)
    await db.flush()
    await db.refresh(nb)
    return nb


@router.delete("/{notebook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notebook(
    notebook_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> None:
    """Supprime un notebook."""
    nb = await _get_owned(db, notebook_id, current)
    await db.delete(nb)


@router.post("/{notebook_id}/run", response_model=NotebookOut)
async def run_notebook_cells(
    notebook_id: str,
    data: NotebookRun,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Notebook:
    """Exécute toutes les cellules de code (état partagé) et stocke leurs sorties."""
    nb = await _get_owned(db, notebook_id, current)
    cells = list(nb.contenu or [])

    # Chemin du dataset à injecter (DATASET_PATH), si fourni.
    dataset_path = None
    if data.dataset_id:
        ds = await db.get(Dataset, data.dataset_id)
        if ds and (ds.user_id == current.id or ds.is_public):
            dataset_path = ds.chemin

    # Indices et sources des cellules de code.
    code_indices = [i for i, c in enumerate(cells) if c.get("type") == "code"]
    sources = [cells[i].get("source", "") for i in code_indices]

    results = run_notebook(sources, dataset_path)

    # Réinjection des sorties dans les cellules de code correspondantes.
    for pos, idx in enumerate(code_indices):
        if pos < len(results):
            cells[idx] = {
                **cells[idx],
                "output": results[pos]["output"],
                "error": results[pos]["error"],
            }

    nb.contenu = cells
    await db.flush()
    await db.refresh(nb)
    return nb
