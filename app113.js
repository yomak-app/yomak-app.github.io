/* v134/v135: marketplace: compact horizontal category row (like Facebook Marketplace) so listings are visible first; SVG icons for the 3 categories that had no icon. */
(function(){
const W=(p)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const IC={"👗":W('<path d="M9 3l3 3 3-3 1 6-2 3 4 9H7l4-9-2-3z"/>'),"🧸":W('<circle cx="12" cy="13" r="6"/><circle cx="7" cy="6.5" r="2.2"/><circle cx="17" cy="6.5" r="2.2"/><path d="M10.5 12h.01M13.5 12h.01M11 15h2"/>'),"🐾":W('<circle cx="6.5" cy="11" r="1.7"/><circle cx="10" cy="6.5" r="1.7"/><circle cx="14" cy="6.5" r="1.7"/><circle cx="17.5" cy="11" r="1.7"/><path d="M12 11.5c-3 0-5 3-5 5 0 1.6 1.4 2.5 3 2.2l2-.4 2 .4c1.6.3 3-.6 3-2.2 0-2-2-5-5-5z"/>')};
const s=document.createElement("style");s.id="y113";
s.textContent=".mkcats{display:flex!important;overflow-x:auto;gap:8px!important;padding:2px 2px 6px;scrollbar-width:none;margin-bottom:8px!important}.mkcats::-webkit-scrollbar{display:none}"+
".mkcat{flex:none;display:flex!important;align-items:center;gap:6px;min-height:40px!important;padding:0 14px!important;border-radius:20px!important;white-space:nowrap}"+
".mkcat span{font-size:18px!important;display:flex!important;align-items:center}.mkcat span svg{width:18px;height:18px}.mki>span svg{width:46px;height:46px}.mkcat b{margin-top:0!important;font-size:13px!important}";
document.head.appendChild(s);
const fix=()=>{document.querySelectorAll(".mkcat span:not([data-i]),.mki>span:not([data-i])").forEach(e=>{e.dataset.i=1;const t=e.textContent.trim();if(IC[t])e.innerHTML=IC[t]})};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
