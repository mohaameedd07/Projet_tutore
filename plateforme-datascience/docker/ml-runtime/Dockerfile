# Image d'exécution ML isolée (utilisée par le worker pour chaque script).
# Contient scikit-learn, TensorFlow et PyTorch préinstallés.
# Construire avec : docker build -t datalab-ml:latest docker/ml-runtime
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Bibliothèques ML / DL préinstallées.
RUN pip install --no-cache-dir \
    numpy==1.26.4 \
    pandas==2.2.2 \
    scikit-learn==1.5.0 \
    joblib==1.4.2 \
    matplotlib==3.9.0 \
    seaborn==0.13.2 \
    tensorflow-cpu==2.16.1 \
    torch==2.3.1 --extra-index-url https://download.pytorch.org/whl/cpu

WORKDIR /work

# Le script utilisateur est monté dans /work et exécuté avec un réseau désactivé.
CMD ["python", "--version"]
