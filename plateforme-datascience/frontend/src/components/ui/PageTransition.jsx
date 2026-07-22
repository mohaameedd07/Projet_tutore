import { motion } from "framer-motion";
import { pageVariants } from "./motion";

// Enveloppe une page pour l'animer à l'entrée et à la sortie (transition entre routes).
export default function PageTransition({ children }) {
  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.div>
  );
}
