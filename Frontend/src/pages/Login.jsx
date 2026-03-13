import { useState } from "react";
import { api } from "../utils/constants";

export default function Login({ onLogin }) {
  const [email,   setEmail]   = useState("");
  const [name,    setName]    = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const handleSubmit = async () => {
    if (!email || !email.includes("@")) { setError("Please enter a valid email address"); return; }
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, name });
      localStorage.setItem("ss_token", res.data.token);
      localStorage.setItem("ss_user",  JSON.stringify(res.data.user));
      onLogin(res.data.user);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Try again.");
    }
    setLoading(false);
  };

  return (
    <div style={{minHeight:"100vh",background:"#0f0c1a",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Inter',sans-serif",position:"relative",overflow:"hidden"}}>

      {/* Background glows */}
      <div style={{position:"absolute",top:"-20%",left:"-10%",width:500,height:500,borderRadius:"50%",background:"rgba(139,92,246,.12)",filter:"blur(80px)",pointerEvents:"none"}}/>
      <div style={{position:"absolute",bottom:"-20%",right:"-10%",width:500,height:500,borderRadius:"50%",background:"rgba(16,185,129,.08)",filter:"blur(80px)",pointerEvents:"none"}}/>

      <div style={{width:"100%",maxWidth:420,padding:"0 20px",position:"relative",zIndex:1}}>

        {/* Logo */}
        <div style={{textAlign:"center",marginBottom:36}}>
          <div style={{width:70,height:70,borderRadius:20,background:"linear-gradient(135deg,#8b5cf6,#6366f1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:32,margin:"0 auto 14px",boxShadow:"0 8px 32px rgba(139,92,246,.4)"}}>💰</div>
          <div style={{fontSize:26,fontWeight:900,color:"#e2e8f0",letterSpacing:"-1px"}}>SpendSmart</div>
          <div style={{fontSize:12,color:"#6d5f9e",marginTop:4,letterSpacing:"1.5px",textTransform:"uppercase",fontWeight:700}}>AI-Powered Student Finance</div>
        </div>

        {/* Card */}
        <div style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(139,92,246,.2)",borderRadius:20,padding:"34px 30px",boxShadow:"0 24px 80px rgba(0,0,0,.5)"}}>

          <div style={{marginBottom:26}}>
            <div style={{fontSize:19,fontWeight:800,color:"#e2e8f0",marginBottom:5}}>Welcome 👋</div>
            <div style={{fontSize:13,color:"#6d5f9e"}}>Sign in to your account or create a new one.</div>
          </div>

          {/* Name */}
          <div style={{marginBottom:14}}>
            <div style={{fontSize:10,fontWeight:700,color:"#6d5f9e",letterSpacing:"1.2px",textTransform:"uppercase",marginBottom:7}}>Your Name</div>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={e=>setName(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&handleSubmit()}
              style={{width:"100%",padding:"13px 14px",background:"rgba(139,92,246,.08)",border:"1px solid rgba(139,92,246,.2)",borderRadius:11,color:"#e2e8f0",fontSize:14,fontFamily:"'Inter'",outline:"none",boxSizing:"border-box"}}
            />
          </div>

          {/* Email */}
          <div style={{marginBottom:22}}>
            <div style={{fontSize:10,fontWeight:700,color:"#6d5f9e",letterSpacing:"1.2px",textTransform:"uppercase",marginBottom:7}}>Email Address *</div>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={e=>{ setEmail(e.target.value); setError(""); }}
              onKeyDown={e=>e.key==="Enter"&&handleSubmit()}
              style={{width:"100%",padding:"13px 14px",background:"rgba(139,92,246,.08)",border:`1px solid ${error?"rgba(239,68,68,.5)":"rgba(139,92,246,.2)"}`,borderRadius:11,color:"#e2e8f0",fontSize:14,fontFamily:"'Inter'",outline:"none",boxSizing:"border-box"}}
            />
            {error && <div style={{marginTop:8,fontSize:12,color:"#f87171",fontWeight:600}}>⚠️ {error}</div>}
          </div>

          {/* Button */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{width:"100%",padding:"14px",borderRadius:12,border:"none",background:loading?"rgba(139,92,246,.4)":"linear-gradient(135deg,#8b5cf6,#6366f1)",color:"#fff",fontWeight:800,fontSize:15,cursor:loading?"not-allowed":"pointer",fontFamily:"'Inter'",boxShadow:"0 6px 24px rgba(139,92,246,.4)",display:"flex",alignItems:"center",justifyContent:"center",gap:8,transition:"all .2s"}}>
            {loading
              ? <><span style={{animation:"spin .8s linear infinite",display:"inline-block"}}>⏳</span> Signing in...</>
              : <>🚀 Continue</>}
          </button>
        </div>

        <div style={{textAlign:"center",marginTop:18,fontSize:11,color:"#4a3f7a"}}>
          🔒 Your data is private and secure
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus { border-color: rgba(139,92,246,.6) !important; box-shadow: 0 0 0 3px rgba(139,92,246,.15); }
      `}</style>
    </div>
  );
}