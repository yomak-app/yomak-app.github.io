/* v100: admin dashboard is monitoring only. Lists all public content (posts, comments, reels, listings, jobs, services) and a per-user activity view. Actions go through modBtns (reason required). Private data (finance, private chats, office accounting) is never read. */
(function(){
if(typeof dsh==="undefined"||typeof dshSet!=="function")return;
const K=Object.assign({},DSH_KINDS,{comments:["التعليقات","post_comments","body","comment"],rcomments:["تعليقات الريلز","reel_comments","body","comment"]});
const txt=(x,f)=>{const v=x[f]!=null?x[f]:(x.body!=null?x.body:(x.text!=null?x.text:(x.content!=null?x.content:(x.caption!=null?x.caption:x.title))));return((v||"")+"").slice(0,160)};
let TB='';const card=(x,f,extra)=>'<div class="dshr"><b>'+esc(txt(x,f)||"—")+'</b><p class="muted" style="margin:2px 0">'+esc(nmOf(x.user_id))+' · '+agoAr(x.created_at)+'</p><div class="chips"><button class="chip" onclick="dshAct(\''+x.user_id+'\')">نشاط الكاتب</button><button class="chip" onclick="openPage(\'user\',{id:\''+x.user_id+'\'})">فتح الملف</button></div>'+(extra||"")+(window.modBtns?window.modBtns(x,TB):"")+'</div>';
window.dshContent=async function(){
  if(!K[dsh.kind])dsh.kind="posts";
  if(window.modPanel&&/^m(log|ban|apl)$/.test(dsh.kind))return window.modPanel(dsh.kind);
  const k=K[dsh.kind];TB=k[1];
  const r=await sb("/rest/v1/"+k[1]+"?select=*&order=created_at.desc&limit=40")||[];dsh.items=r;
  try{await loadNames(r.map(x=>x.user_id))}catch(e){}
  dshSet('<p class="muted">كل المحتوى العام. أي حذف أو تقييد يحتاج نوع مخالفة وسبب، ويُسجَّل ويُبلَّغ صاحبه. الخاص مقفول.</p><div class="chips">'+Object.keys(K).map(x=>'<button class="chip '+(dsh.kind===x?"on":"")+'" onclick="dsh.kind=\''+x+'\';dshLoad()">'+K[x][0]+'</button>').join("")+'<button class="chip" onclick="dsh.kind=\'mlog\';dshLoad()">سجل الإشراف</button><button class="chip" onclick="dsh.kind=\'mban\';dshLoad()">المقيّدون</button><button class="chip" onclick="dsh.kind=\'mapl\';dshLoad()">الاعتراضات</button></div>'+(r.length?r.map(x=>card(x,k[2])).join(""):'<div class="card empty"><b>لا يوجد محتوى</b></div>'));
};
window.dshUsers=async function(){
  const q=dsh.uq.trim().replace(/[%,()*]/g,"");
  const u=await sb("/rest/v1/profiles?select=id,name,country,city,created_at,username,avatar&order=created_at.desc&limit=40"+(q?"&name=ilike.*"+encodeURIComponent(q)+"*":""))||[];dsh.users=u;
  dshSet('<div class="row"><input id="dshUq" class="input" placeholder="ابحث باسم المستخدم" value="'+esc(dsh.uq)+'" onchange="dsh.uq=this.value;dshUsers()"></div>'+
   (u.length?u.map(x=>'<div class="dshr"><div style="display:flex;gap:8px;align-items:center">'+avHtml(x,36)+'<div><b>'+esc(x.name||"")+'</b><br><small class="muted">'+esc(x.country||"")+' · '+esc(x.city||"")+' · '+(x.created_at?agoAr(x.created_at):"")+'</small></div></div><div class="chips"><button class="chip" onclick="dshAct(\''+x.id+'\')">النشاط العام</button><button class="chip" onclick="openPage(\'user\',{id:\''+x.id+'\'})">فتح الملف</button></div></div>').join(""):'<div class="card empty"><b>لا نتائج</b></div>'));
};
window.dshAct=async function(uid){
  dshSet('<p class="muted">جارِ التحميل…</p>');
  const get=async(t,f)=>{try{return await sb("/rest/v1/"+t+"?select=*&user_id=eq."+encodeURIComponent(uid)+"&order=created_at.desc&limit=15")||[]}catch(e){return[]}};
  try{await loadNames([uid])}catch(e){}
  const sec=[["المنشورات","posts","body"],["التعليقات","post_comments","body"],["الريلز","reels","caption"],["الإعلانات","market_listings","title"],["الخدمات","service_posts","body"],["الوظائف","job_posts","title"]];
  const res=await Promise.all(sec.map(s=>get(s[1])));
  let h='<button class="chip" onclick="dshTab(\''+dsh.tab+'\')">رجوع</button><h4>'+esc(nmOf(uid))+'</h4><p class="muted">النشاط العام فقط (آخر 15 من كل نوع). البيانات الخاصة غير متاحة.</p>';
  sec.forEach((s,i)=>{h+='<h4>'+s[0]+' ('+an(res[i].length)+')</h4>'+(res[i].length?res[i].map(x=>'<div class="dshr"><b>'+esc(txt(x,s[2])||"—")+'</b><p class="muted" style="margin:2px 0">'+agoAr(x.created_at)+'</p></div>').join(""):'<p class="muted">لا يوجد</p>')});
  dshSet(h);
};
})();
