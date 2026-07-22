import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { settingsAPI } from "../../api/settingsAPI";
import { systemAPI } from "../../api/systemAPI";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ProgressBar from "../../components/ui/ProgressBar";
import Spinner from "../../components/ui/Spinner";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-white/5 text-sm">
      <span className="text-gray-400">{label}</span>
      <span className="text-gray-200 font-medium">{value}</span>
    </div>
  );
}

export default function ParametresPage() {
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const [sys, setSys] = useState(null);
  const [gpu, setGpu] = useState(null);
  const [keys, setKeys] = useState(null);
  const [hfKey, setHfKey] = useState("");
  const [vdbKey, setVdbKey] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    systemAPI.info().then((r) => setSys(r.data)).catch(() => {});
    settingsAPI.gpuInfo().then((r) => setGpu(r.data)).catch(() => {});
    settingsAPI.getApiKeys().then((r) => setKeys(r.data)).catch(() => {});
  }, []);

  const saveKeys = async () => {
    setSaving(true);
    try {
      await settingsAPI.updateApiKeys({
        hf_api_key: hfKey || undefined,
        vectordb_api_key: vdbKey || undefined,
      });
      const r = await settingsAPI.getApiKeys();
      setKeys(r.data);
      setHfKey(""); setVdbKey("");
      toast.success("Clés API enregistrées");
    } catch { toast.error("Erreur lors de la sauvegarde"); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white">Paramètres</h1>

      {/* Clés API */}
      <Card className="p-5">
        <h2 className="text-white font-semibold mb-4">🔑 Clés API externes</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">
              Clé HuggingFace{" "}
              {keys?.hf_api_key_set && (
                <span className="ml-2 text-xs text-emerald-400">
                  ✓ configurée ({keys.hf_api_key_preview})
                </span>
              )}
            </label>
            <input
              type="password"
              value={hfKey}
              onChange={(e) => setHfKey(e.target.value)}
              placeholder={keys?.hf_api_key_set ? "••••••••• (laisser vide pour conserver)" : "hf_…"}
              className="input-field"
            />
            <p className="text-xs text-gray-500 mt-1">
              Permet l'utilisation des templates HuggingFace (transformers, LLM fine-tuning).
            </p>
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">
              Clé Base vectorielle (Pinecone/Qdrant){" "}
              {keys?.vectordb_api_key_set && (
                <span className="ml-2 text-xs text-emerald-400">✓ configurée</span>
              )}
            </label>
            <input
              type="password"
              value={vdbKey}
              onChange={(e) => setVdbKey(e.target.value)}
              placeholder={keys?.vectordb_api_key_set ? "••••••••• (conserver)" : "sk-…"}
              className="input-field"
            />
            <p className="text-xs text-gray-500 mt-1">
              Utilisée par le module RAG pour la recherche vectorielle externe.
            </p>
          </div>
          <Button onClick={saveKeys} disabled={saving || (!hfKey && !vdbKey)}>
            {saving ? "Enregistrement..." : "💾 Enregistrer les clés"}
          </Button>
        </div>
      </Card>

      {/* GPU */}
      <Card className="p-5">
        <h2 className="text-white font-semibold mb-4">🖥️ GPU — Allocation dynamique</h2>
        {!gpu ? <Spinner label="Détection des GPU..." /> : (
          gpu.gpus.length === 0 ? (
            <div>
              <p className="text-sm text-amber-400 mb-3">
                ⚠️ Aucun GPU NVIDIA détecté — entraînement en mode CPU.
              </p>
              <p className="text-xs text-gray-500">
                Pour utiliser des GPU RTX 4090 : installer les drivers NVIDIA + CUDA, puis nvidia-smi.
                La plateforme allouera automatiquement le GPU le plus disponible.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {gpu.gpus.map((g) => (
                <div key={g.index} className={`p-3 rounded-xl border ${
                  g.index === gpu.recommended ? "border-brand-500 bg-brand-500/10" : "border-white/10 bg-black/20"
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white text-sm font-medium">GPU {g.index} — {g.name}</span>
                    {g.index === gpu.recommended && (
                      <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
                        ✓ Recommandé
                      </span>
                    )}
                  </div>
                  <ProgressBar
                    value={100 - ((g.memory_free_mb / g.memory_total_mb) * 100)}
                    gradient={g.utilization_pct > 80 ? "from-rose-500 to-red-500" : "from-emerald-500 to-brand-500"}
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Mémoire libre : {g.memory_free_mb} / {g.memory_total_mb} MB · Utilisation : {g.utilization_pct}%
                  </p>
                </div>
              ))}
            </div>
          )
        )}
      </Card>

      {/* Apparence */}
      <Card className="p-5">
        <h2 className="text-white font-semibold mb-2">🎨 Apparence</h2>
        <div className="flex items-center justify-between py-2 text-sm">
          <span className="text-gray-400">Thème de l'interface</span>
          <button onClick={toggle} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-200 hover:bg-white/10">
            {theme === "dark" ? "🌙 Sombre" : "☀️ Clair"}
          </button>
        </div>
      </Card>

      {/* Plateforme */}
      <Card className="p-5">
        <h2 className="text-white font-semibold mb-2">📋 Plateforme</h2>
        <Row label="Nom" value="ESP DataHub" />
        <Row label="Établissement" value="École Supérieure Polytechnique — Master GLSI" />
        <Row label="Mode de déploiement" value="Intranet local (souveraineté des données)" />
        <Row label="Base de données" value={sys?.services?.database ? "PostgreSQL · connectée" : "—"} />
        <Row label="Broker Redis / Celery" value={sys?.services?.redis ? "connecté" : "mode synchrone"} />
        <Row label="CPU" value={sys ? `${sys.cpu_count} cœurs · ${Math.round(sys.cpu_percent)}% utilisé` : "—"} />
        <Row label="RAM" value={sys ? `${sys.ram_used_gb}/${sys.ram_total_gb} Go` : "—"} />
        <Row label="GPU" value={gpu ? (gpu.cuda_available ? `${gpu.gpus.length} GPU(s) NVIDIA` : "CPU uniquement") : "—"} />
      </Card>
    </div>
  );
}
