import axios from "axios";

// URL de base de l'API (configurable via variables d'environnement Vite).
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000";

// Le token d'accès est conservé en mémoire (jamais dans localStorage).
let accessToken = null;
let refreshToken = null;
let onAuthFailure = null;

export function setTokens(access, refresh) {
  accessToken = access;
  if (refresh !== undefined) refreshToken = refresh;
}

export function getAccessToken() {
  return accessToken;
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
}

export function setAuthFailureHandler(fn) {
  onAuthFailure = fn;
}

const api = axios.create({ baseURL: API_URL });

// Intercepteur de requête : ajoute le Bearer token.
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Intercepteur de réponse : rafraîchit automatiquement le token sur 401.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry && refreshToken) {
      original._retry = true;
      try {
        const { data } = await axios.post(`${API_URL}/api/auth/refresh`, {
          refresh_token: refreshToken,
        });
        setTokens(data.access_token, data.refresh_token);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch (e) {
        clearTokens();
        if (onAuthFailure) onAuthFailure();
        return Promise.reject(e);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
