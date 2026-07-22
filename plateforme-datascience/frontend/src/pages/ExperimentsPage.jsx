import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { experimentAPI } from "../api/experimentAPI";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import StatusBadge from "../components/ui/StatusBadge";
import { fadeUp, stagger } from "../components/ui/motion";

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    experimentAPI.list().then((r) => setExperiments(r.data));
  }, []);

  if (!experiments) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold text-white">Expériences</h1>
        <Button onClick={() => navigate("/experiments/new")}>+ Nouvelle expérience</Button>
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-3">
        {experiments.map((e) => (
          <motion.div key={e.id} variants={fadeUp} whileHover={{ scale: 1.01, x: 4 }}>
            <Link to={`/experiments/${e.id}`}>
              <Card hover={false} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-white font-medium">{e.nom}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Créée le {new Date(e.created_at).toLocaleString("fr-FR")}
                  </p>
                </div>
                <StatusBadge status={e.status} />
              </Card>
            </Link>
          </motion.div>
        ))}
        {experiments.length === 0 && (
          <Card className="p-8 text-center text-gray-500 text-sm">
            Aucune expérience. Créez-en une pour démarrer.
          </Card>
        )}
      </motion.div>
    </div>
  );
}
