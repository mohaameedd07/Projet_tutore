import api, { API_URL, getAccessToken } from "./axios";

// Fonctions d'appel à l'API des modèles.
export const modelAPI = {
  list: () => api.get("/api/models"),
  get: (id) => api.get(`/api/models/${id}`),
  update: (id, payload) => api.patch(`/api/models/${id}`, payload),
  remove: (id) => api.delete(`/api/models/${id}`),
  compare: (id, otherId) =>
    api.get(`/api/models/${id}/compare`, { params: { other_id: otherId } }),
  // Téléchargement : on récupère un blob puis on déclenche le téléchargement.
  download: async (id, filename) => {
    const res = await api.get(`/api/models/${id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "model";
    link.click();
    window.URL.revokeObjectURL(url);
  },
};
