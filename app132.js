/* v169: "لوحة المالك" in حسابي. Visible only after the server says this account is the owner (rpc is_owner). Data comes from rpc owner_panel, which the database refuses for anyone else. Aggregate counts and newest names only: no messages, no personal content. */
(function(){
const uid=()=>{try{const s=typeof cs==="function"&&cs();return s&&s.uid||null}catch(e){return null}};
let own={u:null,v:false},st=null,err="";
const N=n=>typeof an==="function"?an(Number(n||0)):String(Number(n||0));
async function isOwner(){const u=uid();if(!u)return false;if(own.u===u)return own.v;
  try{const r=await sb("/rest/v1/rpc/is_owner",{method:"POST",body:{}});own={u:u,v:r===true}}catch(e){own={u:u,v:false}}return own.v}
const P=window.profile;
if(typeof P==="function"){window.profile=function(){const h=P.apply(this,arguments);if(!uid())return h;
  setTimeout(async()=>{const b=document.getElementById("ykOwnBox");if(b&&await isOwner())b.innerHTML='<button class="primary" style="width:100%" onclick="openPage(\'ownerpanel\')">👑 لوحة المالك</button>'},60);
  return h+'<div id="ykOwnBox" style="margin:8px 0"></div>'}}
if(typeof PAGES==="object"){
PAGES.ownerpanel={title:()=>"👑 لوحة المالك",render:()=>'<div id="ownBody"><p class="muted">جارِ التحميل…</p></div>',after:async()=>{
  const set=h=>{const b=document.getElementById("ownBody");if(b)b.innerHTML=h};
  if(!(await isOwner())){set('<div class="card empty"><b>غير مصرّح</b><p class="muted">هذه الصفحة للمالك فقط.</p></div>');return}
  try{st=await sb("/rest/v1/rpc/owner_panel",{method:"POST",body:{}});draw(set)}catch(e){set('<div class="card">'+esc(typeof sbErr==="function"?sbErr(e):String(e))+'</div>')}}};
}
window.ykOwnReload=()=>{try{PAGES.ownerpanel.after()}catch(e){}};
function bars(a){a=a||[];const mx=Math.max(1,...a.map(x=>x.n));
  return '<div class="dshb">'+a.map(x=>'<i style="height:'+Math.round(x.n/mx*100)+'%"><u>'+(x.n?N(x.n):"")+'</u></i>').join("")+'</div><div style="display:flex;justify-content:space-between;font-size:11px;color:#667"><span>'+esc(String((a[0]||{}).d||"").slice(0,10))+'</span><span>'+esc(String((a[a.length-1]||{}).d||"").slice(0,10))+'</span></div>'}
function draw(set){const s=st||{},off=Math.max(0,(s.users||0)-(s.online_now||0));
  const g=(n,l)=>'<div><b>'+N(n)+'</b><small>'+l+'</small></div>';
  set('<div class="dshg">'+g(s.users,"إجمالي المستخدمين")+g(s.new_24h,"جدد آخر ٢٤ ساعة")+g(s.online_now,"🟢 متصل الآن")+g(off,"غير متصل")+g(s.new_7d,"جدد آخر ٧ أيام")+g(s.active_24h,"نشطون آخر ٢٤ ساعة")+'</div>'+
   '<p class="muted" style="font-size:12px">متصل الآن = فتح التطبيق خلال آخر دقيقتين ونصف. العدد تجميعي ويشمل من أخفى حالته.</p>'+
   '<h4>تسجيلات جديدة آخر ١٤ يوم</h4>'+bars(s.signups)+
   '<h4>عدد من دخلوا كل يوم (آخر دخول لكل حساب)</h4>'+bars(s.signins)+
   '<h4>أحدث الحسابات</h4>'+((s.newest||[]).map(x=>'<div class="dshr" style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #0001"><span><b>'+esc(x.name||"—")+'</b>'+(x.username?' <small class="muted">@'+esc(x.username)+'</small>':"")+'<br><small class="muted">'+esc(x.country||"")+(x.city?" · "+esc(x.city):"")+'</small></span><small class="muted" style="white-space:nowrap">'+esc(String(x.at||"").slice(0,16).replace("T"," "))+'</small></div>').join("")||'<p class="muted">لا يوجد</p>')+
   '<button class="secondary" style="width:100%;margin-top:10px" onclick="ykOwnReload()">🔄 تحديث</button>')}
})();
