import { motion } from "framer-motion";

// Barre de progression animée avec dégradé.
export default function ProgressBar({ value = 0, gradient = "from-brand-500 to-indigo-500", height = "h-2" }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full bg-white/10 rounded-full ${height} overflow-hidden`}>
      <motion.div
        className={`${height} rounded-full bg-gradient-to-r ${gradient}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
    </div>
  );
}
