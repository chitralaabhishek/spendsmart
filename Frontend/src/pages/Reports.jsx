import { useMemo } from "react";
import { useApp } from "../context/AppContext";
import { CATS, fmt, fmtS, TT } from "../utils/constants";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_KEY;
import { Card, Empty } from "../components/UI";
import WeeklyReport from "../components/WeeklyReport";
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Reports() {
  const { exps, budget, spent } = useApp();

  const byCat = useMemo(() =>
    CATS.map(c => ({ ...c, value: exps.filter(e=>e.category===c.name).reduce((s,e)=>s+Number(e.amount),0) })).filter(c=>c.value>0)
  ,[exps]);

  const daily = useMemo(()=>{
    const m={};
    exps.forEach(e=>{m[e.date]=(m[e.date]||0)+Number(e.amount);});
    return Object.entries(m).sort().slice(-7).map(([d,a])=>({day:d.slice(5),amt:a}));
  },[exps]);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>

      <WeeklyReport exps={exps} budget={budget} spent={spent}/>

      <Card style={{padding:"26px 28px"}}>
        <div style={{fontWeight:800,fontSize:18,marginBottom:3,color:"#e2e8f0"}}>📊 Spending by Category</div>
        <div style={{fontSize:12,color:"#6d5f9e",marginBottom:22}}>Full visual breakdown of your expenses</div>
        {byCat.length===0?<Empty msg="Add expenses to see charts"/>:
          <ResponsiveContainer width="100%" height={250}><BarChart data={byCat} barSize={38}><CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,.1)"/><XAxis dataKey="name" stroke="#4a3f7a" tick={{fontSize:11,fontFamily:"'Inter'",fill:"#7c6fba"}}/><YAxis stroke="#4a3f7a" tick={{fontSize:10,fontFamily:"'JetBrains Mono'",fill:"#7c6fba"}} tickFormatter={fmtS}/><Tooltip formatter={v=>[fmt(v),"Spent"]} contentStyle={TT}/><Bar dataKey="value" radius={[8,8,0,0]}>{byCat.map((c,i)=><Cell key={i} fill={c.color}/>)}</Bar></BarChart></ResponsiveContainer>}
      </Card>

      <div className="report-grid" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14}}>
        {[
          {label:"🏆 TOP CATEGORY", content:()=>{if(!byCat.length) return <Empty/>;const t=[...byCat].sort((a,b)=>b.value-a.value)[0];return<><div style={{fontSize:38,marginTop:6}}>{t.emoji}</div><div style={{fontWeight:700,fontSize:14,marginTop:8,color:"#e2e8f0"}}>{t.name}</div><div style={{color:t.color,fontWeight:900,fontSize:20,fontFamily:"'JetBrains Mono'",marginTop:4}}>{fmt(t.value)}</div></>}},
          {label:"📉 AVG DAILY SPEND", content:()=><><div style={{fontSize:36,marginTop:6}}>📅</div><div style={{fontWeight:900,fontSize:24,color:"#8b5cf6",fontFamily:"'JetBrains Mono'",marginTop:8}}>{fmt(daily.length?Math.round(daily.reduce((s,d)=>s+d.amt,0)/daily.length):0)}</div><div style={{color:"#6d5f9e",fontSize:11,marginTop:4}}>per day average</div></>},
          {label:"💹 SAVINGS RATE", content:()=>{const r=(((budget-spent)/budget)*100).toFixed(1);return<><div style={{fontSize:36,marginTop:6}}>💰</div><div style={{fontWeight:900,fontSize:24,color:r>=0?"#10b981":"#f87171",fontFamily:"'JetBrains Mono'",marginTop:8}}>{r}%</div><div style={{color:"#6d5f9e",fontSize:11,marginTop:4}}>{r>=0?"saved this month":"over budget"}</div></>}}
        ].map((item,i)=>(
          <Card key={i} style={{textAlign:"center",padding:"20px"}}>
            <div style={{fontSize:9,color:"#4a3f7a",fontWeight:700,letterSpacing:"1.2px",marginBottom:10,textTransform:"uppercase"}}>{item.label}</div>
            {item.content()}
          </Card>
        ))}
      </div>

      <Card style={{padding:"26px 28px",overflowX:"auto"}}>
        <div style={{fontWeight:800,fontSize:16,marginBottom:20,color:"#e2e8f0"}}>📋 Full Summary Table</div>
        {byCat.length===0?<Empty msg="Add expenses to see reports"/>:
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
            <thead><tr>{["Category","Transactions","Total Spent","% of Total","Avg/Txn"].map(h=><th key={h} style={{padding:"10px 14px",textAlign:"left",color:"#4a3f7a",fontWeight:700,fontSize:9,letterSpacing:"1.2px",borderBottom:"1px solid rgba(139,92,246,.12)",textTransform:"uppercase"}}>{h}</th>)}</tr></thead>
            <tbody>{[...byCat].sort((a,b)=>b.value-a.value).map((c,i)=>{const cnt=exps.filter(e=>e.category===c.name).length;return(
              <tr key={c.name} style={{animation:`fadeUp .3s ease ${i*.05}s both`}}>
                <td style={{padding:"13px 14px",borderBottom:"1px solid rgba(139,92,246,.06)"}}><div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:30,height:30,borderRadius:8,background:c.bg,display:"flex",alignItems:"center",justifyContent:"center",border:`1px solid ${c.color}25`}}>{c.emoji}</div><span style={{fontWeight:700,color:"#e2e8f0"}}>{c.name}</span></div></td>
                <td style={{padding:"13px 14px",borderBottom:"1px solid rgba(139,92,246,.06)",color:"#7c6fba"}}>{cnt}</td>
                <td style={{padding:"13px 14px",borderBottom:"1px solid rgba(139,92,246,.06)",fontWeight:800,color:c.color,fontFamily:"'JetBrains Mono'"}}>{fmt(c.value)}</td>
                <td style={{padding:"13px 14px",borderBottom:"1px solid rgba(139,92,246,.06)"}}><div style={{display:"flex",alignItems:"center",gap:7}}><div style={{width:60,height:4,background:"rgba(255,255,255,.06)",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:`${(c.value/spent)*100}%`,background:c.color,borderRadius:99}}/></div><span style={{color:"#7c6fba",fontSize:11,fontFamily:"'JetBrains Mono'"}}>{((c.value/spent)*100).toFixed(1)}%</span></div></td>
                <td style={{padding:"13px 14px",borderBottom:"1px solid rgba(139,92,246,.06)",color:"#7c6fba",fontFamily:"'JetBrains Mono'"}}>{fmt(Math.round(c.value/cnt))}</td>
              </tr>
            );})}</tbody>
          </table>}
      </Card>
    </div>
  );
}