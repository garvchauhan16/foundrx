import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, onUnauthorized } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On load, ask the server who we are. The server is the only source of truth.
  useEffect(() => {
    api.get("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // Any 401 from the API means the session is gone.
  useEffect(() => onUnauthorized(() => setUser(null)), []);

  const login = useCallback(async (email, password) => {
    const d = await api.post("/auth/login", { email, password });
    setUser(d.user);
    return d.user;
  }, []);

  const demoLogin = useCallback(async () => {
    const d = await api.post("/auth/demo-login");
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const d = await api.post("/auth/register", { name, email, password });
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (changes) => {
    const d = await api.put("/auth/profile", changes);
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, login, demoLogin, register, logout, updateProfile }),
    [user, loading, login, demoLogin, register, logout, updateProfile]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
