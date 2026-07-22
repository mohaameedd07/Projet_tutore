# Plateforme Collaborative de Data Science

Plateforme web collaborative inspirée de Kaggle / Google Colab, conçue pour fonctionner
entièrement en local (souveraineté totale des données).

## Fonctionnalités (toutes opérationnelles)

- Authentification JWT (étudiant / admin) + rate-limiting anti brute-force
- Gestion de datasets multimodaux (CSV, image, audio, vidéo, texte)
- Aperçu intelligent des datasets (CSV paginé + stats, image, lecteurs audio/vidéo)
- Éditeur de scripts Python (Monaco) + exécution ML asynchrone
- Notebooks Jupyter-like : cellules code/markdown, exécution séquentielle à état partagé
- 6 templates ML prêts à l'emploi (classification, régression, clustering,
  réseau de neurones, CNN image, RNN texte)
- Logs en temps réel via WebSocket
- Métriques epoch par epoch + courbes d'apprentissage (Chart.js)
- Matrice de confusion + métriques finales (precision / recall / F1)
- Sauvegarde, versioning et téléchargement des modèles (.pkl / .h5 / .pt)
- Comparaison de modèles
- Export du rapport d'expérience en PDF (métadonnées, métriques, courbes, matrice de confusion)
- Tableau de bord étudiant + tableau de bord administrateur (quotas, monitoring CPU/RAM/disque)
- Documentation API auto-générée (Swagger + ReDoc)

## Stack

- **Frontend** : React 18 (Vite), Tailwind CSS, **Framer Motion** (animations), Axios, Chart.js, Monaco Editor
- **Backend** : FastAPI, SQLAlchemy 2 (async), Pydantic v2, python-jose, bcrypt, slowapi
- **Base de données** : PostgreSQL 15 (fallback SQLite pour le dev local)
- **Traitement async** : Celery 5 + Redis 7 (fallback synchrone si Redis absent)
- **Deep Learning** : le worker Docker embarque TensorFlow (templates CNN images & RNN texte)
- **Conteneurisation** : Docker + Docker Compose

---

## Option A — Démarrage rapide avec Docker (production)

```bash
cp .env.example .env

# 1. Construire l'image d'exécution ML isolée (une seule fois)
docker compose --profile build build ml-runtime

# 2. Démarrer toute la stack (frontend, backend, worker, Postgres, Redis)
docker compose up --build
```

- Frontend : http://localhost:3000
- API + Swagger : http://localhost:8000/docs
- ReDoc : http://localhost:8000/redoc

---

## Option B — Démarrage local sans Docker (développement)

Par défaut le backend utilise **SQLite** (`storage/app.db`) et exécute les tâches
Celery en **mode synchrone** : aucune dépendance externe (ni Postgres ni Redis) n'est requise.

### Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend (dans un autre terminal)
```bash
cd frontend
npm install
npm run dev
```

Frontend → http://localhost:3000 · API → http://localhost:8000/docs

---

## Migrations de base de données (Alembic)

Une migration initiale est fournie. Pour appliquer le schéma sur PostgreSQL :

```bash
cd backend
alembic upgrade head
```

Pour générer une nouvelle migration après modification des modèles :

```bash
alembic revision --autogenerate -m "description"
```

> En dev local (SQLite), les tables sont aussi créées automatiquement au démarrage.

---

## Dataset d'exemple

Le dossier `samples/` contient `iris.csv` (60 lignes, 3 classes) pour tester
immédiatement la classification et le réseau de neurones depuis l'interface.

### Datasets d'images (template CNN)

Uploadez une **archive `.zip`** contenant vos images organisées en sous-dossiers de classes :

```
animaux.zip
└── animaux/
    ├── chat/   img1.jpg img2.jpg ...
    └── chien/  img1.jpg img2.jpg ...
```

L'archive est extraite côté serveur (protection anti zip-slip), le dataset est
détecté comme `image`, et l'aperçu affiche les classes + des miniatures. Le
template `cnn_image` charge ensuite ces images via `image_dataset_from_directory`.

### Datasets de texte (template RNN)

Uploadez un **CSV à deux colonnes** : la première = le texte, la dernière = le label.
Le template `rnn_texte` le vectorise (Keras `TextVectorization`) et entraîne un LSTM bidirectionnel.

---

## Comptes par défaut

Au premier démarrage, un compte administrateur est créé :
- Email : `admin@espp.local`
- Mot de passe : `admin123`

> Changez ce mot de passe et `SECRET_KEY` en production.

---

## Tests

Un test de bout en bout (auth + upload CSV + exécution ML réelle + métriques + modèle) :

```bash
cd backend
python -m tests.test_e2e            # pipeline ML complet (CSV + classification + réseau de neurones)
python -m tests.test_image_dataset  # dataset d'images (ZIP -> extraction -> aperçu par classes)
python -m tests.test_pdf_report     # export PDF du rapport d'expérience
python -m tests.test_notebook       # notebooks : CRUD + exécution à état partagé
```

---

## Sécurité

- JWT Bearer sur toutes les routes protégées, vérification des rôles
- Mots de passe hachés (bcrypt), token JWT jamais stocké en localStorage côté React
- Validation des fichiers uploadés (extension + type) et protection path-traversal
- Quota disque par utilisateur
- Rate-limiting sur l'authentification (slowapi)
- CORS restreint à l'origine du frontend
- Scripts exécutés dans des containers Docker isolés **sans accès réseau** (`USE_DOCKER_SANDBOX=true`)

> En développement (`USE_DOCKER_SANDBOX=false`), les scripts s'exécutent dans un
> sous-processus local : à n'utiliser que sur un réseau de confiance.
