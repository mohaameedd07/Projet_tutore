import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { experimentAPI } from "../api/experimentAPI";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import StatusBadge from "../components/ui/StatusBadge";
import { fadeUp, stagger } from "../components/ui/motion";
import { useToast } from "../context/ToastContext";

export default function ReportsPage() {
  const toast = useToast();
  const [exps, setExps] = useState(null);

  useEffect(() => {
    experimentAPI.list().then((r) => setExps(r.data));
  }, []);

  if (!exps) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Rapports</h1>
        <p className="text-gray-400 text-sm mt-1">Exportez le rapport PDF de vos expériences réussies.</p>
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {exps.map((e) => (
          <motion.div key={e.id} variants={fadeUp}>
            <Card className="p-5">
              <div className="flex items-start justify-between">
                <span className="text-3xl">📑</span>
                <StatusBadge status={e.status} />
              </div>
              <p className="text-white font-medium mt-2">{e.nom}</p>
              <p className="text-[11px] text-gray-500">{new Date(e.created_at).toLocaleString("fr-FR")}</p>
              <div className="mt-4">
                <Button
                  size="sm"
                  variant={e.status === "success" ? "primary" : "secondary"}
                  disabled={e.status !== "success"}
                  className="w-full"
                  onClick={() => experimentAPI.report(e.id, e.nom).catch(() => toast.error("Export impossible"))}
                >
                  {e.status === "success" ? "⬇ Exporter le PDF" : "Indisponible"}
                </Button>
              </div>
            </Card>
          </motion.div>
        ))}
        {exps.length === 0 && <p className="text-gray-500 text-sm col-span-full">Aucune expérience.</p>}
      </motion.div>
    </div>
  );
}
