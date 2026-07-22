import { useEffect, useState } from "react";
import { adminAPI } from "../../api/adminAPI";
import { systemAPI } from "../../api/systemAPI";
import Card from "../../components/ui/Card";
import ProgressBar from "../../components/ui/ProgressBar";
import Spinner from "../../components/ui/Spinner";

export default function RessourcesPage() {
  const [stats, setStats] = useState(null);
  const [sys, setSys] = useState(null);

  useEffect(() => {
    adminAPI.stats().then((r) => setStats(r.data)).catch(() => {});
    systemAPI.info().then((r) => setSys(r.data)).catch(() => {});
  }, []);

  if (!stats || !sys) return <Spinner />;

  const bars = [
    { l: "CPU", v: sys.cpu_percent, info: `${sys.cpu_count} cœurs`, g: "from-sky-500 to-brand-500" },
    { l: "Mémoire RAM", v: sys.ram_percent, info: `${sys.ram_used_gb}/${sys.ram_total_gb} Go`, g: "from-purple-500 to-indigo-500" },
    { l: "Stockage", v: sys.disk_percent, info: `${sys.disk_used_gb}/${sys.disk_total_gb} Go`, g: "from-rose-500 to-amber-500" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white">Ressources serveur</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(stats.totals).map(([k, v]) => (
          <Card key={k} className="p-4">
            <div className="text-2xl font-extrabold text-white">{v}</div>
            <div className="text-xs text-gray-400 capitalize">{k}</div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="text-white font-semibold mb-4">Utilisation en temps réel</h2>
        <div className="space-y-4 text-sm">
          {bars.map((r) => (
            <div key={r.l}>
              <div className="flex justify-between text-gray-300 mb-1">
                <span>{r.l}</span><span className="text-gray-500">{Math.round(r.v)}% · {r.info}</span>
              </div>
              <ProgressBar value={r.v} gradient={r.g} />
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { l: "Tâches en cours", v: sys.tasks_running },
          { l: "Tâches en file", v: sys.tasks_pending },
          { l: "Redis / Celery", v: sys.services.redis ? "OK" : "—" },
          { l: "Base de données", v: sys.services.database ? "OK" : "—" },
        ].map((x) => (
          <Card key={x.l} className="p-4">
            <div className="text-xl font-bold text-white">{x.v}</div>
            <div className="text-xs text-gray-400">{x.l}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
