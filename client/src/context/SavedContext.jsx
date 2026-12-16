// Saved (bookmarked) builders and startups. Optimistic: the heart fills instantly and rolls back on error.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { api } from "../lib/api.js";
import { useApp } from "./AppContext.jsx";

const SavedContext = createContext(null);

export function SavedProvider({ children }) {
  const { toast } = useApp();
  const [ids, setIds] = useState({ builder: new Set(), startup: new Set() });

  useEffect(() => {
    api.get("/bookmarks/ids")
      .then((d) => setIds({ builder: new Set(d.builders), startup: new Set(d.startups) }))
      .catch(() => {});
  }, []);

  const isSaved = useCallback((kind, id) => ids[kind].has(id), [ids]);

  const toggle = useCallback(async (kind, id, label) => {
    const was = ids[kind].has(id);
    const flip = (on) => setIds((cur) => {
      const next = new Set(cur[kind]);
      if (on) next.add(id); else next.delete(id);
      return { ...cur, [kind]: next };
    });
    flip(!was);
    try {
      await (was ? api.del(`/bookmarks/${kind}/${id}`) : api.put(`/bookmarks/${kind}/${id}`));
      toast(was ? `Removed ${label ?? "item"} from Saved` : `Saved ${label ?? "item"}`, "info");
    } catch (err) {
      flip(was);
      toast(err.message || "Couldn't update Saved.", "error");
    }
  }, [ids, toast]);

  const value = useMemo(() => ({ isSaved, toggle, count: ids.builder.size + ids.startup.size }), [isSaved, toggle, ids]);
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export const useSaved = () => useContext(SavedContext);

/** Heart toggle for a builder or startup. */
export function SaveButton({ kind, id, label, className = "" }) {
  const saved = useSaved();
  if (!saved) return null;
  const on = saved.isSaved(kind, id);
  return (
    <motion.button type="button" className={`save-btn ${on ? "on" : ""} ${className}`} whileTap={{ scale: 0.8 }}
      aria-pressed={on} aria-label={on ? `Remove ${label ?? ""} from Saved` : `Save ${label ?? ""}`} title={on ? "Saved" : "Save for later"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); saved.toggle(kind, id, label); }}>
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }} style={{ display: "grid" }}>
        <Heart />
      </motion.span>
    </motion.button>
  );
}
