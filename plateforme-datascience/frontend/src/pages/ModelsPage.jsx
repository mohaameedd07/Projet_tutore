import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { modelAPI } from "../api/modelAPI";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import { fadeUp, stagger } from "../components/ui/motion";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const FORMAT_COLORS = {
  pkl: "bg-orange-500/20 text-orange-300",
  h5: "bg-red-500/20 text-red-300",
  pt: "bg-yellow-500/20 text-yellow-300",
  onnx: "bg-purple-500/20 text-purple-300",
};

export default function ModelsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [models, setModels] = useState(null);
  const [compareSel, setCompareSel] = useState([]);
  const [comparison, setComparison] = useState(null);

  const load = () => modelAPI.list().then((r) => setModels(r.data));
  useEffect(() => { load(); }, []);

  const toggleCompare = (id) =>
    setCompareSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-2)));

  const runCompare = async () => {
    if (compareSel.length !== 2) return toast.error("Sélectionnez 2 modèles");
    const { data } = await modelAPI.compare(compareSel[0], compareSel[1]);
    setComparison(data);
  };

  const togglePublic = async (m) => {
    await modelAPI.update(m.id, { is_public: !m.is_public });
    load();
  };

  const remove = async (m) => {
    if (!confirm(`Supprimer le modèle "${m.nom}" ?`)) return;
    await modelAPI.remove(m.id);
    toast.success("Modèle supprimé");
    load();
  };

  if (!models) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold text-white">Modèles</h1>
        {compareSel.length === 2 && (
          <Button variant="secondary" onClick={runCompare}>⚖ Comparer la sélection</Button>
        )}
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {models.map((m) => (
          <motion.div key={m.id} variants={fadeUp}>
            <Card className={`p-4 ${compareSel.includes(m.id) ? "ring-2 ring-indigo-500" : ""}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-white text-sm font-semibold">🤖 {m.nom}</p>
                  <p className="text-xs text-gray-400">v{m.version} · {m.taille_mb.toFixed(2)} MB</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${FORMAT_COLORS[m.format] || ""}`}>{m.format}</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-4 text-xs">
                <button onClick={() => modelAPI.download(m.id, `${m.nom}_v${m.version}.${m.format}`)} className="flex-1 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 rounded-lg py-2 text-white font-medium">
                  ⬇ Télécharger
                </button>
                <button onClick={() => toggleCompare(m.id)} className="px-2.5 py-2 border border-white/10 rounded-lg text-gray-300 hover:bg-white/5">
                  {compareSel.includes(m.id) ? "✓" : "Comparer"}
                </button>
                {m.user_id === user.id && (
                  <>
                    <button onClick={() => togglePublic(m)} className="px-2.5 py-2 border border-white/10 rounded-lg text-gray-300 hover:bg-white/5">
                      {m.is_public ? "Privé" : "Public"}
                    </button>
                    <button onClick={() => remove(m)} className="px-2.5 py-2 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10">🗑</button>
                  </>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
        {models.length === 0 && (
          <p className="text-gray-500 text-sm col-span-full">Aucun modèle. Exécutez une expérience réussie.</p>
        )}
      </motion.div>

      {comparison && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-white font-semibold">Comparaison de modèles</h2>
              <button onClick={() => setComparison(null)} className="text-gray-400 hover:text-white">×</button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {[comparison.model_a, comparison.model_b].map((m, i) => (
                <div key={i} className="bg-black/20 rounded-xl p-4">
                  <p className="text-white font-medium">{m.nom} v{m.version}</p>
                  <ul className="text-gray-400 mt-2 space-y-1">
                    <li>Accuracy : {m.metrics?.accuracy?.toFixed?.(4) ?? "—"}</li>
                    <li>Loss : {m.metrics?.loss?.toFixed?.(4) ?? "—"}</li>
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
