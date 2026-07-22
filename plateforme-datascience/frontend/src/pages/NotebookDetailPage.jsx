import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { datasetAPI } from "../api/datasetAPI";
import { notebookAPI } from "../api/notebookAPI";
import ScriptEditor from "../components/Experiment/ScriptEditor";
import Button from "../components/ui/Button";
import Spinner from "../components/ui/Spinner";
import { useToast } from "../context/ToastContext";

// Rendu markdown minimal (titres + texte). Évite une dépendance externe.
function Markdown({ source }) {
  const lines = (source || "").split("\n");
  return (
    <div className="prose-invert text-gray-200 text-sm space-y-1">
      {lines.map((l, i) => {
        if (l.startsWith("# ")) return <h1 key={i} className="text-xl font-bold text-white">{l.slice(2)}</h1>;
        if (l.startsWith("## ")) return <h2 key={i} className="text-lg font-semibold text-white">{l.slice(3)}</h2>;
        if (l.startsWith("### ")) return <h3 key={i} className="text-base font-semibold text-white">{l.slice(4)}</h3>;
        return <p key={i}>{l || "\u00A0"}</p>;
      })}
    </div>
  );
}

export default function NotebookDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [nb, setNb] = useState(null);
  const [cells, setCells] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState("");
  const [running, setRunning] = useState(false);
  const [editingMd, setEditingMd] = useState({});

  useEffect(() => {
    notebookAPI.get(id).then((r) => { setNb(r.data); setCells(r.data.contenu || []); });
    datasetAPI.list().then((r) => setDatasets(r.data));
  }, [id]);

  const updateCell = (idx, patch) =>
    setCells((cs) => cs.map((c, i) => (i === idx ? { ...c, ...patch } : c)));

  const addCell = (type) =>
    setCells((cs) => [...cs, { type, source: type === "code" ? "" : "Texte..." }]);

  const removeCell = (idx) => setCells((cs) => cs.filter((_, i) => i !== idx));

  const moveCell = (idx, dir) =>
    setCells((cs) => {
      const j = idx + dir;
      if (j < 0 || j >= cs.length) return cs;
      const copy = [...cs];
      [copy[idx], copy[j]] = [copy[j], copy[idx]];
      return copy;
    });

  const save = async () => {
    await notebookAPI.update(id, { contenu: cells });
    toast.success("Notebook enregistré");
  };

  const runAll = async () => {
    setRunning(true);
    try {
      await notebookAPI.update(id, { contenu: cells });
      const { data } = await notebookAPI.run(id, datasetId);
      setCells(data.contenu || []);
      toast.success("Exécution terminée");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur d'exécution");
    } finally {
      setRunning(false);
    }
  };

  if (!nb) return <Spinner />;

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-extrabold text-white">📓 {nb.nom}</h1>
        <div className="flex items-center gap-2">
          <select
            value={datasetId}
            onChange={(e) => setDatasetId(e.target.value)}
            className="bg-black/30 border border-white/10 rounded-lg px-2 py-2 text-sm"
            title="Dataset injecté dans DATASET_PATH"
          >
            <option value="">DATASET_PATH : aucun</option>
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>{d.nom}</option>
            ))}
          </select>
          <Button variant="secondary" onClick={save}>💾 Enregistrer</Button>
          <Button onClick={runAll} disabled={running}>
            {running ? "Exécution..." : "▶▶ Tout exécuter"}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {cells.map((cell, idx) => (
          <div key={idx} className="glass rounded-2xl">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10">
              <span className="text-xs text-gray-400 uppercase">
                {cell.type === "code" ? `[${idx}] code` : "markdown"}
              </span>
              <div className="flex items-center gap-1 text-xs">
                <button onClick={() => moveCell(idx, -1)} className="px-1.5 text-gray-400 hover:text-white">↑</button>
                <button onClick={() => moveCell(idx, 1)} className="px-1.5 text-gray-400 hover:text-white">↓</button>
                {cell.type === "markdown" && (
                  <button
                    onClick={() => setEditingMd((m) => ({ ...m, [idx]: !m[idx] }))}
                    className="px-2 text-gray-400 hover:text-white"
                  >
                    {editingMd[idx] ? "Aperçu" : "Éditer"}
                  </button>
                )}
                <button onClick={() => removeCell(idx)} className="px-1.5 text-red-400 hover:text-red-300">🗑</button>
              </div>
            </div>

            <div className="p-3">
              {cell.type === "code" ? (
                <>
                  <ScriptEditor value={cell.source} onChange={(v) => updateCell(idx, { source: v })} height="160px" />
                  {cell.output != null && (
                    <pre className={`mt-2 p-2 rounded text-xs whitespace-pre-wrap font-mono ${
                      cell.error ? "bg-red-950 text-red-300" : "bg-black text-gray-200"
                    }`}>
                      {cell.output || "(pas de sortie)"}
                    </pre>
                  )}
                </>
              ) : editingMd[idx] ? (
                <textarea
                  value={cell.source}
                  onChange={(e) => updateCell(idx, { source: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-sm h-28 font-mono"
                />
              ) : (
                <Markdown source={cell.source} />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button onClick={() => addCell("code")} className="border border-gray-600 text-gray-200 text-sm rounded px-3 py-1.5 hover:bg-gray-700">
          + Cellule de code
        </button>
        <button onClick={() => addCell("markdown")} className="border border-gray-600 text-gray-200 text-sm rounded px-3 py-1.5 hover:bg-gray-700">
          + Cellule markdown
        </button>
      </div>
    </div>
  );
}
