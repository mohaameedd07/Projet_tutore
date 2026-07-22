import { motion } from "framer-motion";

// Badge coloré indiquant le statut d'une expérience.
const STYLES = {
  pending: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  running: "bg-brand-500/15 text-brand-300 border-brand-500/40",
  success: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  failed: "bg-red-500/15 text-red-300 border-red-500/40",
};

const LABELS = {
  pending: "En attente",
  running: "En cours",
  success: "Succès",
  failed: "Échec",
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] || STYLES.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${style}`}>
      {status === "running" && (
        <motion.span
          className="w-1.5 h-1.5 rounded-full bg-current"
          animate={{ opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
        />
      )}
      {LABELS[status] || status}
    </span>
  );
}
