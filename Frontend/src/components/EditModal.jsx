import { useState } from "react";
import { CATS } from "../utils/constants";
import { Lbl } from "./UI";

function EditModal({ expense, onSave, onClose }) {
  const [form, setForm] = useState({
    amount:   expense.amount,
    category: expense.category,
    mode:     expense.mode,
    note:     expense.note || "",
    date:     expense.date,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.amount || Number(form.amount) <= 0) return;
    setSaving(true);
    try {
      await onSave(expense._id || expense.id, { ...form, amount: Number(form.amount) });
      onClose();
    } finally { setSaving(false); }
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",backdropFilter:"blur(8px)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",animation:"fadeIn .2s ease"}}
      onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={{width:480,background:"#16122a",border:"1px solid rgba(139,92,246,.3)",borderRadius:20,padding:"28px 30px",boxShadow:"0 24px 80px rgba(0,0,0,.8)",animation:"popUp .25s ease"}}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
          <div>
            <div style={{fontWeight:800,fontSize:18,color:"#e2e8f0"}}>✏️ Edit Expense</div>
            <div style={{fontSize:12,color:"#6d5f9e",marginTop:3}}>Update your transaction details</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.07)",border:"1px solid rgba(255,255,255,.1)",color:"#a78bfa",cursor:"pointer",width:32,height:32,borderRadius:8,fontSize:14,fontWeight:700}}>✕</button>
        </div>

        {/* Amount */}
        <Lbl>Amount (₹) *</Lbl>
        <div style={{position:"relative",marginBottom:16}}>
          <span style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",color:"#6d5f9e",fontWeight:700,fontSize:18}}>₹</span>
          <input className="inp" type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}
            style={{width:"100%",padding:"12px 12px 12px 34px",background:"rgba(255,255,255,.06)",border:"1px solid rgba(139,92,246,.2)",borderRadius:10,color:"#e2e8f0",fontSize:20,fontWeight:800,fontFamily:"'JetBrains Mono'"}}/>
        </div>

        {/* Category */}
        <Lbl>Category</Lbl>
        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:16}}>
          {CATS.map(c=>(
            <button key={c.name} className="cat-btn" onClick={()=>setForm({...form,category:c.name})}
              style={{padding:"6px 12px",borderRadius:8,border:`1px solid ${form.category===c.name?c.color:"rgba(255,255,255,.1)"}`,background:form.category===c.name?c.bg:"rgba(255,255,255,.03)",color:form.category===c.name?c.color:"#6d5f9e",cursor:"pointer",fontWeight:600,fontSize:12,transition:"all .15s",fontFamily:"'Inter'"}}>
              {c.emoji} {c.name}
            </button>
          ))}
        </div>

        {/* Date + Mode */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
          <div>
            <Lbl>Date</Lbl>
            <input className="inp" type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}
              style={{width:"100%",padding:"10px 12px",background:"rgba(255,255,255,.06)",border:"1px solid rgba(139,92,246,.2)",borderRadius:10,color:"#e2e8f0",fontSize:13,fontFamily:"'Inter'"}}/>
          </div>
          <div>
            <Lbl>Payment Mode</Lbl>
            <div style={{display:"flex",gap:5,height:40}}>
              {[["💵","Cash"],["📱","UPI"],["💳","Card"]].map(([ic,m])=>(
                <button key={m} onClick={()=>setForm({...form,mode:m})}
                  style={{flex:1,border:`1px solid ${form.mode===m?"#8b5cf6":"rgba(255,255,255,.1)"}`,borderRadius:8,background:form.mode===m?"rgba(139,92,246,.2)":"rgba(255,255,255,.03)",color:form.mode===m?"#a78bfa":"#6d5f9e",cursor:"pointer",fontSize:10,fontWeight:700,fontFamily:"'Inter'",lineHeight:1.3,transition:"all .15s"}}>
                  {ic}<br/>{m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Note */}
        <Lbl>Note</Lbl>
        <input className="inp" placeholder="Add a note..." value={form.note} onChange={e=>setForm({...form,note:e.target.value})}
          style={{width:"100%",padding:"10px 12px",background:"rgba(255,255,255,.06)",border:"1px solid rgba(139,92,246,.2)",borderRadius:10,color:"#e2e8f0",fontSize:13,fontFamily:"'Inter'",marginBottom:20}}/>

        {/* Buttons */}
        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose}
            style={{flex:1,padding:"12px",borderRadius:10,border:"1px solid rgba(139,92,246,.2)",background:"transparent",color:"#a78bfa",fontWeight:700,cursor:"pointer",fontSize:14,fontFamily:"'Inter'",transition:"all .2s"}}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            style={{flex:2,padding:"12px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#8b5cf6,#6366f1)",color:"#fff",fontWeight:800,cursor:"pointer",fontSize:14,fontFamily:"'Inter'",boxShadow:"0 4px 16px rgba(139,92,246,.4)",opacity:saving?0.7:1,transition:"all .2s"}}>
            {saving ? "Saving..." : "✅ Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditModal;