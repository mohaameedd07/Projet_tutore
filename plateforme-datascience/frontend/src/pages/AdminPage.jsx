import { useEffect, useState } from "react";
import { adminAPI } from "../api/adminAPI";
import Spinner from "../components/ui/Spinner";
import { useToast } from "../context/ToastContext";

// Barre de progression du quota disque.
function QuotaBar({ used, quota }) {
  const pct = quota > 0 ? Math.min(100, (used / quota) * 100) : 0;
  const color = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-yellow-500" : "bg-green-500";
  return (
    <div className="w-full bg-gray-700 rounded h-2">
      <div className={`${color} h-2 rounded`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function StatCard({ label, value, suffix }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="text-2xl font-extrabold text-white">
        {value}
        {suffix && <span className="text-sm text-gray-400 ml-1">{suffix}</span>}
      </div>
      <div className="text-xs text-gray-400 mt-1">{label}</div>
    </div>
  );
}

export default function AdminPage() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [quotas, setQuotas] = useState([]);

  const load = () => {
    adminAPI.stats().then((r) => setStats(r.data));
    adminAPI.users().then((r) => setUsers(r.data));
    adminAPI.quotas().then((r) => setQuotas(r.data));
  };
  useEffect(() => { load(); }, []);

  const updateUser = async (id, payload) => {
    await adminAPI.updateUser(id, payload);
    toast.success("Utilisateur mis à jour");
    load();
  };

  const removeUser = async (u) => {
    if (!confirm(`Supprimer ${u.nom} ?`)) return;
    try {
      await adminAPI.deleteUser(u.id);
      toast.success("Utilisateur supprimé");
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur");
    }
  };

  if (!stats) return <Spinner />;

  const quotaMap = Object.fromEntries(quotas.map((q) => [q.user_id, q]));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-white">Administration</h1>

      {/* Stats globales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Utilisateurs" value={stats.totals.users} />
        <StatCard label="Datasets" value={stats.totals.datasets} />
        <StatCard label="Expériences" value={stats.totals.experiments} />
        <StatCard label="Modèles" value={stats.totals.models} />
      </div>

      {/* Monitoring serveur */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="CPU" value={stats.server.cpu_percent} suffix="%" />
        <StatCard label="RAM" value={stats.server.ram_percent} suffix="%" />
        <StatCard label="Disque utilisé" value={stats.server.disk_percent} suffix="%" />
        <StatCard label="Disque libre" value={stats.server.disk_free_gb} suffix="GB" />
      </div>

      {/* Gestion des utilisateurs */}
      <div className="glass rounded-2xl overflow-hidden">
        <h2 className="text-white font-semibold px-5 py-3 border-b border-white/10">Utilisateurs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-black/20 text-gray-400">
              <tr>
                <th className="text-left px-4 py-2">Nom</th>
                <th className="text-left px-4 py-2">Email</th>
                <th className="text-left px-4 py-2">Rôle</th>
                <th className="text-left px-4 py-2">Quota (MB)</th>
                <th className="text-left px-4 py-2 w-48">Usage disque</th>
                <th className="text-left px-4 py-2">Actif</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const q = quotaMap[u.id];
                return (
                  <tr key={u.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-4 py-2 text-gray-200">{u.nom}</td>
                    <td className="px-4 py-2 text-gray-400">{u.email}</td>
                    <td className="px-4 py-2">
                      <select
                        value={u.role}
                        onChange={(e) => updateUser(u.id, { role: e.target.value })}
                        className="bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-xs"
                      >
                        <option value="etudiant">etudiant</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        defaultValue={u.quota_mb}
                        onBlur={(e) => updateUser(u.id, { quota_mb: parseInt(e.target.value) })}
                        className="w-24 bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-4 py-2">
                      {q && (
                        <div>
                          <QuotaBar used={q.used_mb} quota={q.quota_mb} />
                          <span className="text-xs text-gray-500">{q.used_mb.toFixed(1)} / {q.quota_mb} MB</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                        className={`text-xs px-2 py-1 rounded ${u.is_active ? "bg-green-600" : "bg-gray-600"}`}
                      >
                        {u.is_active ? "Oui" : "Non"}
                      </button>
                    </td>
                    <td className="px-4 py-2">
                      <button onClick={() => removeUser(u)} className="text-red-400 hover:text-red-300">🗑</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
