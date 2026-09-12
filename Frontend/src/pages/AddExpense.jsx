import { useState, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";
import { CATS, fmt, today } from "../utils/constants";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_KEY;
import { Card, Lbl } from "../components/UI";

// ── AI Auto Category Detection ───────────────────────────────────────────────
async function detectCategory(note) {
  if (!note || note.trim().length < 3) return null;
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + GROQ_API_KEY
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [{ role: "user", content: `You are a expense category classifier. Given this expense note, return ONLY one word from this exact list: Food, Transport, Books, Entertainment, Medical, Shopping, Others.

Note: "${note}"

Rules:
- Food: anything edible, restaurants, canteen, snacks, chai, lunch, dinner, groceries
- Transport: auto, bus, metro, uber, ola, fuel, petrol, travel
- Books: textbooks, stationery, pen, notebook, course, study material
- Entertainment: movie, game, spotify, netflix, party, outing, fun
- Medical: medicine, doctor, hospital, pharmacy, health
- Shopping: clothes, shoes, amazon, flipkart, mall, purchase
- Others: anything else

Reply with ONLY the category word, nothing else.` }],
        max_tokens: 10,
        temperature: 0.1
      })
    });
    const data = await res.json();
    const cat = data.choices?.[0]?.message?.content?.trim();
    const valid = CATS.find(c => c.name.toLowerCase() === cat?.toLowerCase());
    return valid ? valid.name : null;
  } catch { return null; }
}

// ── AI Voice Expense Entry ────────────────────────────────────────────────────
async function parseVoiceExpense(transcript) {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + GROQ_API_KEY
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [{ role: "user", content: `Extract expense details from this voice input and return ONLY valid JSON, no markdown:
{"amount": <number>, "category": "<Food|Transport|Books|Entertainment|Medical|Shopping|Others>", "note": "<short description>", "mode": "<UPI|Cash|Card>"}

Voice input: "${transcript}"

Rules:
- amount: extract the number (rupees/rs/₹ prefix is fine)
- category: infer from context
- note: brief description of what was spent on
- mode: default to "UPI" if not mentioned

Return ONLY the JSON object.` }],
        max_tokens: 100,
        temperature: 0.1
      })
    });
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim();
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch { return null; }
}

