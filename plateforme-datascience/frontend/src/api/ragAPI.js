import api from "./axios";

export const ragAPI = {
  status: () => api.get("/api/rag/status"),
  upload: (file) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/api/rag/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
  },
  query: (query, k = 4) => api.post("/api/rag/query", { query, k }),
  clear: () => api.delete("/api/rag/index"),
};
