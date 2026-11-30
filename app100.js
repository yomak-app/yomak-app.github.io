/* v117: notifications page in the familiar layout: All / Unread tabs, "new" group (unread), friend requests with confirm / delete, "today" and "earlier" groups. */
(function(){
if(typeof PAGES==="undefined"||!PAGES.notif)return;
let tab="all";
const st=document.createElement("style");st.textContent=`
.n10t{display:flex;gap:8px;margin:4px 0 10px}.n10t button{border:0;background:transparent;border-radius:18px;padding:7px 14px;font-weight:700;color:#444;cursor:pointer}.n10t button.on{background:#e7f3ff;color:#1877f2}
.n10h{font-size:17px;font-weight:800;margin:12px 4px 6px}
.n10fr{display:flex;gap:10px;align-items:flex-start;padding:8px 4px}.n10fr .tx{flex:1}.n10fr .bt{display:flex;gap:8px;margin-top:8px}.n10fr .bt button{flex:1;border:0;border-radius:8px;padding:9px;font-weight:700;cursor:pointer}.n10fr .ok{background:#1877f2;color:#fff}.n10fr .no{background:#e4e6eb;color:#050505}`;
document.head.appendChild(st);
window.n10tab=t=>{tab=t==="unread"?"unread":"all";renderPage()};
const dayStart=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
const row=n=>{const a=cl.pp[n.actor_id]||{id:n.actor_id||"",name:""};return'<button class="nrow'+(n.read?"":" unr")+'" onclick="nOpen('+n.id+')">'+avHtml(a,52)+'<span class="nb"><b>'+esc(a.name||"مستخدم")+"</b> "+esc(n.text)+"<small>"+((window.NK&&NK[n.kind])||"🔔")+" "+agoAr(n.created_at)+"</small></span>"+(n.read?"":'<i class="ndot"></i>')+"</button>"};
function reqs(){
  if(typeof frMe!=="function"||!cl.fr)return"";const me=frMe();if(!me||!cl.fr.rows)return"";
  const r=cl.fr.rows.filter(x=>x.status!=="accepted"&&x.addressee===me);if(!r.length)return"";
  return'<div class="n10h">طلبات صداقة جديدة</div>'+r.map(x=>{const a=cl.pp[x.requester]||{id:x.requester,name:""};return'<div class="n10fr"><span role="button" onclick="openUser(\''+x.requester+'\')">'+avHtml(a,56)+'</span><div class="tx"><b>'+esc(a.name||"مستخدم")+'</b> <small class="muted">أرسل لك طلب صداقة</small><div class="bt"><button class="ok" onclick="n10acc('+x.id+')">تأكيد</button><button class="no" onclick="n10del('+x.id+')">حذف</button></div></div></div>'}).join("")}
window.n10acc=async id=>{try{await frAccept(id)}catch(e){}renderPage()};
window.n10del=async id=>{try{await frDel(id)}catch(e){}renderPage()};
PAGES.notif.render=function(){
  if(!cs())return authCard();
  if(cl.nlist===null)return'<p class="muted">جاري التحميل…</p>';
  try{if(typeof frLoad==="function"&&cl.fr&&!cl.fr.loaded&&!cl.fr.busy){cl.fr.busy=1;frLoad().finally(()=>{cl.fr.busy=0;if(curPage()==="notif")renderPage()})}}catch(e){}
  const all=cl.nlist,list=tab==="unread"?all.filter(n=>!n.read):all;
  let h='<div class="n10t"><button class="'+(tab==="all"?"on":"")+'" onclick="n10tab(\'all\')">الكل</button><button class="'+(tab==="unread"?"on":"")+'" onclick="n10tab(\'unread\')">غير مقروءة</button></div>';
  const rq=reqs();
  if(!all.length&&!rq)return h+'<div class="card empty"><div style="font-size:34px">🔔</div><b>لا توجد إشعارات بعد</b><p class="muted">هتظهر هنا التفاعلات والتعليقات والردود وطلبات الصداقة.</p></div>';
  const t0=dayStart();
  const neu=list.filter(n=>!n.read),read=list.filter(n=>n.read),today=read.filter(n=>new Date(n.created_at).getTime()>=t0),old=read.filter(n=>new Date(n.created_at).getTime()<t0);
  if(neu.length)h+='<div class="n10h">جديدة</div><div class="nlist">'+neu.map(row).join("")+"</div>";
  h+=rq;
  if(today.length)h+='<div class="n10h">اليوم</div><div class="nlist">'+today.map(row).join("")+"</div>";
  if(old.length)h+='<div class="n10h">سابقًا</div><div class="nlist">'+old.map(row).join("")+"</div>";
  if(!list.length&&tab==="unread")h+='<p class="muted" style="text-align:center;margin:20px">مفيش إشعارات غير مقروءة</p>';
  return h+'<button class="secondary" style="margin-top:10px" onclick="nClear()">🗑 مسح كل الإشعارات</button>'};
})();
