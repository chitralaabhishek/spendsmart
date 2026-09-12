import { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import GlobalStyles from "./components/GlobalStyles";
import FloatingAI   from "./components/FloatingAI";
import Dashboard    from "./pages/Dashboard";
import AddExpense   from "./pages/AddExpense";
import History      from "./pages/History";
import Savings      from "./pages/Savings";
import Reports      from "./pages/Reports";
import Import       from "./pages/Import";
import Login        from "./pages/Login";
import { fmt, api } from "./utils/constants";

// ── Inner app (has access to context) ────────────────────────────────────────
function Inner({ user, onLogout }) {
  const {
    exps, budget, sav, spent, rem,
    loading, offline, toast, alert, setAlert,
    saveBudget, setBudgt
  } = useApp();

  const [tab,   setTab]   = useState("dashboard");
  const [editB, setEditB] = useState(false);
  const [k,     setK]     = useState(0);
  const [showProfile, setShowProfile] = useState(false);

  const handleTabChange = (t) => { setTab(t); setK(x => x+1); };

  const handleLogout = async () => {
    try { await api.post("/auth/logout"); } catch {}
    localStorage.removeItem("ss_token");
    localStorage.removeItem("ss_user");
    onLogout();
  };

  if (loading) return (
    <div style={{minHeight:"100vh",background:"#0f0c1a",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:18}}>
      <div style={{width:58,height:58,borderRadius:16,background:"linear-gradient(135deg,#8b5cf6,#10b981)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,boxShadow:"0 8px 28px rgba(139,92,246,.5)"}}>💰</div>
      <div style={{fontSize:22,fontWeight:800,color:"#e2e8f0",letterSpacing:"-0.5px"}}>SpendSmart</div>
      <div style={{width:40,height:40,border:"3px solid rgba(139,92,246,.2)",borderTop:"3px solid #8b5cf6",borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
      <div style={{fontSize:13,color:"#6d5f9e"}}>Loading your data...</div>
    </div>
  );

  return (
    <div style={{minHeight:"100vh",background:"#0f0c1a",color:"#e2e8f0",fontFamily:"'Inter',sans-serif",position:"relative"}}>

      {/* Background blobs */}
      <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0,overflow:"hidden"}}>
        <div style={{position:"absolute",top:"-20%",left:"-10%",width:700,height:700,borderRadius:"50%",background:"radial-gradient(circle,rgba(139,92,246,.09),transparent 65%)",animation:"blob 16s ease-in-out infinite"}}/>
        <div style={{position:"absolute",bottom:"-15%",right:"-8%",width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(16,185,129,.07),transparent 65%)",animation:"blob 20s ease-in-out infinite reverse"}}/>
        <div style={{position:"absolute",inset:0,backgroundImage:"linear-gradient(rgba(139,92,246,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,.025) 1px,transparent 1px)",backgroundSize:"50px 50px"}}/>
      </div>

      {offline && (
        <div style={{position:"relative",zIndex:20,background:"rgba(239,68,68,.1)",borderBottom:"1px solid rgba(239,68,68,.2)",padding:"9px 32px",textAlign:"center",fontSize:12,color:"#f87171",fontWeight:600}}>
          ⚠️ Backend offline — run: cd Backend && node server.js
        </div>
      )}

      {alert && (
        <div style={{position:"relative",zIndex:20,background:alert.type==="over"?"rgba(239,68,68,.15)":"rgba(245,158,11,.15)",borderBottom:`1px solid ${alert.type==="over"?"rgba(239,68,68,.3)":"rgba(245,158,11,.3)"}`,padding:"10px 32px",display:"flex",alignItems:"center",justifyContent:"space-between",animation:"fadeUp .3s ease"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:alert.type==="over"?"#ef4444":"#f59e0b",animation:"pulse 1.5s infinite"}}/>
            <span style={{fontSize:13,color:alert.type==="over"?"#f87171":"#fbbf24",fontWeight:700}}>{alert.msg}</span>
          </div>
          <button onClick={()=>setAlert(null)} style={{background:"none",border:"none",color:alert.type==="over"?"#f87171":"#fbbf24",cursor:"pointer",fontSize:16,fontWeight:700,padding:"0 8px"}}>✕</button>
        </div>
      )}

      {/* Header */}
      <header style={{position:"relative",zIndex:10,borderBottom:"1px solid rgba(139,92,246,.12)",background:"rgba(15,12,26,.9)",backdropFilter:"blur(20px)",padding:"0 32px"}}>
        <div style={{maxWidth:1200,margin:"0 auto",height:66,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:11}}>
            <div style={{width:40,height:40,borderRadius:12,background:"linear-gradient(135deg,#8b5cf6,#10b981)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,boxShadow:"0 4px 16px rgba(139,92,246,.4)"}}>💰</div>
            <div>
              <div style={{fontSize:18,fontWeight:900,background:"linear-gradient(135deg,#c4b5fd,#6ee7b7)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",letterSpacing:"-0.5px"}}>SpendSmart</div>
              <div style={{fontSize:9,color:"#4a3f7a",fontWeight:700,letterSpacing:"1.2px"}}>AI-POWERED STUDENT FINANCE</div>
            </div>
          </div>

          <div style={{display:"flex",alignItems:"center",gap:14}}>
            {/* Spent / Remaining */}
            <div className="hide-mobile" style={{display:"flex",gap:20}}>
              <div style={{textAlign:"center"}}><div style={{color:"#f87171",fontWeight:800,fontSize:14,fontFamily:"'JetBrains Mono'"}}>{fmt(spent)}</div><div style={{fontSize:8,color:"#4a3f7a",letterSpacing:"1px",fontWeight:700}}>SPENT</div></div>
              <div style={{width:1,background:"rgba(139,92,246,.15)"}}/>
              <div style={{textAlign:"center"}}><div style={{color:rem>=0?"#10b981":"#f87171",fontWeight:800,fontSize:14,fontFamily:"'JetBrains Mono'"}}>{fmt(Math.abs(rem))}</div><div style={{fontSize:8,color:"#4a3f7a",letterSpacing:"1px",fontWeight:700}}>{rem>=0?"REMAINING":"OVERSPENT"}</div></div>
              <div style={{width:1,background:"rgba(139,92,246,.15)"}}/>
            </div>

            {/* Budget */}
            <div onClick={()=>setEditB(true)} style={{cursor:"pointer",background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.25)",borderRadius:12,padding:"8px 16px",transition:"all .2s"}}>
              {editB
                ? <input autoFocus type="number" value={budget}
                    onChange={e=>setBudgt(Number(e.target.value))}
                    onBlur={()=>{saveBudget(budget);setEditB(false);}}
                    onKeyDown={e=>e.key==="Enter"&&(saveBudget(budget),setEditB(false))}
                    style={{background:"none",border:"none",outline:"none",color:"#a78bfa",fontWeight:800,fontSize:16,width:90,fontFamily:"'JetBrains Mono'"}}/>
                : <><div style={{fontSize:9,color:"#4a3f7a",letterSpacing:"1px",fontWeight:700}}>MONTHLY BUDGET ✏️</div><div style={{color:"#a78bfa",fontWeight:800,fontSize:16,fontFamily:"'JetBrains Mono'"}}>{fmt(budget)}</div></>
              }
            </div>

            {/* User Avatar + Logout */}
            <div style={{position:"relative"}}>
              <div onClick={()=>setShowProfile(p=>!p)} style={{width:38,height:38,borderRadius:11,background:"linear-gradient(135deg,#8b5cf6,#6366f1)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:16,fontWeight:800,color:"#fff",boxShadow:"0 4px 14px rgba(139,92,246,.4)",border:"2px solid rgba(139,92,246,.4)"}}>
                {user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"}
              </div>
              {showProfile && (
                <div style={{position:"absolute",top:46,right:0,background:"#1a1630",border:"1px solid rgba(139,92,246,.25)",borderRadius:14,padding:"16px",minWidth:220,zIndex:100,boxShadow:"0 16px 48px rgba(0,0,0,.6)"}}>
                  <div style={{fontSize:13,fontWeight:800,color:"#e2e8f0",marginBottom:4}}>{user.name || "Student"}</div>
                  <div style={{fontSize:11,color:"#6d5f9e",marginBottom:14,wordBreak:"break-all"}}>{user.email}</div>
                  <div style={{height:1,background:"rgba(139,92,246,.12)",marginBottom:12}}/>
                  <button onClick={handleLogout}
                    style={{width:"100%",padding:"10px",borderRadius:9,border:"1px solid rgba(239,68,68,.25)",background:"rgba(239,68,68,.08)",color:"#f87171",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"'Inter'"}}>
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Nav */}
      <nav style={{position:"relative",zIndex:10,padding:"0 32px",borderBottom:"1px solid rgba(139,92,246,.1)",background:"rgba(15,12,26,.7)",backdropFilter:"blur(12px)"}}>
        <div style={{maxWidth:1200,margin:"0 auto",display:"flex",gap:2,overflowX:"auto"}}>
          {[["dashboard","📊","Dashboard"],["add","➕","Add Expense"],["import","📂","Import"],["history","📋","History"],["savings","🎯","Savings"],["reports","📈","Reports"]].map(([id,ic,lb])=>(
            <button key={id} className="nav-btn" onClick={()=>handleTabChange(id)}
              style={{padding:"13px 18px",border:"none",cursor:"pointer",fontFamily:"'Inter'",fontWeight:700,fontSize:12,whiteSpace:"nowrap",background:"transparent",color:tab===id?"#a78bfa":"#4a3f7a",borderBottom:tab===id?"2px solid #8b5cf6":"2px solid transparent",transition:"all .2s"}}>
              {ic} {lb}
            </button>
          ))}
        </div>
      </nav>

      <main style={{position:"relative",zIndex:5,maxWidth:1200,margin:"0 auto",padding:"26px 32px 100px",animation:"fadeUp .3s ease"}} key={k}>
        {tab === "dashboard" && <Dashboard />}
        {tab === "add"       && <AddExpense />}
        {tab === "history"   && <History />}
        {tab === "savings"   && <Savings />}
        {tab === "reports"   && <Reports />}
        {tab === "import"    && <Import />}
      </main>

      <FloatingAI exps={exps} budget={budget} sav={sav} />

      {toast && (
        <div style={{position:"fixed",bottom:26,left:"50%",transform:"translateX(-50%)",padding:"13px 26px",borderRadius:12,color:"#fff",fontWeight:700,fontSize:13,zIndex:9999,fontFamily:"'Inter'",animation:"toast .3s ease",whiteSpace:"nowrap",boxShadow:"0 8px 32px rgba(0,0,0,.7)",backdropFilter:"blur(12px)",background:toast.type==="error"?"rgba(239,68,68,.95)":toast.type==="warn"?"rgba(245,158,11,.95)":"rgba(16,185,129,.95)"}}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  const stored = localStorage.getItem("ss_user");
  const [user, setUser] = useState(stored ? JSON.parse(stored) : null);

  const handleLogin  = (u) => { setUser(u); };
  const handleLogout = ()  => { setUser(null); };

  if (!user) return (
    <>
      <GlobalStyles />
      <Login onLogin={handleLogin} />
    </>
  );

  return (
    <AppProvider user={user}>
      <GlobalStyles />
      <Inner user={user} onLogout={handleLogout} />
    </AppProvider>
  );
}