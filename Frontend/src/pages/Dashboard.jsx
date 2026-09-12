import { useMemo, useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { CATS, fmt, fmtS, TT } from "../utils/constants";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_KEY;
import { Card, Empty } from "../components/UI";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid
} from "recharts";

export default function Dashboard() {
  const { exps, budget, spent, rem, pct, todayAmt } = useApp();
  const barC = pct > 85 ? "#ef4444" : pct > 60 ? "#f59e0b" : "#10b981";

  const byCat = useMemo(() =>
    CATS.map(c => ({ ...c, value: exps.filter(e => e.category===c.name).reduce((s,e)=>s+Number(e.amount),0) })).filter(c=>c.value>0)
  ,[exps]);

  const daily = useMemo(()=>{
    const m={};
    exps.forEach(e=>{m[e.date]=(m[e.date]||0)+Number(e.amount);});
    return Object.entries(m).sort().slice(-7).map(([d,a])=>({day:d.slice(5),amt:a}));
  },[exps]);

  const [aiTip,    setAiTip]    = useState("");
  const [tipLoad,  setTipLoad]  = useState(false);

  // Calculate financial health score
  const healthScore = useMemo(() => {
    if (!exps.length) return null;
    let score = 100;
    // Deduct for overspending
    if (spent > budget) score -= 40;
    else score -= Math.floor((spent / budget) * 30);
    // Bonus for diversity (using multiple categories)
    const cats = new Set(exps.map(e => e.category)).size;
    if (cats >= 4) score += 5;
    // Deduct for too much food spending
    const foodAmt = exps.filter(e=>e.category==="Food").reduce((s,e)=>s+Number(e.amount),0);
    if (spent > 0 && foodAmt/spent > 0.6) score -= 10;
    // Deduct for no savings mindset (spending > 80% of budget)
    if (spent/budget > 0.8) score -= 10;
    return Math.max(10, Math.min(100, score));
  }, [exps, spent, budget]);

  const scoreColor = healthScore >= 75 ? "#10b981" : healthScore >= 50 ? "#f59e0b" : "#ef4444";
  const scoreLabel = healthScore >= 75 ? "Excellent" : healthScore >= 50 ? "Fair" : "Needs Work";

  // Generate AI tip on load
  useEffect(() => {
    if (!exps.length || aiTip) return;
    const generate = async () => {
      setTipLoad(true);
      try {
        const topCat = CATS.map(c=>({name:c.name,amt:exps.filter(e=>e.category===c.name).reduce((s,e)=>s+Number(e.amount),0)})).sort((a,b)=>b.amt-a.amt)[0];
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method:"POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + GROQ_API_KEY
          },
          body:JSON.stringify({
            model: "openai/gpt-oss-20b",
            messages:[{role:"user",content:`Student budget data: Budget ₹${budget}, Spent ₹${spent}, ${exps.length} transactions, top category: ${topCat?.name} (₹${topCat?.amt}). Give ONE specific money-saving tip in max 15 words. Be direct and practical. No intro, just the tip.`}],
            max_tokens:40, temperature:0.7
          })
        });
        const data = await res.json();
        const tip = data.choices?.[0]?.message?.content?.trim();
        if (tip) setAiTip(tip);
      } catch {}
      setTipLoad(false);
    };
    generate();
  }, [exps.length]);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div className="stat-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
        {[["💼","MONTHLY BUDGET",fmt(budget),"#a78bfa","rgba(139,92,246,.2)"],["💸","TOTAL SPENT",fmt(spent),"#f87171","rgba(239,68,68,.2)"],["🏦","REMAINING",fmt(Math.abs(rem)),rem>=0?"#34d399":"#f87171",rem>=0?"rgba(16,185,129,.2)":"rgba(239,68,68,.2)"],["📅","TODAY",fmt(todayAmt),"#fbbf24","rgba(245,158,11,.2)"]].map(([ic,lb,val,col,glow],i)=>(
          <div key={i} style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(139,92,246,.12)",borderRadius:14,padding:"20px",position:"relative",overflow:"hidden",animation:`fadeUp .4s ease ${i*.07}s both`}}>
            <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${col},transparent)`}}/>
            <div style={{position:"absolute",top:-20,right:-20,width:80,height:80,borderRadius:"50%",background:glow,filter:"blur(24px)"}}/>
            <div style={{fontSize:24,marginBottom:10}}>{ic}</div>
            <div style={{fontSize:22,fontWeight:900,color:col,fontFamily:"'JetBrains Mono'",letterSpacing:"-1px"}}>{val}</div>
            <div style={{fontSize:9,color:"#4a3f7a",fontWeight:700,letterSpacing:"1.2px",marginTop:5,textTransform:"uppercase"}}>{lb}</div>
          </div>
        ))}
      </div>

      {/* ── AI Financial Health Score ── */}
      {healthScore !== null && (
        <div style={{background:"linear-gradient(135deg,rgba(139,92,246,.1),rgba(16,185,129,.07))",border:"1px solid rgba(139,92,246,.2)",borderRadius:16,padding:"20px 24px",display:"flex",alignItems:"center",gap:20,position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${scoreColor},transparent)`}}/>
          {/* Score Circle */}
          <div style={{flexShrink:0,textAlign:"center"}}>
            <div style={{width:80,height:80,borderRadius:"50%",background:`conic-gradient(${scoreColor} ${healthScore*3.6}deg, rgba(255,255,255,.05) 0deg)`,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",boxShadow:`0 0 20px ${scoreColor}40`}}>
              <div style={{width:62,height:62,borderRadius:"50%",background:"#0f0c1a",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
                <div style={{fontSize:22,fontWeight:900,color:scoreColor,fontFamily:"'JetBrains Mono'",lineHeight:1}}>{healthScore}</div>
                <div style={{fontSize:8,color:scoreColor,fontWeight:700,letterSpacing:"0.5px"}}>/100</div>
              </div>
            </div>
            <div style={{fontSize:10,fontWeight:800,color:scoreColor,marginTop:6,letterSpacing:"0.5px"}}>{scoreLabel}</div>
          </div>
          {/* AI Tip */}
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:6}}>
              <div style={{fontSize:9,fontWeight:800,color:"#6d5f9e",letterSpacing:"1.2px",textTransform:"uppercase"}}>🤖 AI FINANCIAL HEALTH SCORE</div>
            </div>
            <div style={{fontSize:13,fontWeight:700,color:"#e2e8f0",marginBottom:6}}>
              {healthScore>=75?"Your finances look healthy! Keep it up 💪":healthScore>=50?"You're doing okay, but there's room to improve 📈":"Your spending needs attention! Let's fix this 🎯"}
            </div>
            <div style={{fontSize:12,color:"#a78bfa",lineHeight:1.6,fontStyle:"italic"}}>
              {tipLoad?"🤖 AI is generating your tip...":`💡 ${aiTip || "Add more expenses for personalized AI tips!"}`}
            </div>
          </div>
        </div>
      )}

      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:13}}>
          <div><div style={{fontWeight:700,fontSize:14,color:"#e2e8f0"}}>Budget Usage This Month</div><div style={{fontSize:11,color:"#6d5f9e",marginTop:3}}>How much of your monthly limit you've used</div></div>
          <div style={{textAlign:"right"}}><div style={{fontSize:26,fontWeight:900,color:barC,fontFamily:"'JetBrains Mono'"}}>{pct.toFixed(1)}%</div><div style={{fontSize:10,color:"#6d5f9e"}}>of {fmt(budget)}</div></div>
        </div>
        <div style={{height:12,background:"rgba(255,255,255,.06)",borderRadius:99,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${barC}90,${barC})`,borderRadius:99,transition:"width 1s cubic-bezier(.4,0,.2,1)",boxShadow:`0 0 12px ${barC}60`}}/>
        </div>
        {pct>85&&<div style={{marginTop:11,padding:"9px 14px",background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.25)",borderRadius:9,fontSize:12,color:"#f87171",fontWeight:700}}>⚠️ You've used {pct.toFixed(0)}% of your budget!</div>}
      </Card>

      <div className="chart-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Card>
          <div style={{fontWeight:700,fontSize:14,marginBottom:2,color:"#e2e8f0"}}>Spending by Category</div>
          <div style={{fontSize:11,color:"#6d5f9e",marginBottom:14}}>Where is your money going?</div>
          {byCat.length===0?<Empty/>:<>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byCat} dataKey="value" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4}
                  label={({cx,cy,midAngle,innerRadius,outerRadius,percent,name})=>{
                    const RADIAN=Math.PI/180;
                    const r=innerRadius+(outerRadius-innerRadius)*1.45;
                    const x=cx+r*Math.cos(-midAngle*RADIAN);
                    const y=cy+r*Math.sin(-midAngle*RADIAN);
                    return percent>0.06?<text x={x} y={y} fill="#e2e8f0" textAnchor={x>cx?"start":"end"} dominantBaseline="central" fontSize={11} fontWeight={700}>{`${(percent*100).toFixed(0)}%`}</text>:null;
                  }}
                  labelLine={{stroke:"rgba(139,92,246,.4)",strokeWidth:1}}>
                  {byCat.map((c,i)=><Cell key={i} fill={c.color} stroke="rgba(15,12,26,.5)" strokeWidth={2}/>)}
                </Pie>
                <Tooltip
                  formatter={(v,name)=>[fmt(v),"Spent"]}
                  contentStyle={{background:"#1e1b2e",border:"1px solid rgba(139,92,246,.4)",borderRadius:10,fontFamily:"'Inter'",color:"#e2e8f0",padding:"10px 14px",boxShadow:"0 8px 24px rgba(0,0,0,.6)"}}
                  itemStyle={{color:"#a78bfa",fontWeight:700}}
                  labelStyle={{color:"#e2e8f0",fontWeight:800,marginBottom:4}}
                />
              </PieChart>
            </ResponsiveContainer>
            <div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:6}}>{byCat.map(c=><div key={c.name} style={{display:"flex",alignItems:"center",gap:4,fontSize:10,color:"#7c6fba"}}><div style={{width:6,height:6,borderRadius:"50%",background:c.color}}/>{c.name}</div>)}</div>
          </>}
        </Card>
        <Card>
          <div style={{fontWeight:700,fontSize:14,marginBottom:2,color:"#e2e8f0"}}>Daily Spending Trend</div>
          <div style={{fontSize:11,color:"#6d5f9e",marginBottom:14}}>Last 7 days activity</div>
          {daily.length===0?<Empty msg="No activity yet"/>:
            <ResponsiveContainer width="100%" height={210}><AreaChart data={daily}><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={.35}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,.1)"/><XAxis dataKey="day" stroke="#4a3f7a" tick={{fontSize:10,fill:"#7c6fba"}}/><YAxis stroke="#4a3f7a" tick={{fontSize:10,fill:"#7c6fba"}} tickFormatter={fmtS}/><Tooltip formatter={v=>[fmt(v),"Spent"]} contentStyle={TT}/><Area type="monotone" dataKey="amt" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#ag)" dot={{fill:"#8b5cf6",r:4,strokeWidth:0}} activeDot={{r:5,fill:"#c4b5fd"}}/></AreaChart></ResponsiveContainer>}
        </Card>
      </div>

      <Card>
        <div style={{fontWeight:700,fontSize:14,marginBottom:2,color:"#e2e8f0"}}>Category Breakdown</div>
        <div style={{fontSize:11,color:"#6d5f9e",marginBottom:18}}>Detailed spending per category</div>
        {byCat.length===0?<Empty/>:
          <div style={{display:"flex",flexDirection:"column",gap:13}}>
            {[...byCat].sort((a,b)=>b.value-a.value).map((c,i)=>(
              <div key={c.name} style={{animation:`fadeUp .3s ease ${i*.06}s both`}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:16}}>{c.emoji}</span><span style={{fontWeight:700,fontSize:12,color:"#e2e8f0"}}>{c.name}</span><span style={{fontSize:10,color:"#6d5f9e",background:"rgba(139,92,246,.08)",padding:"1px 7px",borderRadius:99,border:"1px solid rgba(139,92,246,.15)"}}>{exps.filter(e=>e.category===c.name).length} txns</span></div>
                  <div><span style={{fontWeight:800,color:c.color,fontFamily:"'JetBrains Mono'",fontSize:13}}>{fmt(c.value)}</span><span style={{color:"#6d5f9e",fontSize:10,marginLeft:7}}>{((c.value/spent)*100).toFixed(1)}%</span></div>
                </div>
                <div style={{height:7,background:"rgba(255,255,255,.06)",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:`${(c.value/spent)*100}%`,background:`linear-gradient(90deg,${c.color}70,${c.color})`,borderRadius:99,transition:"width 1s ease",boxShadow:`0 0 8px ${c.color}50`}}/></div>
              </div>
            ))}
          </div>}
      </Card>
    </div>
  );
}