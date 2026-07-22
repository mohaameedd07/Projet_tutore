import { motion } from "framer-motion";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const MAIN = [
  { to: "/", label: "Tableau de bord", icon: "🏠", end: true },
  { to: "/datasets", label: "Datasets", icon: "🗂️" },
  { to: "/notebooks", label: "Notebooks", icon: "📓" },
  { to: "/experiments", label: "Expériences", icon: "🧪" },
  { to: "/models", label: "Modèles", icon: "🤖" },
  { to: "/metrics", label: "Métriques", icon: "📈" },
  { to: "/rapports", label: "Rapports", icon: "📑" },
  { to: "/rag", label: "RAG / Base connaissance", icon: "🧠" },
  { to: "/security", label: "Sécurité CIAN", icon: "🔒" },
];

const ADMIN = [
  { to: "/admin", label: "Utilisateurs", icon: "👥", end: true },
  { to: "/admin/ressources", label: "Ressources", icon: "🖥️" },
  { to: "/admin/quotas", label: "Quotas", icon: "📊" },
  { to: "/admin/parametres", label: "Paramètres", icon: "⚙️" },
  { to: "/admin/audit", label: "Audit logs", icon: "🛡️" },
];

function NavItem({ to, label, icon, end, soon }) {
  return (
    <NavLink to={to} end={end}>
      {({ isActive }) => (
        <motion.div whileHover={{ x: 4 }} whileTap={{ scale: 0.97 }}
          className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${
            isActive ? "text-white" : soon ? "text-gray-500 hover:text-gray-300" : "text-gray-400 hover:text-white"
          }`}>
          {isActive && (
            <motion.div layoutId="sidebar-active"
              className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600/80 to-indigo-600/50 shadow-glow"
              transition={{ type: "spring", stiffness: 380, damping: 30 }} />
          )}
          <span className={`relative z-10 text-base ${soon ? "opacity-60" : ""}`}>{icon}</span>
          <span className="relative z-10 font-medium">{label}</span>
          {soon && (
            <span className="relative z-10 ml-auto text-[9px] uppercase tracking-wide bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full px-1.5 py-0.5">
              Bientôt
            </span>
          )}
        </motion.div>
      )}
    </NavLink>
  );
}

export default function Sidebar({ open, onClose }) {
  const { user, isAdmin } = useAuth();

  return (
    <motion.aside
      className={`${open ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:static z-30 w-64 h-full glass-strong border-r border-white/10 transition-transform flex flex-col`}
    >
      {/* Marque */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center text-xl shadow-glow">📊</div>
          <div>
            <h1 className="text-base font-bold gradient-text leading-tight">ESP DataHub</h1>
            <p className="text-[10px] text-gray-500 leading-tight">Plateforme Collaborative de Data Science</p>
            <p className="text-[10px] text-gray-600 leading-tight">Master GLSI · Intranet ESP</p>
          </div>
        </div>
      </div>

      <nav className="p-3 space-y-1 flex-1 overflow-y-auto" onClick={onClose}>
        <p className="px-3 pb-1 text-[10px] uppercase tracking-wider text-gray-600">Navigation</p>
        {MAIN.map((it) => <NavItem key={it.to} {...it} />)}

        {isAdmin && (
          <>
            <p className="px-3 pt-4 pb-1 text-[10px] uppercase tracking-wider text-gray-600">Administration</p>
            {ADMIN.map((it) => <NavItem key={it.to} {...it} />)}
          </>
        )}
      </nav>

      {/* Profil utilisateur */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3 bg-black/20 rounded-xl px-3 py-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
            {user?.nom?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-white truncate">{user?.nom}</p>
            <p className="text-[11px] text-gray-500 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> En ligne · {user?.role}
            </p>
          </div>
        </div>
        <p className="text-[10px] text-gray-600 text-center mt-2">© 2025 ESP DataHub</p>
      </div>
    </motion.aside>
  );
}
