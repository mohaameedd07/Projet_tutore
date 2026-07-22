import { useEffect, useRef, useState } from "react";
import { WS_URL, getAccessToken } from "../api/axios";

/**
 * Hook de connexion WebSocket aux logs d'une expérience en temps réel.
 * Retourne les lignes de logs accumulées et le statut courant.
 */
export function useExperimentLogs(experimentId, active) {
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!experimentId || !active) return;
    const token = getAccessToken();
    const url = `${WS_URL}/ws/experiments/${experimentId}/logs?token=${token}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "log") {
        setLogs((prev) => [...prev, msg.line]);
      } else if (msg.type === "status" || msg.type === "done") {
        setStatus(msg.status);
      }
    };

    ws.onerror = () => {};

    return () => {
      ws.close();
    };
  }, [experimentId, active]);

  const resetLogs = () => setLogs([]);
  return { logs, status, resetLogs };
}
