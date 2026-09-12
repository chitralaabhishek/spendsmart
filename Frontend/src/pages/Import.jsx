import { useState, useRef } from "react";
import { useApp } from "../context/AppContext";
import { CATS, fmt, today } from "../utils/constants";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_KEY;
import { Card } from "../components/UI";

// ── Parse CSV text into rows ─────────────────────────────────────────────────
function parseCSV(text) {
  const lines = text.trim().split("\n").filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/"/g, ""));
  return lines.slice(1).map(line => {
    const vals = line.split(",").map(v => v.trim().replace(/"/g, ""));
    const obj = {};
    headers.forEach((h, i) => obj[h] = vals[i] || "");
    return obj;
  });
}

// ── Use AI to extract transactions from any format ──────────────────────────
async function extractWithAI(text, fileType) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + GROQ_API_KEY },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      messages: [{
        role: "user",
        content: `You are a bank statement parser. Extract ALL debit/expense transactions from this ${fileType} bank statement data.

Return ONLY a valid JSON array, no markdown, no explanation:
[
  {
    "date": "YYYY-MM-DD",
    "amount": <number>,
    "description": "<merchant or description>",
    "category": "<Food|Transport|Books|Entertainment|Medical|Shopping|Others>",
    "mode": "UPI"
  }
]

Rules:
- Only include DEBIT transactions (money going OUT)
- Skip credit/salary/refund transactions
- amount must be a positive number
- date must be YYYY-MM-DD format
- Pick category based on description:
  Food: restaurant, food, swiggy, zomato, cafe, canteen, hotel, tea, lunch, dinner
  Transport: uber, ola, auto, bus, metro, fuel, petrol, rapido, train
  Books: book, stationery, amazon books, flipkart books, course, udemy
  Entertainment: movie, netflix, spotify, game, pvr, inox, party
  Medical: pharmacy, hospital, doctor, medicine, apollo, medplus
  Shopping: amazon, flipkart, mall, clothes, myntra, ajio, meesho
  Others: anything else

Bank statement data:
${text.slice(0, 3000)}`
      }],
      max_tokens: 2000,
      temperature: 0.1
    })
  });
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content?.trim();
  const clean = content?.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