export default function AddExpense() {
  const { addExp, spent, budget, exps, todayAmt } = useApp();
  const [form,        setForm]        = useState({ amount:"", category:"Food", date:today(), note:"", mode:"UPI" });
  const [detecting,   setDetecting]   = useState(false);
  const [detectedCat, setDetectedCat] = useState(null);
  const [listening,   setListening]   = useState(false);
  const [voiceText,   setVoiceText]   = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const recognitionRef = useRef(null);
  const noteTimer      = useRef(null);
  const rem = budget - spent;

  // ── Auto-detect category when note changes ──────────────────────────────
  useEffect(() => {
    if (!form.note.trim()) { setDetectedCat(null); return; }
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(async () => {
      setDetecting(true);
      const cat = await detectCategory(form.note);
      if (cat) {
        setDetectedCat(cat);
        setForm(f => ({ ...f, category: cat }));
      }
      setDetecting(false);
    }, 600);
    return () => clearTimeout(noteTimer.current);
  }, [form.note]);

  // ── Voice recognition setup ─────────────────────────────────────────────
  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setVoiceStatus("❌ Voice not supported in this browser. Try Chrome!"); return; }
    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;

    recognition.onstart  = () => { setListening(true); setVoiceStatus("🎙️ Listening... speak now!"); };
    recognition.onend    = () => { setListening(false); };
    recognition.onerror  = () => { setListening(false); setVoiceStatus("❌ Could not hear. Try again!"); };

    recognition.onresult = async (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join("");
      setVoiceText(transcript);
      if (e.results[e.results.length-1].isFinal) {
        setVoiceStatus("🤖 AI is processing your voice...");
        const parsed = await parseVoiceExpense(transcript);
        if (parsed) {
          setForm(f => ({
            ...f,
            amount:   parsed.amount   || f.amount,
            category: parsed.category || f.category,
            note:     parsed.note     || f.note,
            mode:     parsed.mode     || f.mode,
          }));
          setVoiceStatus("✅ AI filled the form! Review and click Add.");
          setVoiceText("");
        } else {
          setVoiceStatus("❌ Couldn't parse. Try: 'spent 150 on food at canteen'");
        }
      }
    };
    recognition.start();
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const handleAdd = async () => {
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) return;
    const ok = await addExp(form);
    if (ok) {
      setForm({ amount:"", category:"Food", date:today(), note:"", mode:"UPI" });
      setDetectedCat(null);
      setVoiceStatus("");
      setVoiceText("");
    }
  };

  return (
    <div className="main-grid" style={{display:"grid",gridTemplateColumns:"1fr 320px",gap:20,alignItems:"start"}}>

      {/* ── Main Form ── */}
      <Card style={{padding:"32px 34px"}}>
        <div style={{marginBottom:24}}>
          <div style={{fontWeight:900,fontSize:22,color:"#e2e8f0",letterSpacing:"-0.5px"}}>➕ Add New Expense</div>
          <div style={{fontSize:13,color:"#6d5f9e",marginTop:4}}>Every rupee tracked is a step toward financial freedom</div>
        </div>

        {/* ── VOICE INPUT SECTION ── */}
        <div style={{marginBottom:24,padding:"16px 18px",background:"linear-gradient(135deg,rgba(139,92,246,.1),rgba(16,185,129,.07))",border:"1px solid rgba(139,92,246,.25)",borderRadius:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
            <div>
              <div style={{fontWeight:800,fontSize:13,color:"#c4b5fd"}}>🎙️ AI Voice Entry</div>
              <div style={{fontSize:11,color:"#6d5f9e",marginTop:2}}>Say: "spent 150 on lunch at canteen via UPI"</div>
            </div>
            <button onClick={listening ? stopVoice : startVoice}
              style={{padding:"10px 18px",borderRadius:10,border:"none",background:listening?"rgba(239,68,68,.2)":"linear-gradient(135deg,#8b5cf6,#10b981)",color:"#fff",fontWeight:800,fontSize:12,cursor:"pointer",fontFamily:"'Inter'",transition:"all .2s",boxShadow:listening?"0 0 20px rgba(239,68,68,.4)":"0 4px 14px rgba(139,92,246,.4)",animation:listening?"glow 1.5s infinite":"none",display:"flex",alignItems:"center",gap:6}}>
              {listening ? <>⏹ Stop</> : <>🎙️ Speak</>}
            </button>
          </div>
          {voiceText && (
            <div style={{padding:"8px 12px",background:"rgba(139,92,246,.1)",borderRadius:8,fontSize:12,color:"#a78bfa",marginBottom:8,fontStyle:"italic"}}>
              "{voiceText}"
            </div>
          )}
          {voiceStatus && (
            <div style={{fontSize:12,fontWeight:600,color:voiceStatus.startsWith("✅")?"#10b981":voiceStatus.startsWith("❌")?"#f87171":"#a78bfa"}}>
              {voiceStatus}
            </div>
          )}
        </div>

        {/* Amount */}
        <Lbl>Amount (₹) *</Lbl>
        <div style={{position:"relative",marginBottom:22}}>
          <span style={{position:"absolute",left:15,top:"50%",transform:"translateY(-50%)",color:"#8b5cf6",fontWeight:800,fontSize:20,fontFamily:"'JetBrains Mono'"}}>₹</span>
          <input className="inp" type="number" placeholder="0.00" value={form.amount}
            onChange={e=>setForm({...form,amount:e.target.value})}
            style={{width:"100%",padding:"15px 15px 15px 40px",background:"rgba(139,92,246,.07)",border:"1px solid rgba(139,92,246,.25)",borderRadius:12,color:"#e2e8f0",fontSize:24,fontWeight:900,fontFamily:"'JetBrains Mono'",transition:"all .2s"}}/>
        </div>

        {/* Note — BEFORE category so AI can detect */}
        <Lbl>Note (optional)</Lbl>
        <div style={{position:"relative",marginBottom:18}}>
          <input className="inp" placeholder="e.g. Lunch at canteen... (AI will auto-detect category!)" value={form.note}
            onChange={e=>setForm({...form,note:e.target.value})}
            style={{width:"100%",padding:"12px 40px 12px 14px",background:"rgba(139,92,246,.07)",border:"1px solid rgba(139,92,246,.2)",borderRadius:11,color:"#e2e8f0",fontSize:13,fontFamily:"'Inter'"}}/>
          <div style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",fontSize:14}}>
            {detecting ? <span style={{animation:"spin .6s linear infinite",display:"inline-block"}}>⏳</span> : detectedCat ? "✅" : "🤖"}
          </div>
        </div>
        {detectedCat && (
          <div style={{marginBottom:16,padding:"8px 14px",background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.25)",borderRadius:9,fontSize:12,color:"#10b981",fontWeight:700,display:"flex",alignItems:"center",gap:7}}>
            🤖 AI detected: <strong>{CATS.find(c=>c.name===detectedCat)?.emoji} {detectedCat}</strong> — category auto-selected!
          </div>
        )}

        {/* Category */}
        <Lbl>Category *</Lbl>
        <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:22}}>
          {CATS.map(c=>(
            <button key={c.name} className="cat-btn" onClick={()=>{setForm({...form,category:c.name});setDetectedCat(null);}}
              style={{padding:"9px 15px",borderRadius:10,border:`1.5px solid ${form.category===c.name?c.color:"rgba(139,92,246,.15)"}`,background:form.category===c.name?c.bg:"rgba(255,255,255,.03)",color:form.category===c.name?c.color:"#6d5f9e",cursor:"pointer",fontWeight:700,fontSize:12,transition:"all .15s",fontFamily:"'Inter'",display:"flex",alignItems:"center",gap:5}}>
              <span style={{fontSize:14}}>{c.emoji}</span>{c.name}
            </button>
          ))}
        </div>

        {/* Date + Mode */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
          <div>
            <Lbl>Date *</Lbl>
            <input className="inp" type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}
              style={{width:"100%",padding:"12px 13px",background:"rgba(139,92,246,.07)",border:"1px solid rgba(139,92,246,.2)",borderRadius:11,color:"#e2e8f0",fontSize:13,fontFamily:"'Inter'"}}/>
          </div>
          <div>
            <Lbl>Payment Mode</Lbl>
            <div style={{display:"flex",gap:6}}>
              {[["💵","Cash"],["📱","UPI"],["💳","Card"]].map(([ic,m])=>(
                <button key={m} onClick={()=>setForm({...form,mode:m})}
                  style={{flex:1,padding:"12px 4px",border:`1.5px solid ${form.mode===m?"#8b5cf6":"rgba(139,92,246,.15)"}`,borderRadius:10,background:form.mode===m?"rgba(139,92,246,.18)":"rgba(255,255,255,.03)",color:form.mode===m?"#a78bfa":"#6d5f9e",cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"'Inter'",transition:"all .15s",display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                  <span style={{fontSize:16}}>{ic}</span>{m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button className="act-btn" onClick={handleAdd}
          style={{width:"100%",padding:"16px",borderRadius:13,border:"none",background:"linear-gradient(135deg,#8b5cf6,#6366f1)",color:"#fff",fontWeight:800,fontSize:16,cursor:"pointer",fontFamily:"'Inter'",transition:"all .25s",boxShadow:"0 6px 24px rgba(139,92,246,.45)",letterSpacing:"0.3px"}}>
          💸 Add Expense
        </button>
      </Card>

      {/* ── Sidebar ── */}
      <div style={{display:"flex",flexDirection:"column",gap:16}}>
        <Card style={{padding:"22px 24px"}}>
          <div style={{fontWeight:800,fontSize:14,marginBottom:16,color:"#e2e8f0"}}>📊 Quick Stats</div>
          {[["Today's Spend",fmt(todayAmt),"#fbbf24"],["Total Spent",fmt(spent),"#f87171"],["Remaining",fmt(rem),rem>=0?"#34d399":"#f87171"],["Transactions",exps.length,"#a78bfa"]].map(([l,v,c],i)=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:i<3?"1px solid rgba(139,92,246,.08)":"none"}}>
              <span style={{color:"#6d5f9e",fontSize:12,fontWeight:500}}>{l}</span>
              <span style={{color:c,fontWeight:800,fontFamily:"'JetBrains Mono'",fontSize:14}}>{v}</span>
            </div>
          ))}
        </Card>

        {/* AI Features Info Card */}
        <Card style={{padding:"22px 24px",background:"linear-gradient(135deg,rgba(139,92,246,.08),rgba(16,185,129,.05))",border:"1px solid rgba(139,92,246,.2)"}}>
          <div style={{fontWeight:800,fontSize:13,marginBottom:14,color:"#c4b5fd"}}>🤖 AI Powers Here</div>
          {[["🎙️","Voice Entry","Say your expense out loud"],["🎯","Auto Category","AI detects from your note"],["⚡","Instant Fill","Form fills itself!"]].map(([ic,t,d],i)=>(
            <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:12}}>
              <div style={{width:28,height:28,borderRadius:8,background:"rgba(139,92,246,.15)",border:"1px solid rgba(139,92,246,.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0}}>{ic}</div>
              <div><div style={{fontSize:12,fontWeight:700,color:"#a78bfa"}}>{t}</div><div style={{fontSize:11,color:"#6d5f9e",marginTop:2}}>{d}</div></div>
            </div>
          ))}
        </Card>

        <Card style={{padding:"22px 24px"}}>
          <div style={{fontWeight:800,fontSize:14,marginBottom:16,color:"#e2e8f0"}}>💡 Smart Tips</div>
          {[["Log every expense, even small ones","#10b981"],["Set category-wise spending limits","#8b5cf6"],["Review your week every Sunday","#f59e0b"],["Always save before you spend","#ec4899"]].map(([t,c],i)=>(
            <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:10}}>
              <div style={{width:22,height:22,borderRadius:6,background:`${c}20`,border:`1px solid ${c}40`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:900,color:c,flexShrink:0,fontFamily:"'JetBrains Mono'"}}>0{i+1}</div>
              <span style={{fontSize:12,color:"#7c6fba",lineHeight:1.6}}>{t}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}