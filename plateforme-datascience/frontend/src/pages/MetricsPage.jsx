import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { experimentAPI } from "../api/experimentAPI";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import StatusBadge from "../components/ui/StatusBadge";
import { fadeUp, stagger } from "../components/ui/motion";

// Formate une valeur de métrique.
const fmtPct = (v) => (v != null ? `${(v * 100).toFixed(2)}%` : "—");
const fmtNum = (v) => (v != null ? Number(v).toFixed(4) : "—");

// Tuile d'une métrique finale.
function MetricTile({ label, value, color = "text-white" }) {
  return (
    <div className="bg-black/20 rounded-xl p-3 text-center">
      <div className={`text-lg font-bold ${color}`}>{value}</div>
      <div className="text-[11px] text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}

export default function MetricsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState({});

  useEffect(() => {
    experimentAPI.list().then(async ({ data }) => {
      const withMetrics = await Promise.all(
        data.map(async (e) => {
          try {
            return { ...e, summary: (await experimentAPI.summary(e.id)).data };
          } catch {
            return { ...e, summary: {} };
          }
        })
      );
      setRows(withMetrics);
    });
  }, []);

  if (!rows) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Métriques</h1>
        <p className="text-gray-400 text-sm mt-1">Cliquez sur une expérience pour voir ses métriques finales détaillées.</p>
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-3">
        {rows.map((e) => {
          const s = e.summary || {};
          const x = s.extra || {};
          const isOpen = open[e.id];
          return (
            <motion.div key={e.id} variants={fadeUp}>
              <Card hover={false} className="p-4">
                {/* En-tête cliquable */}
                <div className="flex items-center justify-between flex-wrap gap-3 cursor-pointer"
                  onClick={() => setOpen((o) => ({ ...o, [e.id]: !o[e.id] }))}>
                  <div className="flex items-center gap-3">
                    <motion.span animate={{ rotate: isOpen ? 90 : 0 }} className="text-gray-500">▶</motion.span>
                    <span className="text-xl">📈</span>
                    <div>
                      <p className="text-white text-sm font-medium">{e.nom}</p>
                      <p className="text-[11px] text-gray-500">{s.epochs || 0} epochs</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 text-sm">
                    <div className="text-center">
                      <p className="text-emerald-400 font-bold">{fmtPct(s.final_accuracy)}</p>
                      <p className="text-[10px] text-gray-500">Accuracy</p>
                    </div>
                    <div className="text-center">
                      <p className="text-amber-400 font-bold">{fmtNum(s.final_loss)}</p>
                      <p className="text-[10px] text-gray-500">Loss</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                </div>

                {/* Métriques finales détaillées */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 mt-3 border-t border-white/10">
                        <p className="text-xs uppercase tracking-wider text-gray-500 mb-3">Métriques finales</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                          <MetricTile label="Accuracy" value={fmtPct(s.final_accuracy)} color="text-emerald-400" />
                          <MetricTile label="Loss" value={fmtNum(s.final_loss)} color="text-amber-400" />
                          <MetricTile label="Val. accuracy" value={fmtPct(s.final_val_accuracy)} color="text-emerald-300" />
                          <MetricTile label="Val. loss" value={fmtNum(s.final_val_loss)} color="text-amber-300" />
                          {x.precision != null && <MetricTile label="Precision" value={fmtNum(x.precision)} />}
                          {x.recall != null && <MetricTile label="Recall" value={fmtNum(x.recall)} />}
                          {x.f1 != null && <MetricTile label="F1-score" value={fmtNum(x.f1)} color="text-brand-400" />}
                          {x.r2 != null && <MetricTile label="R²" value={fmtNum(x.r2)} />}
                          {x.mse != null && <MetricTile label="MSE" value={fmtNum(x.mse)} />}
                          {x.silhouette != null && <MetricTile label="Silhouette" value={fmtNum(x.silhouette)} />}
                          {x.inertia != null && <MetricTile label="Inertie" value={fmtNum(x.inertia)} />}
                          <MetricTile label="Epochs" value={s.epochs || 0} />
                        </div>
                        {x.confusion_matrix && (
                          <p className="text-[11px] text-gray-500 mt-3">
                            Matrice de confusion {x.confusion_matrix.length}×{x.confusion_matrix.length} disponible dans le détail.
                          </p>
                        )}
                        <button
                          onClick={() => navigate(`/experiments/${e.id}`)}
                          className="mt-4 text-brand-400 text-sm hover:text-brand-300"
                        >
                          Ouvrir l'expérience (courbes + matrice) →
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          );
        })}
        {rows.length === 0 && <Card className="p-8 text-center text-gray-500 text-sm">Aucune métrique. Lancez une expérience.</Card>}
      </motion.div>
    </div>
  );
}
