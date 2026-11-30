/* v136: Reels side buttons use SVG icons (like, comments, share, delete, report); info text and rail lifted clear of the version badge. */
(function(){
const W=(p,f)=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="'+(f||"none")+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const IC={"إعجاب":W('<path d="M12 20.5s-8-4.7-8-10.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.9c0 5.9-8 10.6-8 10.6z"/>',"currentColor"),"تعليقات":W('<path d="M4 5h16v11H9l-5 4z"/>'),"مشاركة":W('<path d="M4 12v7h16v-7M12 3v12M7.5 7.5L12 3l4.5 4.5"/>'),"حذف":W('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),"إبلاغ":W('<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>')};
const s=document.createElement("style");s.id="y114";
s.textContent=".rlinfo{bottom:56px!important}.rlside{bottom:120px!important}.rlside button svg{display:block}.rlside button:not(.on)[aria-label='إعجاب'] svg{fill:none}";
document.head.appendChild(s);
const fix=()=>{document.querySelectorAll(".rlside button:not([data-i])").forEach(b=>{b.dataset.i=1;const k=b.getAttribute("aria-label");if(IC[k])b.innerHTML=IC[k]})};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
