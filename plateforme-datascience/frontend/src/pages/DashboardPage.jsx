import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { datasetAPI } from "../api/datasetAPI";
import { experimentAPI } from "../api/experimentAPI";
import { modelAPI } from "../api/modelAPI";
import { systemAPI } from "../api/systemAPI";
import AnimatedNumber from "../components/ui/AnimatedNumber";
import Card from "../components/ui/Card";
import ProgressBar from "../components/ui/ProgressBar";
import Sparkline from "../components/ui/Sparkline";
import Spinner from "../components/ui/Spinner";
import StatusBadge from "../components/ui/StatusBadge";
import { fadeUp, stagger } from "../components/ui/motion";
import { useAuth } from "../context/AuthContext";

const TYPE_ICONS = { csv: "📄", texte: "📝", image: "🖼️", audio: "🎵", video: "🎬" };

// Déduit le framework à partir du contenu du script.
function frameworkOf(script = "") {
  if (/torch/i.test(script)) return "PyTorch";
  if (/tensorflow|keras/i.test(script)) return "TensorFlow";
  return "Scikit-learn";
}

// Temps relatif en français.
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return `il y a ${Math.floor(diff / 86400)} j`;
}

// Compte les éléments par jour sur les 7 derniers jours (pour les sparklines).
function last7(items, field) {
  const days = Array(7).fill(0);
  const now = new Date();
  items.forEach((it) => {
    const d = new Date(it[field]);
    const idx = 6 - Math.floor((now - d) / 86400000);
    if (idx >= 0 && idx < 7) days[idx]++;
  });
  return days;
}
const recent7 = (items, field) => last7(items, field).reduce((a, b) => a + b, 0);

