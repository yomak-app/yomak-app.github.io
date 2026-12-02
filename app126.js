/* v151 - Feed controls wave: unfollow / follow from the post menu, snooze an author 30 days.
   Yomak identity: plain Arabic labels, no FB copy. */
(function(){
if(window.__v151)return;window.__v151=1;
/* ---------- snooze store (local, 30 days) ---------- */
let snz={};try{snz=JSON.parse(localStorage.getItem("ykSnz")||"{}")||{}}catch(e){snz={}}
function snzSave(){try{localStorage.setItem("ykSnz",JSON.stringify(snz))}catch(e){}}
function snzUntil(uid){const t=snz[uid];if(!t)return 0;const n=Date.parse(t);if(!n||n<Date.now()){delete snz[uid];snzSave();return 0}return n}
/* ---------- follow state cache ---------- */
let folSet=null;
async function folLoad(){if(folSet)return folSet;const u=(cs()||{}).uid;if(!u)return new Set();
  try{const r=await sb("/rest/v1/follows?select=following&follower=eq."+u+"&limit=1000")||[];folSet=new Set(r.map(x=>x.following))}catch(e){folSet=new Set()}
  return folSet}
/* ---------- hide snoozed authors from the feed ---------- */
if(typeof window.svcCard==="function"){const osc=window.svcCard;
  window.svcCard=function(e){
    if(e&&e.user_id&&snzUntil(e.user_id)&&!(cs()&&e.user_id===cs().uid))return "";
    return osc.apply(this,arguments)}}
/* ---------- extended post options menu ---------- */
const b=(t,f)=>'<button class="secondary" style="display:block;width:100%;margin:6px 0;text-align:right" onclick="'+f+'">'+t+'</button>';
window.pcFollow=async function(id,on){
  if(typeof banStop==="function"&&banStop())return;const u=(cs()||{}).uid;if(!u)return authModal("login");
  try{if(on)await sb("/rest/v1/follows",{method:"POST",body:{following:id}});
    else await sb("/rest/v1/follows?follower=eq."+u+"&following=eq."+encodeURIComponent(id),{method:"DELETE"});
    if(!folSet)folSet=new Set();on?folSet.add(id):folSet.delete(id);
    closeModal();msg(on?"بقيت تتابعه ✅":"ألغيت المتابعة، مش هتشوف منشوراته كتير");
    if(typeof rerender==="function")rerender()}catch(e){msg(sbErr(e).slice(0,90))}};
window.pcSnooze=function(id){
  const u=(cs()||{}).uid;if(!u)return authModal("login");
  snz[id]=new Date(Date.now()+30*864e5).toISOString();snzSave();
  closeModal();msg("😴 غفوة ٣٠ يوم: منشوراته مش هتظهر لك، وبعدين ترجع لوحدها");
  if(typeof rerender==="function")rerender()};
window.pcUnsnooze=function(id){delete snz[id];snzSave();closeModal();msg("✅ خلصت الغفوة، منشوراته هتظهر تاني");if(typeof rerender==="function")rerender()};
window.pcMenu=async function(id){
  if(typeof allFeedPosts!=="function")return;
  const p=allFeedPosts().find(x=>x.id===id);if(!p)return;const s=cs();if(!s)return authModal("login");
  const mine=p.user_id===s.uid;
  const prof=(typeof cl!=="undefined"&&cl.pp&&cl.pp[p.user_id])||{};const nm=prof.name||"المستخدم ده";
  let h='<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>خيارات المنشور</h3>';
  if(mine){
    h+=b(p.pinned_at?"📌 إلغاء تثبيت المنشور":"📌 تثبيت المنشور في صفحتي","pcSet('"+id+"','pin')")
      +b(p.comments_off?"💬 فتح التعليقات":"🔒 قفل التعليقات","pcSet('"+id+"','cm')");
  }else{
    h+=b("🙈 إخفاء المنشور ده عني","pcHide('"+id+"')");
    const fol=await folLoad();
    h+=fol.has(p.user_id)
      ?b("🔕 إلغاء متابعة "+esc(nm),"pcFollow('"+p.user_id+"')")
      :b("👁 متابعة "+esc(nm),"pcFollow('"+p.user_id+"',1)");
    h+=snzUntil(p.user_id)
      ?b("⏰ إنهاء الغفوة عن "+esc(nm),"pcUnsnooze('"+p.user_id+"')")
      :b("😴 غفوة عن "+esc(nm)+" ٣٠ يوم","pcSnooze('"+p.user_id+"')");
  }
  openModal(h)};
})();
