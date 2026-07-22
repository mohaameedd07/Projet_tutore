import api from "./axios";

// Fonctions d'appel à l'API des datasets.
export const datasetAPI = {
  list: () => api.get("/api/datasets"),
  get: (id) => api.get(`/api/datasets/${id}`),
  preview: (id, page = 1, pageSize = 10) =>
    api.get(`/api/datasets/${id}/preview`, { params: { page, page_size: pageSize } }),
  upload: (file, onProgress) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/api/datasets/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onProgress,
    });
  },
  update: (id, payload) => api.patch(`/api/datasets/${id}`, payload),
  remove: (id) => api.delete(`/api/datasets/${id}`),
};
