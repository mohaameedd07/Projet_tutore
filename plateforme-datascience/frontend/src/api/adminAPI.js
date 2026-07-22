import api from "./axios";

// Fonctions d'appel à l'API d'administration.
export const adminAPI = {
  users: () => api.get("/api/admin/users"),
  updateUser: (id, payload) => api.patch(`/api/admin/users/${id}`, payload),
  deleteUser: (id) => api.delete(`/api/admin/users/${id}`),
  stats: () => api.get("/api/admin/stats"),
  quotas: () => api.get("/api/admin/quotas"),
};