function StatCard({ to, label, value, icon, gradient, sub, spark, sparkColor, progress }) {
  return (
    <Link to={to}>
      <Card className="p-4 relative overflow-hidden cursor-pointer group h-full">
        <div className={`absolute -right-6 -top-6 w-20 h-20 rounded-full blur-2xl opacity-40 ${gradient} group-hover:opacity-70 group-hover:scale-125 transition-all`} />
        <div className="relative">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-lg">{icon}</span>
            <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-400">→</span>
          </div>
          <div className="text-2xl font-extrabold text-white mt-1">
            <AnimatedNumber value={value} />
            {label === "CPU serveur" || label === "Stockage utilisé" ? "%" : ""}
          </div>
          <div className="text-xs text-gray-400">{label}</div>
          {sub && <div className="text-[11px] text-emerald-400 mt-1">{sub}</div>}
          {spark && <div className="mt-1"><Sparkline data={spark} color={sparkColor} width={120} height={28} /></div>}
          {progress != null && <div className="mt-2"><ProgressBar value={progress} /></div>}
        </div>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [sys, setSys] = useState(null);
  const [liveMetrics, setLiveMetrics] = useState([]);
  const [liveId, setLiveId] = useState(null);

  useEffect(() => {
    Promise.all([datasetAPI.list(), experimentAPI.list(), modelAPI.list()]).then(
      ([ds, ex, md]) => {
        setD({ datasets: ds.data, experiments: ex.data, models: md.data });
        const live =
          ex.data.find((e) => e.status === "running") ||
          ex.data.find((e) => e.status === "success") ||
          ex.data[0];
        if (live) {
          setLiveId(live.id);
          experimentAPI.metrics(live.id).then((r) => setLiveMetrics(r.data)).catch(() => {});
        }
      }
    );
    systemAPI.info().then((r) => setSys(r.data)).catch(() => {});
  }, []);

  if (!d) return <Spinner />;

  const live = d.experiments.find((e) => e.id === liveId) || d.experiments[0];
  const lastM = liveMetrics[liveMetrics.length - 1];
  const tasksActives = (sys?.tasks_running || 0) + (sys?.tasks_pending || 0);

  // Activité récente (agrégée).
  const activity = [
    ...d.datasets.map((x) => ({ t: x.uploaded_at, txt: `Dataset « ${x.nom} » importé` })),
    ...d.experiments.map((x) => ({ t: x.created_at, txt: `Expérience « ${x.nom} » (${x.status})` })),
    ...d.models.map((x) => ({ t: x.created_at, txt: `Modèle « ${x.nom} » sauvegardé` })),
  ].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 6);

  const statusPct = { running: 65, pending: 15, success: 100, failed: 100 };
  const statusGrad = {
    running: "from-brand-500 to-indigo-500",
    pending: "from-amber-500 to-amber-400",
    success: "from-emerald-500 to-green-500",
    failed: "from-rose-500 to-red-500",
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-extrabold text-white">
          Bonjour, <span className="gradient-text">{user.nom}</span> 👋
        </h1>
        <p className="text-gray-400 text-sm mt-1">Voici un aperçu de vos activités, projets et ressources disponibles.</p>
      </motion.div>

      {/* Cartes de statistiques */}
      <motion.div variants={stagger} className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard to="/datasets" label="Datasets" value={d.datasets.length} icon="🗂️" gradient="bg-brand-500"
          sub={`↑ ${recent7(d.datasets, "uploaded_at")} cette semaine`} spark={last7(d.datasets, "uploaded_at")} sparkColor="#3b82f6" />
        <StatCard to="/models" label="Modèles" value={d.models.length} icon="🤖" gradient="bg-purple-500"
          sub={`↑ ${recent7(d.models, "created_at")} cette semaine`} spark={last7(d.models, "created_at")} sparkColor="#a855f7" />
        <StatCard to="/experiments" label="Expériences" value={d.experiments.length} icon="🧪" gradient="bg-emerald-500"
          sub={`↑ ${recent7(d.experiments, "created_at")} cette semaine`} spark={last7(d.experiments, "created_at")} sparkColor="#10b981" />
        <StatCard to="/experiments" label="Tâches actives" value={tasksActives} icon="⚡" gradient="bg-amber-500"
          sub={`${sys?.tasks_pending || 0} en file (Celery)`} />
        <StatCard to={isAdmin ? "/admin/ressources" : "/"} label="CPU serveur" value={Math.round(sys?.cpu_percent || 0)} icon="🖥️" gradient="bg-sky-500"
          progress={sys?.cpu_percent || 0} />
        <StatCard to={isAdmin ? "/admin/ressources" : "/"} label="Stockage utilisé" value={Math.round(sys?.disk_percent || 0)} icon="💾" gradient="bg-rose-500"
          sub={`${sys?.disk_used_gb || 0} / ${sys?.disk_total_gb || 0} Go`} progress={sys?.disk_percent || 0} />
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Expériences en cours */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Expériences en cours</h2>
            <Link to="/experiments" className="text-brand-400 text-sm hover:text-brand-300">Voir tout →</Link>
          </div>
          <div className="space-y-3">
            {d.experiments.slice(0, 4).map((e) => (
              <motion.div key={e.id} variants={fadeUp} whileHover={{ x: 3 }}
                onClick={() => navigate(`/experiments/${e.id}`)}
                className="cursor-pointer bg-black/20 rounded-xl px-4 py-3 hover:bg-white/5 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white">{e.nom}</p>
                    <p className="text-[11px] text-gray-500">{user.nom} · {frameworkOf(e.script)}</p>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
                <div className="mt-2">
                  <ProgressBar value={statusPct[e.status] || 0} gradient={statusGrad[e.status]} />
                </div>
                <p className="text-[11px] text-gray-500 mt-1">{timeAgo(e.created_at)}</p>
              </motion.div>
            ))}
            {d.experiments.length === 0 && <p className="text-sm text-gray-500">Aucune expérience.</p>}
          </div>
        </Card>

        {/* Entraînement live */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-semibold">Entraînement live</h2>
            <span className="flex items-center gap-1.5 text-[11px] text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> WebSocket connecté
            </span>
          </div>
          {live ? (
            <>
              <p className="text-sm text-white">{live.nom}</p>
              <p className="text-[11px] text-gray-500 mb-3">
                Époque {liveMetrics.length || 0}/{liveMetrics.length || "—"} · {frameworkOf(live.script)}
              </p>
              {/* Mini bar chart des epochs */}
              <div className="flex items-end gap-1 h-24 mb-4">
                {(liveMetrics.length ? liveMetrics : Array(10).fill({ accuracy: 0 })).slice(-30).map((m, i) => (
                  <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${(m.accuracy || m.val_accuracy || 0.1) * 100}%` }}
                    transition={{ delay: i * 0.02 }}
                    className="flex-1 bg-gradient-to-t from-brand-600 to-indigo-400 rounded-t" />
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { l: "Accuracy", v: lastM?.accuracy != null ? `${(lastM.accuracy * 100).toFixed(1)}%` : "—" },
                  { l: "Loss", v: lastM?.loss != null ? lastM.loss.toFixed(3) : "—" },
                  { l: "Epochs", v: liveMetrics.length || "—" },
                  { l: "RAM", v: sys ? `${sys.ram_used_gb}/${sys.ram_total_gb}Go` : "—" },
                ].map((t) => (
                  <div key={t.l} className="bg-black/20 rounded-lg p-2 text-center">
                    <div className="text-sm font-bold text-white">{t.v}</div>
                    <div className="text-[10px] text-gray-400">{t.l}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">Aucun entraînement.</p>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Datasets récents */}
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-semibold">Datasets récents</h2>
            <Link to="/datasets" className="text-brand-400 text-sm hover:text-brand-300">Gérer →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-gray-500 text-xs">
                <tr>
                  <th className="text-left py-2">Nom</th>
                  <th className="text-left py-2">Type</th>
                  <th className="text-left py-2">Taille</th>
                  <th className="text-left py-2">Ajouté le</th>
                  <th className="text-left py-2">Propriétaire</th>
                </tr>
              </thead>
              <tbody>
                {d.datasets.slice(0, 6).map((x) => (
                  <tr key={x.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="py-2 text-gray-200">{TYPE_ICONS[x.type]} {x.nom}</td>
                    <td className="py-2 text-gray-400 uppercase text-xs">{x.type}</td>
                    <td className="py-2 text-gray-400">{x.taille?.toFixed(2)} MB</td>
                    <td className="py-2 text-gray-400">{new Date(x.uploaded_at).toLocaleDateString("fr-FR")}</td>
                    <td className="py-2 text-gray-400">{x.user_id === user.id ? "Vous" : "Public"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {d.datasets.length === 0 && <p className="text-sm text-gray-500 py-3">Aucun dataset.</p>}
          </div>
        </Card>

        {/* Utilisation des ressources */}
        <Card className="p-5">
          <h2 className="text-white font-semibold mb-4">Utilisation des ressources</h2>
          {sys ? (
            <div className="space-y-4 text-sm">
              {[
                { l: "CPU", v: sys.cpu_percent, info: `${sys.cpu_count} cœurs`, g: "from-sky-500 to-brand-500" },
                { l: "Mémoire RAM", v: sys.ram_percent, info: `${sys.ram_used_gb}/${sys.ram_total_gb} Go`, g: "from-purple-500 to-indigo-500" },
                { l: "Stockage", v: sys.disk_percent, info: `${sys.disk_used_gb}/${sys.disk_total_gb} Go`, g: "from-rose-500 to-amber-500" },
              ].map((r) => (
                <div key={r.l}>
                  <div className="flex justify-between text-gray-300 mb-1">
                    <span>{r.l}</span><span className="text-gray-500">{Math.round(r.v)}% · {r.info}</span>
                  </div>
                  <ProgressBar value={r.v} gradient={r.g} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Indisponible.</p>
          )}
        </Card>
      </div>

      {/* Activité récente */}
      <Card className="p-5">
        <h2 className="text-white font-semibold mb-3">Activité récente</h2>
        <div className="space-y-2">
          {activity.map((a, i) => (
            <motion.div key={i} variants={fadeUp} className="flex items-center justify-between bg-black/20 rounded-lg px-4 py-2 text-sm">
              <span className="text-gray-200">{a.txt}</span>
              <span className="text-gray-500 text-xs">{timeAgo(a.t)}</span>
            </motion.div>
          ))}
          {activity.length === 0 && <p className="text-sm text-gray-500">Aucune activité.</p>}
        </div>
      </Card>

      {/* Barre d'infrastructure */}
      <Card className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <div>
              <p className="text-white text-xs font-medium">Infrastructure</p>
              <p className="text-[11px] text-gray-500">Tous les services actifs</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${sys?.services?.celery ? "bg-emerald-400" : "bg-amber-400"}`} />
            <div>
              <p className="text-white text-xs font-medium">Workers Celery</p>
              <p className="text-[11px] text-gray-500">{sys?.services?.celery ? "Connectés" : "Mode synchrone"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${sys?.services?.database ? "bg-emerald-400" : "bg-rose-400"}`} />
            <div>
              <p className="text-white text-xs font-medium">Base de données</p>
              <p className="text-[11px] text-gray-500">PostgreSQL · Connectée</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${sys?.services?.redis ? "bg-emerald-400" : "bg-amber-400"}`} />
            <div>
              <p className="text-white text-xs font-medium">Redis</p>
              <p className="text-[11px] text-gray-500">{sys?.services?.redis ? "Connecté" : "Indisponible"}</p>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
