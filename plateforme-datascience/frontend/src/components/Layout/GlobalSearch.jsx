import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { datasetAPI } from "../../api/datasetAPI";
import { experimentAPI } from "../../api/experimentAPI";
import { modelAPI } from "../../api/modelAPI";
import { notebookAPI } from "../../api/notebookAPI";

const GROUPS = {
  dataset: { icon: "🗂️", label: "Datasets" },
  experiment: { icon: "🧪", label: "Expériences" },
  model: { icon: "🤖", label: "Modèles" },
  notebook: { icon: "📓", label: "Notebooks" },
};

// Recherche globale : interroge toutes les ressources par nom.
export default function GlobalSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ dataset: [], experiment: [], model: [], notebook: [] });
  const inputRef = useRef();
  const boxRef = useRef();

  // Charge (et met en cache) toutes les ressources consultables.
  const loadData = () => {
    Promise.all([datasetAPI.list(), experimentAPI.list(), modelAPI.list(), notebookAPI.list()])
      .then(([ds, ex, md, nb]) => {
        setData({
          dataset: ds.data.map((x) => ({ id: x.id, nom: x.nom, sub: x.type, to: "/datasets" })),
          experiment: ex.data.map((x) => ({ id: x.id, nom: x.nom, sub: x.status, to: `/experiments/${x.id}` })),
          model: md.data.map((x) => ({ id: x.id, nom: x.nom, sub: `v${x.version} · ${x.format}`, to: "/models" })),
          notebook: nb.data.map((x) => ({ id: x.id, nom: x.nom, sub: `${x.contenu?.length || 0} cellules`, to: `/notebooks/${x.id}` })),
        });
      })
      .catch(() => {});
  };

  useEffect(() => { loadData(); }, []);

  // Raccourci clavier ⌘K / Ctrl+K pour focaliser la recherche.
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Fermeture au clic extérieur.
  useEffect(() => {
    const handler = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Filtrage des résultats par nom (insensible à la casse).
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const out = [];
    Object.entries(data).forEach(([kind, items]) => {
      items
        .filter((it) => it.nom?.toLowerCase().includes(term))
        .slice(0, 5)
        .forEach((it) => out.push({ ...it, kind }));
    });
    return out;
  }, [q, data]);

  const go = (r) => { setOpen(false); setQ(""); navigate(r.to); };

  const onSubmit = (e) => {
    e.preventDefault();
    if (results[0]) go(results[0]);
  };

  // Regroupe les résultats par type pour l'affichage.
  const grouped = results.reduce((acc, r) => {
    (acc[r.kind] = acc[r.kind] || []).push(r);
    return acc;
  }, {});

  return (
    <div className="relative flex-1 min-w-0 sm:max-w-md z-[70]" ref={boxRef}>
      <form onSubmit={onSubmit}>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); loadData(); }}
          placeholder="Rechercher..."
          className="w-full bg-black/30 border border-white/10 rounded-lg pl-9 pr-12 py-2 text-sm outline-none focus:border-brand-500"
        />
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-500 border border-white/10 rounded px-1.5 py-0.5 hidden md:block">⌘K</kbd>
      </form>

      <AnimatePresence>
        {open && q.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute mt-2 w-full popover rounded-2xl shadow-card overflow-hidden z-[80] max-h-96 overflow-y-auto"
          >
            {results.length === 0 ? (
              <p className="text-sm text-gray-500 p-4 text-center">Aucun résultat pour « {q} ».</p>
            ) : (
              Object.entries(grouped).map(([kind, items]) => (
                <div key={kind}>
                  <p className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-wider text-gray-500">
                    {GROUPS[kind].label}
                  </p>
                  {items.map((r) => (
                    <button
                      key={`${kind}-${r.id}`}
                      onClick={() => go(r)}
                      className="w-full text-left flex items-center gap-3 px-4 py-2.5 hover:bg-white/5"
                    >
                      <span className="text-base">{GROUPS[kind].icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-gray-200 truncate">{r.nom}</p>
                        <p className="text-[11px] text-gray-500">{r.sub}</p>
                      </div>
                      <span className="text-gray-600 text-xs">↵</span>
                    </button>
                  ))}
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
