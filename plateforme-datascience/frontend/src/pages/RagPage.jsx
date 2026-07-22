import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ragAPI } from "../api/ragAPI";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import { fadeUp, stagger } from "../components/ui/motion";
import { useToast } from "../context/ToastContext";

export default function RagPage() {
  const toast = useToast();
  const fileRef = useRef();
  const [status, setStatus] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadStatus = () => ragAPI.status().then((r) => setStatus(r.data)).catch(() => {});
  useEffect(() => { loadStatus(); }, []);

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const r = await ragAPI.upload(file);
      toast.success(r.data.detail);
      loadStatus();
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur upload"); }
    finally { setUploading(false); }
  };

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setResults(null);
    try {
      const r = await ragAPI.query(query);
      setResults(r.data);
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur de requête"); }
    finally { setLoading(false); }
  };

  const clear = async () => {
    await ragAPI.clear();
    toast.info("Index vidé");
    setResults(null);
    loadStatus();
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6 max-w-4xl">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-extrabold text-white">RAG — Retrieval Augmented Generation</h1>
        <p className="text-gray-400 text-sm mt-1">
          Indexez vos documents, posez des questions et obtenez des passages contextuels pertinents.
        </p>
      </motion.div>

      {/* Statut */}
      <motion.div variants={fadeUp}>
        <Card className="p-4 flex items-center justify-between flex-wrap gap-3">
          <div className="text-sm">
            <span className="text-gray-400">Documents indexés : </span>
            <span className="text-white font-semibold">{status?.indexed ?? "—"} chunks</span>
            {status?.sources?.length > 0 && (
              <span className="ml-3 text-xs text-gray-500">
                ({status.sources.join(", ")})
              </span>
            )}
          </div>
          {status?.indexed > 0 && (
            <Button variant="danger" size="sm" onClick={clear}>🗑 Vider l'index</Button>
          )}
        </Card>
      </motion.div>

      {/* Upload */}
      <motion.div variants={fadeUp}>
        <Card className="p-5">
          <h2 className="text-white font-semibold mb-3">📄 Indexer un document</h2>
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-white/15 rounded-xl p-8 text-center cursor-pointer hover:border-brand-500/50 transition-colors"
          >
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.csv,.md"
              className="hidden"
              onChange={(e) => upload(e.target.files[0])}
            />
            {uploading ? <Spinner label="Indexation..." /> : (
              <>
                <p className="text-gray-300">Glissez ou cliquez pour importer</p>
                <p className="text-xs text-gray-500 mt-1">TXT · CSV · MD — PDF bientôt</p>
              </>
            )}
          </div>
        </Card>
      </motion.div>

      {/* Recherche */}
      <motion.div variants={fadeUp}>
        <Card className="p-5">
          <h2 className="text-white font-semibold mb-3">🔍 Interroger la base de connaissance</h2>
          <form onSubmit={search} className="flex gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Posez votre question..."
              className="input-field flex-1"
            />
            <Button type="submit" disabled={loading || !status?.indexed}>
              {loading ? "Recherche..." : "Rechercher"}
            </Button>
          </form>
        </Card>
      </motion.div>

      {/* Résultats */}
      {loading && <Spinner label="Recherche sémantique..." />}
      {results && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-5 space-y-4">
            <h2 className="text-white font-semibold">
              {results.results.length} résultat(s) pour « {results.query} »
            </h2>
            {results.results.length === 0 ? (
              <p className="text-gray-500 text-sm">Aucun passage pertinent trouvé.</p>
            ) : (
              results.results.map((r, i) => (
                <div key={i} className="bg-black/20 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-brand-400 font-medium">{r.source}</span>
                    <span className="text-xs text-gray-500">score {r.score}</span>
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">{r.excerpt}</p>
                </div>
              ))
            )}
            <p className="text-xs text-amber-400 border border-amber-500/20 bg-amber-500/10 rounded-lg px-3 py-2">
              💡 {results.note}
            </p>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
