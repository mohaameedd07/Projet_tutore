// Variants Framer Motion réutilisables dans toute l'application.

// Apparition en fondu + glissement vers le haut.
export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

// Conteneur qui anime ses enfants en cascade (effet "slide" séquentiel).
export const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
};

// Transition de page (entrée/sortie) lors d'un changement de route.
export const pageVariants = {
  initial: { opacity: 0, y: 16, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -12, scale: 0.99, transition: { duration: 0.2 } },
};

// Animation de mise à l'échelle au survol/clic (boutons, cartes).
export const tapScale = {
  whileHover: { scale: 1.03 },
  whileTap: { scale: 0.96 },
};
