import api from "./axios";

// Fonctions d'appel à l'API des notebooks.
export const notebookAPI = {
  list: () => api.get("/api/notebooks"),
  get: (id) => api.get(`/api/notebooks/${id}`),
  create: (payload) => api.post("/api/notebooks", payload),
  update: (id, payload) => api.patch(`/api/notebooks/${id}`, payload),
  remove: (id) => api.delete(`/api/notebooks/${id}`),
  run: (id, datasetId) => api.post(`/api/notebooks/${id}/run`, { dataset_id: datasetId || null }),
};
