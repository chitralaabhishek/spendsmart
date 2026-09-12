import { useState } from "react";
import { CATS, fmt } from "../utils/constants";
import { Card } from "./UI";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_KEY;

function WeeklyReport({ exps, budget, spent }) {
  const [report,   setReport]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [lastGen,  setLastGen]  = useState(null);

  // Get this week's expenses
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate()-7);
  const weekExp = exps.filter(e => new Date(e.date) >= weekAgo);
  const weekSpent = weekExp.reduce((s,e)=>s+Number(e.amount),0);
  const prevWeekStart = new Date(); prevWeekStart.setDate(prevWeekStart.getDate()-14);
  const prevWeekExp = exps.filter(e=>{const d=new Date(e.date);return d>=prevWeekStart && d<weekAgo;});
  const prevSpent = prevWeekExp.reduce((s,e)=>s+Number(e.amount),0);
  const weekChange = prevSpent>0 ? (((weekSpent-prevSpent)/prevSpent)*100).toFixed(1) : null;

  const byCat = CATS.map(c=>({
    ...c,
    amount: weekExp.filter(e=>e.category===c.name).reduce((s,e)=>s+Number(e.amount),0)
  })).filter(c=>c.amount>0).sort((a,b)=>b.amount-a.amount);

  const generateReport = async () => {
    if(!exps.length) return;
    setLoading(true); setReport(null);
    try {
      const prompt = `You are a friendly financial coach for a college student in India.

THEIR DATA:
- Monthly Budget: ₹${budget} | Total Spent: ₹${spent} | Remaining: ₹${budget-spent}
- THIS WEEK spent: ₹${weekSpent} across ${weekExp.length} transactions
- LAST WEEK spent: ₹${prevSpent}
- Week-over-week change: ${weekChange ? weekChange+"%" : "first week"}
- Top categories this week: ${byCat.slice(0,3).map(c=>c.name+": ₹"+c.amount).join(", ")}
- All transactions this week: ${weekExp.map(e=>e.date+" | "+e.category+" | ₹"+e.amount+(e.note?" | "+e.note:"")).join(" || ")}

Generate a weekly financial report in this EXACT JSON format (no markdown, no backticks):
{
  "headline": "one punchy sentence summarizing the week (use emojis)",
  "weekScore": <number 1-100>,
  "scoreColor": "<#10b981 or #f59e0b or #f97316 or #ef4444>",
  "scoreLabel": "<Excellent/Good/Fair/Needs Work>",
  "summary": "2-3 sentences with specific numbers about their week. Be conversational and encouraging.",
  "highlights": [
    {"emoji":"","text":"specific positive thing they did this week with real numbers","type":"good"},
    {"emoji":"","text":"something to watch out for with real numbers","type":"warn"},
    {"emoji":"","text":"one specific actionable tip for next week","type":"tip"}
  ],
  "prediction": "one sentence predicting end-of-month spending at this rate with real numbers",
  "challengeForNextWeek": "one fun specific money challenge for next week e.g. cook 3 meals at home"
}`;

      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + GROQ_API_KEY },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 1000, temperature: 0.7
        })
      });
      if (!res.ok) {
        const errorText = await res.text();
        console.error("Groq error:", res.status, errorText);
        throw new Error("Groq API error: " + res.status);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content || "";

      const clean = text.replace(/```json|```/g, "").trim();

      if (!clean) {
        throw new Error("Groq returned an empty response");
      }

      const parsed = JSON.parse(clean);
      setReport(parsed);
      setLastGen(new Date().toLocaleTimeString());
    } catch(e) {
      console.error(e);
      setReport({error: true});
    }
    setLoading(false);
  };

  const tBg = {good:"rgba(16,185,129,.1)",  warn:"rgba(245,158,11,.1)",  tip:"rgba(139,92,246,.1)"};
  const tBd = {good:"rgba(16,185,129,.25)", warn:"rgba(245,158,11,.25)", tip:"rgba(139,92,246,.25)"};
  const tTx = {good:"#10b981",              warn:"#f59e0b",              tip:"#a78bfa"};

  return (
    <Card style={{padding:"26px 28px",position:"relative",overflow:"hidden"}}>
      {/* Top accent line */}
      <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:"linear-gradient(90deg,#8b5cf6,#10b981,#f59e0b)"}}/>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:42,height:42,borderRadius:12,background:"linear-gradient(135deg,#8b5cf6,#10b981)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,boxShadow:"0 4px 14px rgba(139,92,246,.4)"}}>📅</div>
            <div>
              <div style={{fontWeight:800,fontSize:18,color:"#e2e8f0"}}>AI Weekly Report</div>
              <div style={{fontSize:11,color:"#6d5f9e",marginTop:2}}>Powered by Groq AI · Personalised for you</div>
            </div>
          </div>
        </div>
        <div style={{textAlign:"right"}}>
          {lastGen && <div style={{fontSize:10,color:"#4a3f7a",marginBottom:6}}>Last generated: {lastGen}</div>}
          <button onClick={generateReport} disabled={loading||!exps.length}
            style={{padding:"10px 20px",borderRadius:10,border:"none",background:!exps.length?"rgba(255,255,255,.05)":"linear-gradient(135deg,#8b5cf6,#10b981)",color:"#fff",fontWeight:800,fontSize:13,cursor:!exps.length?"not-allowed":"pointer",fontFamily:"'Inter'",opacity:loading?.7:1,boxShadow:!exps.length?"none":"0 4px 16px rgba(139,92,246,.35)",transition:"all .2s",whiteSpace:"nowrap"}}>
            {!exps.length?"⚠️ Add expenses first":loading?"🤖 Generating...":"✨ Generate Weekly Report"}
          </button>
        </div>
      </div>

      {/* This week stats bar */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10,marginBottom:20}}>
        {[
          ["📅","THIS WEEK",fmt(weekSpent),"#a78bfa"],
          ["📊","TRANSACTIONS",weekExp.length+" txns","#60a5fa"],
          ["📈","VS LAST WEEK",weekChange?((weekChange>0?"▲ ":"▼ ")+Math.abs(weekChange)+"%"):"First week",weekChange?(weekChange>0?"#f87171":"#10b981"):"#6d5f9e"],
          ["🏆","TOP CATEGORY",byCat[0]?.name||"None",byCat[0]?.color||"#6d5f9e"],
        ].map(([ic,lb,val,col],i)=>(
          <div key={i} style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(139,92,246,.12)",borderRadius:12,padding:"12px 14px"}}>
            <div style={{fontSize:18,marginBottom:6}}>{ic}</div>
            <div style={{fontSize:14,fontWeight:800,color:col,fontFamily:"'JetBrains Mono'"}}>{val}</div>
            <div style={{fontSize:9,color:"#4a3f7a",fontWeight:700,letterSpacing:"1px",marginTop:3}}>{lb}</div>
          </div>
        ))}
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"16px",background:"rgba(139,92,246,.07)",borderRadius:12,border:"1px solid rgba(139,92,246,.15)"}}>
            <div style={{display:"flex",gap:5}}>{[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:"#8b5cf6",animation:`dot 1.2s ease ${i*.18}s infinite`}}/>)}</div>
            <div style={{fontSize:13,color:"#a78bfa",fontWeight:600}}>AI is analysing your week...</div>
          </div>
          {[1,2,3,4].map(i=><div key={i} className="shimmer" style={{height:52,borderRadius:10}}/>)}
        </div>
      )}

      {/* Report content */}
      {report && !report.error && (
        <div style={{display:"flex",flexDirection:"column",gap:14,animation:"fadeUp .4s ease"}}>

          {/* Headline */}
          <div style={{padding:"14px 18px",background:"linear-gradient(135deg,rgba(139,92,246,.12),rgba(16,185,129,.08))",borderRadius:12,border:"1px solid rgba(139,92,246,.2)"}}>
            <div style={{fontSize:16,fontWeight:800,color:"#e2e8f0",lineHeight:1.5}}>{report.headline}</div>
          </div>

          {/* Score + Summary */}
          <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:14,alignItems:"center"}}>
            <div style={{textAlign:"center",padding:"16px 20px",background:`${report.scoreColor}14`,borderRadius:12,border:`1px solid ${report.scoreColor}30`,minWidth:110}}>
              <div style={{fontSize:9,color:"#6d5f9e",fontWeight:700,letterSpacing:"1.2px",marginBottom:6}}>WEEK SCORE</div>
              <div style={{fontSize:44,fontWeight:900,color:report.scoreColor,fontFamily:"'JetBrains Mono'",lineHeight:1}}>{report.weekScore}</div>
              <div style={{fontSize:11,fontWeight:700,color:report.scoreColor,marginTop:4}}>{report.scoreLabel}</div>
            </div>
            <div style={{padding:"16px",background:"rgba(255,255,255,.03)",borderRadius:12,border:"1px solid rgba(139,92,246,.12)"}}>
              <div style={{fontSize:9,color:"#6d5f9e",fontWeight:700,letterSpacing:"1.2px",marginBottom:8}}>📝 AI SUMMARY</div>
              <div style={{fontSize:13,color:"#c4b5fd",lineHeight:1.7}}>{report.summary}</div>
            </div>
          </div>

          {/* Highlights */}
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <div style={{fontSize:9,color:"#6d5f9e",fontWeight:700,letterSpacing:"1.2px",marginBottom:2}}>💡 WEEKLY HIGHLIGHTS</div>
            {report.highlights?.map((h,i)=>(
              <div key={i} style={{padding:"10px 14px",borderRadius:10,background:tBg[h.type]||tBg.tip,border:`1px solid ${tBd[h.type]||tBd.tip}`,display:"flex",alignItems:"flex-start",gap:10,animation:`fadeUp .25s ease ${i*.08}s both`}}>
                <span style={{fontSize:18,flexShrink:0}}>{h.emoji}</span>
                <span style={{fontSize:12,color:tTx[h.type]||tTx.tip,lineHeight:1.6,fontWeight:500}}>{h.text}</span>
              </div>
            ))}
          </div>

          {/* Prediction */}
          <div style={{padding:"12px 16px",borderRadius:10,background:"rgba(99,102,241,.1)",border:"1px solid rgba(99,102,241,.25)",display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:20}}>🔮</span>
            <div>
              <div style={{fontSize:9,color:"#6366f1",fontWeight:700,letterSpacing:"1.2px",marginBottom:3}}>AI PREDICTION</div>
              <div style={{fontSize:12,color:"#a5b4fc",lineHeight:1.6}}>{report.prediction}</div>
            </div>
          </div>

          {/* Challenge */}
          <div style={{padding:"14px 16px",borderRadius:10,background:"linear-gradient(135deg,rgba(245,158,11,.1),rgba(249,115,22,.07))",border:"1px solid rgba(245,158,11,.25)"}}>
            <div style={{fontSize:9,color:"#f59e0b",fontWeight:700,letterSpacing:"1.2px",marginBottom:6}}>🎯 YOUR CHALLENGE FOR NEXT WEEK</div>
            <div style={{fontSize:13,color:"#fcd34d",fontWeight:600,lineHeight:1.6}}>{report.challengeForNextWeek}</div>
          </div>
        </div>
      )}

      {report?.error && (
        <div style={{padding:"12px",borderRadius:9,background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",fontSize:12,color:"#f87171",textAlign:"center"}}>
          ❌ Failed to generate. Try again!
        </div>
      )}

      {!report && !loading && (
        <div style={{textAlign:"center",padding:"30px 0",opacity:.5}}>
          <div style={{fontSize:40}}>📅</div>
          <div style={{fontSize:13,color:"#a78bfa",marginTop:10,lineHeight:1.7}}>Click "Generate Weekly Report" to get your<br/>personalized AI spending analysis</div>
        </div>
      )}
    </Card>
  );
}

export default WeeklyReport;