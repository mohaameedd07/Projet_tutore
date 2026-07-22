import api from "./axios";

// Appels aux endpoints système et admin.
export const systemAPI = {
  info: () => api.get("/api/system/info"),
};
