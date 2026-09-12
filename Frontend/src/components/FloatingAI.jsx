import { useState, useEffect, useRef } from "react";
import { CATS, fmt } from "../utils/constants";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_KEY;

function FloatingAI({ exps, budget, sav }) {
  const [open,       setOpen]       = useState(false);
  const [activeTab,  setActiveTab]  = useState("chat");
  const [messages,   setMessages]   = useState([
    { role:"assistant", content:"👋 Hi! I'm your **AI Finance Advisor**, powered by Claude.\n\nI can see all your real spending data. Try asking:\n• *\"Where am I overspending?\"*\n• *\"How can I save ₹1000 this month?\"*\n• *\"Give me a budget plan\"*\n• *\"Analyse my spending habits\"*" }
  ]);
  const [input,      setInput]      = useState("");
  const [chatLoad,   setChatLoad]   = useState(false);
  const [insights,   setInsights]   = useState(null);
  const [insLoad,    setInsLoad]    = useState(false);
  const [budgetAdv,  setBudgetAdv]  = useState(null);
  const [badLoad,    setBadLoad]    = useState(false);
  const [hasNew,     setHasNew]     = useState(false);
  const msgEnd = useRef(null);

  useEffect(() => {
    if (open) { setHasNew(false); setTimeout(()=>msgEnd.current?.scrollIntoView({behavior:"smooth"}),100); }
  }, [open, messages]);
  useEffect(() => { if (!open && messages.length > 1) setHasNew(true); }, [messages]);

  const spent = exps.reduce((s,e)=>s+Number(e.amount),0);
  const byCat = CATS.map(c=>({name:c.name,emoji:c.emoji,amount:exps.filter(e=>e.category===c.name).reduce((s,e)=>s+Number(e.amount),0)})).filter(c=>c.amount>0);

  const CTX = `You are a friendly AI finance advisor for a college student in India. Their REAL data:

BUDGET: ₹${budget} | SPENT: ₹${spent} | REMAINING: ₹${budget-spent}
TRANSACTIONS: ${exps.length} | SAVINGS: ${sav.name} — ₹${sav.saved} saved of ₹${sav.target} target

SPENDING BY CATEGORY:
${byCat.map(c=>`  ${c.emoji} ${c.name}: ₹${c.amount} (${spent>0?((c.amount/spent)*100).toFixed(1):0}%)`).join("\n")}

RECENT 8 TRANSACTIONS:
${exps.slice(0,8).map(e=>`  ${e.date} | ${e.category} | ₹${e.amount} | ${e.mode}${e.note?" | "+e.note:""}`).join("\n")}

Rules: Be specific, use ₹, bullet points, emojis. Max 180 words. Reference their actual numbers.`;

  const callAI = async (messages_arr) => {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + GROQ_API_KEY,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: CTX },
          ...messages_arr
        ],
        max_tokens: 900,
        temperature: 0.7
      })
    });
    if (!res.ok) {
      const err = await res.text();

      console.error("========== GROQ ERROR ==========");
      console.error("Status:", res.status);
      console.error("Response:", err);
      console.error("Model:", "openai/gpt-oss-20b");
      console.error("API key exists:", !!GROQ_API_KEY);
      console.error("================================");

      throw new Error("Groq API error: " + res.status + " - " + err);
    }
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.choices?.[0]?.message?.content || "Sorry, could not respond.";
  };

  const sendMsg = async (txt) => {
    if (!txt.trim() || chatLoad) return;
    const userMsg = { role:"user", content:txt };
    const hist    = [...messages, userMsg];
    setMessages(hist);
    setInput("");
    setChatLoad(true);
    try {
      const apiMsgs = hist.filter((m,i)=>!(i===0&&m.role==="assistant")).map(m=>({role:m.role,content:m.content}));
      const reply = await callAI(apiMsgs);
      setMessages(p=>[...p,{role:"assistant",content:reply}]);
    } catch { setMessages(p=>[...p,{role:"assistant",content:"❌ Connection error. Check backend."}]); }
    finally { setChatLoad(false); }
  };

  const genInsights = async () => {
    if (!exps.length) return;
    setInsLoad(true); setInsights(null);
    try {
      const reply = await callAI([{role:"user",content:`Analyse this student's spending. Return ONLY valid JSON, no markdown:\n{"score":<1-100>,"scoreLabel":"<Excellent/Good/Fair/Needs Work>","scoreColor":"<#10b981 or #f59e0b or #f97316 or #ef4444>","insights":[{"emoji":"","title":"","detail":"1-2 sentences with real numbers","type":"<good|warn|tip>"},{"emoji":"","title":"","detail":"","type":""},{"emoji":"","title":"","detail":"","type":""},{"emoji":"","title":"","detail":"","type":""}],"topAction":"<single most important thing to do now>"}`}]);
      const clean = reply.replace(/```json|```/g,"").trim();
      setInsights(JSON.parse(clean));
    } catch { setInsights({error:true}); }
    finally { setInsLoad(false); }
  };

  const genBudget = async () => {
    setBadLoad(true); setBudgetAdv(null);
    try {
      const reply = await callAI([{role:"user",content:`Create a smart monthly budget plan. Return ONLY valid JSON:\n{"summary":"2 sentences about their spending","categories":[{"name":"Food","emoji":"🍕","current":<number>,"suggested":<number>,"reason":"short reason"},{"name":"Transport","emoji":"🚌","current":<n>,"suggested":<n>,"reason":""},{"name":"Books","emoji":"📚","current":<n>,"suggested":<n>,"reason":""},{"name":"Entertainment","emoji":"🎮","current":<n>,"suggested":<n>,"reason":""},{"name":"Medical","emoji":"💊","current":<n>,"suggested":<n>,"reason":""},{"name":"Shopping","emoji":"🛍️","current":<n>,"suggested":<n>,"reason":""},{"name":"Others","emoji":"💼","current":<n>,"suggested":<n>,"reason":""}],"savingsTarget":<number>,"savingsTip":"specific actionable tip"}`}]);
      const clean = reply.replace(/```json|```/g,"").trim();
      setBudgetAdv(JSON.parse(clean));
    } catch { setBudgetAdv({error:true}); }
    finally { setBadLoad(false); }
  };

  const QUICK = ["Where am I overspending?","How to save ₹500 this month?","Am I on track?","Best category to cut?","Rate my spending habits","Tips to reach my goal faster"];
  const md    = t => t.replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>").replace(/\*(.*?)\*/g,"<em>$1</em>").replace(/\n/g,"<br/>");
  const tBg   = {good:"rgba(16,185,129,.1)",   warn:"rgba(245,158,11,.1)",   tip:"rgba(139,92,246,.1)"  };
  const tBd   = {good:"rgba(16,185,129,.25)",  warn:"rgba(245,158,11,.25)",  tip:"rgba(139,92,246,.25)" };
  const tTx   = {good:"#10b981",               warn:"#f59e0b",               tip:"#a78bfa"              };

  return (
    <>
      {/* Floating button */}
      <div className="floating-ai" style={{position:"fixed",bottom:30,right:30,zIndex:1000}}>
        {!open && <>
          <div style={{position:"absolute",inset:-10,borderRadius:"50%",border:"2px solid rgba(139,92,246,.3)",animation:"ripple 2.2s ease-out infinite"}}/>
          <div style={{position:"absolute",inset:-10,borderRadius:"50%",border:"2px solid rgba(139,92,246,.15)",animation:"ripple 2.2s ease-out .7s infinite"}}/>
        </>}
        <button onClick={()=>setOpen(o=>!o)}
          style={{width:60,height:60,borderRadius:"50%",border:"none",background:"linear-gradient(135deg,#8b5cf6,#10b981)",cursor:"pointer",fontSize:24,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 8px 28px rgba(139,92,246,.65)",transition:"all .3s",animation:open?"none":"glow 3s ease-in-out infinite",position:"relative"}}>
          {open ? <span style={{fontSize:16,fontWeight:800,color:"#fff"}}>✕</span> : "🤖"}
          {hasNew && !open && <div style={{position:"absolute",top:1,right:1,width:14,height:14,borderRadius:"50%",background:"#ef4444",border:"2px solid #0f0c1a",fontSize:8,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:900}}>!</div>}
        </button>
      </div>

      {/* Panel */}
      {open && (
        <div className="ai-panel" style={{position:"fixed",bottom:104,right:30,width:480,height:660,borderRadius:20,background:"#16122a",border:"1px solid rgba(139,92,246,.25)",boxShadow:"0 24px 80px rgba(0,0,0,.85),0 0 0 1px rgba(139,92,246,.1)",zIndex:999,display:"flex",flexDirection:"column",overflow:"hidden",animation:"popUp .3s cubic-bezier(.34,1.56,.64,1)"}}>

          {/* Header */}
          <div style={{padding:"14px 16px 0",background:"linear-gradient(135deg,rgba(139,92,246,.15),rgba(16,185,129,.07))",borderBottom:"1px solid rgba(139,92,246,.15)"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
              <div style={{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#8b5cf6,#10b981)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,boxShadow:"0 4px 12px rgba(139,92,246,.4)"}}>🤖</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:800,fontSize:14,color:"#e2e8f0"}}>AI Finance Advisor</div>
                <div style={{fontSize:10,color:"#10b981",fontWeight:600,display:"flex",alignItems:"center",gap:4}}>
                  <div style={{width:5,height:5,borderRadius:"50%",background:"#10b981",animation:"pulse 2s infinite"}}/>
                  Claude AI · Live data access
                </div>
              </div>
              <button onClick={()=>setOpen(false)} style={{background:"rgba(255,255,255,.07)",border:"none",color:"#7c6fba",cursor:"pointer",width:26,height:26,borderRadius:7,fontSize:11,fontWeight:800}}>✕</button>
            </div>
            {/* Tabs */}
            <div style={{display:"flex",gap:1}}>
              {[["chat","💬 Chat"],["insights","🧠 Insights"],["budget","📊 Budget Plan"]].map(([id,lb])=>(
                <button key={id} className="ai-tab" onClick={()=>setActiveTab(id)}
                  style={{flex:1,padding:"8px 4px",border:"none",cursor:"pointer",fontFamily:"'Inter'",fontWeight:700,fontSize:11,background:"transparent",color:activeTab===id?"#a78bfa":"#4a3f7a",borderBottom:activeTab===id?"2px solid #8b5cf6":"2px solid transparent",transition:"all .2s",borderRadius:"4px 4px 0 0"}}>
                  {lb}
                </button>
              ))}
            </div>
          </div>

          {/* ── CHAT ── */}
          {activeTab==="chat" && (
            <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
              <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:9}}>
                {messages.map((m,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start",animation:"fadeUp .2s ease"}}>
                    {m.role==="assistant" && <div style={{width:24,height:24,borderRadius:7,background:"linear-gradient(135deg,#8b5cf6,#10b981)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,marginRight:6,flexShrink:0,marginTop:2}}>🤖</div>}
                    <div style={{maxWidth:"83%",padding:"9px 12px",borderRadius:m.role==="user"?"13px 13px 3px 13px":"13px 13px 13px 3px",background:m.role==="user"?"linear-gradient(135deg,#8b5cf6,#7c3aed)":"rgba(255,255,255,.06)",border:m.role==="user"?"none":"1px solid rgba(139,92,246,.15)",fontSize:12,lineHeight:1.65,color:"#e2e8f0",fontFamily:"'Inter'"}}
                      dangerouslySetInnerHTML={{__html:md(m.content)}}/>
                    {m.role==="user" && <div style={{width:24,height:24,borderRadius:7,background:"rgba(255,255,255,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,marginLeft:6,flexShrink:0,marginTop:2}}>👤</div>}
                  </div>
                ))}
                {chatLoad && (
                  <div style={{display:"flex",gap:6,alignItems:"center"}}>
                    <div style={{width:24,height:24,borderRadius:7,background:"linear-gradient(135deg,#8b5cf6,#10b981)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11}}>🤖</div>
                    <div style={{padding:"9px 13px",borderRadius:"13px 13px 13px 3px",background:"rgba(255,255,255,.06)",border:"1px solid rgba(139,92,246,.15)",display:"flex",gap:4,alignItems:"center"}}>
                      {[0,1,2].map(i=><div key={i} style={{width:5,height:5,borderRadius:"50%",background:"#8b5cf6",animation:`dot 1.2s ease ${i*.18}s infinite`}}/>)}
                    </div>
                  </div>
                )}
                <div ref={msgEnd}/>
              </div>
              {/* Quick Q */}
              <div style={{padding:"6px 10px",borderTop:"1px solid rgba(139,92,246,.1)"}}>
                <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                  {QUICK.map((q,i)=>(
                    <button key={i} className="qs-btn" onClick={()=>sendMsg(q)} disabled={chatLoad}
                      style={{padding:"3px 9px",borderRadius:20,border:"1px solid rgba(139,92,246,.2)",background:"rgba(139,92,246,.05)",color:"#4a3f7a",fontSize:10,cursor:"pointer",fontFamily:"'Inter'",fontWeight:600,transition:"all .15s",whiteSpace:"nowrap"}}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              {/* Input */}
              <div style={{padding:"10px",borderTop:"1px solid rgba(139,92,246,.12)",display:"flex",gap:7}}>
                <input className="inp" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendMsg(input)}
                  placeholder="Ask about your finances..."
                  style={{flex:1,padding:"9px 12px",background:"rgba(255,255,255,.06)",border:"1px solid rgba(139,92,246,.2)",borderRadius:10,color:"#e2e8f0",fontSize:12,fontFamily:"'Inter'"}}/>
                <button onClick={()=>sendMsg(input)} disabled={chatLoad||!input.trim()}
                  style={{padding:"9px 14px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#8b5cf6,#7c3aed)",color:"#fff",fontWeight:800,fontSize:14,cursor:"pointer",opacity:chatLoad||!input.trim()?0.4:1,transition:"all .2s"}}>→</button>
              </div>
            </div>
          )}

          {/* ── INSIGHTS ── */}
          {activeTab==="insights" && (
            <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:10}}>
              <button onClick={genInsights} disabled={insLoad||!exps.length}
                style={{width:"100%",padding:"12px",borderRadius:10,border:"none",background:!exps.length?"rgba(255,255,255,.05)":"linear-gradient(135deg,#8b5cf6,#10b981)",color:"#fff",fontWeight:800,fontSize:13,cursor:!exps.length?"not-allowed":"pointer",fontFamily:"'Inter'",opacity:insLoad?.7:1,transition:"all .2s",boxShadow:!exps.length?"none":"0 4px 16px rgba(139,92,246,.3)"}}>
                {!exps.length ? "⚠️ Add expenses first" : insLoad ? "🤖 Analysing your data..." : "✨ Generate AI Insights"}
              </button>
              {insLoad && [1,2,3,4].map(i=><div key={i} className="shimmer" style={{height:64,borderRadius:10}}/>)}
              {insights && !insights.error && (
                <div style={{display:"flex",flexDirection:"column",gap:9,animation:"fadeUp .35s ease"}}>
                  {/* Score */}
                  <div style={{textAlign:"center",padding:"16px",background:`${insights.scoreColor}14`,borderRadius:12,border:`1px solid ${insights.scoreColor}30`}}>
                    <div style={{fontSize:9,color:"#6d5f9e",fontWeight:700,letterSpacing:"1.2px",marginBottom:6}}>FINANCIAL HEALTH SCORE</div>
                    <div style={{fontSize:50,fontWeight:900,color:insights.scoreColor,fontFamily:"'JetBrains Mono'",lineHeight:1}}>{insights.score}</div>
                    <div style={{fontSize:13,fontWeight:700,color:insights.scoreColor,marginTop:5}}>{insights.scoreLabel}</div>
                    <div style={{height:5,background:"rgba(255,255,255,.07)",borderRadius:99,overflow:"hidden",marginTop:9}}>
                      <div style={{height:"100%",width:`${insights.score}%`,background:`linear-gradient(90deg,${insights.scoreColor}70,${insights.scoreColor})`,borderRadius:99,transition:"width 1.2s ease"}}/>
                    </div>
                  </div>
                  {insights.insights?.map((ins,i)=>(
                    <div key={i} style={{padding:"10px 12px",borderRadius:10,background:tBg[ins.type]||tBg.tip,border:`1px solid ${tBd[ins.type]||tBd.tip}`,animation:`fadeUp .25s ease ${i*.08}s both`}}>
                      <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:4}}>
                        <span style={{fontSize:16}}>{ins.emoji}</span>
                        <span style={{fontWeight:700,fontSize:12,color:tTx[ins.type]||tTx.tip}}>{ins.title}</span>
                      </div>
                      <div style={{fontSize:11,color:"#94869c",lineHeight:1.55}}>{ins.detail}</div>
                    </div>
                  ))}
                  {insights.topAction && (
                    <div style={{padding:"11px 13px",borderRadius:10,background:"linear-gradient(135deg,rgba(139,92,246,.12),rgba(16,185,129,.08))",border:"1px solid rgba(139,92,246,.25)"}}>
                      <div style={{fontSize:9,color:"#8b5cf6",fontWeight:700,letterSpacing:"1.2px",marginBottom:5}}>⭐ TOP PRIORITY ACTION</div>
                      <div style={{fontSize:12,color:"#c4b5fd",lineHeight:1.55}}>{insights.topAction}</div>
                    </div>
                  )}
                </div>
              )}
              {insights?.error && <div style={{padding:"11px",borderRadius:9,background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",fontSize:12,color:"#f87171",textAlign:"center"}}>❌ Failed. Check API key & try again.</div>}
            </div>
          )}

          {/* ── BUDGET PLAN ── */}
          {activeTab==="budget" && (
            <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:10}}>
              <button onClick={genBudget} disabled={badLoad}
                style={{width:"100%",padding:"12px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#8b5cf6,#ec4899)",color:"#fff",fontWeight:800,fontSize:13,cursor:"pointer",fontFamily:"'Inter'",opacity:badLoad?.7:1,transition:"all .2s",boxShadow:"0 4px 16px rgba(139,92,246,.3)"}}>
                {badLoad ? "🤖 Building your plan..." : "📊 Generate Budget Plan"}
              </button>
              {badLoad && [1,2,3,4,5].map(i=><div key={i} className="shimmer" style={{height:44,borderRadius:9}}/>)}
              {budgetAdv && !budgetAdv.error && (
                <div style={{display:"flex",flexDirection:"column",gap:9,animation:"fadeUp .35s ease"}}>
                  <div style={{padding:"12px",borderRadius:10,background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.22)"}}>
                    <div style={{fontSize:9,color:"#8b5cf6",fontWeight:700,letterSpacing:"1.2px",marginBottom:5}}>🤖 AI ASSESSMENT</div>
                    <div style={{fontSize:12,color:"#c4b5fd",lineHeight:1.6}}>{budgetAdv.summary}</div>
                  </div>
                  <div style={{background:"rgba(255,255,255,.02)",border:"1px solid rgba(139,92,246,.12)",borderRadius:10,overflow:"hidden"}}>
                    <div style={{padding:"7px 10px",borderBottom:"1px solid rgba(139,92,246,.1)",display:"grid",gridTemplateColumns:"1fr 58px 70px",gap:6}}>
                      {["Category","Now","Suggested"].map(h=><div key={h} style={{fontSize:9,color:"#4a3f7a",fontWeight:700,letterSpacing:"1px",textTransform:"uppercase"}}>{h}</div>)}
                    </div>
                    {budgetAdv.categories?.map((c,i)=>{
                      const diff=c.suggested-c.current;
                      const col=diff<0?"#f87171":diff>0?"#34d399":"#6d5f9e";
                      return(
                        <div key={i} style={{padding:"8px 10px",borderBottom:i<budgetAdv.categories.length-1?"1px solid rgba(139,92,246,.07)":"none",display:"grid",gridTemplateColumns:"1fr 58px 70px",gap:6,alignItems:"center"}}>
                          <div>
                            <div style={{fontSize:12,fontWeight:600,color:"#e2e8f0"}}>{c.emoji} {c.name}</div>
                            <div style={{fontSize:10,color:"#4a3f7a",marginTop:1,lineHeight:1.3}}>{c.reason}</div>
                          </div>
                          <div style={{fontSize:11,color:"#7c6fba",fontFamily:"'JetBrains Mono'"}}>{fmt(c.current)}</div>
                          <div style={{fontSize:11,fontWeight:700,color:col,fontFamily:"'JetBrains Mono'"}}>
                            {fmt(c.suggested)}
                            {diff!==0&&<span style={{fontSize:9,display:"block",opacity:.8}}>{diff<0?"▼":"▲"}{fmt(Math.abs(diff))}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{padding:"12px",borderRadius:10,background:"rgba(16,185,129,.08)",border:"1px solid rgba(16,185,129,.2)"}}>
                    <div style={{fontSize:9,color:"#10b981",fontWeight:700,letterSpacing:"1.2px",marginBottom:4}}>💰 SUGGESTED MONTHLY SAVINGS</div>
                    <div style={{fontSize:22,fontWeight:900,color:"#10b981",fontFamily:"'JetBrains Mono'"}}>{fmt(budgetAdv.savingsTarget)}</div>
                    <div style={{fontSize:11,color:"#6ee7b7",marginTop:6,lineHeight:1.5}}>{budgetAdv.savingsTip}</div>
                  </div>
                </div>
              )}
              {budgetAdv?.error && <div style={{padding:"11px",borderRadius:9,background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",fontSize:12,color:"#f87171",textAlign:"center"}}>❌ Failed. Check API key & try again.</div>}
              {!budgetAdv && !badLoad && <div style={{textAlign:"center",padding:"30px 16px",opacity:.4}}><div style={{fontSize:36}}>📊</div><div style={{fontSize:12,marginTop:10,color:"#a78bfa",lineHeight:1.6}}>Get a personalized budget plan based on your actual spending</div></div>}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default FloatingAI;