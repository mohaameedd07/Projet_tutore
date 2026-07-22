"""Script de peuplement (seed) : crée des données de démonstration.

Crée un utilisateur étudiant de démo, des datasets, des expériences (réellement
exécutées pour produire métriques + modèles) et des notebooks.

À lancer dans le conteneur worker (qui dispose de scikit-learn ET TensorFlow) :
    docker compose exec worker python seed.py

Idempotent : ne fait rien si l'utilisateur de démo possède déjà des datasets.
"""
import io

import pandas as pd
from sklearn.datasets import load_iris

from models.dataset import Dataset, DatasetType
from models.experiment import Experiment, ExperimentStatus
from models.notebook import Notebook
from models.user import User, UserRole
from security import hash_password
from utils.file_utils import bytes_to_mb, dataset_dir, ensure_storage_dirs
from utils.templates import TEMPLATES
from workers.sync_db import SyncSessionLocal
from workers.tasks import run_experiment_task

DEMO_EMAIL = "etudiant@espp.local"
DEMO_PASSWORD = "etudiant123"

# Petit jeu de données de sentiments (texte / label) pour le template RNN.
SENTIMENTS_CSV = """texte,label
ce produit est excellent j adore,positif
super qualite je recommande vivement,positif
tres bonne experience client,positif
parfait rien a redire,positif
genial je suis ravi de mon achat,positif
livraison rapide et soignee,positif
contenu utile et bien explique,positif
service impeccable merci beaucoup,positif
je suis tres satisfait du resultat,positif
formidable au dela de mes attentes,positif
top je rachete sans hesiter,positif
une merveille a utiliser au quotidien,positif
tres pratique et efficace,positif
vraiment content de la qualite,positif
experience agreable et fluide,positif
horrible je suis tres decu,negatif
mauvaise qualite a eviter absolument,negatif
service client catastrophique,negatif
produit casse a la reception,negatif
je ne recommande pas du tout,negatif
perte de temps et d argent,negatif
tres decevant ne fonctionne pas,negatif
livraison en retard et abimee,negatif
arnaque totale fuyez,negatif
nul rien ne marche comme prevu,negatif
deception complete sur toute la ligne,negatif
qualite mediocre pour le prix,negatif
support inexistant aucune reponse,negatif
le pire achat de ma vie,negatif
inutilisable et frustrant,negatif
"""


def _make_dataset(db, user, nom, csv_text, is_public=False) -> Dataset:
    """Crée un dataset CSV : enregistrement + fichier physique."""
    ds = Dataset(user_id=user.id, nom=nom, type=DatasetType.csv, chemin="",
                 mime_type="text/csv", is_public=is_public)
    db.add(ds)
    db.flush()
    path = dataset_dir(user.id, ds.id) / nom
    path.write_text(csv_text, encoding="utf-8")
    ds.chemin = str(path)
    ds.taille = bytes_to_mb(len(csv_text.encode()))
    db.commit()
    print(f"  [dataset] {nom} (public={is_public})")
    return ds


def _make_experiment(db, user, nom, dataset, template_key) -> Experiment:
    """Crée une expérience puis l'exécute immédiatement (synchrone)."""
    exp = Experiment(user_id=user.id, dataset_id=dataset.id, nom=nom,
                     script=TEMPLATES[template_key], status=ExperimentStatus.pending)
    db.add(exp)
    db.commit()
    print(f"  [exp] {nom} -> exécution...")
    result = run_experiment_task(exp.id)  # exécution synchrone
    db.refresh(exp)
    print(f"        statut={exp.status.value} ({result.get('status')})")
    return exp


def _make_notebook(db, user, nom, cells) -> Notebook:
    """Crée un notebook avec des cellules."""
    nb = Notebook(user_id=user.id, nom=nom, contenu=cells)
    db.add(nb)
    db.commit()
    print(f"  [notebook] {nom}")
    return nb


def seed():
    ensure_storage_dirs()
    db = SyncSessionLocal()
    try:
        # 1. Utilisateur de démo
        user = db.query(User).filter(User.email == DEMO_EMAIL).first()
        if user is None:
            user = User(nom="Étudiant Démo", email=DEMO_EMAIL,
                        password=hash_password(DEMO_PASSWORD), role=UserRole.etudiant,
                        quota_mb=5000)
            db.add(user)
            db.commit()
            print(f"Utilisateur créé : {DEMO_EMAIL} / {DEMO_PASSWORD}")
        else:
            print(f"Utilisateur existant : {DEMO_EMAIL}")

        if db.query(Dataset).filter(Dataset.user_id == user.id).count() > 0:
            print("Données de démo déjà présentes. Abandon.")
            return

        # 2. Datasets
        iris_df = load_iris(as_frame=True).frame
        iris_csv = iris_df.to_csv(index=False)
        iris = _make_dataset(db, user, "iris.csv", iris_csv, is_public=True)
        sentiments = _make_dataset(db, user, "sentiments.csv", SENTIMENTS_CSV)

        # 3. Expériences (exécutées -> produisent métriques + modèles)
        _make_experiment(db, user, "Iris - RandomForest", iris, "classification")
        _make_experiment(db, user, "Iris - Réseau de neurones", iris, "reseau_neurones")
        try:
            _make_experiment(db, user, "Sentiments - RNN (LSTM)", sentiments, "rnn_texte")
        except Exception as exc:  # TensorFlow absent -> on ignore proprement
            print(f"        (RNN ignoré : {exc})")

        # 4. Notebooks
        _make_notebook(db, user, "Analyse exploratoire Iris", [
            {"type": "markdown", "source": "# Analyse Iris\nExploration rapide du dataset."},
            {"type": "code", "source": "import os, pandas as pd\n"
                                       "df = pd.read_csv(os.environ['DATASET_PATH'])\n"
                                       "print(df.describe())\nprint('classes:', df.iloc[:,-1].unique())"},
            {"type": "code", "source": "print('Moyenne par colonne:')\nprint(df.mean(numeric_only=True))"},
        ])
        _make_notebook(db, user, "Démo Python", [
            {"type": "markdown", "source": "## Démo\nUn calcul simple à état partagé."},
            {"type": "code", "source": "x = 21"},
            {"type": "code", "source": "print('resultat =', x * 2)"},
        ])

        print("\n=== SEED TERMINÉ ===")
        print(f"Connecte-toi avec {DEMO_EMAIL} / {DEMO_PASSWORD}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
