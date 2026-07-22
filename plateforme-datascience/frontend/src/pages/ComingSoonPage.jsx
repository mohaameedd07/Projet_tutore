import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";

// Page "Bientôt disponible" affichée pour les fonctionnalités non encore ouvertes.
export default function ComingSoonPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center relative overflow-hidden px-4">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl animate-aurora" />

      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -10 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200 }}
        className="text-7xl mb-6 relative z-10"
      >
        🚧
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="text-4xl font-extrabold gradient-text relative z-10"
      >
        Bientôt disponible
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-gray-400 mt-3 max-w-md relative z-10"
      >
        Cette fonctionnalité est en cours de développement et sera ouverte
        très prochainement. En attendant, vous pouvez gérer vos datasets.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="mt-8 relative z-10"
      >
        <Link to="/datasets">
          <Button size="lg">🗂️ Accéder aux Datasets</Button>
        </Link>
      </motion.div>
    </div>
  );
}
