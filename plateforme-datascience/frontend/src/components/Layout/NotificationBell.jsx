import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { experimentAPI } from "../../api/experimentAPI";
import { modelAPI } from "../../api/modelAPI";

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return `il y a ${Math.floor(diff / 86400)} j`;
}

// Construit les notifications à partir des expériences et modèles.
function buildNotifs(experiments, models) {
  const items = [];
  experiments.forEach((e) => {
    const map = {
      success: { icon: "✅", txt: `Expérience « ${e.nom} » terminée avec succès` },
      failed: { icon: "❌", txt: `Expérience « ${e.nom} » a échoué` },
      running: { icon: "⏳", txt: `Expérience « ${e.nom} » en cours d'exécution` },
      pending: { icon: "🕒", txt: `Expérience « ${e.nom} » en attente` },
    };
    const m = map[e.status];
    if (m) items.push({ id: `e-${e.id}`, to: `/experiments/${e.id}`, t: e.updated_at || e.created_at, ...m });
  });
  models.forEach((mo) =>
    items.push({ id: `m-${mo.id}`, to: "/models", t: mo.created_at, icon: "🤖", txt: `Modèle « ${mo.nom} » v${mo.version} disponible` })
  );
  return items.sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 10);
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [lastSeen, setLastSeen] = useState(() => Number(localStorage.getItem("notifSeen") || 0));
  const ref = useRef();

  const load = () => {
    Promise.all([experimentAPI.list(), modelAPI.list()])
      .then(([ex, md]) => setNotifs(buildNotifs(ex.data, md.data)))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 20000); // rafraîchit toutes les 20 s
    return () => clearInterval(interval);
  }, []);

  // Fermeture au clic extérieur.
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unread = notifs.filter((n) => new Date(n.t).getTime() > lastSeen).length;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const now = Date.now();
      localStorage.setItem("notifSeen", String(now));
      setLastSeen(now);
    }
  };

  return (
    <div className="relative z-[70]" ref={ref}>
      <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={toggle}
        className="relative text-gray-300 hover:text-white text-lg p-1.5">
        🔔
        {unread > 0 && (
          <motion.span
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
            {unread > 9 ? "9+" : unread}
          </motion.span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            className="absolute right-0 mt-2 w-80 popover rounded-2xl shadow-card overflow-hidden z-[80]"
          >
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <span className="text-white font-semibold text-sm">Notifications</span>
              <span className="text-[11px] text-gray-500">{notifs.length}</span>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {notifs.length === 0 && <p className="text-sm text-gray-500 p-4 text-center">Aucune notification.</p>}
              {notifs.map((n) => (
                <button
                  key={n.id}
                  onClick={() => { setOpen(false); navigate(n.to); }}
                  className="w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-white/5 border-b border-white/5 last:border-0"
                >
                  <span className="text-base">{n.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-200 leading-snug">{n.txt}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">{timeAgo(n.t)}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
