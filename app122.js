/* YOMAK v149: Messenger-style calls — minimize any call to a floating pill with
   mic / camera / flip / hang-up so the user keeps talking while using the app, and
   keep the call alive when leaving the app: media-session notification, wake lock,
   and auto camera-off when the app goes to the background (mic keeps running; if the
   OS kills the app the call ends — a web app cannot outlive its process). Additive. */
(function(){
"use strict";
/* ---------- styles ---------- */
const st=document.createElement("style");st.textContent=
"#callMini{position:fixed;top:max(56px,env(safe-area-inset-top));left:10px;z-index:99996;background:#123c3a;color:#fff;border-radius:40px;display:flex;align-items:center;gap:4px;padding:6px 10px;box-shadow:0 4px 16px rgba(0,0,0,.4);direction:rtl;max-width:94vw}"+
"#callMini button{border:0;background:#ffffff22;color:#fff;border-radius:50%;width:44px;height:44px;font-size:19px;cursor:pointer;flex:none}"+
"#callMini button.on{background:#1a7f37}"+
"#callMini button.off{background:#b0352d}"+
"#callMini .nm{font-size:14px;font-weight:700;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"+
"#callMini .tm{font-size:12px;opacity:.85;direction:ltr}"+
"#callMinBtn{position:absolute;top:calc(env(safe-area-inset-top,0px) + 8px);inset-inline-start:10px;z-index:99999;border:0;border-radius:50%;width:46px;height:46px;font-size:20px;background:#ffffff33;color:#fff;cursor:pointer}"+
"body.callmini #callUI{visibility:hidden}"+
"body.callmini #callVidR{position:fixed!important;top:120px!important;left:10px!important;right:auto!important;width:104px!important;height:140px!important;object-fit:cover;border-radius:12px;border:2px solid #fff;z-index:99995}"+
"body.callmini #callVidL{position:fixed!important;top:266px!important;left:10px!important;right:auto!important;width:72px!important;height:96px!important;object-fit:cover;border-radius:10px;z-index:99995}"+
"body.gcallmini #gcallUI{visibility:hidden}";
document.head.appendChild(st);

/* ---------- shared widget ---------- */
let mini=null,mode=null,tick=null,wake=null,camAutoOff=false;
function callObj(){try{return window.call||null}catch(e){return null}}
function gcallOn(){return !!document.getElementById("gcallUI")&&!!document.getElementById("gcallUI").offsetParent}
function ensureMini(){
  if(mini)return mini;
  mini=document.createElement("div");mini.id="callMini";mini.style.display="none";document.body.appendChild(mini);return mini;
}
function fmtT(t0){const s=Math.max(0,Math.floor((Date.now()-t0)/1000)),m=Math.floor(s/60);return (m<10?"0":"")+m+":"+((s%60)<10?"0":"")+(s%60)}
function expand(){
  document.body.classList.remove("callmini","gcallmini");mode=null;
  if(mini)mini.style.display="none";
  const b=document.getElementById("callMinBtn");if(b)b.style.display="";
  const gb=document.getElementById("gcallMinBtn");if(gb)gb.style.display="";
}
function minimize(k){
  mode=k;ensureMini();
  document.body.classList.add(k==="g"?"gcallmini":"callmini");
  drawMini();
}
function camOn(c){if(!c)return false;if(c.lkCam)return true;try{return c.stream&&c.stream.getVideoTracks().some(t=>t.enabled)}catch(e){return false}}
function drawMini(){
  if(!mini||!mode)return;mini.style.display="";
  if(mode==="g"){
    mini.innerHTML='<button data-a="x" aria-label="فتح المكالمة">⤢</button><span class="nm">🎙️ مكالمة جماعية</span><span class="tm" data-t></span>'+
      '<button data-a="m" aria-label="كتم">🎙️</button><button data-a="e" aria-label="إنهاء" class="off">⛔</button>';
  }else{
    const c=callObj(),nm=c?(nameOf(c.peer)||"مكالمة"):"مكالمة",mu=c&&c.muted,cam=camOn(c);
    mini.innerHTML='<button data-a="x" aria-label="فتح المكالمة">⤢</button><span class="nm">'+esc(nm)+'</span><span class="tm" data-t></span>'+
      '<button data-a="m" aria-label="كتم" class="'+(mu?"off":"")+'">'+(mu?"🔇":"🎙️")+'</button>'+
      '<button data-a="c" aria-label="كاميرا" class="'+(cam?"on":"")+'">📹</button>'+
      (cam?'<button data-a="f" aria-label="قلب الكاميرا">🔀</button>':"")+
      '<button data-a="e" aria-label="إنهاء" class="off">⛔</button>';
  }
}
ensureMini();
mini.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;const a=b.dataset.a;
  if(a==="x")return expand();
  if(a==="e"){if(mode==="g"){try{gcallLeave()}catch(x){}}else{try{callEnd()}catch(x){}}return}
  if(a==="m"){if(mode==="g"){try{await gcallMute()}catch(x){}}else{try{callMute()}catch(x){}}return drawMini()}
  if(a==="c"){try{await callCam()}catch(x){}return drawMini()}
  if(a==="f"){try{await callFlip()}catch(x){}return}
});
setInterval(()=>{
  const c=callObj(),g=document.getElementById("gcallUI");
  if(!c&&!g){if(mode|| (mini&&mini.style.display!=="none")){expand();sessOff();wakeRel()}return}
  if(!mode)return;
  if(mode==="g"&&!g){expand();sessOff();wakeRel();return}
  if(mode!=="g"&&!c){expand();sessOff();wakeRel();return}
  const t=mini.querySelector("[data-t]"),t0=mode==="g"?window.__gcallT0:(c&&(c.on||c.born));
  if(t&&t0)t.textContent=fmtT(t0);
  const mb=mini.querySelector('[data-a="m"]');
  if(mb&&mode!=="g"&&c){const mu=!!c.muted;if((mb.textContent==="🔇")!==mu){drawMini()}}
},700);

