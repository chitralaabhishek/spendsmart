import axios from "axios";

export const BACKEND = import.meta.env.VITE_BACKEND || "http://localhost:5000/api";
export const AI_KEY  = import.meta.env.VITE_GROQ_KEY || "";

export const api = axios.create({ baseURL: BACKEND });

export const CATS = [
  { name:"Food",          emoji:"🍕", color:"#f97316", bg:"rgba(249,115,22,.15)"  },
  { name:"Transport",     emoji:"🚗", color:"#06b6d4", bg:"rgba(6,182,212,.15)"   },
  { name:"Books",         emoji:"📚", color:"#8b5cf6", bg:"rgba(139,92,246,.15)"  },
  { name:"Entertainment", emoji:"🎮", color:"#ec4899", bg:"rgba(236,72,153,.15)"  },
  { name:"Medical",       emoji:"💊", color:"#10b981", bg:"rgba(16,185,129,.15)"  },
  { name:"Shopping",      emoji:"🛍", color:"#f59e0b", bg:"rgba(245,158,11,.15)"  },
  { name:"Others",        emoji:"📦", color:"#6366f1", bg:"rgba(99,102,241,.15)"  },
];

export const today = () => new Date().toISOString().slice(0,10);
export const fmt   = (n) => "₹" + Number(n||0).toLocaleString("en-IN");
export const fmtS  = (n) => n>=1000 ? "₹"+(n/1000).toFixed(1)+"k" : "₹"+n;
export const TT    = { background:"#1e1b2e", border:"1px solid rgba(139,92,246,.3)", borderRadius:10, fontFamily:"'Inter'", color:"#e2e8f0" };
```

---

## Step 3 — Create `.gitignore`

In your **project root** `student-budget-planner/`, create a file called `.gitignore`:
```
# Environment files - NEVER commit these
Frontend/.env
Backend/.env
node_modules/