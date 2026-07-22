import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { datasetAPI } from "../../api/datasetAPI";
import { API_URL } from "../../api/axios";
import Spinner from "../ui/Spinner";

// Aperçu d'un dataset adapté à son type (CSV paginé, image, audio, vidéo).
export default function DatasetPreview({ dataset, onClose }) {
  const [preview, setPreview] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setPreview(null);
    datasetAPI.preview(dataset.id, page, pageSize).then((r) => setPreview(r.data));
  }, [dataset.id, page]);

  const totalPages = preview?.total_rows
    ? Math.ceil(preview.total_rows / pageSize)
    : 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        className="glass-strong rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 sticky top-0 glass-strong">
          <h3 className="text-white font-semibold">{dataset.nom}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">×</button>
        </div>

        <div className="p-5">
          {!preview && <Spinner label="Génération de l'aperçu..." />}

          {/* Dataset-dossier : images organisées en classes */}
          {preview?.is_directory && (
            <div>
              <p className="text-sm text-gray-300 mb-3">
                Dataset d'images · {preview.classes?.length || 0} classe(s)
              </p>
              {preview.samples?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {preview.samples.map((src, i) => (
                    <img key={i} src={src} alt="" className="w-20 h-20 object-cover rounded border border-gray-700" />
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {preview.classes?.map((c) => (
                  <div key={c.name} className="bg-gray-900 rounded px-3 py-2 flex items-center justify-between">
                    <span className="text-sm text-gray-200 truncate">{c.name}</span>
                    <span className="text-xs text-gray-400">{c.count} fichiers</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CSV : tableau paginé */}
          {preview?.type === "csv" && !preview?.is_directory && (
            <>
              <div className="overflow-x-auto border border-gray-700 rounded">
                <table className="w-full text-sm">
                  <thead className="bg-gray-900">
                    <tr>
                      {preview.columns?.map((c) => (
                        <th key={c} className="text-left px-3 py-2 text-gray-300 font-medium">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows?.map((row, i) => (
                      <tr key={i} className="border-t border-gray-700">
                        {preview.columns?.map((c) => (
                          <td key={c} className="px-3 py-2 text-gray-400">{String(row[c])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between mt-3 text-sm text-gray-400">
                <span>{preview.total_rows} lignes au total</span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-2 py-1 border border-gray-600 rounded disabled:opacity-40"
                  >
                    Précédent
                  </button>
                  <span>Page {page} / {totalPages}</span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-2 py-1 border border-gray-600 rounded disabled:opacity-40"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Image */}
          {preview?.type === "image" && (
            <div className="text-center">
              <img src={preview.content_base64} alt={dataset.nom} className="max-h-[60vh] mx-auto rounded" />
              {preview.width && (
                <p className="text-xs text-gray-400 mt-2">
                  Dimensions : {preview.width} × {preview.height} px
                </p>
              )}
            </div>
          )}

          {/* Audio */}
          {preview?.type === "audio" && (
            <audio controls className="w-full">
              <source src={`${API_URL}${preview.media_url}`} />
            </audio>
          )}

          {/* Vidéo */}
          {preview?.type === "video" && (
            <video controls className="w-full max-h-[60vh]">
              <source src={`${API_URL}${preview.media_url}`} />
            </video>
          )}

          {/* Texte */}
          {preview?.type === "texte" && (
            <p className="text-gray-400 text-sm">
              Fichier texte. <a className="text-brand-500" href={`${API_URL}${preview.media_url}`} target="_blank" rel="noreferrer">Ouvrir</a>
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
