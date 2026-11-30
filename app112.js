/* v133: notification prompt uses an SVG bell instead of an emoji. */
(function(){const B='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-end:6px"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
const fix=()=>{const s=document.querySelector("#pushBar span");if(s&&!s.querySelector("svg")&&s.textContent.indexOf("🔔")===0){s.innerHTML=B+s.textContent.replace("🔔","").trim()}};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
