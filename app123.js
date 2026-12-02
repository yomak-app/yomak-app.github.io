/* YOMAK v150: video in group calls. The group-call room lives inside app7's closure,
   so this captures LiveKit Room instances (prototype wrap, once the lazy lib loads)
   to publish the local camera and render remote cameras in a small grid inside the
   existing group-call sheet. Also records the group-call start time for the mini
   widget timer. Additive; group voice flow untouched. */
(function(){
"use strict";
const st=document.createElement("style");st.textContent=
".gcgrid{position:absolute;bottom:96px;inset-inline:8px;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;z-index:5}"+
".gcgrid video{width:104px;height:140px;object-fit:cover;border-radius:10px;background:#000;border:1px solid #ffffff44}"+
".gcgrid video.mev{transform:scaleX(-1)}";
document.head.appendChild(st);
let wrapped=false,room=null,camOn=false,face="user";
function grid(){let g=document.querySelector(".gcgrid");if(!g){const host=document.getElementById("gcallUI");if(!host)return null;g=document.createElement("div");g.className="gcgrid";host.appendChild(g)}return g}
function attach(t,self){
  const g=grid();if(!g)return;
  const v=t.attach();v.setAttribute("playsinline","");if(self)v.classList.add("mev");g.appendChild(v);
}
function detachAll(){document.querySelectorAll(".gcgrid video").forEach(v=>v.remove())}
function hook(r){
  if(!r||r.__gvid)return;r.__gvid=1;
  r.on(window.LivekitClient.RoomEvent.TrackSubscribed,t=>{if(t.kind==="video")attach(t,false)});
  r.on(window.LivekitClient.RoomEvent.TrackUnsubscribed,t=>{if(t.kind==="video")t.detach().forEach(v=>v.remove&&v.remove())});
  r.on(window.LivekitClient.RoomEvent.Disconnected,()=>{if(room===r)room=null;camOn=false;detachAll()});
}
function tryWrap(){
  if(wrapped||!window.LivekitClient||!window.LivekitClient.Room)return;
  wrapped=true;
  const P=window.LivekitClient.Room.prototype,oc=P.connect;
  P.connect=async function(...a){const r=await oc.apply(this,a);const self=this;
    setTimeout(()=>{if(window.__lkroom===self)return;room=self;window.__groom=self;hook(self)},300);
    return r};
}
const wt=setInterval(()=>{tryWrap();if(wrapped)clearInterval(wt)},1000);
/* camera toggle button inside the group-call sheet */
function injectCam(){
  const host=document.getElementById("gcallUI");if(!host||host.dataset.gvid)return;host.dataset.gvid=1;
  const b=document.createElement("button");b.type="button";b.id="gcCamBtn";b.textContent="📹 كاميرا";
  b.style.cssText="border:0;border-radius:40px;min-width:110px;min-height:52px;font-size:17px;font-weight:800;color:#fff;background:#1f6feb;cursor:pointer;margin-top:6px";
  b.onclick=toggleCam;
  const leave=[...host.querySelectorAll("button")].find(x=>/تروح|غادر|إنهاء|Leave/.test(x.textContent)||(x.getAttribute("onclick")||"").includes("gcallLeave"));
  if(leave)leave.insertAdjacentElement("beforebegin",b);else host.appendChild(b);
}
new MutationObserver(injectCam).observe(document.documentElement,{childList:true,subtree:true});
async function toggleCam(){
  const r=room||window.__groom;if(!r)return msg("المكالمة لسه بتتجهز");
  const b=document.getElementById("gcCamBtn");
  try{
    if(camOn){await r.localParticipant.setCameraEnabled(false);camOn=false;document.querySelectorAll(".gcgrid video.mev").forEach(v=>v.remove());if(b)b.textContent="📹 كاميرا";return}
    const pub=await r.localParticipant.setCameraEnabled(true,{resolution:window.LivekitClient.VideoPresets.h720.resolution,facingMode:face});
    camOn=true;if(b)b.textContent="📹 قفل الكاميرا";
    if(pub&&pub.track){const g=grid();if(g){const v=pub.track.attach();v.setAttribute("playsinline","");v.classList.add("mev");g.appendChild(v)}}
  }catch(e){msg(e&&e.name==="NotAllowedError"?"اسمح بالكاميرا من إعدادات المتصفح":"تعذر تشغيل الكاميرا")}
}
/* record group-call start time for the mini widget */
if(typeof window.gcallStart==="function"){
  const og=window.gcallStart;
  window.gcallStart=async function(...a){window.__gcallT0=Date.now();return og.apply(this,a)};
}
})();
