import { createContext, useContext, useEffect, useState } from 'react';
import { seed } from './seed';

// Prototype storage: the browser's localStorage.
// The real desktop app will use a SQLite file on the computer instead.
const KEY = 'scrap-billing-proto-v1';
const Ctx = createContext(null);

function load() {
  try {
    const s = localStorage.getItem(KEY);
    if (s) return JSON.parse(s);
  } catch { /* storage unavailable */ }
  return seed();
}

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore */ }
  }, [db]);

  const api = {
    db,
    upsert(coll, rec) {
      setDb((d) => {
        const list = d[coll];
        const exists = list.some((x) => x.id === rec.id);
        return { ...d, [coll]: exists ? list.map((x) => (x.id === rec.id ? rec : x)) : [...list, rec] };
      });
    },
    remove(coll, id) {
      setDb((d) => ({ ...d, [coll]: d[coll].filter((x) => x.id !== id) }));
    },
    setSettings(settings) { setDb((d) => ({ ...d, settings })); },
    replaceAll(next) { setDb(next); },
    reset() { setDb(seed()); },
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
export const uid = () => Math.random().toString(36).slice(2, 10);
