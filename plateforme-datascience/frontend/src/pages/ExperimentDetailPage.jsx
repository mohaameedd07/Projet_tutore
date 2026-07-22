import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { experimentAPI } from "../api/experimentAPI";
import { modelAPI } from "../api/modelAPI";
import LiveLogs from "../components/Experiment/LiveLogs";
import ScriptEditor from "../components/Experiment/ScriptEditor";
import ConfusionMatrix from "../components/Metrics/ConfusionMatrix";
import LearningCurve from "../components/Metrics/LearningCurve";
import Button from "../components/ui/Button";
import StatusBadge from "../components/ui/StatusBadge";
import Spinner from "../components/ui/Spinner";
import { useExperimentLogs } from "../hooks/useWebSocket";
import { useToast } from "../context/ToastContext";

export default function ExperimentDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [exp, setExp] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [models, setModels] = useState([]);
  const [script, setScript] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [fileLogs, setFileLogs] = useState([]);

  const { logs, status: wsStatus, resetLogs } = useExperimentLogs(id, streaming);

  // Charge les logs persistés (fichier .log) pour les expériences déjà exécutées.
  const loadLogs = useCallback(() => {
    experimentAPI.logs(id).then((r) => {
      const txt = r.data?.logs || "";
      setFileLogs(txt ? txt.split("\n") : []);
    }).catch(() => {});
  }, [id]);

  const loadMetrics = useCallback(() => {
    experimentAPI.metrics(id).then((r) => setMetrics(r.data));
    modelAPI.list().then((r) => setModels(r.data.filter((m) => m.experiment_id === id)));
  }, [id]);

  const loadExp = useCallback(() => {
    experimentAPI.get(id).then((r) => {
      setExp(r.data);
      setScript(r.data.script);
      if (r.data.status === "running" || r.data.status === "pending") setStreaming(true);
    });
  }, [id]);

  useEffect(() => {
    loadExp();
    loadMetrics();
    loadLogs();
  }, [loadExp, loadMetrics, loadLogs]);

  // Quand le WebSocket signale la fin, on recharge métriques + statut + logs.
  useEffect(() => {
    if (wsStatus === "success" || wsStatus === "failed") {
      setStreaming(false);
      loadExp();
      loadMetrics();
      loadLogs();
    }
  }, [wsStatus, loadExp, loadMetrics, loadLogs]);

  // Filet de sécurité : tant que l'expérience tourne, on rafraîchit régulièrement
  // (utile si le WebSocket rate la fin de l'exécution asynchrone Celery).
  useEffect(() => {
    const st = exp?.status;
    if (st !== "pending" && st !== "running") return;
    const iv = setInterval(() => {
      loadExp();
      loadMetrics();
      loadLogs();
    }, 4000);
    return () => clearInterval(iv);
  }, [exp?.status, loadExp, loadMetrics, loadLogs]);

  const run = async () => {
    await experimentAPI.update(id, { script });
    resetLogs();
    setStreaming(true);
    await experimentAPI.run(id);
    setExp((e) => ({ ...e, status: "running" }));
    toast.info("Exécution lancée");
  };

  const stop = async () => {
    await experimentAPI.stop(id);
    setStreaming(false);
    toast.info("Arrêt demandé");
    loadExp();
  };

  if (!exp) return <Spinner />;

  const status = wsStatus || exp.status;
  const confusion = metrics.find((m) => m.custom_json?.confusion_matrix)?.custom_json;

  // Une courbe n'a de sens qu'avec au moins 2 epochs renseignés.
  const accPts = metrics.filter((m) => m.accuracy != null);
  const lossPts = metrics.filter((m) => m.loss != null);
  const showAccCurve = accPts.length >= 2;
  const showLossCurve = lossPts.length >= 2;
  const last = metrics[metrics.length - 1] || {};
  const cj = last.custom_json || {};
  const fmtPct = (v) => (v != null ? `${(v * 100).toFixed(2)}%` : "—");
  const fmtNum = (v) => (v != null ? Number(v).toFixed(4) : "—");
  const finalTiles = [
    last.accuracy != null && { l: "Accuracy", v: fmtPct(last.accuracy), c: "text-emerald-400" },
    last.loss != null && { l: "Loss", v: fmtNum(last.loss), c: "text-amber-400" },
    last.val_accuracy != null && { l: "Val. accuracy", v: fmtPct(last.val_accuracy), c: "text-emerald-300" },
    last.val_loss != null && { l: "Val. loss", v: fmtNum(last.val_loss), c: "text-amber-300" },
    cj.precision != null && { l: "Precision", v: fmtNum(cj.precision) },
    cj.recall != null && { l: "Recall", v: fmtNum(cj.recall) },
    cj.f1 != null && { l: "F1-score", v: fmtNum(cj.f1), c: "text-brand-400" },
    cj.r2 != null && { l: "R²", v: fmtNum(cj.r2) },
    cj.mse != null && { l: "MSE", v: fmtNum(cj.mse) },
    cj.silhouette != null && { l: "Silhouette", v: fmtNum(cj.silhouette) },
    cj.inertia != null && { l: "Inertie", v: fmtNum(cj.inertia) },
    metrics.length > 0 && { l: "Epochs", v: metrics.length },
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-white break-all">{exp.nom}</h1>
          <StatusBadge status={status} />
        </div>
        <div className="flex gap-2">
          {status === "success" && (
            <Button
              variant="secondary"
              onClick={() => experimentAPI.report(id, exp.nom).catch(() => toast.error("Export impossible"))}
            >
              ⬇ Rapport PDF
            </Button>
          )}
          {status === "running" ? (
            <Button variant="danger" onClick={stop}>■ Arrêter</Button>
          ) : (
            <Button onClick={run}>▶ Exécuter</Button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Éditeur de script */}
        <div>
          <h2 className="text-white font-medium mb-2">Script</h2>
          <ScriptEditor value={script} onChange={setScript} height="340px" />
        </div>

        {/* Logs temps réel (live pendant l'exécution, persistés sinon) */}
        <div>
          <h2 className="text-white font-medium mb-2">Logs d'exécution</h2>
          <LiveLogs logs={streaming ? logs : fileLogs} />
        </div>
      </div>

      {/* Courbes d'apprentissage (uniquement si >= 2 epochs) */}
      {(showAccCurve || showLossCurve) && (
        <div className="grid lg:grid-cols-2 gap-6">
          {showAccCurve && (
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-semibold mb-3">Courbe d'accuracy</h3>
              <LearningCurve metrics={metrics} field="accuracy" />
            </div>
          )}
          {showLossCurve && (
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-semibold mb-3">Courbe de loss</h3>
              <LearningCurve metrics={metrics} field="loss" />
            </div>
          )}
        </div>
      )}

      {/* Métriques finales : toujours affichées dès qu'il y a des métriques */}
      {metrics.length > 0 && (
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">Métriques finales</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {finalTiles.map((t) => (
              <div key={t.l} className="bg-black/20 rounded-xl p-3 text-center">
                <div className={`text-lg font-bold ${t.c || "text-white"}`}>{t.v}</div>
                <div className="text-[11px] text-gray-400 mt-0.5">{t.l}</div>
              </div>
            ))}
          </div>
          {!showAccCurve && !showLossCurve && (
            <p className="text-[11px] text-gray-500 mt-3">
              Les courbes d'apprentissage s'affichent pour les modèles entraînés sur plusieurs epochs
              (réseau de neurones, CNN, RNN). Ce modèle ne fournit que des métriques finales.
            </p>
          )}
        </div>
      )}

      {/* En cours / pas encore de métriques */}
      {metrics.length === 0 && (status === "running" || status === "pending") && (
        <div className="glass rounded-2xl p-5 text-sm text-gray-400">
          Exécution en cours… les métriques et courbes apparaîtront automatiquement à la fin.
        </div>
      )}

      {/* Matrice de confusion */}
      {confusion && (
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">Matrice de confusion</h3>
          <ConfusionMatrix matrix={confusion.confusion_matrix} labels={confusion.labels} />
        </div>
      )}

      {/* Modèles produits */}
      {models.length > 0 && (
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">Modèles générés</h3>
          <div className="space-y-2">
            {models.map((m) => (
              <div key={m.id} className="flex items-center justify-between bg-black/20 rounded-xl px-4 py-2.5">
                <span className="text-sm text-gray-200">
                  {m.nom} v{m.version} · {m.format} · {m.taille_mb.toFixed(2)} MB
                </span>
                <button
                  onClick={() => modelAPI.download(m.id, `${m.nom}_v${m.version}.${m.format}`)}
                  className="text-brand-400 text-sm hover:text-brand-300"
                >
                  ⬇ Télécharger
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
