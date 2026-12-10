/* YOMAK v191-v192: لا يظهر حساب غير حسابك عند فتح التطبيق ولو لثانية.
   المشكلة: عند فتح التطبيق كان اسم الحساب في صندوق الكتابة وشريط الترحيب ورأس الصفحة
   يُعرض من الاسم المحفوظ في جلسة الدخول أو من اسم التسجيل الأول على الجهاز، لحين وصول
   الملف الشخصي من السيرفر؛ فإن كان المحفوظ قديمًا (حساب سابق أو اسم اتغيّر من جهاز
   آخر) ظهرت هوية غير صحيحة عند كل فتح.
   الحل: (1) لقطة موثوقة للملف الشخصي لكل حساب على حدة (yk_prof_<uid>، من بيانات
   السيرفر فقط) تُزرع قبل أول رسمة وتُحدَّث فور الفتح، ويُصحَّح منها اسم الجلسة واسم
   الجهاز وسطر الترحيب. (2) قبل أول تحقق من السيرفر وبدون لقطة: حالة محايدة — لا يُعرض
   اسم الجلسة ولا اسم الجهاز أبدًا (cs() ترجع اسمًا فارغًا، والترحيب بدون اسم، وصندوق
   الكتابة «بم تفكر؟») لحد ما السيرفر يأكد الحساب. اللقطة مربوطة برقم الحساب، فلا
   تُعرض بيانات حساب لحساب آخر أبدًا. لو مفيش نت: تفضل الحالة المحايدة بدل اسم قديم. */
(function(){
"use strict";
const AVJ=/^data:image\/jpeg;base64,/;
const K=u=>"yk_prof_"+u;
let okUid=null;
function sess(){try{return typeof cs==="function"?cs():null}catch(e){return null}}
function idOk(){const s=sess();return !!(s&&okUid===s.uid)}
function rd(u){try{const x=JSON.parse(localStorage.getItem(K(u))||"null");return x&&x.id===u&&typeof x.name==="string"?x:null}catch(e){return null}}
function wr(p){try{if(p&&p.id)localStorage.setItem(K(p.id),JSON.stringify({id:p.id,name:(p.name||"").slice(0,40),username:p.username||null,avatar:AVJ.test(p.avatar||"")?p.avatar:null,city:p.city||null,country:p.country||null,bio:(p.bio||"").slice(0,200),verified:!!p.verified}))}catch(e){}}
function heal(p){if(!p||!p.name)return;
  try{const s=sess();if(s&&s.uid===p.id&&s.name!==p.name){s.name=p.name;setCs(s)}}catch(e){}
  try{if(typeof d!=="undefined"&&d&&d.name!==p.name){d.name=p.name;if(typeof save==="function")save()}}catch(e){}
  try{if(typeof el==="function"){const h=el("hello");if(h)h.textContent="أهلاً يا "+p.name+" 👋"}}catch(e){}}
function paint(){try{if(typeof render==="function")render()}catch(e){}}
function use(p){if(!p||!p.id)return;okUid=p.id;cl.me=p;cl.pp[p.id]=p;wr(p);heal(p);paint()}
/* hide the stale session name everywhere until the account is verified */
try{if(typeof cs==="function"&&!cs.__yk){const _cs=cs;const w=function(){const s=_cs();if(!s||s.name===""||okUid===s.uid)return s;const c={};for(const k in s)c[k]=s[k];c.name="";return c};w.__yk=1;window.cs=w}}catch(e){}
/* neutral greeting + composer on home until verified */
try{if(typeof feedHome==="function"&&!feedHome.__yk){const _fh=feedHome;const w=function(){let h=_fh.apply(this,arguments);try{const s=sess();if(s&&!idOk()){
  h=h.replace(/بم تفكر يا[^؟<]*؟/,"بم تفكر؟");
  if(typeof d!=="undefined"&&d.name){const n=(typeof esc==="function"?esc(d.name):d.name);h=h.split(" يا "+n+" ☀️").join(" ☀️")}}}catch(e){}
  return h};w.__yk=1;window.feedHome=w}}catch(e){}
/* neutral "logged in as" bar until verified */
try{if(typeof whoBar==="function"&&!whoBar.__yk){const _wb=whoBar;const w=function(){const s=sess();if(s&&!idOk())return '<p class="muted">جاري التحقق من الحساب…</p>';return _wb.apply(this,arguments)};w.__yk=1;window.whoBar=w}}catch(e){}
(function boot(){const s=sess();if(!s||!s.uid)return;
  const c=rd(s.uid);
  if(c){okUid=s.uid;if(!cl.me||cl.me.id!==s.uid){cl.me=c;cl.pp[s.uid]=c}heal(c);paint()}
  else{try{if(typeof el==="function"){const h=el("hello");if(h)h.textContent="أهلاً بيك 👋"}}catch(e){}paint()}
  if(typeof loadMe==="function")Promise.resolve(loadMe()).then(()=>{
    if(cl.me&&cl.me.id===s.uid)use(cl.me);
    else if(!cl.me&&c){okUid=s.uid;cl.me=c;cl.pp[s.uid]=c;paint()}
  }).catch(()=>{})})();
})();
