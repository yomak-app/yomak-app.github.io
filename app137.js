/* v193: stories polish - stepping past the end of one person's stories moves to the next
   person (and back to the previous one), same order as the stories page; the viewers
   count on your own story opens the list of viewer names. */
(function(){
if(typeof stGroups!=="function"||typeof stDraw!=="function")return;
const stOrder=()=>{const u=stMe();return Object.keys(stGroups()).sort((a,b)=>(a===u?-1:b===u?1:0))};
window.stStep=function(d){
  const l=stGroups()[stUid]||[];let i=stI+d;
  if(i<0){
    const o=stOrder(),k=o.indexOf(stUid);
    if(k>0){stUid=o[k-1];const nl=stGroups()[stUid]||[];stI=Math.max(0,nl.length-1)}
    else stI=0;
  }else if(i>=l.length){
    const o=stOrder(),k=o.indexOf(stUid);
    if(k>=0&&k<o.length-1){stUid=o[k+1];stI=0}
    else stI=l.length; /* stDraw closes the viewer at the very end */
  }else stI=i;
  stDraw();
};
const stDrawPrev=window.stDraw;
window.stDraw=function(){
  stDrawPrev.apply(this,arguments);
  try{
    const u=stMe();if(!u||stUid!==u)return;
    const s=(stGroups()[stUid]||[])[stI];if(!s)return;
    const ft=document.querySelector("#stv .stft span");if(!ft)return;
    const ids=(cl.st.views[s.id]||[]).filter(x=>x!==u);
    if(!ids.length)return;
    ft.style.cursor="pointer";ft.setAttribute("role","button");ft.setAttribute("aria-label","عرض المشاهدين");
    ft.onclick=async()=>{
      try{await loadPeople(ids)}catch(e){}
      openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>👁 المشاهدون</h3>'+
        ids.map(id=>{const p=cl.pp[id]||{};return '<div class="person"><span style="display:inline-block">'+avHtml(p,36)+'</span><span class="pb"><b>'+esc(p.name||"مستخدم")+'</b></span></div>'}).join(""));
      /* the full-screen viewer sits at z-index 10000, above .modal (6): lift the sheet while it is open */
      const m=el("modal");if(m){m.style.zIndex="10001";const cm=window.closeModal;window.closeModal=function(){window.closeModal=cm;m.style.zIndex="";return cm.apply(this,arguments)}}
    };
  }catch(e){}
};
})();
