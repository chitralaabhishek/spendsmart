import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { api, today, fmt } from "../utils/constants";

const AppContext = createContext();

// ── Attach token to every request ───────────────────────────────────────────
api.interceptors.request.use(config => {
  const token = localStorage.getItem("ss_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function AppProvider({ children, user }) {
  const [exps,    setExps]    = useState([]);
  const [budget,  setBudgt]   = useState(5000);
  const [sav,     setSav]     = useState({ name:"My Savings Goal", target:3000, saved:0 });
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [toast,   setToast]   = useState(null);
  const [alert,   setAlert]   = useState(null);

  const showT = useCallback((msg, type="success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Load all data for logged-in user
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    (async () => {
      try {
        const [eR, bR, sR] = await Promise.all([
          api.get("/expenses"),
          api.get("/budget"),
          api.get("/savings")
        ]);
        setExps(eR.data);
        setBudgt(bR.data.amount);
        setSav(sR.data);
      } catch {
        setOffline(true);
        showT("⚠️ Cannot connect to backend!", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [user, showT]);

  const spent    = useMemo(() => exps.reduce((s,e) => s + Number(e.amount), 0), [exps]);
  const rem      = budget - spent;
  const pct      = Math.min((spent / budget) * 100, 100);
  const todayAmt = exps.filter(e => e.date === today()).reduce((s,e) => s + e.amount, 0);

  // Budget alert
  useEffect(() => {
    if (!budget || exps.length === 0) return;
    const p = (spent / budget) * 100;
    if (p >= 100 && (!alert || alert.type !== "over")) {
      setAlert({ type:"over", msg:"🚨 You've EXCEEDED your budget! Spent " + fmt(spent) + " of " + fmt(budget) });
    } else if (p >= 80 && p < 100 && (!alert || alert.type !== "warn")) {
      setAlert({ type:"warn", msg:"⚠️ You've used " + p.toFixed(0) + "% of your budget! Only " + fmt(budget - spent) + " left." });
    } else if (p < 80) {
      setAlert(null);
    }
  }, [spent, budget]);

  const addExp = async (form) => {
    try {
      const res = await api.post("/expenses", { ...form, amount: Number(form.amount) });
      setExps(p => [res.data, ...p]);
      showT("✅ Expense saved!");
      return true;
    } catch {
      showT("❌ Failed to save", "error");
      return false;
    }
  };

  const delExp = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      setExps(p => p.filter(e => (e._id || e.id) !== id));
      showT("🗑 Deleted");
    } catch { showT("❌ Failed to delete", "error"); }
  };

  const updateExp = async (id, data) => {
    try {
      const res = await api.put(`/expenses/${id}`, data);
      setExps(p => p.map(e => (e._id || e.id) === id ? res.data : e));
      showT("✅ Expense updated!");
    } catch { showT("❌ Failed to update", "error"); }
  };

  const saveBudget = async (val) => {
    try { await api.put("/budget", { amount: val }); showT("✅ Budget saved!"); } catch {}
    setBudgt(val);
  };

  const updateSav = async (ns) => {
    try { const res = await api.put("/savings", ns); setSav(res.data); }
    catch { setSav(ns); }
    showT("🎉 Savings updated!");
  };

  return (
    <AppContext.Provider value={{
      exps, budget, sav, loading, offline, toast, alert, setAlert,
      spent, rem, pct, todayAmt,
      addExp, delExp, updateExp, saveBudget, updateSav, showT, setBudgt
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);