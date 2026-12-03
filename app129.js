/* YOMAK v154: quick emoji per chat (the "default emoji" idea) — tap sends it, long-press/right-click changes it. Stored locally per conversation. */
(function(){
if(window.__v154)return;window.__v154=1;
const OPTS=["👍","❤️","😂","😮","😢","🙏","🔥","👏"];
function qeKey(){const r=(typeof curChatRef==="function")&&curChatRef();return r?("ykQE:"+r.k+":"+r.id):null}
function qeGet(){const k=qeKey();try{return k?(localStorage.getItem(k)||"👍"):"👍"}catch(e){return"👍"}}
window.qeSend=async function(){
  if(!(cs()||{}).uid)return authModal("login");
  if(typeof banStop==="function"&&banStop())return;
  try{await dmInsert({kind:"text",body:qeGet()})}catch(e){msg(sbErr(e).slice(0,90))}
};
window.qePick=function(){
  const cur=qeGet();
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>الإيموجي السريع</h3><p class="muted">زرار الإرسال السريع في المحادثة دي بيبعت الإيموجي ده.</p><div style="display:flex;gap:6px;flex-wrap:wrap;font-size:26px">'
   +OPTS.map(o=>'<button type="button" onclick="qeSet(\''+o+'\')" style="border:2px solid '+(o===cur?"#1b7a63":"#ddd")+';border-radius:10px;padding:4px 8px;background:#fff;cursor:pointer">'+o+'</button>').join("")
   +"</div>");
};
window.qeSet=function(o){const k=qeKey();if(!k)return;try{localStorage.setItem(k,o)}catch(e){}closeModal();injectQE();msg("اتغير الإيموجي السريع")};
function injectQE(){
  document.querySelectorAll(".dmcomp:not([data-qe])").forEach(function(c){
    c.dataset.qe=1;
    const b=document.createElement("button");b.type="button";b.className="pact";b.setAttribute("aria-label","إرسال سريع");b.textContent=qeGet();
    let tm=null;
    b.addEventListener("touchstart",function(){tm=setTimeout(function(){tm=null;window.qePick()},550)},{passive:true});
    b.addEventListener("touchend",function(){if(tm){clearTimeout(tm);b._sent=Date.now();window.qeSend()}tm=null});
    b.addEventListener("contextmenu",function(e){e.preventDefault();window.qePick()});
    b.onclick=function(){if(Date.now()-(b._sent||0)<700)return;b._sent=Date.now();window.qeSend()};
    const stick=c.querySelector('button[aria-label="ملصقات"]');
    if(stick)stick.insertAdjacentElement("beforebegin",b);else c.appendChild(b);
  });
  {const q=qeGet();document.querySelectorAll('button[aria-label="إرسال سريع"]').forEach(function(b){if(b.textContent!==q)b.textContent=q})}
}
window.injectQE=injectQE;
new MutationObserver(injectQE).observe(document.documentElement,{childList:true,subtree:true});
})();
