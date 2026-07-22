import { motion } from "framer-motion";
import { useState } from "react";

// Styles par variante.
const VARIANTS = {
  primary:
    "bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-glow",
  secondary:
    "bg-white/5 text-gray-100 border border-white/10 hover:bg-white/10",
  danger:
    "bg-gradient-to-r from-rose-600 to-red-600 text-white",
  ghost: "text-gray-300 hover:text-white hover:bg-white/5",
  success:
    "bg-gradient-to-r from-emerald-600 to-green-600 text-white",
};

const SIZES = {
  sm: "text-xs px-3 py-1.5",
  md: "text-sm px-4 py-2.5",
  lg: "text-base px-6 py-3",
};

/**
 * Bouton animé : effet de clic (ripple), micro-rebond, et reflet qui glisse au survol.
 */
export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  onClick,
  type = "button",
  ...props
}) {
  const [ripples, setRipples] = useState([]);

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setRipples((r) => [...r, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setTimeout(() => setRipples((r) => r.filter((rp) => rp.id !== id)), 600);
    onClick?.(e);
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      initial="rest"
      whileHover={disabled ? undefined : "hover"}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      animate="rest"
      transition={{ type: "spring", stiffness: 400, damping: 18 }}
      variants={{ rest: { scale: 1, y: 0 }, hover: { scale: 1.04, y: -2 } }}
      className={`group relative overflow-hidden rounded-xl font-medium select-none
        disabled:opacity-50 disabled:cursor-not-allowed
        ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {/* Reflet qui glisse au survol */}
      <motion.span
        aria-hidden
        className="absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
        variants={{ rest: { x: "-150%" }, hover: { x: "150%" } }}
        transition={{ duration: 0.7, ease: "easeInOut" }}
      />
      {/* Ondes de clic */}
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          initial={{ scale: 0, opacity: 0.5 }}
          animate={{ scale: 4, opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute rounded-full bg-white/40 pointer-events-none"
          style={{ left: r.x - 20, top: r.y - 20, width: 40, height: 40 }}
        />
      ))}
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
    </motion.button>
  );
}
