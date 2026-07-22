import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { datasetAPI } from "../api/datasetAPI";
import DatasetPreview from "../components/Dataset/DatasetPreview";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import { fadeUp, stagger } from "../components/ui/motion";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const TYPE_ICONS = { csv: "📄", texte: "📝", image: "🖼️", audio: "🎵", video: "🎬" };

export default function DatasetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [datasets, setDatasets] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const load = () => datasetAPI.list().then((r) => setDatasets(r.data));
  useEffect(() => { load(); }, []);

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      await datasetAPI.upload(file);
      toast.success("Dataset importé");
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Échec de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const togglePublic = async (d) => {
    await datasetAPI.update(d.id, { is_public: !d.is_public });
    toast.info(d.is_public ? "Dataset rendu privé" : "Dataset rendu public");
    load();
  };

  const remove = async (d) => {
    if (!confirm(`Supprimer le dataset "${d.nom}" ?`)) return;
    await datasetAPI.remove(d.id);
    toast.success("Dataset supprimé");
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-white">Datasets</h1>

      {/* Zone d'upload drag & drop animée */}
      <motion.div
        whileHover={{ scale: 1.005 }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); upload(e.dataTransfer.files[0]); }}
        onClick={() => fileRef.current?.click()}
        className={`rounded-2xl p-10 text-center cursor-pointer transition-all border-2 border-dashed ${
          dragOver ? "border-brand-500 bg-brand-500/10 scale-[1.01]" : "border-white/15 glass hover:border-brand-500/50"
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".csv,.txt,.jpg,.jpeg,.png,.gif,.mp3,.wav,.mp4,.avi,.zip"
          onChange={(e) => upload(e.target.files[0])}
        />
        {uploading ? (
          <Spinner label="Import en cours..." />
        ) : (
          <>
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="text-4xl mb-2">
              ⬆️
            </motion.div>
            <p className="text-gray-200 font-medium">Glissez un fichier ici ou cliquez pour parcourir</p>
            <p className="text-xs text-gray-500 mt-1">
              CSV, TXT, JPG, PNG, MP3, WAV, MP4, AVI · ZIP (images en dossiers de classes)
            </p>
          </>
        )}
      </motion.div>

      {!datasets ? (
        <Spinner />
      ) : (
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {datasets.map((d) => (
            <motion.div key={d.id} variants={fadeUp}>
              <Card className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white/5 flex items-center justify-center text-2xl">
                      {TYPE_ICONS[d.type] || "📁"}
                    </div>
                    <div>
                      <p className="text-white text-sm font-semibold truncate max-w-[150px]">{d.nom}</p>
                      <p className="text-xs text-gray-400">{d.taille?.toFixed(2)} MB · {d.type}</p>
                    </div>
                  </div>
                  {d.is_public && (
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">public</span>
                  )}
                </div>
                <div className="flex gap-2 mt-4 text-xs">
                  <button onClick={() => setPreview(d)} className="flex-1 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 rounded-lg py-2 text-white font-medium transition-all">
                    Aperçu
                  </button>
                  {d.user_id === user.id && (
                    <>
                      <button onClick={() => togglePublic(d)} className="px-2.5 py-2 border border-white/10 rounded-lg text-gray-300 hover:bg-white/5">
                        {d.is_public ? "Privé" : "Public"}
                      </button>
                      <button onClick={() => remove(d)} className="px-2.5 py-2 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10">🗑</button>
                    </>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
          {datasets.length === 0 && (
            <p className="text-gray-500 text-sm col-span-full">Aucun dataset. Importez-en un pour commencer.</p>
          )}
        </motion.div>
      )}

      {preview && <DatasetPreview dataset={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
