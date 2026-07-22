import { useEffect, useRef } from "react";

// Terminal de logs scrollable avec auto-scroll.
export default function LiveLogs({ logs }) {
  const endRef = useRef();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="logs-scroll bg-black rounded border border-gray-700 p-3 h-72 overflow-y-auto font-mono text-xs">
      {logs.length === 0 && <p className="text-gray-600">En attente de logs...</p>}
      {logs.map((line, i) => (
        <div
          key={i}
          className={
            line.includes("Échec") || line.toLowerCase().includes("error") || line.includes("Traceback")
              ? "text-red-400"
              : line.includes("succès") || line.startsWith(">>")
              ? "text-green-400"
              : "text-gray-300"
          }
        >
          {line}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
}