/* ---------- inject minimize buttons ---------- */
function minBtn(id,k){const b=document.createElement("button");b.id=id;b.type="button";b.setAttribute("aria-label","تصغير المكالمة");b.textContent="🗕";b.onclick=()=>minimize(k);return b}
new MutationObserver(()=>{
  const cu=document.getElementById("callUI");
  if(cu&&!document.getElementById("callMinBtn"))cu.appendChild(minBtn("callMinBtn","d"));
  const gu=document.getElementById("gcallUI");
  if(gu&&!document.getElementById("gcallMinBtn")){const b=minBtn("gcallMinBtn","g");b.id="gcallMinBtn";gu.appendChild(b)}
  if(cu&&!sessOn_())sessOn();
  if(!cu&&!gcallOn()&&sessOn_())sessOff();
}).observe(document.documentElement,{childList:true,subtree:true});
/* tapping the small floating video re-opens the call screen */
document.addEventListener("click",e=>{if(document.body.classList.contains("callmini")&&e.target&&(e.target.id==="callVidR"||e.target.id==="callVidL"))expand()},true);

/* ---------- media session (ongoing-call notification on Android) ---------- */
let sess_=false;
function sessOn_(){return sess_}
function sessOn(){
  if(sess_||!("mediaSession" in navigator))return;sess_=true;
  try{
    navigator.mediaSession.metadata=new MediaMetadata({title:"مكالمة يومك جارية",artist:"يومك",album:"Yomak"});
    navigator.mediaSession.playbackState="playing";
    ["play","pause","previoustrack","nexttrack","seekbackward","seekforward"].forEach(h=>{try{navigator.mediaSession.setActionHandler(h,()=>{})}catch(e){}});
  }catch(e){}
}
function sessOff(){if(!sess_)return;sess_=false;try{navigator.mediaSession.playbackState="none";navigator.mediaSession.metadata=null}catch(e){}}

/* ---------- wake lock while the camera is on ---------- */
async function wakeReq(){try{if("wakeLock" in navigator&&!wake)wake=await navigator.wakeLock.request("screen")}catch(e){}}
function wakeRel(){try{wake&&wake.release()}catch(e){}wake=null}
setInterval(()=>{const c=callObj();if(c&&camOn(c)&&!document.hidden)wakeReq();else if(!c||!camOn(c))wakeRel()},4000);

/* ---------- leaving the app: keep talking, camera off for privacy ---------- */
document.addEventListener("visibilitychange",()=>{
  const c=callObj();
  if(document.hidden){
    if(c&&camOn(c)){camAutoOff=true;try{callCam()}catch(e){}}
  }else{
    if(camAutoOff){camAutoOff=false;try{msg("الكاميرا اتقفلت وأنت خارج التطبيق — المايك شغال، شغّلها من جديد لو حابب")}catch(e){}}
    if(c&&camOn(c))wakeReq();
  }
});
})();
