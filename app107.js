/* v125: post audience (public / friends) in the composer + audience badge on post cards. Enforced by service_posts RLS (visibility column). */
(function(){
  const osm=window.svcModal,osb=window.sb,osc=window.svcCard;if(typeof osm!=="function"||typeof osc!=="function")return;
  const GL='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-1px"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>';
  const FR='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-1px"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.7 3.5 2.7 3.5 5.5"/></svg>';
  const LBL={public:["العامة",GL],friends:["الأصدقاء",FR]};
  window.__yvis=null;
  window.svcModal=function(){
    window.__yvis=null;const r=osm.apply(this,arguments);
    if(arguments[0])return r;
    setTimeout(()=>{try{
      const chip=document.querySelector("#sheet .ycp .chip");if(!chip||chip.dataset.v)return;chip.dataset.v=1;
      const paint=()=>{const k=window.__yvis||"public";chip.innerHTML=LBL[k][1]+" "+LBL[k][0]+" ▾"};paint();chip.style.cursor="pointer";chip.setAttribute("role","button");
      chip.onclick=ev=>{ev.preventDefault();ev.stopPropagation();const old=document.getElementById("yvmenu");if(old){old.remove();return}
        const m=document.createElement("div");m.id="yvmenu";m.style.cssText="position:fixed;z-index:10001;background:var(--card,#fff);color:inherit;border:1px solid var(--line,#ddd);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.25);padding:4px;min-width:200px";
        m.innerHTML=[["public","العامة","أي حد يشوف المنشور."],["friends","الأصدقاء","أصدقاؤك بس."]].map(o=>'<button data-k="'+o[0]+'" style="display:block;width:100%;text-align:start;border:0;background:none;padding:9px 12px;border-radius:8px;font:inherit;color:inherit;cursor:pointer"><b>'+LBL[o[0]][1]+" "+o[1]+((window.__yvis||"public")===o[0]?" ✓":"")+'</b><br><small style="opacity:.7">'+o[2]+'</small></button>').join("");
        document.body.appendChild(m);const b=chip.getBoundingClientRect();m.style.top=Math.min(innerHeight-m.offsetHeight-8,b.bottom+4)+"px";m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,b.left))+"px";
        m.onclick=e=>{const k=e.target.closest("button");if(!k)return;window.__yvis=k.dataset.k==="friends"?"friends":null;m.remove();paint()};
        setTimeout(()=>document.addEventListener("click",function f(){m.remove();document.removeEventListener("click",f)},{once:!0}),0)};
    }catch(e){}},80);
    return r};
  window.sb=function(u,o){
    if(o&&o.method==="POST"&&/\/rest\/v1\/service_posts/.test(u)&&o.body&&typeof o.body==="object"&&window.__yvis==="friends")o.body.visibility="friends";
    return osb.apply(this,arguments)};
  window.svcCard=function(e){
    let h=osc.apply(this,arguments);
    try{if(e&&e.visibility==="friends"){const k=h.indexOf('class="fhn"');const j=k>0?h.indexOf("</small>",k):-1;if(j>0)h=h.slice(0,j)+" · "+FR+" الأصدقاء"+h.slice(j)}
      else if(e&&(e.visibility||"public")==="public"){const k=h.indexOf('class="fhn"');const j=k>0?h.indexOf("</small>",k):-1;if(j>0)h=h.slice(0,j)+" · "+GL+h.slice(j)}}catch(x){}
    return h};
})();
