import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// Compteur animé : interpole de 0 jusqu'à la valeur cible.
export default function AnimatedNumber({ value, decimals = 0 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(value);

  useEffect(() => {
    const controls = animate(ref.current, value, {
      duration: 1,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(v),
    });
    ref.current = value;
    return () => controls.stop();
  }, [value]);

  return <>{Number(display).toFixed(decimals)}</>;
}
