import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { datasetAPI } from "../api/datasetAPI";
import { experimentAPI } from "../api/experimentAPI";
import ScriptEditor from "../components/Experiment/ScriptEditor";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useToast } from "../context/ToastContext";

export default function NewExperimentPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [datasetId, setDatasetId] = useState("");
  const [datasets, setDatasets] = useState([]);
  const [templates, setTemplates] = useState({});
  const [script, setScript] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    datasetAPI.list().then((r) => setDatasets(r.data));
    experimentAPI.templates().then((r) => {
      setTemplates(r.data);
      // Charge le template de classification par défaut.
      setScript(r.data.classification || "");
    });
  }, []);

  const create = async (run) => {
    if (!nom.trim()) return toast.error("Donnez un nom à l'expérience");
    setSaving(true);
    try {
      const { data } = await experimentAPI.create({
        nom,
        dataset_id: datasetId || null,
        script,
      });
      if (run) await experimentAPI.run(data.id);
      toast.success(run ? "Expérience lancée" : "Expérience enregistrée");
      navigate(`/experiments/${data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <h1 className="text-3xl font-extrabold text-white">Nouvelle expérience</h1>

      <Card className="p-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1">
          <label className="block text-sm text-gray-300 mb-1.5">Nom</label>
          <input
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="Ex: classif_iris"
            className="input-field"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-sm text-gray-300 mb-1.5">Dataset</label>
          <select
            value={datasetId}
            onChange={(e) => setDatasetId(e.target.value)}
            className="input-field"
          >
            <option value="">— Aucun —</option>
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>{d.nom} ({d.type})</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-1">
          <label className="block text-sm text-gray-300 mb-1.5">Template</label>
          <select
            onChange={(e) => e.target.value && setScript(templates[e.target.value])}
            className="input-field"
          >
            <option value="">— Choisir un template —</option>
            {Object.keys(templates).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
      </Card>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Script Python</label>
        <ScriptEditor value={script} onChange={setScript} />
        <p className="text-xs text-gray-500 mt-2">
          Variables disponibles : <code className="text-brand-400">DATASET_PATH</code>,{" "}
          <code className="text-brand-400">OUTPUT_DIR</code>,{" "}
          <code className="text-brand-400">METRICS_FILE</code>
        </p>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => create(false)} disabled={saving}>
          Enregistrer
        </Button>
        <Button onClick={() => create(true)} disabled={saving}>
          Enregistrer et exécuter ▶
        </Button>
      </div>
    </div>
  );
}
