"""Exécution séquentielle des cellules d'un notebook.

Toutes les cellules de code sont exécutées dans un MÊME espace de noms (état
partagé, comme un kernel Jupyter), via un sous-processus Python isolé. La sortie
(stdout/stderr) de chaque cellule est capturée individuellement.

AVERTISSEMENT : exécute du code Python arbitraire (même modèle de sécurité que
les expériences). Privilégier l'isolation Docker en production.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

# Script "runner" : exécute chaque cellule dans un namespace partagé et capture
# la sortie de chacune, puis émet un JSON délimité par un marqueur.
_RUNNER = '''
import sys, io, json, contextlib, traceback

_cells = json.load(open(sys.argv[1], encoding="utf-8"))
_ns = {"__name__": "__main__"}
_results = []
for _i, _src in enumerate(_cells):
    _buf = io.StringIO()
    _err = False
    with contextlib.redirect_stdout(_buf), contextlib.redirect_stderr(_buf):
        try:
            exec(compile(_src, "<cellule %d>" % _i, "exec"), _ns)
        except Exception:
            traceback.print_exc()
            _err = True
    _results.append({"output": _buf.getvalue(), "error": _err})

sys.stderr.write("___NB_RESULTS___" + json.dumps(_results))
'''


def run_notebook(code_sources: list[str], dataset_path: str | None = None) -> list[dict]:
    """Exécute les sources de cellules de code et renvoie leurs sorties.

    Retourne une liste de dicts {"output": str, "error": bool} alignée sur
    l'ordre des cellules de code fournies.
    """
    import os

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        cells_file = tmp_path / "cells.json"
        cells_file.write_text(json.dumps(code_sources), encoding="utf-8")
        runner_file = tmp_path / "runner.py"
        runner_file.write_text(_RUNNER, encoding="utf-8")

        env = os.environ.copy()
        env["DATASET_PATH"] = dataset_path or ""
        env["OUTPUT_DIR"] = str(tmp_path)

        proc = subprocess.run(
            [sys.executable, str(runner_file), str(cells_file)],
            capture_output=True, text=True, env=env, timeout=300,
        )
        # Le JSON de résultats est émis après le marqueur sur stderr.
        marker = "___NB_RESULTS___"
        if marker in proc.stderr:
            payload = proc.stderr.split(marker, 1)[1]
            try:
                return json.loads(payload)
            except json.JSONDecodeError:
                pass
        # Échec global : on renvoie l'erreur sur la première cellule.
        return [{"output": proc.stderr or proc.stdout or "Erreur d'exécution", "error": True}]
