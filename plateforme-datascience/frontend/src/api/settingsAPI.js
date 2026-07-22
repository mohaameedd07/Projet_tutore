import api from "./axios";

export const settingsAPI = {
  getApiKeys: () => api.get("/api/settings/api-keys"),
  updateApiKeys: (payload) => api.patch("/api/settings/api-keys", payload),
  gpuInfo: () => api.get("/api/settings/gpu"),
};
