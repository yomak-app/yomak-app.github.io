/* v115: Facebook-style About editor. Sections (work, education, current city, hometown, birth date, relationship, website), each with an audience chip: public, friends of friends, friends, close friends, hide from..., only show to..., only me. Enforced on the server by get_profile_info. */
(function(){
if(typeof piEdit!=="function"||typeof formModal!=="function")return;
const AUD=[["public","العامة","أي شخص على يومك أو من خارجه","🌐"],["fof","أصدقاء الأصدقاء","أصدقاء أصدقائك","👥"],["friends","الأصدقاء","الأصدقاء على يومك","👤"],["close","الأصدقاء المقربون","اختار قائمتك","⭐"],["except","عدم العرض على...","تحديد أصدقاء","🚫"],["only","عرض فقط على...","تحديد أصدقاء","🎯"],["me","أنا فقط","","🔒"]];
const AL=Object.fromEntries(AUD.map(a=>[a[0],a]));
const REL={single:"أعزب/عزباء",engaged:"مخطوب/ة",married:"متزوج/ة"};
const F=["work","study","city","hometown","relationship","website","birthdate"];
let A={aud:{},ids:{}},FR=null;
const st=document.createElement("style");st.textContent=`
.y98s{border:1px solid #dadde1;border-radius:12px;padding:12px;margin:10px 0;background:#fff}
.y98s h4{margin:0 0 6px;font-size:16px;display:flex;justify-content:space-between;align-items:center}
.y98chip{border:0;background:#e4e6eb;border-radius:8px;padding:6px 10px;font-weight:700;font-size:13px;cursor:pointer;display:inline-flex;gap:4px;align-items:center}
.y98r{display:flex;gap:6px;align-items:center;margin-top:6px}
.y98r label{font-size:14px}
#y98pk{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100000;display:flex;align-items:flex-end;justify-content:center}
#y98pk .bx{background:#fff;width:100%;max-width:520px;border-radius:16px 16px 0 0;max-height:85vh;display:flex;flex-direction:column}
#y98pk h3{text-align:center;margin:0;padding:14px;border-bottom:1px solid #dadde1;font-size:17px}
#y98pk .ls{overflow:auto;padding:6px 10px}
#y98pk .op{display:flex;gap:10px;align-items:center;padding:10px 6px;border-radius:8px;cursor:pointer}
#y98pk .op:hover{background:#f0f2f5}
#y98pk .op i{font-style:normal;font-size:20px;width:28px;text-align:center}
#y98pk .op div{flex:1}#y98pk .op small{display:block;color:#65676b}
#y98pk .fr{display:flex;gap:8px;align-items:center;padding:6px;border-bottom:1px solid #f0f2f5}
#y98pk .ft{padding:10px}#y98pk .ft button{width:100%}`;
document.head.appendChild(st);
const E=x=>typeof esc==="function"?esc(x):String(x||"").replace(/[<>&"]/g,"");
const chipHtml=f=>{const a=AL[A.aud[f]]||AL.public;const n=(A.ids[f]||[]).length;return a[3]+" "+a[1]+((["close","except","only"].includes(a[0])&&n)?" ("+n+")":"")};
function redrawChips(){document.querySelectorAll(".y98chip").forEach(b=>{b.innerHTML=chipHtml(b.dataset.f)})}
const chip=f=>'<button type="button" class="y98chip" data-f="'+f+'" onclick="y98pick(\''+f+'\')">'+chipHtml(f)+"</button>";
async function friends(){if(FR)return FR;try{const r=await sb("/rest/v1/rpc/user_friends",{method:"POST",body:{u:cs().uid}})||[];FR=r.map(x=>typeof x==="string"?x:x.id||x.user_id).filter(x=>/^[0-9a-f-]{36}$/i.test(x||""));if(typeof loadPeople==="function")await loadPeople(FR)}catch(e){FR=[]}return FR}
window.y98pick=async function(f){
  let cur=A.aud[f]||"public",sel=new Set(A.ids[f]||[]);
  const o=document.createElement("div");o.id="y98pk";document.body.appendChild(o);
  const draw=async()=>{
    const lst=["close","except","only"].includes(cur);let fl="";
    if(lst){const ids=await friends();fl='<div class="fl">'+(ids.length?ids.map(i=>{const p=(window.cl&&cl.pp&&cl.pp[i])||{};return'<label class="fr"><input type="checkbox" data-i="'+i+'"'+(sel.has(i)?" checked":"")+"> "+E(p.name||"مستخدم")+"</label>"}).join(""):'<p class="muted" style="padding:8px">مفيش أصدقاء لسه</p>')+"</div>"}
    o.innerHTML='<div class="bx"><h3>تحديد الجمهور</h3><div class="ls">'+(f==="birthdate"?'<p class="muted" style="padding:6px">قد يظهر تاريخ ميلادك في الموجز وعلى ملفك الشخصي وفي نتائج البحث.</p>':"")+AUD.filter(a=>f!=="birthdate"||["public","fof","friends","close","me"].includes(a[0])).map(a=>'<div class="op" data-a="'+a[0]+'"><i>'+a[3]+"</i><div><b>"+a[1]+"</b>"+(a[2]?"<small>"+a[2]+"</small>":"")+'</div><input type="radio" name="y98a"'+(cur===a[0]?" checked":"")+"></div>").join("")+fl+'</div><div class="ft"><button class="primary" id="y98ok">تم</button></div></div>';
    o.querySelectorAll(".op").forEach(x=>x.onclick=()=>{cur=x.dataset.a;draw()});
    o.querySelectorAll(".fl input").forEach(x=>x.onchange=()=>{x.checked?sel.add(x.dataset.i):sel.delete(x.dataset.i)});
    o.querySelector("#y98ok").onclick=()=>{A.aud[f]=cur;A.ids[f]=["close","except","only"].includes(cur)?[...sel]:[];o.remove();redrawChips()}};
  o.onclick=e=>{if(e.target===o)o.remove()};draw()};
const v=id=>((document.getElementById(id)||{}).value||"").trim();
const c=id=>!!(document.getElementById(id)||{}).checked;
window.piEdit=function(){
  const me=cs().uid,p=cl.pi[me]||{},ab=p.about||{},w=ab.work||{},s=ab.study||{};
  A={aud:{},ids:{}};F.forEach(f=>{const x=(p.privacy||{})[f];A.aud[f]=AL[x]?x:(f==="birthdate"?"fof":"public");A.ids[f]=Array.isArray((p.privacy_ids||{})[f])?p.privacy_ids[f].slice():[]});
  const yr=(id,val,ph)=>'<input id="'+id+'" class="input" type="number" inputmode="numeric" min="1950" max="2100" placeholder="'+ph+'" value="'+E(val||"")+'" style="max-width:110px">';
  const sec=(t,f,body)=>'<div class="y98s"><h4><span>'+t+"</span>"+chip(f)+"</h4>"+body+"</div>";
  const h=sec("العمل","work",inp("y98co","الشركة (مطلوب)",w.company||"",{max:60})+inp("y98po","الوظيفة (مطلوب)",w.position||"",{max:60})+'<div class="y98r"><span>الفترة الزمنية: من</span>'+yr("y98wf",w.from,"السنة")+'</div><div class="y98r"><input type="checkbox" id="y98wc"'+(w.current?" checked":"")+'><label for="y98wc">أعمل هنا حاليًا</label></div>'+inp("y98wcity","المدينة/البلدة",w.city||"",{max:60}))
   +sec("التعليم","study",inp("y98col","اسم الكلية أو الجامعة (مطلوب)",s.college||"",{max:70})+'<div class="y98r">'+yr("y98sf",s.from,"من سنة")+"<span>إلى</span>"+yr("y98st",s.to,"إلى سنة")+'</div><div class="y98r"><input type="checkbox" id="y98sg"'+(s.grad?" checked":"")+'><label for="y98sg">متخرج</label></div>'+inp("y98maj","التخصص",s.major||"",{max:60}))
   +sec("المدينة الحالية","city",inp("y98city","المدينة الحالية",p.city||"",{max:80}))
   +sec("مكان المنشأ","hometown",inp("piHome","مكان المنشأ",p.hometown||"",{max:80}))
   +sec("تاريخ الميلاد","birthdate",'<input id="piBd" class="input" type="date" value="'+E(p.birthdate||"")+'" aria-label="تاريخ الميلاد">')
   +sec("الحالة الاجتماعية","relationship",'<select id="piRel" class="input"><option value="">—</option>'+Object.keys(REL).map(k=>'<option value="'+k+'"'+(p.relationship===k?" selected":"")+">"+REL[k]+"</option>").join("")+"</select>")
   +sec("الموقع الإلكتروني","website",inp("piWeb","الموقع",p.website||"",{max:120}));
  formModal("حول",'<p class="muted">اختار مين يشوف كل قسم. الافتراضي: العامة.</p>'+h,async()=>{
    try{
      const co=v("y98co"),po=v("y98po"),col=v("y98col");
      if((co||po||v("y98wf"))&&!(co&&po)){msg("اكتب الشركة والوظيفة");return false}
      if((v("y98sf")||v("y98st")||v("y98maj"))&&!col){msg("اكتب اسم الكلية");return false}
      const bd=v("piBd");if(bd&&(!/^\d{4}-\d{2}-\d{2}$/.test(bd)||bd<"1900-01-01"||bd>new Date().toISOString().slice(0,10))){msg("تاريخ الميلاد غير صحيح");return false}
      await ensureProfile();
      const about={};if(co)about.work={company:co,position:po,from:v("y98wf").slice(0,4),current:c("y98wc"),city:v("y98wcity")};
      if(col)about.study={college:col,from:v("y98sf").slice(0,4),to:v("y98st").slice(0,4),grad:c("y98sg"),major:v("y98maj")};
      const privacy={},ids={};F.forEach(f=>{privacy[f]=AL[A.aud[f]]?A.aud[f]:"public";if(["close","except","only"].includes(privacy[f]))ids[f]=(A.ids[f]||[]).slice(0,500)});
      await sb("/rest/v1/profile_info?on_conflict=user_id",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{user_id:me,work:co?(po+" في "+co).slice(0,80):"",study:col?(col+(v("y98maj")?" · "+v("y98maj"):"")).slice(0,80):"",city:v("y98city")||null,hometown:val("piHome"),relationship:val("piRel")||null,website:val("piWeb"),birthdate:bd||null,about:about,privacy:privacy,privacy_ids:ids,updated_at:new Date().toISOString()}});
      closeModal();delete cl.pi[me];msg("تم ✅");renderPage()}catch(e){msg(sbErr(e).slice(0,90))}return false},{save:"حفظ"})};
})();
