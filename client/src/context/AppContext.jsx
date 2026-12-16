// Theme, toasts and shared option lists (skills, industries...) in one small provider.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { api } from "../lib/api.js";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Theme
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme || "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  // Only an explicit choice is saved; otherwise the theme follows the system setting.
  const setTheme = useCallback((t) => {
    setThemeState(t);
    try { localStorage.setItem("foundrx-theme", t); } catch { /* private mode */ }
  }, []);
  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);

  // Toasts
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const toast = useCallback((message, type = "success") => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  // Option lists from the API, loaded once
  const [meta, setMeta] = useState(null);
  const loadMeta = useCallback(() => {
    api.get("/meta").then(setMeta).catch(() => {});
  }, []);
  useEffect(loadMeta, [loadMeta]);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, toast, meta, reloadMeta: loadMeta }),
    [theme, toggleTheme, toast, meta, loadMeta]
  );

  const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon = icons[t.type] ?? Info;
            return (
              <motion.div key={t.id} layout className={`toast ${t.type}`}
                initial={{ opacity: 0, x: 40, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}>
                <Icon /> <span>{t.message}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
