/* v101: profile page rebuilt on a personal-profile layout (header, tabs, two columns). Layout reference only; own branding. */
(function(){
if(typeof PAGES==="undefined"||!PAGES.user||typeof svcCard!=="function"||typeof avHtml!=="function")return;
const P={tab:"all",uid:"",fr:{},rl:{}};
const TABS=[["all","الكل"],["about","حول"],["friends","الأصدقاء"],["photos","الصور"],["reels","ريلز"],["more","المزيد"]];
const REL={single:"أعزب/عزباء",engaged:"مخطوب/ة",married:"متزوج/ة"};
const VID=/^https:\/\/[a-z0-9.-]+\.supabase\.co\//;
const q=s=>{const x=document.createElement("style");x.textContent=s;document.head.appendChild(x)};
q(".p9{max-width:980px;margin:0 auto}.p9 .cv{height:150px;background:#dfe9e6;border-radius:0 0 12px 12px}.p9 .hd{display:flex;gap:14px;align-items:flex-end;padding:0 14px;margin-top:-44px;flex-wrap:wrap}.p9 .hd .av{width:104px!important;height:104px!important;font-size:46px!important;border:4px solid var(--bg,#fff)}.p9 .nm{flex:1;min-width:150px;padding-bottom:6px}.p9 .nm b{font-size:22px;display:block}.p9 .nm a{color:#65676b;font-size:14px;cursor:pointer}.p9 .ac{display:flex;gap:8px;padding-bottom:8px;flex-wrap:wrap}.p9 .bt{border:0;border-radius:8px;padding:9px 14px;font-weight:700;font-family:inherit;background:#e4e6eb;color:#050505}.p9 .bt.pr{background:var(--g,#155b50);color:#fff}.p9 .tb{scrollbar-width:none;display:flex;gap:2px;overflow-x:auto;border-top:1px solid #dadde1;margin-top:12px;padding:0 6px;background:var(--card,#fff)}.p9 .tb button{border:0;background:none;padding:13px 14px;font-family:inherit;font-weight:700;color:#65676b;border-bottom:3px solid transparent;white-space:nowrap}.p9 .tb button.on{color:var(--g,#155b50);border-bottom-color:var(--g,#155b50)}.p9 .bd{display:grid;grid-template-columns:1fr;gap:12px;padding:12px 8px}@media(min-width:820px){.p9 .bd.two{grid-template-columns:5fr 4fr}.p9 .bd.two .sd{order:2}}.p9 .bx{background:var(--card,#fff);border-radius:10px;padding:14px;box-shadow:0 1px 2px rgba(0,0,0,.12);margin-bottom:12px}.p9 .bx h3{margin:0 0 10px;font-size:18px;display:flex;justify-content:space-between;align-items:center}.p9 .bx h3 a{font-size:14px;color:var(--g,#155b50);font-weight:600;cursor:pointer}.p9 .gr{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.p9 .gr .im{aspect-ratio:1;object-fit:cover;width:100%;border-radius:8px;background:#e4e6eb}.p9 .fc{text-align:center;font-size:13px;font-weight:600;cursor:pointer}.p9 .fc .av{width:100%!important;height:auto!important;aspect-ratio:1;border-radius:8px}.p9 .gr.big{grid-template-columns:repeat(2,1fr)}@media(min-width:600px){.p9 .gr.big{grid-template-columns:repeat(3,1fr)}}.p9 .rw{padding:6px 0;font-size:15px}.p9 input.sr{width:100%;box-sizing:border-box;border:1px solid #dadde1;border-radius:20px;padding:9px 14px;margin-bottom:10px;font-family:inherit}");
const rr=()=>{if(typeof refresh==="function")refresh();else renderPage()};
const U=id=>(cl.pp&&cl.pp[id])||{};
const idsOf=u=>P.fr[u]&&P.fr[u].ids||[];
function loadFr(u){if(P.fr[u])return;P.fr[u]={ids:[],busy:1};sb("/rest/v1/rpc/user_friends",{method:"POST",body:{u:u}}).then(async r=>{const ids=(Array.isArray(r)?r:[]).map(x=>typeof x==="string"?x:x&&(x.id||x.user_id)).filter(x=>UUID_RE.test(x||""));try{await loadPeople(ids)}catch(e){}P.fr[u]={ids:ids};rr()}).catch(()=>{P.fr[u]={ids:[]};rr()})}
function loadRl(u){if(P.rl[u])return;P.rl[u]={list:[],busy:1};sb("/rest/v1/reels?select=id,video_url,caption&user_id=eq."+u+"&order=id.desc&limit=30").then(r=>{P.rl[u]={list:(r||[]).filter(x=>VID.test(x.video_url||""))};rr()}).catch(()=>{P.rl[u]={list:[]};rr()})}
const posts=u=>(fd.u&&fd.u.id===u&&fd.u.list)||null;
const photosOf=u=>{const l=posts(u)||[],o=[];l.forEach(p=>{(Array.isArray(p.images)?p.images:[]).concat(p.image?[p.image]:[]).forEach(x=>{if(imgOk(x))o.push(x)})});return o};
function details(u,mine){const p=cl.pi&&cl.pi[u];if(!p){if(typeof piLoad==="function")piLoad(u);return'<p class="muted">جاري التحميل…</p>'}
 const pr=U(u),rows=[["💼",p.work],["🎓",p.study],["🏠",p.hometown],["❤️",REL[p.relationship]],["🌐",p.website],["📍",[pr.city,pr.country].filter(Boolean).join("، ")]].filter(r=>r[1]);
 return rows.length?rows.map(r=>'<div class="rw">'+r[0]+" "+esc(r[1])+"</div>").join(""):'<p class="muted">لا توجد معلومات للعرض</p>'}
function frGrid(u,n,all){const ids=idsOf(u).slice(0,n||9);if(!ids.length)return'<p class="muted">'+(P.fr[u]&&P.fr[u].busy?"جاري التحميل…":"لا يوجد أصدقاء للعرض")+"</p>";
 return'<div class="gr'+(all?" big":"")+'">'+ids.map(i=>{const x=U(i);return'<div class="fc" data-n="'+esc((x.name||"").toLowerCase())+'" onclick="openUser(\''+sid(i)+'\')">'+avHtml({...x,id:i},90)+"<div>"+esc(x.name||"مستخدم")+"</div></div>"}).join("")+"</div>"}
window.p89tab=t=>{P.tab=t;rr();try{window.scrollTo(0,0)}catch(e){}};
window.p89f=v=>{v=(v||"").toLowerCase();document.querySelectorAll(".p9 .fc").forEach(e=>{e.style.display=(e.dataset.n||"").includes(v)?"":"none"})};
function more(mine){if(!mine)return'<div class="bx"><p class="muted">لا يوجد المزيد</p></div>';let h="";try{h=profCoreList()}catch(e){}return'<div class="bx"><div style="display:flex;gap:8px;flex-wrap:wrap">'+(cl.admin?'<button class="bt" onclick="openPage(\'admin\')">🛡️ الإدارة</button>':"")+'<button class="bt" onclick="sbLogout()">خروج</button></div></div>'+h}
function view(u,mine,t){
 if(P.uid!==u){P.uid=u;P.tab="all"}
 loadFr(u);if(P.tab==="reels")loadRl(u);
 const pi=cl.pi&&cl.pi[u],n=pi&&pi._fr?pi._fr.length:idsOf(u).length;
 const nm=esc(t.name||"مستخدم")+(typeof vfMark==="function"?vfMark(t):"");
 const first=esc((t.name||"").split(" ")[0]);
 const acts=mine?'<button class="bt pr" onclick="newPost()">＋ منشور جديد</button><button class="bt" onclick="profileModal()">✏️ تعديل الملف الشخصي</button>':'<button class="bt pr" onclick="svcChat(\''+sid(u)+'\')">💬 مراسلة</button>';
 let h='<div class="p9"><div class="cv"></div><div class="hd">'+avHtml({...t,id:u},104)+'<div class="nm"><b>'+nm+"</b>"+(t.username?'<small class="muted">@'+esc(t.username)+"</small><br>":"")+'<a onclick="p89tab(\'friends\')">'+an(n)+" صديق</a></div><div class=\"ac\">"+acts+"</div></div>";
 if(t.bio)h+='<p style="padding:0 14px;margin:8px 0 0">'+esc(t.bio)+"</p>";
 h+='<div class="tb">'+TABS.map(x=>'<button class="'+(P.tab===x[0]?"on":"")+'" onclick="p89tab(\''+x[0]+'\')">'+x[1]+"</button>").join("")+"</div>";
 const ps=posts(u),list=ps===null?'<p class="muted">جاري التحميل…</p>':ps.length?ps.map(svcCard).join(""):'<div class="card empty"><b>لا توجد منشورات</b></div>';
 const ph=photosOf(u);
 if(P.tab==="all"){
  const comp=mine?'<div class="bx"><div style="display:flex;gap:10px;align-items:center">'+avHtml({...t,id:u},40)+'<button class="cbtn" style="flex:1;text-align:start" onclick="newPost()">بم تفكر يا '+first+"؟</button></div></div>":"";
  h+='<div class="bd two"><div class="sd"><div class="bx"><h3>التفاصيل'+(mine?'<a onclick="piEdit()">✏️ تعديل</a>':"")+"</h3>"+details(u,mine)+'</div><div class="bx"><h3>الأصدقاء <a onclick="p89tab(\'friends\')">عرض الكل</a></h3><div class="muted" style="margin-bottom:8px">'+an(n)+" صديق</div>"+frGrid(u,9)+'</div><div class="bx"><h3>الصور <a onclick="p89tab(\'photos\')">عرض الكل</a></h3>'+(ph.length?'<div class="gr">'+ph.slice(0,9).map(s=>'<img class="im" loading="lazy" alt="" src="'+s+'">').join("")+"</div>":'<p class="muted">لا توجد صور</p>')+'</div></div><div class="mn">'+comp+'<div class="bx" style="padding:10px 14px"><h3 style="margin:0">المنشورات</h3></div>'+list+"</div></div>"}
 else if(P.tab==="about")h+='<div class="bd"><div class="bx"><h3>حول'+(mine?'<a onclick="piEdit()">✏️ تعديل</a>':"")+"</h3>"+details(u,mine)+"</div></div>";
 else if(P.tab==="friends")h+='<div class="bd"><div class="bx"><h3>الأصدقاء</h3><input class="sr" placeholder="بحث" oninput="p89f(this.value)">'+frGrid(u,200,1)+"</div></div>";
 else if(P.tab==="photos")h+='<div class="bd"><div class="bx"><h3>الصور</h3>'+(ph.length?'<div class="gr big">'+ph.map(s=>'<img class="im" loading="lazy" alt="" src="'+s+'">').join("")+"</div>":'<p class="muted">'+(ps===null?"جاري التحميل…":"لا توجد صور")+"</p>")+"</div></div>";
 else if(P.tab==="reels"){const r=P.rl[u];h+='<div class="bd"><div class="bx"><h3>ريلز</h3>'+(r&&r.list.length?'<div class="gr big">'+r.list.map(x=>'<video class="im" controls playsinline preload="metadata" src="'+x.video_url+'#t=0.5"></video>').join("")+"</div>":'<p class="muted">'+(r&&r.busy?"جاري التحميل…":"لا توجد ريلز")+"</p>")+"</div></div>"}
 else h+='<div class="bd">'+more(mine)+"</div>";
 return h+"</div>"}
const oldRender=PAGES.user.render;
PAGES.user.render=function(e){if(!cs())return authCard();const t=cl.pp[e.id];if(!t)return oldRender.apply(this,arguments);return view(e.id,false,t)};
const oldProfile=window.profile;
window.profile=function(){const s=cs();if(!s)return oldProfile.apply(this,arguments);cl.me||cl.meTs||loadMe();const t={...cl.me||{name:s.name},id:s.uid};(fd.u.id!==s.uid||null===fd.u.list&&!fd.u.busy)&&setTimeout(()=>loadUserPosts(s.uid),0);
 return(banActive()?'<div class="card alertbox"><b>⛔ '+esc(banMsg())+'</b><div style="margin-top:8px"><button class="bt" onclick="appealModal()">تقديم اعتراض</button></div></div>':"")+view(s.uid,true,t)};
})();
