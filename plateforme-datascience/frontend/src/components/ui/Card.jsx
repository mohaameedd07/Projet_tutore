import { motion } from "framer-motion";
import { fadeUp } from "./motion";

/**
 * Carte "verre" animée : apparition en fondu + léger soulèvement au survol.
 */
export default function Card({ children, className = "", hover = true, ...props }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={hover ? { y: -4, transition: { duration: 0.2 } } : undefined}
      className={`glass rounded-2xl shadow-card ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
