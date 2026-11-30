/* v106: deliberate share composer. Source content is always fetched under RLS. */
(function(){
const ID=/^[0-9a-f-]{36}$/i, cache=new Map(),pending=new Set();
let S=null;
const labels={public:'العامة',friends:'الأصدقاء',close:'الأصدقاء المقربون',except:'الأصدقاء باستثناء…',me:'أنا فقط'};
const IC={"globe": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c3 3.5 3 14.500 0 18M12 3c-3 3.5-3 14.5 0 18\"/>", "users": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6\"/><circle cx=\"17\" cy=\"9\" r=\"2.500\"/><path d=\"M17 14c2.700 0 4.500 1.800 4.500 4.500\"/>", "star": "<path d=\"M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z\"/>", "lock": "<rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 018 0v3\"/>", "msg": "<path d=\"M4 5h16v11H9l-5 4z\"/>", "wa": "<path d=\"M4 20l1.300-4.200A8 8 0 1112 20a8 8 0 01-3.800-1z\"/><path d=\"M9 9c0 3.500 2.500 6 6 6l1-1.500-2-1-1 .8c-1-.4-1.800-1.200-2.200-2.200l.8-1-1-2z\"/>", "story": "<circle cx=\"12\" cy=\"12\" r=\"9\" stroke-dasharray=\"3 2.500\"/><path d=\"M12 8v8M8 12h8\"/>", "link": "<path d=\"M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1\"/><path d=\"M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1\"/>", "group": "<circle cx=\"8\" cy=\"9\" r=\"3\"/><circle cx=\"16\" cy=\"9\" r=\"3\"/><path d=\"M2 19c0-3 2.500-5 6-5s6 2 6 5M14 14.200c.6-.2 1.300-.2 2-.2 3.500 0 6 2 6 5\"/>", "video": "<rect x=\"3\" y=\"6\" width=\"13\" height=\"12\" rx=\"2\"/><path d=\"M16 10l5-3v10l-5-3z\"/>", "down": "<path d=\"M6 9l6 6 6-6\"/>"};const ic=(n,z)=>'<svg class="sh93-ic" viewBox="0 0 24 24" width="'+(z||18)+'" height="'+(z||18)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[n]+'</svg>';
const AIC={public:'globe',friends:'users',close:'star',except:'users',me:'lock'};
const albl=a=>ic(AIC[a]||'globe',15)+' '+esc(labels[a]);

const get=id=>cache.get(id)||allFeedPosts().find(p=>p.id===id);
const base=()=>location.origin+location.pathname.replace(/[^/]*$/,'');
const link=id=>base()+'?post='+id;
const safe=id=>ID.test(id||'');
function head(t){return '<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3 class="sh93-title">'+t+'</h3>'}
function preview(p){
 if(!p)return '<p class="muted">المنشور غير متاح أو اتغير جمهوره.</p>';
 const u=(cl.pp||{})[p.user_id]||{},im=(p.images||[])[0]||p.image;
 return '<div class="sh93-original"><div class="row">'+avHtml(u,34)+'<div><b>'+esc(u.name||'مستخدم')+'</b><small class="muted" style="display:block">'+when(p.created_at)+' · '+albl(p.visibility||'public')+'</small></div></div>'+(p.title?'<b>'+esc(p.title)+'</b>':'')+'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc((p.share_reference?p.share_note:p.body)||'')+'</p>'+(im&&imgOk(im)?'<img src="'+esc(im)+'" alt="صورة المنشور" style="width:100%;max-height:200px;object-fit:cover;border-radius:8px">':'')+(p.video_url?'<small class="muted">'+ic('video',14)+' منشور فيديو</small>':'')+'</div>';
}
function remember(){if(!S)return;const t=el('sh93note');if(t)S.note=t.value.slice(0,1000)}
function draw(){
 if(!S)return;
 const me=(cl.pp||{})[(cs()||{}).uid]||{name:(cs()||{}).name||d.name};
 openModal(head('مشاركة')+'<div class="sh93"><div class="row">'+avHtml(me,42)+'<div><b>'+esc(me.name||'مستخدم')+'</b><div><span class="sh93-tag">الموجز</span> <button class="sh93-tag" onclick="sh93Audience()">'+albl(S.aud)+' '+ic('down',14)+'</button></div></div></div><textarea id="sh93note" maxlength="1000" rows="3" placeholder="قل شيئًا عن هذا…" class="sh93-note">'+esc(S.note)+'</textarea>'+preview(S.post)+'<button class="primary" id="sh93publish" onclick="sh93Publish()">مشاركة الآن</button><hr><h4>إرسال عبر محادثات يومك</h4><div class="sh93-people" id="sh93people"><button class="sh93-round" onclick="sh93Choose(\'dm\')"><span>'+ic('msg',22)+'</span>اختيار شخص</button></div><h4>مشاركة على</h4><div class="sh93-actions"><button class="sh93-round" onclick="sh93Choose(\'dm\')"><span>'+ic('msg',22)+'</span>المحادثات</button>'+(!window.YOMAK_PI?'<button class="sh93-round" onclick="sh93External(\'wa\')"><span>'+ic('wa',22)+'</span>واتساب</button>':'')+'<button class="sh93-round" onclick="sh93Story()"><span>'+ic('story',22)+'</span>قصتك</button><button class="sh93-round" onclick="sh93External(\'copy\')"><span>'+ic('link',22)+'</span>نسخ الرابط</button><button class="sh93-round" onclick="sh93Choose(\'group\')"><span>'+ic('group',22)+'</span>مجموعة</button></div><small class="muted">المشاركة لا تغيّر المنشور الأصلي. رؤيته مرتبطة دائمًا بجمهوره الحالي.</small></div>');
}
window.sharePost=window.svcRepost=window.svShare=function(id){
 if(!safe(id))return;
 if(!cs())return authModal('login');
 const p=get(id);if(!p)return msg('المنشور غير متاح');
 let aud='public';try{const a=localStorage.getItem('yv_vis');if(labels[a])aud=a}catch(e){}
 S={id,post:p,note:'',aud,ids:[],friends:[],busy:false};draw();
};
window.sh93Audience=async function(){
 remember();if(!S)return;
 if(!S.friends.length){try{const ids=await sb('/rest/v1/rpc/user_friends',{method:'POST',body:{u:cs().uid}})||[];S.friends=ids.map(x=>typeof x==='string'?x:x.id||x.user_id).filter(safe);await loadPeople(S.friends)}catch(e){msg('تعذر تحميل الأصدقاء، حاول مرة تانية')}}
 openModal(head('جمهور المشاركة')+'<p class="muted">مين يقدر يشوف إضافتك؟ الجمهور ده مش بيوسّع جمهور المنشور الأصلي.</p>'+Object.entries(labels).map(([k,v])=>'<label class="sh93-aud"><input type="radio" name="sh93aud" value="'+k+'" '+(S.aud===k?'checked':'')+' onchange="sh93SetAud(this.value)"><span>'+esc(v)+'</span></label>').join('')+'<div id="sh93friends"></div><button class="primary" onclick="sh93AudienceDone()">تم</button>');audFriends();
};
function audFriends(){const b=el('sh93friends');if(!b||!S)return;b.innerHTML=['close','except'].includes(S.aud)?'<p class="muted">'+(S.aud==='close'?'اختار المقربين اللي يشوفوا المشاركة':'اختار الأصدقاء اللي مش هيشوفوا المشاركة')+'</p><div style="max-height:230px;overflow:auto">'+(S.friends.length?S.friends.map(id=>'<label class="sh93-aud"><input type="checkbox" value="'+id+'" '+(S.ids.includes(id)?'checked':'')+' onchange="sh93Toggle(this.value,this.checked)"><span>'+esc(((cl.pp||{})[id]||{}).name||'مستخدم')+'</span></label>').join(''):'<p class="muted">مفيش أصدقاء حاليًا.</p>')+'</div>':''}
window.sh93SetAud=k=>{if(S&&labels[k]){S.aud=k;S.ids=[];audFriends()}};
window.sh93Toggle=(id,on)=>{if(!S||!safe(id))return;S.ids=S.ids.filter(x=>x!==id);if(on)S.ids.push(id)};
window.sh93AudienceDone=()=>{if(S?.aud==='close'&&!S.ids.length)return msg('اختار صديق واحد على الأقل');draw()};
window.sh93Publish=async function(){
 remember();if(!S||S.busy)return;if(banStop())return;
 if(S.aud==='close'&&!S.ids.length)return sh93Audience();
 S.busy=true;const b=el('sh93publish');if(b){b.disabled=true;b.textContent='جاري المشاركة…'}
 try{
  await ensureProfile();
  await sb('/rest/v1/service_posts',{method:'POST',prefer:'return=minimal',body:{shared_post_id:S.id,share_reference:true,share_note:S.note,visibility:S.aud,share_audience_ids:S.ids,category:'other',kind:'offer',country:d.country||null,region:d.region||'',city:d.city||'',title:'',body:''}});
  S=null;closeModal();fd.list=null;fd.ts=0;if(fd.u)fd.u.list=null;msg('تمت مشاركة المنشور');refresh();
 }catch(e){msg(sbErr(e).slice(0,120));if(S)S.busy=false;if(b){b.disabled=false;b.textContent='مشاركة الآن'}}
};
window.sh93External=function(mode){
 remember();if(!S)return;const u=link(S.id);
 if(mode==='copy'){copyText(u);return}
 // Share only the link, never a snapshot of private source content.
 if(mode==='wa'&&!window.YOMAK_PI)window.open('https://wa.me/?text='+encodeURIComponent((S.note?S.note+'\n':'')+u),'_blank','noopener');
};
window.sh93Choose=async function(kind){
 remember();if(!S)return;
 openModal(head(kind==='dm'?'إرسال في محادثة':'مشاركة في مجموعة')+'<div id="sh93list"><p class="muted">جاري التحميل…</p></div><button class="secondary" onclick="sh93Back()">رجوع</button>');
 try{
  if(!cl.conv)await loadConv();
  const b=el('sh93list');if(!b||!S)return;
  if(kind==='dm'){
   const rows=(cl.dm||[]).filter(c=>safe(c.id));
   b.innerHTML=rows.length?rows.map(c=>{const uid=c.user_a===cs().uid?c.user_b:c.user_a,p=(cl.pp||{})[uid]||{};return '<button class="sh93-target" onclick="sh93Send(\'dm\',\''+c.id+'\')">'+avHtml(p,36)+'<b>'+esc(p.name||'مستخدم')+'</b><span>إرسال</span></button>'}).join(''):'<p class="muted">ابدأ محادثة مع شخص الأول، وبعدها تقدر تبعتله المنشور من هنا.</p>';
  }else{
   const rows=(cl.groups||[]).filter(g=>cl.mine&&cl.mine[g.id]&&safe(g.id));
   b.innerHTML=rows.length?rows.map(g=>'<button class="sh93-target" onclick="sh93Send(\'group\',\''+g.id+'\')"><b>'+esc(g.name||'مجموعة')+'</b><span>مشاركة</span></button>').join(''):'<p class="muted">انضم لمجموعة الأول.</p>';
  }
 }catch(e){const b=el('sh93list');if(b)b.textContent=sbErr(e)}
};
window.sh93Back=draw;
window.sh93Send=async function(kind,id){
 if(!S||S.busy||!safe(id))return;if(banStop())return;S.busy=true;
 try{
  if(kind==='dm')await sb('/rest/v1/dm_messages',{method:'POST',prefer:'return=minimal',body:{chat_id:id,body:((S.note?S.note+'\n':'')+link(S.id)).slice(0,1000)}});
  else await sb('/rest/v1/posts',{method:'POST',prefer:'return=minimal',body:{group_id:id,body:((S.note?S.note+'\n':'')+link(S.id)).slice(0,1000)}});
  S=null;closeModal();msg(kind==='dm'?'اتبعت في المحادثة':'اتشاركت في المجموعة. لو عليها مراجعة، هتظهر بعد الموافقة');
 }catch(e){if(S)S.busy=false;msg(sbErr(e).slice(0,100))}
};
window.sh93Story=function(){
 remember();if(!S)return;
 openModal(head('مشاركة في قصتك')+'<p class="muted">هتظهر ٢٤ ساعة لأصحابك ومتابعينك حسب إعدادات القصص. الرابط يفتح المنشور لجمهوره المسموح فقط.</p><div class="card" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(S.note||'منشور على يومك')+'</div><button class="primary" onclick="sh93StorySave()">نشر في قصتك</button><button class="secondary" onclick="sh93Back()">رجوع</button>');
};
window.sh93StorySave=async function(){
 if(!S||S.busy)return;if(banStop())return;S.busy=true;
 try{await sb('/rest/v1/stories',{method:'POST',prefer:'return=minimal',body:{user_id:cs().uid,body:((S.note?S.note+'\n':'')+link(S.id)),bg:'#155b50'}});S=null;closeModal();if(cl.st)cl.st.loaded=0;msg('اتنشرت في قصتك')}
 catch(e){if(S)S.busy=false;msg(sbErr(e).slice(0,100))}
};
const oldCard=window.svcCard;
window.svcCard=function(p){
 if(!p?.share_reference)return oldCard.apply(this,arguments).replace(/<button class="eb" onclick="svcRepost\('[^']+'\)">[\s\S]*?<\/button>/g,'');
 let h=oldCard({...p,body:p.share_note||'',title:null,images:[],image:null,video_url:null,poll:null,repost_of:null,repost_from:null,phone:'',menu:[]});
 h=h.replace(/<button class="eb" onclick="svcRepost\('[^']+'\)">[\s\S]*?<\/button>/g,'');
 const src=p.shared_post_id,html='<div class="sh93-source" data-sh93="'+(safe(src)?src:'')+'">'+(cache.has(src)?preview(cache.get(src)):'<p class="muted">جاري تحميل المنشور الأصلي…</p>')+'</div>';
 const idx=h.indexOf('<div class="eng">');if(idx>=0)h=h.slice(0,idx)+html+h.slice(idx);else h=h.replace(/<\/div>$/,html+'</div>');
 if(safe(src)&&!cache.has(src))setTimeout(()=>loadSource(src),0);
 return h;
};
async function loadSource(id){
 if(pending.has(id))return;pending.add(id);
 let p=null;
 try{const rows=await sb('/rest/v1/service_posts?select=*&id=eq.'+id+'&limit=1');p=rows?.[0]||null;if(p)await loadPeople([p.user_id])}catch(e){}
 cache.set(id,p);pending.delete(id);
 document.querySelectorAll('[data-sh93="'+id+'"]').forEach(b=>b.innerHTML=preview(p));
}
// Viewer previews use only escaped, current source data. No owner/admin bypass.
const css=document.createElement('style');css.textContent=`.sh93-ic{vertical-align:-3px;flex:none}.sh93-round span{display:inline-flex;width:44px;height:44px;border-radius:50%;background:#eef1f3;color:#31423f;align-items:center;justify-content:center;margin-bottom:4px}.sh93-title{padding-bottom:12px;border-bottom:1px solid #e5e7eb;text-align:center}.sh93-tag{display:inline-block;background:#eef1f3;color:#31423f;border:0;border-radius:6px;padding:5px 8px;font-size:12px;margin-top:5px}.sh93-note{display:block;border:0;outline:none;resize:vertical;width:100%;background:transparent;color:inherit;padding:16px 0;font:inherit;min-height:90px}.sh93-original{border:1px solid #dfe5e3;border-radius:10px;padding:12px;margin:4px 0 14px}.sh93-original p{margin:8px 0}.sh93 .primary{width:100%}.sh93 hr{border:0;border-top:1px solid #e5e7eb;margin:18px -4px}.sh93 h4{margin:12px 0}.sh93-people,.sh93-actions{display:flex;gap:10px;overflow-x:auto;padding:5px 0 14px}.sh93-actions{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}.sh93-actions .sh93-round{min-width:0}.sh93-round{border:0;background:transparent;color:inherit;min-width:68px;font-size:12px;text-align:center;padding:0}.sh93-round span{display:flex;margin:0 auto 7px;width:48px;height:48px;border-radius:50%;align-items:center;justify-content:center;background:#e9eeec;font-size:24px;color:#155b50}.sh93-aud{display:flex;align-items:center;gap:14px;border-bottom:1px solid #edf0ee;padding:13px 2px;cursor:pointer}.sh93-aud input{width:18px;height:18px;accent-color:#155b50}.sh93-aud span{flex:1}.sh93-target{display:flex;align-items:center;gap:10px;width:100%;padding:12px 0;background:none;color:inherit;border:0;border-bottom:1px solid #eee;text-align:right}.sh93-target b{flex:1}.sh93-target span{color:#155b50}.sh93-source{padding:0 12px}.sh93{max-width:100%;overflow:hidden}`;document.head.appendChild(css);
})();
