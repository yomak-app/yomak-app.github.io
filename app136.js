/* YOMAK v191: لا يظهر حساب غير حسابك عند فتح التطبيق ولو لثانية.
   المشكلة: عند فتح التطبيق كان اسم الحساب في شاشة الكتابة وشريط الترحيب ورأس الصفحة
   يُعرض من الاسم المحفوظ في جلسة الدخول أو من اسم التسجيل الأول على الجهاز، لمدة 2-3
   ثوانٍ لحين وصول الملف الشخصي من السيرفر؛ فإن كان المحفوظ قديمًا (حساب سابق أو اسم
   اتغيّر من جهاز آخر) ظهرت هوية غير صحيحة عند كل فتح.
   الحل: لقطة موثوقة للملف الشخصي لكل حساب على حدة (yk_prof_<uid>، من بيانات السيرفر
   فقط) تُزرع في cl.me قبل أول رسمة، وتُحدَّث من السيرفر فور الفتح، ويُصحَّح منها اسم
   الجلسة واسم الجهاز وسطر الترحيب. لا تُعرض بيانات حساب لحساب آخر أبدًا: اللقطة
   مربوطة برقم الحساب. */
(function(){
"use strict";
const AVJ=/^data:image\/jpeg;base64,/;
const K=u=>"yk_prof_"+u;
function sess(){try{return typeof cs==="function"?cs():null}catch(e){return null}}
function rd(u){try{const x=JSON.parse(localStorage.getItem(K(u))||"null");return x&&x.id===u&&typeof x.name==="string"?x:null}catch(e){return null}}
function wr(p){try{if(p&&p.id)localStorage.setItem(K(p.id),JSON.stringify({id:p.id,name:(p.name||"").slice(0,40),username:p.username||null,avatar:AVJ.test(p.avatar||"")?p.avatar:null,city:p.city||null,country:p.country||null,bio:(p.bio||"").slice(0,200),verified:!!p.verified}))}catch(e){}}
function heal(p){if(!p||!p.name)return;
  try{const s=sess();if(s&&s.uid===p.id&&s.name!==p.name){s.name=p.name;setCs(s)}}catch(e){}
  try{if(typeof d!=="undefined"&&d&&d.name!==p.name){d.name=p.name;if(typeof save==="function")save()}}catch(e){}
  try{if(typeof el==="function"){const h=el("hello");if(h)h.textContent="أهلاً يا "+p.name+" 👋"}}catch(e){}}
function paint(){try{if(typeof render==="function")render()}catch(e){}}
function use(p){if(!p||!p.id)return;cl.me=p;cl.pp[p.id]=p;wr(p);heal(p);paint()}
(function boot(){const s=sess();if(!s||!s.uid)return;
  const c=rd(s.uid);
  if(c&&(!cl.me||cl.me.id!==s.uid)){cl.me=c;cl.pp[s.uid]=c;heal(c);paint()}
  if(typeof loadMe==="function")Promise.resolve(loadMe()).then(()=>{
    if(cl.me&&cl.me.id===s.uid)use(cl.me);
    else if(!cl.me&&c){cl.me=c;cl.pp[s.uid]=c;paint()}
  }).catch(()=>{})})();
})();
