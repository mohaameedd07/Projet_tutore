import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notebookAPI } from "../api/notebookAPI";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import { fadeUp, stagger } from "../components/ui/motion";
import { useToast } from "../context/ToastContext";

export default function NotebooksPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [notebooks, setNotebooks] = useState(null);

  const load = () => notebookAPI.list().then((r) => setNotebooks(r.data));
  useEffect(() => { load(); }, []);

  const create = async () => {
    const nom = prompt("Nom du notebook ?", "Nouveau notebook");
    if (!nom) return;
    const { data } = await notebookAPI.create({ nom });
    toast.success("Notebook créé");
    navigate(`/notebooks/${data.id}`);
  };

  const remove = async (nb) => {
    if (!confirm(`Supprimer "${nb.nom}" ?`)) return;
    await notebookAPI.remove(nb.id);
    toast.success("Notebook supprimé");
    load();
  };

  if (!notebooks) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold text-white">Notebooks</h1>
        <Button onClick={create}>+ Nouveau notebook</Button>
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {notebooks.map((nb) => (
          <motion.div key={nb.id} variants={fadeUp}>
            <Card className="p-5">
              <div className="text-3xl mb-2">📓</div>
              <p className="text-white font-semibold">{nb.nom}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {nb.contenu?.length || 0} cellules · maj {new Date(nb.updated_at).toLocaleDateString("fr-FR")}
              </p>
              <div className="flex gap-2 mt-4 text-xs">
                <button onClick={() => navigate(`/notebooks/${nb.id}`)} className="flex-1 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 rounded-lg py-2 text-white font-medium">
                  Ouvrir
                </button>
                <button onClick={() => remove(nb)} className="px-2.5 py-2 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10">🗑</button>
              </div>
            </Card>
          </motion.div>
        ))}
        {notebooks.length === 0 && (
          <p className="text-gray-500 text-sm col-span-full">Aucun notebook. Créez-en un.</p>
        )}
      </motion.div>
    </div>
  );
}
