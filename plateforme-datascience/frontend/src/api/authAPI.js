import api from "./axios";

// Fonctions d'appel à l'API d'authentification.
export const authAPI = {
  register: (payload) => api.post("/api/auth/register", payload),
  login: (payload) => api.post("/api/auth/login", payload),
  me: () => api.get("/api/auth/me"),
};
