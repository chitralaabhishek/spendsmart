import { useState } from "react";
import { useApp } from "../context/AppContext";
import { CATS, fmt } from "../utils/constants";
import { Card, Empty } from "../components/UI";
import EditModal from "../components/EditModal";

export default function History() {
  const { exps, delExp, updateExp } = useApp();
  const [filt,    setFilt]    = useState("All");
  const [editExp, setEditExp] = useState(null);

  const filtered = filt === "All" ? exps : exps.filter(e => e.category === filt);

  return (
    <>
      {editExp && <EditModal expense={editExp} onSave={updateExp} onClose={()=>setEditExp(null)}/>}
      <Card style={{padding:"26px 28px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22,flexWrap:"wrap",gap:12}}>
          <div>
            <div style={{fontWeight:800,fontSize:20,color:"#e2e8f0"}}>📋 Transaction History</div>
            <div style={{fontSize:12,color:"#6d5f9e",marginTop:3}}>{filtered.length} transactions · {fmt(filtered.reduce((s,e)=>s+e.amount,0))}</div>
          </div>
          <select value={filt} onChange={e=>setFilt(e.target.value)}
            style={{padding:"9px 14px",background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.2)",borderRadius:9,color:"#a78bfa",fontSize:12,outline:"none",fontFamily:"'Inter'",cursor:"pointer",fontWeight:600}}>
            <option value="All">All Categories</option>
            {CATS.map(c=><option key={c.name} value={c.name}>{c.emoji} {c.name}</option>)}
          </select>
        </div>

        {filtered.length===0 ? <Empty msg="No transactions found"/> : (
          <div style={{display:"flex",flexDirection:"column",gap:3}}>
            {filtered.map((e,i)=>{
              const cat = CATS.find(c=>c.name===e.category);
              const id  = e._id||e.id;
              return (
                <div key={id} className="row" style={{display:"flex",alignItems:"center",gap:12,padding:"11px 14px",borderRadius:11,background:"rgba(255,255,255,.02)",border:"1px solid transparent",transition:"all .2s",animation:`fadeUp .3s ease ${i*.04}s both`}}>
                  <div style={{width:40,height:40,borderRadius:10,background:cat?.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0,border:`1px solid ${cat?.color}30`}}>{cat?.emoji}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:700,fontSize:13,color:"#e2e8f0"}}>{e.category}</div>
                    <div style={{fontSize:11,color:"#6d5f9e",marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{e.date} · <span style={{color:"#7c6fba"}}>{e.mode}</span>{e.note&&<span> · {e.note}</span>}</div>
                  </div>
                  <div style={{fontWeight:800,color:"#f87171",fontFamily:"'JetBrains Mono'",fontSize:14,flexShrink:0}}>-{fmt(e.amount)}</div>
                  <button className="edit-btn" onClick={()=>setEditExp(e)}
                    style={{background:"none",border:"1px solid transparent",cursor:"pointer",fontSize:13,opacity:.3,padding:"4px 7px",borderRadius:7,transition:"all .2s",color:"#e2e8f0"}}>✏️</button>
                  <button className="del-btn" onClick={()=>delExp(id)}
                    style={{background:"none",border:"1px solid transparent",cursor:"pointer",fontSize:13,opacity:.3,padding:"4px 7px",borderRadius:7,transition:"all .2s",color:"#e2e8f0"}}>🗑</button>
                </div>
              );
            })}
          </div>
        )}
        <div style={{marginTop:14,padding:"11px 14px",background:"rgba(139,92,246,.06)",borderRadius:10,border:"1px solid rgba(139,92,246,.12)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:"#7c6fba",fontSize:12,fontWeight:600}}>Total ({filtered.length} items)</span>
          <span style={{fontWeight:800,color:"#f87171",fontFamily:"'JetBrains Mono'",fontSize:15}}>{fmt(filtered.reduce((s,e)=>s+e.amount,0))}</span>
        </div>
      </Card>
    </>
  );
}