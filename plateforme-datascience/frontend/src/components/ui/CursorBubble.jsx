import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * Curseur décoratif : une bulle lumineuse qui suit la souris avec inertie,
 * + un petit point net. La bulle grossit au survol des éléments interactifs.
 * Désactivé sur les écrans tactiles. Le curseur système reste affiché.
 */
export default function CursorBubble() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  // La bulle suit avec un léger retard (ressort) -> effet "bulle".
  const bx = useSpring(x, { stiffness: 130, damping: 18, mass: 0.6 });
  const by = useSpring(y, { stiffness: 130, damping: 18, mass: 0.6 });

  const [hover, setHover] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    // Pas de curseur custom sur écran tactile.
    if (window.matchMedia("(pointer: coarse)").matches) {
      setEnabled(false);
      return;
    }
    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    const over = (e) => {
      const el = e.target.closest(
        "button, a, [role='button'], input, textarea, select, label, .cursor-pointer"
      );
      setHover(!!el);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseover", over);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", over);
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] hidden md:block">
      {/* Grosse bulle lumineuse (suit avec inertie) */}
      <motion.div style={{ x: bx, y: by }} className="absolute top-0 left-0">
        <motion.div
          animate={{ scale: hover ? 2.4 : 1, opacity: hover ? 0.5 : 0.32 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="w-9 h-9 -ml-[18px] -mt-[18px] rounded-full bg-gradient-to-br from-brand-400 via-indigo-400 to-purple-400 blur-md"
        />
      </motion.div>

      {/* Anneau fin */}
      <motion.div style={{ x: bx, y: by }} className="absolute top-0 left-0">
        <motion.div
          animate={{ scale: hover ? 1.8 : 1 }}
          transition={{ type: "spring", stiffness: 250, damping: 18 }}
          className="w-6 h-6 -ml-3 -mt-3 rounded-full border border-white/40"
        />
      </motion.div>

      {/* Petit point net (sans retard) */}
      <motion.div style={{ x, y }} className="absolute top-0 left-0">
        <motion.div
          animate={{ scale: hover ? 1.6 : 1 }}
          className="w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full bg-white"
        />
      </motion.div>
    </div>
  );
}
