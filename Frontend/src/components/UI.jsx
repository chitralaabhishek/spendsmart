// ── Shared tiny UI components ────────────────────────────────────────────────

export const Lbl = ({ children }) => (
  <div style={{fontSize:10,fontWeight:700,color:"#6d5f9e",letterSpacing:"1.2px",textTransform:"uppercase",marginBottom:7}}>
    {children}
  </div>
);

export const Empty = ({ msg="No data yet" }) => (
  <div style={{textAlign:"center",padding:"40px 0",opacity:.4}}>
    <div style={{fontSize:36}}>📭</div>
    <div style={{marginTop:10,fontSize:13,color:"#a78bfa"}}>{msg}</div>
  </div>
);

export const Card = ({ children, style={} }) => (
  <div style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(139,92,246,.15)",borderRadius:16,padding:"22px 24px",...style}}>
    {children}
  </div>
);

export const Spinner = () => (
  <div style={{width:40,height:40,border:"3px solid rgba(139,92,246,.2)",borderTop:"3px solid #8b5cf6",borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
);