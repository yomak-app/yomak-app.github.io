/* YOMAK v153: chat wave 2b, Yomak identity:
   1) 📊 polls inside group chats (chat_polls + chat_poll_votes)
   2) ✏️ per-group nicknames (group_nicknames) shown instead of the name in that group */
(function(){
if(window.__v153)return;window.__v153=1;
const escH=typeof esc==="function"?esc:(s)=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const anum=(typeof an==="function")?an:(n)=>String(n);
/* ================= POLLS ================= */
const PC={}; /* poll_id -> {poll, votes:[], loading, err} */
async function pollFetch(pid){
  const c=PC[pid]||(PC[pid]={poll:null,votes:[],loading:false});
  if(c.loading||c.poll)return;c.loading=true;
  try{
    const pr=await sb("/rest/v1/chat_polls?id=eq."+encodeURIComponent(pid)+"&select=*&limit=1");
    c.poll=pr&&pr[0]||null;
    if(c.poll){const vr=await sb("/rest/v1/chat_poll_votes?poll_id=eq."+encodeURIComponent(pid)+"&select=option_idx,voter&limit=1000");c.votes=vr||[]}
  }catch(e){c.err=1}
  c.loading=false;
  if(typeof mcRedraw==="function")try{mcRedraw(true)}catch(e){}
}
function pollCard(m){
  const pid=(m.body||"").trim();
  const c=PC[pid];
  if(!c||(!c.poll&&!c.err)){pollFetch(pid);return '<small>📊 جاري تحميل الاستطلاع…</small>'}
  if(c.err||!c.poll)return '<small>📊 الاستطلاع ده مش متاح</small>';
  const p=c.poll;const opts=Array.isArray(p.options)?p.options:[];
  const me=(cs()||{}).uid;
  const counts=opts.map(()=>0);const voters=new Set();const mine=new Set();
  c.votes.forEach(v=>{if(counts[v.option_idx]!=null)counts[v.option_idx]++;if(v.voter)voters.add(v.voter);if(v.voter===me)mine.add(v.option_idx)});
  const total=counts.reduce((a,b)=>a+b,0)||1;
  let h='<div class="ykpoll" style="min-width:200px"><b>📊 '+escH(p.question)+'</b>';
  if(p.multi&&!p.closed)h+='<small class="muted">تقدر تختار أكتر من إجابة</small>';
  opts.forEach((o,i)=>{
    const pct=Math.round(counts[i]*100/total);
    const on=mine.has(i);
    h+='<button type="button" '+(p.closed?"disabled":"")+' onclick="pollVote(\''+pid+'\','+i+')" style="display:block;width:100%;margin:5px 0;text-align:right;border:1px solid '+(on?"#1b7a63":"#ddd")+';border-radius:10px;padding:6px 8px;background:linear-gradient(to left,#1b7a6322 '+pct+'%,transparent '+pct+'%);cursor:pointer">'
      +(on?"✅ ":"")+escH(o)+' <small class="muted">'+anum(counts[i])+'</small></button>';
  });
  h+='<small class="muted">'+anum(voters.size)+' صوت'+(p.closed?' · <b>🔒 الاستطلاع اتقفل</b>':'')+'</small>';
  if(!p.closed&&me&&p.creator===me)h+='<button type="button" class="chip" style="margin-top:4px" onclick="pollClose(\''+pid+'\')">🔒 إنهاء الاستطلاع</button>';
  return h+'</div>';
}
window.pollVote=async function(pid,idx){
  const u=(cs()||{}).uid;if(!u)return authModal("login");
  if(typeof banStop==="function"&&banStop())return;
  const c=PC[pid];if(!c||!c.poll||c.poll.closed)return;
  const have=c.votes.some(v=>v.voter===u&&v.option_idx===idx);
  try{
    if(have){await sb("/rest/v1/chat_poll_votes?poll_id=eq."+encodeURIComponent(pid)+"&voter=eq."+u+"&option_idx=eq."+idx,{method:"DELETE"})}
    else{
      if(!c.poll.multi)await sb("/rest/v1/chat_poll_votes?poll_id=eq."+encodeURIComponent(pid)+"&voter=eq."+u,{method:"DELETE"});
      await sb("/rest/v1/chat_poll_votes",{method:"POST",prefer:"return=minimal",body:{poll_id:pid,voter:u,option_idx:idx}});
    }
    c.poll=null;pollFetch(pid);
  }catch(e){msg(sbErr(e).slice(0,90))}
};
window.pollClose=async function(pid){
  try{await sb("/rest/v1/chat_polls?id=eq."+encodeURIComponent(pid),{method:"PATCH",prefer:"return=minimal",body:{closed:true}});
    const c=PC[pid];if(c)c.poll=null;pollFetch(pid);msg("🔒 الاستطلاع اتقفل");
  }catch(e){msg(sbErr(e).slice(0,90))}
};
window.pollCreate=function(){
  const g=(typeof curGroup==="function")&&curGroup();if(!g)return;
  if(!(cs()||{}).uid)return authModal("login");
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>📊 استطلاع جديد</h3>'
   +'<label class="lbl" for="pq">السؤال</label><input id="pq" class="input" maxlength="120" placeholder="مثال: نتقابل إمتى؟">'
   +[1,2,3,4].map(i=>'<input id="po'+i+'" class="input" maxlength="60" placeholder="اختيار '+anum(i)+(i>2?' (اختياري)':'')+'" style="margin-top:6px">').join("")
   +'<label style="display:block;margin-top:8px"><input type="checkbox" id="pm"> تسمح بأكتر من إجابة</label>'
   +'<button class="primary" style="margin-top:10px" onclick="pollSend()">نشر الاستطلاع</button>');
};
window.pollSend=async function(){
  const g=(typeof curGroup==="function")&&curGroup();if(!g)return;
  const q=(document.getElementById("pq").value||"").trim();if(!q)return msg("اكتب السؤال");
  const opts=[1,2,3,4].map(i=>(document.getElementById("po"+i).value||"").trim()).filter(Boolean);
  if(opts.length<2)return msg("لازم اختيارين على الأقل");
  const multi=!!document.getElementById("pm").checked;
  try{
    const r=await sb("/rest/v1/chat_polls",{method:"POST",prefer:"return=representation",body:{group_id:g.id+"",question:q,options:opts,multi:multi}});
    const pid=r&&r[0]&&r[0].id;if(!pid)throw new Error("no id");
    closeModal();
    await dmInsert({kind:"poll",body:pid});
    msg("📊 الاستطلاع اتنشر");
  }catch(e){msg(sbErr(e).slice(0,90))}
};
/* render hook: chain onto dmBody */
if(typeof window.dmBody==="function"&&!window.dmBody.__v153){
  const prev=window.dmBody;
  const nf=function(m){if(m&&m.kind==="poll")return pollCard(m);return prev.apply(this,arguments)};
  nf.__v153=1;if(prev.__v150)nf.__v150=1;
  window.dmBody=nf;
}
/* ================= NICKNAMES ================= */
const NK={}; /* group_id -> {uid: nickname} or "loading" */
async function nkLoad(gid){
  if(NK[gid])return;NK[gid]="loading";
  try{
    const r=await sb("/rest/v1/group_nicknames?group_id=eq."+encodeURIComponent(gid)+"&select=user_id,nickname&limit=500");
    const map={};(r||[]).forEach(x=>{if(x.nickname)map[x.user_id]=x.nickname});
    NK[gid]=map;
    if(typeof mcRedraw==="function")try{mcRedraw(true)}catch(e){}
  }catch(e){delete NK[gid]}
}
if(typeof window.mcName==="function"&&!window.mcName.__v153){
  const prevN=window.mcName;
  const nfN=function(k,t){
    if(k==="g"&&t&&t.user_id){
      const g=(typeof curGroup==="function")&&curGroup();
      if(g){const m=NK[g.id];if(m==="loading"||!m){nkLoad(g.id)}else if(m[t.user_id])return m[t.user_id]}
    }
    return prevN.apply(this,arguments)};
  nfN.__v153=1;window.mcName=nfN;
}
window.nickOpen=function(){
  const g=(typeof curGroup==="function")&&curGroup();if(!g)return;
  const u=(cs()||{}).uid;if(!u)return authModal("login");
  const cur=(NK[g.id]&&NK[g.id]!=="loading"&&NK[g.id][u])||"";
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>✏️ لقبك في الجروب ده</h3>'
   +'<p class="muted">اللقب بيظهر مكان اسمك جوه الجروب ده بس.</p>'
   +'<input id="nkIn" class="input" maxlength="30" placeholder="اكتب اللقب" value="'+escH(cur)+'">'
   +'<div style="display:flex;gap:8px;margin-top:10px"><button class="primary" onclick="nickSave()">حفظ</button>'
   +(cur?'<button class="secondary" onclick="nickClear()">إزالة اللقب</button>':"")+'</div>');
};
window.nickSave=async function(){
  const g=(typeof curGroup==="function")&&curGroup();const u=(cs()||{}).uid;if(!g||!u)return;
  const v=(document.getElementById("nkIn").value||"").trim();if(!v)return msg("اكتب اللقب");
  try{
    await sb("/rest/v1/group_nicknames",{method:"POST",prefer:"return=minimal,resolution=merge-duplicates",body:{group_id:g.id+"",user_id:u,nickname:v}});
    NK[g.id]=null;nkLoad(g.id);closeModal();msg("✏️ اللقب اتسجل");
  }catch(e){msg(sbErr(e).slice(0,90))}
};
window.nickClear=async function(){
  const g=(typeof curGroup==="function")&&curGroup();const u=(cs()||{}).uid;if(!g||!u)return;
  try{
    await sb("/rest/v1/group_nicknames?group_id=eq."+encodeURIComponent(g.id+"")+"&user_id=eq."+u,{method:"DELETE"});
    NK[g.id]=null;nkLoad(g.id);closeModal();msg("اتشال اللقب");
  }catch(e){msg(sbErr(e).slice(0,90))}
};
/* inject 📊 and ✏️ into the group actions row (after the 🎨 button) */
function injectPoll(){
  document.querySelectorAll('button[aria-label="لون المحادثة"]:not([data-poll])').forEach(function(b){
    if(b.closest("#mcTop"))return; /* DM bar: polls are group-only */
    b.dataset.poll=1;
    const mk=function(txt,lbl,fn){const x=document.createElement("button");x.type="button";x.className=b.className;x.setAttribute("aria-label",lbl);x.textContent=txt;x.onclick=fn;return x};
    const p=mk("📊","استطلاع في الجروب",window.pollCreate);
    const n=mk("✏️","لقبك في الجروب",window.nickOpen);
    b.insertAdjacentElement("afterend",n);
    b.insertAdjacentElement("afterend",p);
  });
}
new MutationObserver(injectPoll).observe(document.documentElement,{childList:true,subtree:true});
})();
