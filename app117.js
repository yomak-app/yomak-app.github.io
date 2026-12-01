/* v140: sign-in card: SVG/letter badges instead of emoji circles and lock. */
(function(){
const LOCK='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-end:6px"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const dot=(c,t)=>'<span aria-hidden="true" style="display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:'+c+';color:#fff;font:700 13px/1 system-ui,sans-serif;margin-inline-end:8px;vertical-align:middle">'+t+'</span>';
const M={"🟢":dot("#34a853","G"),"🔵":dot("#1877f2","f"),"🟣":dot("#7b4bb7","π")};
const s=document.createElement("style");s.id="y117";
s.textContent=".oauth button{display:flex;align-items:center;justify-content:center}";
document.head.appendChild(s);
const PIN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-end:4px"><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const fix=()=>{
 document.querySelectorAll("p.muted:not([data-p])").forEach(p=>{if(p.textContent.trim().indexOf("📍")===0){p.dataset.p=1;p.innerHTML=PIN+p.textContent.replace("📍","").trim()}});
 document.querySelectorAll(".oauth button:not([data-i])").forEach(b=>{b.dataset.i=1;const t=b.textContent.replace(/^[^\u0600-\u06FFA-Za-z]+/,"").trim();const k=/Google/.test(t)?"🟢":/Facebook/.test(t)?"🔵":/Pi/.test(t)?"🟣":"";if(k)b.innerHTML=M[k]+t});
 document.querySelectorAll(".card > b:not([data-i])").forEach(b=>{if(b.textContent.trim().indexOf("🔐")===0){b.dataset.i=1;b.innerHTML=LOCK+b.textContent.replace("🔐","").trim()}})};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
