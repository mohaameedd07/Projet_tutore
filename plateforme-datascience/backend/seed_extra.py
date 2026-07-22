"""Seed additif : ajoute davantage de notebooks et de modèles (expériences).

Contrairement à seed.py, ce script AJOUTE des données à l'utilisateur de démo
sans vérifier s'il en possède déjà (à lancer autant de fois que souhaité).

    docker compose exec worker python seed_extra.py
"""
import pandas as pd
from sklearn.datasets import load_iris, make_regression

from models.dataset import Dataset, DatasetType
from models.experiment import Experiment, ExperimentStatus
from models.notebook import Notebook
from models.user import User
from utils.file_utils import bytes_to_mb, dataset_dir, ensure_storage_dirs
from utils.templates import TEMPLATES
from workers.sync_db import SyncSessionLocal
from workers.tasks import run_experiment_task

DEMO_EMAIL = "etudiant@espp.local"


def _make_dataset(db, user, nom, csv_text, is_public=False) -> Dataset:
    ds = Dataset(user_id=user.id, nom=nom, type=DatasetType.csv, chemin="",
                 mime_type="text/csv", is_public=is_public)
    db.add(ds)
    db.flush()
    path = dataset_dir(user.id, ds.id) / nom
    path.write_text(csv_text, encoding="utf-8")
    ds.chemin = str(path)
    ds.taille = bytes_to_mb(len(csv_text.encode()))
    db.commit()
    print(f"  [dataset] {nom}")
    return ds


def _make_experiment(db, user, nom, dataset, template_key) -> None:
    exp = Experiment(user_id=user.id, dataset_id=dataset.id, nom=nom,
                     script=TEMPLATES[template_key], status=ExperimentStatus.pending)
    db.add(exp)
    db.commit()
    run_experiment_task(exp.id)
    db.refresh(exp)
    print(f"  [exp -> modele] {nom} : {exp.status.value}")


def _make_notebook(db, user, nom, cells) -> None:
    db.add(Notebook(user_id=user.id, nom=nom, contenu=cells))
    db.commit()
    print(f"  [notebook] {nom}")


def run():
    ensure_storage_dirs()
    db = SyncSessionLocal()
    try:
        user = db.query(User).filter(User.email == DEMO_EMAIL).first()
        if user is None:
            print("Utilisateur de démo introuvable. Lance d'abord seed.py.")
            return

        # Dataset existant (iris) pour clustering / classification supplémentaire.
        iris = db.query(Dataset).filter(Dataset.user_id == user.id,
                                         Dataset.nom == "iris.csv").first()
        if iris is None:
            iris_csv = load_iris(as_frame=True).frame.to_csv(index=False)
            iris = _make_dataset(db, user, "iris.csv", iris_csv, is_public=True)

        # Nouveau dataset de régression synthétique.
        X, y = make_regression(n_samples=200, n_features=4, noise=12.0, random_state=42)
        reg_df = pd.DataFrame(X, columns=[f"feature_{i}" for i in range(4)])
        reg_df["cible"] = y
        reg = _make_dataset(db, user, "regression_synthetique.csv", reg_df.to_csv(index=False))

        print("Création d'expériences (génèrent des modèles)...")
        _make_experiment(db, user, "Iris - Clustering KMeans", iris, "clustering")
        _make_experiment(db, user, "Iris - RandomForest (v2)", iris, "classification")
        _make_experiment(db, user, "Régression linéaire", reg, "regression")

        print("Création de notebooks...")
        _make_notebook(db, user, "Classification pas à pas", [
            {"type": "markdown", "source": "# Classification supervisée\nEntraînement d'un RandomForest sur Iris."},
            {"type": "code", "source": "import os, pandas as pd\n"
                                       "from sklearn.ensemble import RandomForestClassifier\n"
                                       "from sklearn.model_selection import train_test_split\n"
                                       "from sklearn.metrics import accuracy_score\n"
                                       "df = pd.read_csv(os.environ['DATASET_PATH'])\n"
                                       "X, y = df.iloc[:, :-1], df.iloc[:, -1]\n"
                                       "Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, random_state=0)\n"
                                       "clf = RandomForestClassifier().fit(Xtr, ytr)\n"
                                       "print('accuracy =', accuracy_score(yte, clf.predict(Xte)))"},
        ])
        _make_notebook(db, user, "Statistiques descriptives", [
            {"type": "markdown", "source": "## Exploration statistique"},
            {"type": "code", "source": "import os, pandas as pd\n"
                                       "df = pd.read_csv(os.environ['DATASET_PATH'])\n"
                                       "print(df.describe())\nprint('\\nCorrélations:')\nprint(df.corr(numeric_only=True).round(2))"},
        ])
        _make_notebook(db, user, "Clustering KMeans", [
            {"type": "markdown", "source": "## Clustering non supervisé"},
            {"type": "code", "source": "import os, pandas as pd\n"
                                       "from sklearn.cluster import KMeans\n"
                                       "df = pd.read_csv(os.environ['DATASET_PATH']).select_dtypes('number')\n"
                                       "km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(df)\n"
                                       "import collections\nprint('Tailles des clusters:', dict(collections.Counter(km.labels_)))"},
        ])
        _make_notebook(db, user, "Manipulation NumPy", [
            {"type": "markdown", "source": "## Bases NumPy"},
            {"type": "code", "source": "import numpy as np\n"
                                       "a = np.arange(1, 13).reshape(3, 4)\n"
                                       "print('matrice:\\n', a)\nprint('somme colonnes:', a.sum(axis=0))\n"
                                       "print('moyenne:', a.mean())"},
        ])

        print("\n=== SEED ADDITIF TERMINÉ ===")
    finally:
        db.close()


if __name__ == "__main__":
    run()
