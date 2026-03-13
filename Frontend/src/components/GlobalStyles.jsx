export default function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap');
      *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
      html,body,#root{height:100%;width:100%}
      body{font-family:'Inter',sans-serif!important;background:#0f0c1a}
      ::-webkit-scrollbar{width:4px}
      ::-webkit-scrollbar-track{background:#1a1728}
      ::-webkit-scrollbar-thumb{background:#4c1d95;border-radius:4px}
      input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
      input[type=date]::-webkit-calendar-picker-indicator{filter:invert(.5);cursor:pointer}
      @keyframes fadeUp  {from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
      @keyframes fadeIn  {from{opacity:0}to{opacity:1}}
      @keyframes blob    {0%,100%{transform:translate(0,0)scale(1)}33%{transform:translate(20px,-14px)scale(1.03)}66%{transform:translate(-14px,20px)scale(.97)}}
      @keyframes toast   {from{opacity:0;transform:translate(-50%,12px)scale(.92)}to{opacity:1;transform:translate(-50%,0)scale(1)}}
      @keyframes spin    {to{transform:rotate(360deg)}}
      @keyframes pulse   {0%,100%{opacity:1}50%{opacity:.3}}
      @keyframes popUp   {from{opacity:0;transform:scale(.88)translateY(18px)}to{opacity:1;transform:scale(1)translateY(0)}}
      @keyframes ripple  {0%{transform:scale(1);opacity:.5}100%{transform:scale(2.2);opacity:0}}
      @keyframes glow    {0%,100%{box-shadow:0 0 20px rgba(139,92,246,.6),0 0 40px rgba(139,92,246,.2)}50%{box-shadow:0 0 30px rgba(139,92,246,.9),0 0 60px rgba(16,185,129,.3)}}
      @keyframes dot     {0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
      @keyframes shimmer {0%{background-position:-200% 0}100%{background-position:200% 0}}
      .nav-btn:hover{background:rgba(139,92,246,.12)!important;color:#c4b5fd!important}
      .cat-btn:hover{transform:translateY(-1px);filter:brightness(1.1)}
      .act-btn:hover{transform:translateY(-2px);filter:brightness(1.08)}
      .del-btn:hover{opacity:1!important;color:#f87171!important;background:rgba(248,113,113,.12)!important}
      .edit-btn:hover{opacity:1!important;color:#60a5fa!important;background:rgba(96,165,250,.12)!important}
      .row:hover{background:rgba(139,92,246,.06)!important;border-color:rgba(139,92,246,.2)!important}
      .inp:focus{border-color:#8b5cf6!important;box-shadow:0 0 0 3px rgba(139,92,246,.2)!important;outline:none}
      .qs-btn:hover{background:rgba(139,92,246,.2)!important;border-color:rgba(139,92,246,.5)!important;color:#c4b5fd!important}
      .ai-tab:hover{background:rgba(139,92,246,.1)!important}
      .shimmer{background:linear-gradient(90deg,rgba(255,255,255,.03) 25%,rgba(255,255,255,.07) 50%,rgba(255,255,255,.03) 75%);background-size:200% 100%;animation:shimmer 1.6s infinite}
      @media(max-width:768px){
        header .hide-mobile{display:none!important}
        .main-grid{grid-template-columns:1fr!important}
        .chart-grid{grid-template-columns:1fr!important}
        .stat-grid{grid-template-columns:1fr 1fr!important}
        .report-grid{grid-template-columns:1fr!important}
        main{padding:16px 14px 100px!important}
        header>div{padding:0 14px!important}
        nav>div{padding:0 8px!important}
        .floating-ai{bottom:16px!important;right:16px!important}
        .ai-panel{width:calc(100vw - 32px)!important;right:0!important;left:16px!important;bottom:90px!important}
      }
    `}</style>
  );
}