/* YOMAK v148: chat additions — (1) location sharing button in every chat composer
   (DM + group), sent as a text message with an OpenStreetMap link so it renders and
   linkifies through the existing pipeline; (2) search inside the open conversation,
   added as a button in the chat top bar. Additive only; nothing existing is changed. */
(function(){
"use strict";
/* ---------- location sharing ---------- */
function osmUrl(lat,lon){return "https://www.openstreetmap.org/?mlat="+lat+"&mlon="+lon+"#map=17/"+lat+"/"+lon}
async function locSend(){
  if(typeof cs==="function"&&!cs())return authModal("login");
  if(!navigator.geolocation)return msg("المتصفح مش بيدعم تحديد الموقع");
  msg("📍 بنجيب موقعك…");
  navigator.geolocation.getCurrentPosition(async p=>{
    const lat=+p.coords.latitude.toFixed(6),lon=+p.coords.longitude.toFixed(6);
    if(!isFinite(lat)||!isFinite(lon))return msg("تعذر تحديد الموقع، جرب تاني");
    try{await dmInsert({body:"📍 موقعي الحالي\n"+osmUrl(lat,lon)})}catch(e){msg("تعذر إرسال الموقع")}
  },e=>{msg(e&&e.code===1?"اسمح بالوصول للموقع من إعدادات المتصفح وجرب تاني":"تعذر تحديد الموقع، جرب تاني")},
  {enableHighAccuracy:true,timeout:12000,maximumAge:60000});
}
function injectLoc(){document.querySelectorAll(".dmcomp:not([data-loc])").forEach(c=>{c.dataset.loc=1;
  const b=document.createElement("button");b.type="button";b.className="pact";b.setAttribute("aria-label","إرسال موقعي");b.textContent="📍";b.onclick=locSend;
  const i=c.querySelector("#dBody");if(i)c.insertBefore(b,i);else c.appendChild(b)})}
new MutationObserver(injectLoc).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- search inside the open conversation ---------- */
function curChatRef(){
  if(typeof curPage!=="function")return null;
  if(curPage()==="dm"&&typeof curDm==="function"){const c=curDm();return c?{k:"d",id:c.id,name:c.name||"المحادثة"}:null}
  if(curPage()==="group"&&typeof curGroup==="function"){const g=curGroup();return g?{k:"g",id:g.id,name:g.name||"الجروب"}:null}
  return null;
}
function injectSrch(){document.querySelectorAll("#mcTop .mcbar:not([data-srch])").forEach(bar=>{
  bar.dataset.srch=1;const ref=curChatRef();if(!ref)return;
  const b=document.createElement("button");b.type="button";b.className="pact";b.setAttribute("aria-label","بحث في الرسائل");b.textContent="🔎";b.onclick=mcSearchOpen;
  bar.appendChild(b)});
  document.querySelectorAll('button[aria-label="مكالمة جماعية"]:not([data-srch])').forEach(g=>{g.dataset.srch=1;
  const b=document.createElement("button");b.type="button";b.className=g.className;b.setAttribute("aria-label","بحث في الرسائل");b.textContent="🔎";b.onclick=mcSearchOpen;
  g.insertAdjacentElement("afterend",b)})}
new MutationObserver(injectSrch).observe(document.documentElement,{childList:true,subtree:true});
window.mcSearchOpen=function(){
  const ref=curChatRef();if(!ref)return;
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>🔎 بحث في '+(ref.k==="d"?"المحادثة":"الجروب")+'</h3>'+
    '<input class="input" id="mcq" maxlength="60" placeholder="اكتب كلمة من الرسالة" aria-label="بحث" onkeydown="if(event.key===\'Enter\')mcSearchRun()">'+
    '<button class="primary" style="margin-top:8px" onclick="mcSearchRun()">بحث</button><div id="mcqRes" style="margin-top:10px"></div>');
  const i=document.getElementById("mcq");i&&i.focus();
};
window.mcSearchRun=async function(){
  const ref=curChatRef(),box=document.getElementById("mcqRes"),i=document.getElementById("mcq");
  if(!ref||!box||!i)return;
  const term=(i.value||"").trim().replace(/[%_,.*()\\'"]/g,"").slice(0,40);
  if(term.length<2){box.innerHTML='<p class="muted">اكتب كلمتين على الأقل</p>';return}
  box.innerHTML='<p class="muted">بندور…</p>';
  try{
    const q=ref.k==="d"
      ?"/rest/v1/dm_messages?chat_id=eq."+encodeURIComponent(ref.id)+"&body=ilike.*"+encodeURIComponent(term)+"*&select=id,body,created_at,user_id&order=id.desc&limit=30"
      :"/rest/v1/messages?group_id=eq."+encodeURIComponent(ref.id)+"&body=ilike.*"+encodeURIComponent(term)+"*&select=id,body,created_at,user_id&order=id.desc&limit=30";
    const r=await sb(q)||[];
    if(!r.length){box.innerHTML='<p class="muted">مفيش نتائج لـ «'+esc(term)+'»</p>';return}
    box.innerHTML=r.map(m=>'<button class="mrow2" style="display:block;width:100%;text-align:right;padding:8px;border:0;border-bottom:1px solid #eee;background:none;cursor:pointer" onclick="mcSearchGo(\''+esc(m.id+"")+'\')">'+
      '<small class="muted">'+whenShort(m.created_at)+'</small><br>'+esc((m.body||"").slice(0,90))+'</button>').join("");
  }catch(e){box.innerHTML='<p class="muted">'+esc(sbErr(e).slice(0,80))+'</p>'}
};
window.mcSearchGo=function(id){
  closeModal();
  const el=document.querySelector('[data-mid="'+id+'"],[data-row="'+id+'"]');
  if(el){el.scrollIntoView({block:"center"});el.style.transition="background .4s";el.style.background="#fff3c4";setTimeout(()=>{el.style.background=""},1600)}
  else if(typeof mcJump==="function"){try{mcJump(id)}catch(e){}setTimeout(()=>{const x=document.querySelector('[data-mid="'+id+'"],[data-row="'+id+'"]');if(!x)msg("الرسالة دي أقدم من المحمّل — اسحب فوق لتحميل رسائل أقدم")},600)}
  else msg("الرسالة دي أقدم من المحمّل — اسحب فوق لتحميل رسائل أقدم");
};
})();