export default function Import() {
  const { addExp } = useApp();
  const fileRef = useRef(null);

  const [step,         setStep]         = useState("upload"); // upload | preview | done
  const [transactions, setTransactions] = useState([]);
  const [selected,     setSelected]     = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [loadMsg,      setLoadMsg]      = useState("");
  const [fileName,     setFileName]     = useState("");
  const [imported,     setImported]     = useState(0);
  const [error,        setError]        = useState("");

  const handleFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setError("");
    setLoading(true);
    setLoadMsg("📂 Reading file...");

    try {
      const text = await file.text();
      setLoadMsg("🤖 AI is analysing your transactions...");

      let txns = [];

      if (file.name.endsWith(".csv")) {
        // Try CSV parse first then AI
        const rows = parseCSV(text);
        if (rows.length > 0) {
          setLoadMsg("🤖 AI is categorising transactions...");
          txns = await extractWithAI(JSON.stringify(rows), "CSV");
        }
      } else {
        // Plain text / PDF text
        txns = await extractWithAI(text, "bank statement");
      }

      if (!txns || txns.length === 0) {
        setError("❌ No debit transactions found. Try a different file format.");
        setLoading(false);
        return;
      }

      setTransactions(txns);
      setSelected(txns.map((_, i) => i)); // select all by default
      setStep("preview");
    } catch (err) {
      setError("❌ Could not parse file. Try CSV format from your bank app.");
      console.error(err);
    }
    setLoading(false);
  };

  const toggleSelect = (i) => {
    setSelected(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i]);
  };

  const handleImport = async () => {
    setLoading(true);
    setLoadMsg(`⏳ Importing ${selected.length} transactions...`);
    let count = 0;
    for (const i of selected) {
      const t = transactions[i];
      await addExp({
        amount:   t.amount,
        category: t.category || "Others",
        mode:     t.mode || "UPI",
        note:     t.description || "",
        date:     t.date || today(),
      });
      count++;
      setLoadMsg(`⏳ Importing ${count} of ${selected.length}...`);
    }
    setImported(count);
    setStep("done");
    setLoading(false);
  };

  const reset = () => {
    setStep("upload");
    setTransactions([]);
    setSelected([]);
    setFileName("");
    setImported(0);
    setError("");
  };

  const CATS_COLOR = {
    Food:"#f97316", Transport:"#06b6d4", Books:"#8b5cf6",
    Entertainment:"#ec4899", Medical:"#10b981", Shopping:"#f59e0b", Others:"#6366f1"
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18,maxWidth:900,margin:"0 auto"}}>

      {/* Header */}
      <div style={{background:"linear-gradient(135deg,rgba(139,92,246,.12),rgba(16,185,129,.08))",border:"1px solid rgba(139,92,246,.2)",borderRadius:16,padding:"24px 28px"}}>
        <div style={{fontSize:22,fontWeight:900,color:"#e2e8f0",marginBottom:6}}>📂 Import Bank Statement</div>
        <div style={{fontSize:13,color:"#6d5f9e",lineHeight:1.7}}>
          Upload your bank statement and AI will automatically extract all your transactions and categorise them. Supports CSV files from any Indian bank.
        </div>
        <div style={{display:"flex",gap:10,marginTop:14,flexWrap:"wrap"}}>
          {["SBI","HDFC","Axis","ICICI","Canara","Kotak","BOI"].map(b=>(
            <div key={b} style={{padding:"4px 12px",borderRadius:99,background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.2)",fontSize:11,color:"#a78bfa",fontWeight:700}}>{b}</div>
          ))}
          <div style={{padding:"4px 12px",borderRadius:99,background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.2)",fontSize:11,color:"#10b981",fontWeight:700}}>+ All Banks</div>
        </div>
      </div>

      {/* ── STEP 1: UPLOAD ── */}
      {step === "upload" && (
        <Card style={{padding:"32px"}}>
          <input ref={fileRef} type="file" accept=".csv,.txt" style={{display:"none"}}
            onChange={e=>handleFile(e.target.files[0])}/>

          {!loading ? (
            <div
              onClick={()=>fileRef.current.click()}
              onDragOver={e=>e.preventDefault()}
              onDrop={e=>{e.preventDefault();handleFile(e.dataTransfer.files[0]);}}
              style={{border:"2px dashed rgba(139,92,246,.3)",borderRadius:16,padding:"50px 30px",textAlign:"center",cursor:"pointer",transition:"all .2s",background:"rgba(139,92,246,.03)"}}>
              <div style={{fontSize:48,marginBottom:14}}>📄</div>
              <div style={{fontSize:16,fontWeight:800,color:"#e2e8f0",marginBottom:8}}>Drop your bank statement here</div>
              <div style={{fontSize:13,color:"#6d5f9e",marginBottom:20}}>or click to browse files</div>
              <div style={{display:"inline-block",padding:"11px 28px",borderRadius:11,background:"linear-gradient(135deg,#8b5cf6,#6366f1)",color:"#fff",fontWeight:800,fontSize:14,boxShadow:"0 4px 18px rgba(139,92,246,.4)"}}>
                📂 Choose File
              </div>
              <div style={{marginTop:18,fontSize:11,color:"#4a3f7a"}}>Supported: CSV files · Max 5MB</div>
            </div>
          ) : (
            <div style={{textAlign:"center",padding:"40px"}}>
              <div style={{width:50,height:50,border:"3px solid rgba(139,92,246,.2)",borderTop:"3px solid #8b5cf6",borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto 20px"}}/>
              <div style={{fontSize:15,fontWeight:700,color:"#a78bfa"}}>{loadMsg}</div>
            </div>
          )}

          {error && (
            <div style={{marginTop:16,padding:"13px 16px",background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.25)",borderRadius:10,color:"#f87171",fontSize:13,fontWeight:600}}>
              {error}
            </div>
          )}

          {/* How to get CSV */}
          <div style={{marginTop:24,padding:"16px 18px",background:"rgba(255,255,255,.02)",borderRadius:12,border:"1px solid rgba(139,92,246,.1)"}}>
            <div style={{fontSize:12,fontWeight:800,color:"#a78bfa",marginBottom:10}}>📱 How to get your bank CSV:</div>
            {[
              ["SBI", "YONO app → Statements → Download CSV"],
              ["HDFC", "NetBanking → Accounts → Statement → Download"],
              ["Axis", "Mobile App → Account Statement → Export CSV"],
              ["GPay/PhonePe", "History → Download Statement → CSV"],
            ].map(([bank, step]) => (
              <div key={bank} style={{display:"flex",gap:10,marginBottom:7,fontSize:12}}>
                <span style={{color:"#8b5cf6",fontWeight:700,minWidth:80}}>{bank}</span>
                <span style={{color:"#6d5f9e"}}>{step}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── STEP 2: PREVIEW ── */}
      {step === "preview" && (
        <Card style={{padding:"26px 28px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20,flexWrap:"wrap",gap:12}}>
            <div>
              <div style={{fontSize:18,fontWeight:800,color:"#e2e8f0"}}>🤖 AI Found {transactions.length} Transactions</div>
              <div style={{fontSize:12,color:"#6d5f9e",marginTop:3}}>from {fileName} · {selected.length} selected</div>
            </div>
            <div style={{display:"flex",gap:8}}>
              <button onClick={()=>setSelected(transactions.map((_,i)=>i))}
                style={{padding:"8px 14px",borderRadius:8,border:"1px solid rgba(139,92,246,.3)",background:"rgba(139,92,246,.1)",color:"#a78bfa",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                Select All
              </button>
              <button onClick={()=>setSelected([])}
                style={{padding:"8px 14px",borderRadius:8,border:"1px solid rgba(139,92,246,.15)",background:"transparent",color:"#6d5f9e",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                Deselect All
              </button>
              <button onClick={reset}
                style={{padding:"8px 14px",borderRadius:8,border:"1px solid rgba(239,68,68,.25)",background:"rgba(239,68,68,.08)",color:"#f87171",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                ← Back
              </button>
            </div>
          </div>

          {/* Transaction list */}
          <div style={{display:"flex",flexDirection:"column",gap:6,maxHeight:420,overflowY:"auto",marginBottom:20}}>
            {transactions.map((t, i) => {
              const color = CATS_COLOR[t.category] || "#6366f1";
              const isSelected = selected.includes(i);
              return (
                <div key={i} onClick={()=>toggleSelect(i)}
                  style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:11,border:`1px solid ${isSelected?"rgba(139,92,246,.3)":"rgba(139,92,246,.08)"}`,background:isSelected?"rgba(139,92,246,.06)":"rgba(255,255,255,.02)",cursor:"pointer",transition:"all .15s"}}>
                  <div style={{width:20,height:20,borderRadius:5,border:`2px solid ${isSelected?"#8b5cf6":"rgba(139,92,246,.3)"}`,background:isSelected?"#8b5cf6":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    {isSelected && <span style={{color:"#fff",fontSize:11,fontWeight:900}}>✓</span>}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:700,color:"#e2e8f0",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.description || "Transaction"}</div>
                    <div style={{fontSize:11,color:"#6d5f9e",marginTop:2}}>{t.date} · <span style={{color:color,fontWeight:700}}>{t.category}</span></div>
                  </div>
                  <div style={{fontWeight:800,color:"#f87171",fontFamily:"'JetBrains Mono'",fontSize:14,flexShrink:0}}>-{fmt(t.amount)}</div>
                </div>
              );
            })}
          </div>

          {/* Summary + Import button */}
          <div style={{padding:"14px 16px",background:"rgba(139,92,246,.06)",borderRadius:10,border:"1px solid rgba(139,92,246,.12)",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div>
              <span style={{color:"#7c6fba",fontSize:12}}>{selected.length} transactions selected · Total: </span>
              <span style={{color:"#f87171",fontWeight:800,fontFamily:"'JetBrains Mono'"}}>{fmt(selected.reduce((s,i)=>s+transactions[i].amount,0))}</span>
            </div>
          </div>

          <button onClick={handleImport} disabled={selected.length===0||loading}
            style={{width:"100%",padding:"15px",borderRadius:12,border:"none",background:selected.length===0?"rgba(139,92,246,.3)":"linear-gradient(135deg,#8b5cf6,#6366f1)",color:"#fff",fontWeight:800,fontSize:15,cursor:selected.length===0?"not-allowed":"pointer",fontFamily:"'Inter'",boxShadow:"0 6px 24px rgba(139,92,246,.4)",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {loading
              ? <><span style={{animation:"spin .8s linear infinite",display:"inline-block"}}>⏳</span> {loadMsg}</>
              : <>📥 Import {selected.length} Transactions</>}
          </button>
        </Card>
      )}

      {/* ── STEP 3: DONE ── */}
      {step === "done" && (
        <Card style={{padding:"48px 32px",textAlign:"center"}}>
          <div style={{fontSize:60,marginBottom:16}}>🎉</div>
          <div style={{fontSize:24,fontWeight:900,color:"#10b981",marginBottom:8}}>Successfully Imported!</div>
          <div style={{fontSize:14,color:"#6d5f9e",marginBottom:28}}>
            <strong style={{color:"#a78bfa"}}>{imported} transactions</strong> have been added to your account
          </div>
          <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
            <button onClick={reset}
              style={{padding:"12px 24px",borderRadius:11,border:"1px solid rgba(139,92,246,.3)",background:"rgba(139,92,246,.1)",color:"#a78bfa",fontWeight:800,fontSize:14,cursor:"pointer"}}>
              📂 Import More
            </button>
            <button onClick={()=>window.location.reload()}
              style={{padding:"12px 24px",borderRadius:11,border:"none",background:"linear-gradient(135deg,#8b5cf6,#6366f1)",color:"#fff",fontWeight:800,fontSize:14,cursor:"pointer",boxShadow:"0 4px 16px rgba(139,92,246,.4)"}}>
              📊 View Dashboard
            </button>
          </div>
        </Card>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}