"""Exécution isolée des scripts ML.

Deux stratégies sont disponibles :

1. **Docker** (recommandé en production) : chaque script s'exécute dans un
   container `python:3.11-ml` isolé, sans accès réseau, avec le dataset monté
   en lecture seule et un répertoire de sortie monté en écriture.

2. **Sous-processus local** (fallback de développement) : si Docker n'est pas
   disponible, le script est exécuté via `subprocess` dans le même hôte.

AVERTISSEMENT SÉCURITÉ : exécuter du code Python arbitraire est dangereux.
Le mode Docker (sans réseau, FS restreint) doit être privilégié hors du
développement local sur un réseau de confiance.
"""
import shutil
import subprocess
import sys
from collections.abc import Iterator
from pathlib import Path

# Nom de l'image Docker custom (scikit-learn / TF / PyTorch préinstallés).
# Construire avec : docker build -t datalab-ml:latest docker/ml-runtime
ML_IMAGE = "datalab-ml:latest"


def docker_available() -> bool:
    """Indique si la commande `docker` est disponible sur l'hôte."""
    return shutil.which("docker") is not None


def _stream_process(cmd: list[str], cwd: Path | None = None) -> Iterator[str]:
    """Lance une commande et streame ses lignes de sortie (stdout + stderr)."""
    process = subprocess.Popen(
        cmd,
        cwd=str(cwd) if cwd else None,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    assert process.stdout is not None
    for line in iter(process.stdout.readline, ""):
        yield line.rstrip("\n")
    process.stdout.close()
    code = process.wait()
    yield f"__EXIT_CODE__={code}"


def run_in_docker(
    script_path: Path, dataset_path: Path | None, output_dir: Path, metrics_file: Path
) -> Iterator[str]:
    """Exécute un script dans un container Docker isolé et streame les logs."""
    work = script_path.parent
    cmd = [
        "docker", "run", "--rm",
        "--network", "none",           # aucune sortie réseau
        "--memory", "2g", "--cpus", "2",
        "-v", f"{work}:/work",
        "-v", f"{output_dir}:/output",
    ]
    env_dataset = "/work/dataset_input" if dataset_path else ""
    if dataset_path:
        cmd += ["-v", f"{dataset_path}:/work/dataset_input:ro"]
    cmd += [
        "-e", f"DATASET_PATH={env_dataset}",
        "-e", "OUTPUT_DIR=/output",
        "-e", "METRICS_FILE=/output/metrics.json",
        ML_IMAGE,
        "python", f"/work/{script_path.name}",
    ]
    yield from _stream_process(cmd)


def run_in_subprocess(
    script_path: Path, dataset_path: Path | None, output_dir: Path, metrics_file: Path
) -> Iterator[str]:
    """Exécute un script via un sous-processus Python local (fallback dev)."""
    import os

    env = os.environ.copy()
    env["DATASET_PATH"] = str(dataset_path) if dataset_path else ""
    env["OUTPUT_DIR"] = str(output_dir)
    env["METRICS_FILE"] = str(metrics_file)

    process = subprocess.Popen(
        [sys.executable, str(script_path)],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
        env=env,
    )
    assert process.stdout is not None
    for line in iter(process.stdout.readline, ""):
        yield line.rstrip("\n")
    process.stdout.close()
    code = process.wait()
    yield f"__EXIT_CODE__={code}"


def execute_script(
    script_path: Path,
    dataset_path: Path | None,
    output_dir: Path,
    metrics_file: Path,
    use_docker: bool | None = None,
) -> Iterator[str]:
    """Point d'entrée : choisit Docker ou le sous-processus selon la configuration."""
    if use_docker is None:
        from config import settings

        # Docker uniquement s'il est activé en configuration ET disponible.
        use_docker = settings.USE_DOCKER_SANDBOX and docker_available()
    runner = run_in_docker if use_docker else run_in_subprocess
    yield from runner(script_path, dataset_path, output_dir, metrics_file)
