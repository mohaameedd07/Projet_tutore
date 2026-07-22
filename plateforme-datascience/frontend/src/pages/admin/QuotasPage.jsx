import { useEffect, useState } from "react";
import { adminAPI } from "../../api/adminAPI";
import Card from "../../components/ui/Card";
import ProgressBar from "../../components/ui/ProgressBar";
import Spinner from "../../components/ui/Spinner";

export default function QuotasPage() {
  const [quotas, setQuotas] = useState(null);

  useEffect(() => {
    adminAPI.quotas().then((r) => setQuotas(r.data));
  }, []);

  if (!quotas) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white">Quotas disque</h1>
      <Card className="p-5 space-y-4">
        {quotas.map((q) => {
          const pct = q.quota_mb > 0 ? (q.used_mb / q.quota_mb) * 100 : 0;
          const g = pct > 90 ? "from-rose-500 to-red-500" : pct > 70 ? "from-amber-500 to-amber-400" : "from-emerald-500 to-green-500";
          return (
            <div key={q.user_id}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-200">{q.nom} <span className="text-gray-500">({q.email})</span></span>
                <span className="text-gray-400">{q.used_mb.toFixed(1)} / {q.quota_mb} MB</span>
              </div>
              <ProgressBar value={pct} gradient={g} />
            </div>
          );
        })}
        {quotas.length === 0 && <p className="text-gray-500 text-sm">Aucun utilisateur.</p>}
      </Card>
    </div>
  );
}
