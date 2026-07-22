import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authAPI } from "../api/authAPI";
import {
  clearTokens,
  setAuthFailureHandler,
  setTokens,
} from "../api/axios";

// Contexte d'authentification : expose l'utilisateur courant et les actions.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Déconnexion : efface les tokens et l'utilisateur.
  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  // En cas d'échec d'authentification (refresh expiré), on déconnecte.
  useEffect(() => {
    setAuthFailureHandler(() => setUser(null));
  }, []);

  // Connexion : récupère les tokens puis le profil.
  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    setTokens(data.access_token, data.refresh_token);
    const me = await authAPI.me();
    setUser(me.data);
    return me.data;
  }, []);

  // Inscription puis connexion automatique.
  const register = useCallback(
    async (nom, email, password) => {
      await authAPI.register({ nom, email, password });
      return login(email, password);
    },
    [login]
  );

  // Au montage, pas de session persistée (token en mémoire) -> fin du chargement.
  useEffect(() => {
    setLoading(false);
  }, []);

  const value = { user, loading, login, register, logout, isAdmin: user?.role === "admin" };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook d'accès au contexte d'authentification.
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans un AuthProvider");
  return ctx;
}
