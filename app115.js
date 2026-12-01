/* v138: hide the notification prompt while Reels is open (it covered the side buttons and caption); SVG icons for the listing detail action buttons. */
(function(){
const W=p=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-end:6px">'+p+'</svg>';
const IC={"💬":W('<path d="M4 5h16v11H9l-5 4z"/>'),"📞":W('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),"✏️":W('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),"🗑":W('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),"✅":W('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),"🤍":W('<path d="M12 20.5s-8-4.7-8-10.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.9c0 5.9-8 10.6-8 10.6z"/>'),"↗️":W('<path d="M7 17L17 7M9 7h8v8"/>'),"🚩":W('<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>')};
const s=document.createElement("style");s.id="y115";
s.textContent="body:has(.rlbox) #pushBar{display:none!important}.mkcta button,.mkcta a{display:flex;align-items:center;justify-content:center}";
document.head.appendChild(s);
const fix=()=>{document.querySelectorAll(".mkcta button:not([data-i]),.mkcta a:not([data-i])").forEach(b=>{b.dataset.i=1;const t=b.textContent.trim();for(const k in IC){if(t.indexOf(k)===0){b.innerHTML=IC[k]+t.slice(k.length).trim();break}}})};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
