/* Version badge + "new version" banner + force update (clears caches, unregisters the service worker, reloads). Bump BUILD and version.json together on each release. */
(function(){
const BUILD="188";window.YOMAK_BUILD=BUILD;
const css=document.createElement("style");
css.textContent='#vbadge{z-index:99999!important;position:fixed;left:6px;bottom:calc(env(safe-area-inset-bottom) + 66px);z-index:9990;background:#0009;color:#fff;font-size:11px;padding:3px 8px;border-radius:12px;direction:ltr;opacity:.65}#vban{position:fixed;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));z-index:99999;background:#155b50;color:#fff;border-radius:14px;padding:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 6px 24px #0006}#vban button{border:0;border-radius:10px;background:#f2a54a;color:#222;font-weight:800;padding:9px 14px}';
document.head.appendChild(css);
const ed=()=>window.YOMAK_PI?"نسخة Pi":"النسخة العامة";
const b=document.createElement("button");b.id="vbadge";b.type="button";b.textContent="v"+BUILD;b.setAttribute("aria-label","إصدار التطبيق");
b.onclick=()=>{if(typeof openModal!=="function")return;
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>إصدار التطبيق</h3><p><b>رقم الإصدار:</b> <span dir="ltr">'+BUILD+'</span></p><p><b>النسخة:</b> '+ed()+'</p><p><b>الرابط:</b> <span dir="ltr">'+location.host+'</span></p><p class="muted">لو مش شايف المميزات الجديدة اضغط الزر وهيحدّث التطبيق ويفتح من جديد (مش هيمسح حسابك).</p><button class="primary" onclick="yomakForceUpdate()">🔄 تحديث التطبيق الآن</button>')};
document.body.appendChild(b);
window.yomakForceUpdate=async function(){
  try{msg("جاري التحديث…")}catch(e){}
  try{if(navigator.serviceWorker){const r=await navigator.serviceWorker.getRegistrations();await Promise.all(r.map(x=>x.unregister()))}}catch(e){}
  try{if(window.caches){const k=await caches.keys();await Promise.all(k.map(x=>caches.delete(x)))}}catch(e){}
  location.replace(location.pathname+"?u="+Date.now())};
/* Silent update: no banner, no prompt. index.html is revalidated by the service worker on every open, so a fresh launch already runs the newest build.
   A running session that finds a newer build waits for a safe moment (page hidden, or idle and not busy) and reloads once, behind a cover so the old UI is never flashed. */
let pending=0;
function busy(){const a=document.activeElement;return !!document.getElementById("callUI")||!!(window.__call)||(a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)&&a.value&&a.value.length>0)||!!document.querySelector("#stv,#sheet.open,.ycomp")}
function cover(){if(document.getElementById("vcov"))return;const d=document.createElement("div");d.id="vcov";d.style.cssText="position:fixed;inset:0;z-index:2147483646;background:#f0f4f2;display:flex;align-items:center;justify-content:center";d.innerHTML='<div style="width:44px;height:44px;border-radius:50%;border:4px solid #155b50;border-top-color:transparent;animation:vspin .8s linear infinite"></div><style>@keyframes vspin{to{transform:rotate(360deg)}}</style>';document.body.appendChild(d)}
function apply(visible){
  if(!pending||busy())return;
  const n=+sessionStorage.getItem("yk_auto_"+pending)||0;
  if(n>=3)return;
  sessionStorage.setItem("yk_auto_"+pending,String(n+1));
  if(n>=1){yomakForceUpdate();return}
  location.reload()}
let first=1;
async function check(resume){
  const isFirst=first;first=0;
  try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;const j=await r.json();
    const nv=parseInt(j&&j.v,10),cur=parseInt(BUILD,10);
    if(!(nv>cur))return;
    pending=nv;
    if(document.hidden)apply(false);
    else if(Date.now()-quietFrom<5000&&Date.now()-idleT>Date.now()-quietFrom&&!localStorage.getItem("yk_early_"+nv)){try{localStorage.setItem("yk_early_"+nv,"1")}catch(x){return}location.reload()}
    }catch(e){}}
let quietFrom=Date.now();
setTimeout(check,800);setInterval(check,120000);
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(pending)apply(false)}else{quietFrom=Date.now();check(true)}});
window.addEventListener("online",check);
var idleT=0;["pointerdown","keydown","scroll","touchstart"].forEach(ev=>document.addEventListener(ev,()=>{idleT=Date.now()},{passive:true,capture:true}));
/* v177: never reload while the screen is visible; the update is applied only when the app goes to the background (invisible), so the next open is already new. */
})();
