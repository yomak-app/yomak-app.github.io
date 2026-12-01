/* v139: listing detail: seller row no longer overlaps (name and city/count on separate lines, ellipsis on long text); category icons as SVG. */
(function(){
const TAG='<svg width="{n}" height="{n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-end:4px"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg>';
const s=document.createElement("style");s.id="y116";
s.textContent=".mkslr{min-width:0}.mkslr .pb{display:flex!important;flex-direction:column;gap:2px;min-width:0;flex:1}.mkslr .pb b,.mkslr .pb small{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mkslr>span:last-child{flex:none}.mkslr .av,.mkslr>:first-child{flex:none}";
document.head.appendChild(s);
const emo=t=>t&&t.length<=5&&/[\u2190-\u2BFF\u{1F000}-\u{1FFFF}]/u.test(t);
const fix=()=>{
 document.querySelectorAll(".mkgal .ph:not([data-i])").forEach(e=>{e.dataset.i=1;if(emo(e.textContent.trim()))e.innerHTML=TAG.replace(/\{n\}/g,"64")});
 document.querySelectorAll("div > small").forEach(sm=>{if(sm.dataset.i||sm.textContent.trim()!=="القسم")return;sm.dataset.i=1;const n=sm.nextSibling;if(n&&n.nodeType===3){const t=n.textContent.trim().split(" ");if(t.length>1&&emo(t[0])){const sp=document.createElement("span");sp.innerHTML=TAG.replace(/\{n\}/g,"16");n.textContent=" "+t.slice(1).join(" ");n.parentNode.insertBefore(sp,n)}}})};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
