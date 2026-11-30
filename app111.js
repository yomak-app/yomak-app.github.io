/* v131: conversation screen closer to Messenger: own messages on the opposite side, composer pinned at the bottom, SVG icons in the composer, hidden per-message buttons until hover/focus. */
(function(){
const S=(p)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const IC={cam:S('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),face:S('<circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2"/><path d="M9 9.5h.01M15 9.5h.01"/>'),mic:S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),send:'<svg data-s="1" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20.5l18-8.5L3 3.5v6.6l11 1.9-11 1.9z"/></svg>'};
const s=document.createElement("style");s.id="y111";
s.textContent=
".mrow.me{flex-direction:row-reverse!important}.mrow .bub.me{border-radius:18px 18px 18px 5px!important}"+".dmcomp #dmMicBtn svg[data-s]{transform:scaleX(-1)}"+
"@media(hover:hover){.mrow .mcrxb,.mrow .mcdots{opacity:0;transition:opacity .12s}.mrow:hover .mcrxb,.mrow:hover .mcdots,.mrow:focus-within .mcrxb,.mrow:focus-within .mcdots{opacity:1}}@media(hover:none){.mrow .mcrxb,.mrow .mcdots{opacity:1}}"+
".page .pbody:has(#dmsgs){display:flex;flex-direction:column;height:calc(100dvh - 76px);min-height:0}"+
".page .pbody:has(#dmsgs) #dmsgs{flex:1 1 auto;max-height:none!important;height:auto!important;overflow-y:auto;min-height:0}"+
".page .pbody:has(#dmsgs) .dmcomp{flex:none;padding:8px 4px calc(8px + env(safe-area-inset-bottom)) 62px;background:var(--bg,#f0f2f5)}"+
".dmcomp .input{border-radius:22px!important;background:var(--bg2,#eef1f0)!important;border:0!important}"+
".dmcomp .pact,.dmcomp .stkb{background:none!important;border:0!important;color:#0a7d5c;display:inline-flex;align-items:center;justify-content:center;min-width:40px;min-height:40px}";
document.head.appendChild(s);
const fix=()=>{const c=document.querySelector(".dmcomp");if(!c)return;
 const set=(el,k)=>{if(!el||el.querySelector("svg"))return;const inp=el.querySelector("input");el.innerHTML=IC[k];if(inp)el.appendChild(inp)};
 set(c.querySelector(".dmatt"),"cam");set(c.querySelector(".stkb"),"face");
 const m=document.getElementById("dmMicBtn");if(m&&!m.querySelector("svg")){const t=m.textContent.trim();if(t==="🎤")set(m,"mic");else if(t==="➤")set(m,"send")}};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
