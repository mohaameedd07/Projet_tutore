import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { datasetAPI } from "../../api/datasetAPI";
import { experimentAPI } from "../../api/experimentAPI";
import { modelAPI } from "../../api/modelAPI";
import Card from "../../components/ui/Card";
import Spinner from "../../components/ui/Spinner";
import { fadeUp, stagger } from "../../components/ui/motion";

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return `il y a ${Math.floor(diff / 86400)} j`;
}

const ICONS = { dataset: "🗂️", experiment: "🧪", model: "🤖" };

export default function AuditPage() {
  const [events, setEvents] = useState(null);

  useEffect(() => {
    Promise.all([datasetAPI.list(), experimentAPI.list(), modelAPI.list()]).then(([ds, ex, md]) => {
      const ev = [
        ...ds.data.map((x) => ({ kind: "dataset", t: x.uploaded_at, txt: `Dataset « ${x.nom} » importé` })),
        ...ex.data.map((x) => ({ kind: "experiment", t: x.created_at, txt: `Expérience « ${x.nom} » — statut ${x.status}` })),
        ...md.data.map((x) => ({ kind: "model", t: x.created_at, txt: `Modèle « ${x.nom} » v${x.version} sauvegardé` })),
      ].sort((a, b) => new Date(b.t) - new Date(a.t));
      setEvents(ev);
    });
  }, []);

  if (!events) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Audit logs</h1>
        <p className="text-gray-400 text-sm mt-1">Journal des actions sur la plateforme.</p>
      </div>

      <Card className="p-4">
        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-1">
          {events.map((e, i) => (
            <motion.div key={i} variants={fadeUp}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/[0.03] text-sm border-b border-white/5 last:border-0">
              <span className="flex items-center gap-3 text-gray-200">
                <span className="text-base">{ICONS[e.kind]}</span>{e.txt}
              </span>
              <span className="text-gray-500 text-xs">{timeAgo(e.t)}</span>
            </motion.div>
          ))}
          {events.length === 0 && <p className="text-gray-500 text-sm p-3">Aucune activité enregistrée.</p>}
        </motion.div>
      </Card>
    </div>
  );
}
