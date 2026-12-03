/* YOMAK v152: chat wave 2a, Yomak identity:
   1) 🎨 per-chat color theme (local device only, per conversation)
   2) swipe a message to the right to reply (touch) */
(function(){
if(window.__v152)return;window.__v152=1;
/* ---------- per-chat themes ---------- */
const THEMES=[
 ["افتراضي",""],
 ["نعناعي","linear-gradient(135deg,#1b7a63,#155b50)"],
 ["سماوي","linear-gradient(135deg,#1976d2,#0d47a1)"],
 ["بنفسجي","linear-gradient(135deg,#7b1fa2,#4a148c)"],
 ["وردي","linear-gradient(135deg,#d81b60,#880e4f)"],
 ["برتقالي","linear-gradient(135deg,#ef6c00,#e65100)"],
 ["ليلي","linear-gradient(135deg,#37474f,#102027)"],
 ["ذهبي","linear-gradient(135deg,#b8860b,#8d6e0b)"]];
function thKey(){const r=(typeof curChatRef==="function")&&curChatRef();return r?("ykTh:"+r.k+":"+r.id):null}
function thGet(){const k=thKey();try{return k?(localStorage.getItem(k)||""):""}catch(e){return""}}
function applyTheme(){
  let st=document.getElementById("ykThemeCss");
  if(!st){st=document.createElement("style");st.id="ykThemeCss";document.head.appendChild(st)}
  const v=thGet();
  {const css=v?(".bub.me{background:"+v+"!important}"):"";if(st.textContent!==css)st.textContent=css}
}
window.mcThemeOpen=function(){
  const k=thKey();if(!k)return;
  const cur=thGet();
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>🎨 لون المحادثة</h3><p class="muted">اللون بيظهر لك إنت بس، على الجهاز ده.</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'+
   THEMES.map(function(t,i){return '<button type="button" onclick="mcThemeSet('+i+')" style="border:2px solid '+(cur===t[1]?"#1b7a63":"#ddd")+';border-radius:12px;padding:6px 2px;background:#fff;cursor:pointer"><span style="display:block;height:26px;border-radius:8px;background:'+(t[1]||"linear-gradient(135deg,#1b7a63,#155b50)")+';'+(t[1]?"":"opacity:.35")+'"></span><small>'+t[0]+'</small></button>'}).join("")+
   "</div>");
};
window.mcThemeSet=function(i){
  const k=thKey();if(!k)return;
  const v=THEMES[i]&&THEMES[i][1];
  try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}
  applyTheme();closeModal();msg("🎨 اتغير لون المحادثة");
};
function injectTheme(){
  document.querySelectorAll("#mcTop .mcbar:not([data-th])").forEach(function(bar){bar.dataset.th=1;
    const b=document.createElement("button");b.type="button";b.className="pact";b.setAttribute("aria-label","لون المحادثة");b.textContent="🎨";b.onclick=window.mcThemeOpen;
    bar.appendChild(b)});
  document.querySelectorAll('button[aria-label="بحث في الرسائل"]:not([data-th])').forEach(function(g){
    if(g.closest("#mcTop"))return;
    g.dataset.th=1;
    const b=document.createElement("button");b.type="button";b.className=g.className;b.setAttribute("aria-label","لون المحادثة");b.textContent="🎨";b.onclick=window.mcThemeOpen;
    g.insertAdjacentElement("afterend",b)});
  applyTheme();
}
new MutationObserver(injectTheme).observe(document.documentElement,{childList:true,subtree:true});
/* ---------- swipe right to reply ---------- */
let sw=null;
document.addEventListener("touchstart",function(e){
  const bub=e.target&&e.target.closest&&e.target.closest(".bub[data-mid]");
  if(!bub)return;
  const t=e.touches[0];sw={bub:bub,x:t.clientX,y:t.clientY,dx:0};
},{passive:true});
document.addEventListener("touchmove",function(e){
  if(!sw)return;
  const t=e.touches[0];const dx=t.clientX-sw.x,dy=t.clientY-sw.y;
  if(Math.abs(dy)>40&&Math.abs(dx)<20){sw.bub.style.transform="";sw=null;return}
  if(dx>0){sw.dx=dx;if(dx<90)sw.bub.style.transform="translateX("+(dx*0.6)+"px)"}
},{passive:true});
document.addEventListener("touchend",function(){
  if(!sw)return;
  const mid=sw.bub.dataset.mid;
  sw.bub.style.transform="";
  if(sw.dx>60&&typeof mcReply==="function"){try{mcReply(mid)}catch(e){}}
  sw=null;
},{passive:true});
})();
