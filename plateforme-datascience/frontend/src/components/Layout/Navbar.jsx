import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Button from "../ui/Button";
import GlobalSearch from "./GlobalSearch";
import NotificationBell from "./NotificationBell";

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="h-16 glass border-b border-white/10 flex items-center gap-3 px-4 lg:px-6 relative z-40"
    >
      <button onClick={onToggleSidebar} className="md:hidden text-gray-300 hover:text-white text-xl">☰</button>

      {/* Recherche globale active */}
      <GlobalSearch />

      <div className="hidden sm:block sm:flex-1" />

      <div className="flex items-center gap-2 lg:gap-3">
        {/* Notifications */}
        <NotificationBell />

        {/* Bascule thème */}
        <motion.button whileHover={{ scale: 1.1, rotate: 15 }} whileTap={{ scale: 0.9 }} onClick={toggle}
          className="text-gray-300 hover:text-white text-lg p-1.5" title="Changer de thème">
          {theme === "dark" ? "🌙" : "☀️"}
        </motion.button>

        <Button size="sm" onClick={() => navigate("/datasets")} className="hidden sm:inline-flex">
          + Nouveau dataset
        </Button>

        <div className="text-right hidden md:block ml-1">
          <p className="text-sm text-white leading-tight font-medium">{user?.nom}</p>
          <p className="text-[11px] text-brand-400 leading-tight capitalize">{user?.role}</p>
        </div>
        <motion.div whileHover={{ scale: 1.1, rotate: 5 }}
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-glow">
          {user?.nom?.[0]?.toUpperCase() || "U"}
        </motion.div>
        <Button variant="secondary" size="sm" onClick={logout} className="hidden lg:inline-flex">Déconnexion</Button>
      </div>
    </motion.header>
  );
}
