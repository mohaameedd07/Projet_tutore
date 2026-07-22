import { motion } from "framer-motion";

// Indicateur de chargement animé.
export default function Spinner({ label = "Chargement..." }) {
  return (
    <div className="flex flex-col items-center gap-4 text-gray-400 text-sm py-16 justify-center">
      <div className="relative w-12 h-12">
        <motion.span
          className="absolute inset-0 rounded-full border-2 border-brand-500/30 border-t-brand-500"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
        />
        <motion.span
          className="absolute inset-2 rounded-full border-2 border-purple-500/20 border-b-purple-400"
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
        />
      </div>
      <motion.span
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ repeat: Infinity, duration: 1.5 }}
      >
        {label}
      </motion.span>
    </div>
  );
}
