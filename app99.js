/* v116: Messenger sent / delivered / seen. Delivered = the other person was active after the message (their last_seen, only visible when active status is on for both). Seen follows dm_reads, hidden by the server when either side turned read receipts off. */
(function(){
if(typeof dmFetchMeta!=="function"||typeof dmTicks!=="function")return;
const UID=()=>(cs()||{}).uid;
let mineRc=null;
const ofm=window.dmFetchMeta;
window.dmFetchMeta=async function(chat){
  const sig=await ofm.apply(this,arguments);
  try{const d=typeof curDm==="function"?curDm():null;cl.dmPeerSeen=0;
    if(d&&d.pid&&/^[0-9a-f-]{36}$/i.test(d.pid)){const r=await sb("/rest/v1/user_presence?select=last_seen&user_id=eq."+d.pid)||[];if(r[0]&&r[0].last_seen)cl.dmPeerSeen=new Date(r[0].last_seen).getTime()||0}
  }catch(e){}
  return sig+"|"+(cl.dmPeerSeen||0)};
window.dmTicks=function(m){
  if(Number(cl.dmSeen)>=Number(m.id))return'<span class="tick seen" title="تمت المشاهدة">✓✓</span>';
  const t=new Date(m.created_at).getTime();
  if(cl.dmPeerSeen&&t&&cl.dmPeerSeen>=t)return'<span class="tick" title="تم التسليم">✓✓</span>';
  return'<span class="tick" title="تم الإرسال">✓</span>'};
async function load(){if(!UID())return;try{const r=await sb("/rest/v1/user_presence?select=show_receipts&user_id=eq."+UID())||[];mineRc=r[0]?r[0].show_receipts!==false:true}catch(e){}}
const os=PAGES.settings&&PAGES.settings.render;
if(os)PAGES.settings.render=function(){const h=os.apply(this,arguments);if(!cs())return h;
  if(mineRc===null)setTimeout(async()=>{await load();if(curPage()==="settings")renderPage()},0);
  const on=mineRc!==false;
  return h+'<div class="card"><b>✓✓ إيصالات القراءة</b><p class="muted">الناس تشوف إنك شفت رسايلهم. لو قفلتها مش هتشوف إيصالات حد برضه.</p><button class="chip'+(on?" on":"")+'" onclick="rcToggle()">'+(on?"✅ مفعّلة":"⛔ مقفولة")+"</button></div>"};
window.rcToggle=async function(){
  const nv=!(mineRc!==false);
  try{await sb("/rest/v1/user_presence?on_conflict=user_id",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{user_id:UID(),show_receipts:nv,last_seen:new Date().toISOString()}});mineRc=nv;msg(nv?"إيصالات القراءة اتفعّلت":"إيصالات القراءة اتقفلت");renderPage()}catch(e){msg(sbErr(e).slice(0,80))}};
})();
