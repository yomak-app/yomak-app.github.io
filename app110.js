/* v130: chat tab: hide the supervision diagnostic line, replace the emoji in the search placeholder with an SVG icon. */
(function(){const s=document.createElement("style");s.id="y110";
const ic="url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%2365676b' stroke-width='2' stroke-linecap='round'><circle cx='11' cy='11' r='7'/><path d='M20 20l-3.5-3.5'/></svg>\")";
s.textContent=".mebar+p.muted{display:none}#cSearchBox{background-image:"+ic+";background-repeat:no-repeat;background-position:right 14px center;padding-inline-start:42px!important;border-radius:22px!important}";
document.head.appendChild(s);
const fix=()=>{const b=document.getElementById("cSearchBox");if(b){const p=b.getAttribute("placeholder")||"";if(p.indexOf("🔎")>-1)b.setAttribute("placeholder",p.replace("🔎","").trim())}};
new MutationObserver(fix).observe(document.documentElement,{childList:!0,subtree:!0});fix()})();
