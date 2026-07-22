import api from "./axios";

// Fonctions d'appel à l'API des expériences et des métriques.
export const experimentAPI = {
  list: () => api.get("/api/experiments"),
  get: (id) => api.get(`/api/experiments/${id}`),
  create: (payload) => api.post("/api/experiments", payload),
  update: (id, payload) => api.patch(`/api/experiments/${id}`, payload),
  run: (id) => api.post(`/api/experiments/${id}/run`),
  stop: (id) => api.post(`/api/experiments/${id}/stop`),
  logs: (id) => api.get(`/api/experiments/${id}/logs`),
  templates: () => api.get("/api/experiments/templates"),
  metrics: (id) => api.get(`/api/metrics/${id}`),
  summary: (id) => api.get(`/api/metrics/${id}/summary`),
  // Export PDF : récupère un blob et déclenche le téléchargement.
  report: async (id, nom) => {
    const res = await api.get(`/api/experiments/${id}/report`, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `rapport_${nom || id}.pdf`;
    link.click();
    window.URL.revokeObjectURL(url);
  },
};
