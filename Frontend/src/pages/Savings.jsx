import { useApp } from "../context/AppContext";
import { fmt } from "../utils/constants";
import { Card } from "../components/UI";

export default function Savings() {
  const { sav, updateSav } = useApp();
  const savP = Math.min(((sav.saved||0) / (sav.target||1)) * 100, 100);

  return (
    <div className="main-grid" style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:18,alignItems:"start"}}>
      <Card style={{padding:"28px 30px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:"linear-gradient(90deg,#8b5cf6,#10b981)"}}/>
        <div style={{fontWeight:800,fontSize:20,color:"#e2e8f0",marginBottom:4}}>🎯 Savings Goal</div>
        <div style={{fontSize:24,fontWeight:900,marginTop:14,background:"linear-gradient(135deg,#c4b5fd,#6ee7b7)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>{sav.name}</div>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#6d5f9e",marginTop:20,marginBottom:9}}>
          <span>Saved: <strong style={{color:"#10b981",fontFamily:"'JetBrains Mono'"}}>{fmt(sav.saved)}</strong></span>
          <span>Target: <strong style={{color:"#a78bfa",fontFamily:"'JetBrains Mono'"}}>{fmt(sav.target)}</strong></span>
        </div>
        <div style={{height:14,background:"rgba(255,255,255,.06)",borderRadius:99,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${savP}%`,background:"linear-gradient(90deg,#8b5cf6,#10b981)",borderRadius:99,transition:"width 1s ease",boxShadow:"0 0 12px rgba(139,92,246,.5)"}}/>
        </div>
        <div style={{textAlign:"center",marginTop:12,fontSize:34,fontWeight:900,background:"linear-gradient(90deg,#8b5cf6,#10b981)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",fontFamily:"'JetBrains Mono'"}}>{savP.toFixed(1)}%</div>
        <div style={{textAlign:"center",color:"#6d5f9e",fontSize:12,marginTop:4}}>{fmt((sav.target||0)-(sav.saved||0))} more to reach your goal!</div>
        <div style={{marginTop:22,display:"flex",gap:9}}>
          <input id="sv" type="number" placeholder="Add amount..."
            style={{flex:1,padding:"11px 13px",background:"rgba(255,255,255,.06)",border:"1px solid rgba(139,92,246,.2)",borderRadius:10,color:"#e2e8f0",fontSize:14,outline:"none",fontFamily:"'JetBrains Mono'"}}/>
          <button className="act-btn" onClick={()=>{
            const a=Number(document.getElementById("sv").value);
            if(!a||a<=0) return;
            const ns={...sav,saved:Math.min((sav.saved||0)+a,(sav.target||0))};
            updateSav(ns); document.getElementById("sv").value="";
          }} style={{padding:"11px 20px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#8b5cf6,#a78bfa)",color:"#fff",fontWeight:800,cursor:"pointer",fontFamily:"'Inter'",boxShadow:"0 4px 14px rgba(139,92,246,.35)",transition:"all .25s",whiteSpace:"nowrap"}}>+ Add</button>
        </div>
      </Card>

      <Card style={{padding:"22px"}}>
        <div style={{fontWeight:700,fontSize:14,marginBottom:16,color:"#e2e8f0"}}>💡 Smart Savings Tips</div>
        {[["🍔","Skip food delivery once/week",200],["🍱","Use campus canteen daily",150],["📺","Share OTT subscriptions",100],["🚶","Walk short distances",80],["📚","Buy used textbooks",300],["👨‍🍳","Cook meals on weekends",250]].map(([ic,t,s],i)=>(
          <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 11px",borderRadius:9,background:"rgba(255,255,255,.02)",marginBottom:6,border:"1px solid rgba(139,92,246,.08)"}}>
            <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{fontSize:16}}>{ic}</span><span style={{fontSize:12,color:"#7c6fba"}}>{t}</span></div>
            <span style={{color:"#10b981",fontWeight:800,fontSize:11,fontFamily:"'JetBrains Mono'",flexShrink:0,marginLeft:6}}>+{fmt(s)}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}