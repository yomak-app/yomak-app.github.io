/* v111: bank statement PDF import for Office Accounts. Runs fully on the device (pdf.js bundled with the site, no upload, no server call). Adds transactions to the private ledger with the exact fee per operation, skips duplicates, checks the totals against the statement header. */
(function(){
const K=window.ykLedgerCalc;if(!K||!K.ui)return;
const U=()=>K.ui(),L=()=>K.state();
/* ---------- text normalisation ---------- */
const CTRL=/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c\ufeff]/g;
function norm(s){return String(s||"").normalize("NFKC").replace(CTRL,"").replace(/[\u064b-\u065f\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[\u06f0-\u06f9]/g,d=>String(d.charCodeAt(0)-1776)).replace(/\s+/g," ").trim()}
const rev=s=>[...s].reverse().join("");
function has(s,re){return re.test(s)||re.test(rev(s))}
const AMT=/-?\d[\d,]*\.\d{2}(?!\d)/g;
const num=x=>parseFloat(String(x).replace(/,/g,""));
const DATE=/(\d{4})\/(\d{1,2})\/(\d{1,2})/;
const TIME=/(\d{1,2}):(\d{2})(?::(\d{2}))?/;
const R2=x=>Math.round((Number(x)||0)*100)/100;
/* ---------- classify a description ---------- */
function kind(desc,cr,db){const s=norm(desc);
  if(has(s,/رسوم/))return"fee";
  if(has(s,/(حواله|حوالات|تحويل).*(صادر)/)||has(s,/(صادر).*(حواله|حوالات|تحويل)/))return"transfer";
  if(has(s,/(حواله|حوالات|تحويل).*(وارد)/)||has(s,/(وارد).*(حواله|حوالات|تحويل)/))return"incoming";
  if(has(s,/ايداع/))return"deposit";
  if(has(s,/سحب/))return"withdraw";
  if(has(s,/تحويل|حواله|حوالات/))return db>0?"transfer":"incoming";
  if(has(s,/شراء|نقاط البيع/))return"pos";
  if(has(s,/رواتب|مداد/))return"payroll";
  if(has(s,/سداد|فواتير/))return"bill";
  return"other"}
/* ---------- parse: lines (reading order, pages concatenated) -> entries + header ---------- */
function parseLines(lines){
  const ls=lines.map(x=>norm(x)).filter(Boolean);
  const isA=(t)=>{const m=t.match(AMT);return m&&m.length>=3};
  const idx=[];ls.forEach((t,i)=>{if(isA(t))idx.push(i)});
  /* header values (before the first amounts line) */
  const head=ls.slice(0,idx.length?idx[0]:ls.length);
  const hv=(re)=>{for(let i=0;i<head.length;i++){const t=head[i];if(has(t,re)){let m=t.match(/-?\d[\d,]*(?:\.\d+)?/g)||[];m=m.filter(x=>!/^\d{4}$/.test(x)||/[.,]/.test(x));if(m.length)return num(m[m.length-1]);for(const j of[i+1,i-1]){const m2=(head[j]||"").match(/-?\d[\d,]*(?:\.\d+)?/g);if(m2&&m2.length)return num(m2[m2.length-1])}}}return null};
  const header={open:hv(/opening balance|الرصيد الافتتاحي|رصيد افتتاحي|الرصيد السابق/i),close:hv(/closing balance|الرصيد الختامي|رصيد ختامي|الرصيد النهائي/i),nDep:hv(/number of deposits|عدد الايداعات|عدد عمليات الايداع/i),nWd:hv(/number of withdrawals|عدد السحوبات|عدد عمليات السحب/i),totDep:hv(/total deposits|اجمالي الايداعات|مجموع الايداعات/i),totWd:hv(/total withdrawals|اجمالي السحوبات|مجموع السحوبات/i)};
  const raw=[];
  idx.forEach((ai,k)=>{
    const nxt=k+1<idx.length?idx[k+1]:ls.length+2;
    const at=ls[ai];const nums=(at.match(AMT)||[]).slice(0,3).map(num);
    const ar=at.replace(AMT,"").replace(/SAR|ر\.?س|ريال/gi,"").replace(/[\s|:-]+/g," ").trim();
    const pv=ai>0?ls[ai-1]:"";let desc=(pv&&!DATE.test(pv)&&!isA(pv)&&pv.length<70&&/[\u0600-\u06ff]/.test(pv))?pv:(/[\u0600-\u06ff]/.test(ar)?ar:pv);
    let dl=null,tl=null;{const m0=at.match(DATE);if(m0){dl=m0;const tm0=at.replace(DATE,"").replace(AMT,"").match(TIME);if(tm0)tl=tm0}}const win=[];for(let j=ai+1;j<Math.min(ai+5,nxt-1,ls.length);j++)win.push(j);
    for(const j of win){const m=ls[j].match(DATE);if(m&&!dl){dl=m;const t=ls[j].replace(DATE,"");const tm=t.match(TIME);if(tm)tl=tm}}
    if(!dl)for(let j=ai-1;j>=Math.max(0,ai-3);j--){const m=ls[j].match(DATE);if(m){dl=m;const tm=ls[j].replace(DATE,"").match(TIME);if(tm)tl=tm;break}}
    if(!tl)for(const j of win){const tm=ls[j].match(TIME);if(tm&&!DATE.test(ls[j])){tl=tm;break}}
    const noteLines=[];for(const j of win){const t=ls[j];if(DATE.test(t)||(TIME.test(t)&&t.length<12))continue;if(isA(t))continue;noteLines.push(t)}
    raw.push({nums:nums,desc:desc,date:dl,time:tl,note:noteLines.join(" ").slice(0,80)})});
  /* find the column order and statement direction by balance continuity */
  const perms=[[0,1,2],[2,1,0],[0,2,1],[1,2,0],[1,0,2],[2,0,1]];
  let best=null;
  perms.forEach(p=>{[0,1].forEach(dir=>{let ok=0;const rows=raw.map(r=>({b:r.nums[p[0]],c:r.nums[p[1]],d:r.nums[p[2]]}));
    for(let i=1;i<rows.length;i++){const a=dir?rows[i]:rows[i-1],b2=dir?rows[i-1]:rows[i];/* b2 is the later one */if(Math.abs(a.b+b2.c-b2.d-b2.b)<0.011)ok++}
    const zero=rows.filter(r=>r.c===0||r.d===0).length;const sc=ok*10+zero*0.01+(p[0]===0&&p[1]===1?0.005:0);
    if(!best||sc>best.sc)best={sc:sc,p:p,dir:dir,ok:ok}})});
  const bad=[];
  const rows=raw.map((r,i)=>{if(!best){bad.push(i);return null}const cr=r.nums[best.p[1]],db=r.nums[best.p[2]],bal=r.nums[best.p[0]];
    if(!r.date){bad.push(i);return null}
    let y=+r.date[1],mo=+r.date[2],da=+r.date[3];const hij=y<1700;
    const dt=hij?"":(y+"-"+String(mo).padStart(2,"0")+"-"+String(da).padStart(2,"0"));
    const tm=r.time?String(r.time[1]).padStart(2,"0")+":"+r.time[2]+":"+(r.time[3]||"00"):"";
    return{i:i,desc:r.desc,kind:kind(r.desc,cr,db),cr:cr,db:db,bal:bal,date:dt,hijri:hij,time:tm,note:r.note}}).filter(Boolean);
  /* some statements store Arabic in visual order: detect it and flip Arabic runs back */
  const KW=/رسوم|صادر|وارد|ايداع|سحب|تحويل|حوال|شراء|رواتب|سداد/;let vis=0;
  rows.forEach(r=>{const t=norm(r.desc);if(!KW.test(t)&&KW.test(rev(t)))vis++});
  const flip=t=>String(t||"").replace(/[\u0600-\u06ff]+(?: [\u0600-\u06ff]+)*/g,m=>rev(m));
  if(rows.length&&vis>rows.length/2)rows.forEach(r=>{r.note=flip(r.note);r.desc=flip(r.desc)});
  /* pair fees with the operation that has the same time (and note) */
  const ops=rows.filter(r=>r.kind!=="fee");rows.filter(r=>r.kind==="fee").forEach(f=>{
    const same=ops.filter(o=>o.date===f.date&&o.time===f.time&&o.fee==null&&(o.db>0));
    const pick=same.find(o=>o.note&&o.note===f.note)||same[0];
    if(pick){pick.fee=R2((pick.fee||0)+f.db);f.paired=true}});
  const sums={cr:R2(rows.reduce((a,r)=>a+r.cr,0)),db:R2(rows.reduce((a,r)=>a+r.db,0)),nCr:rows.filter(r=>r.cr>0).length,nDb:rows.filter(r=>r.db>0).length};
  const checks=[];
  const chk=(l,got,want)=>{if(want==null)checks.push({l:l,st:"na",got:got});else checks.push({l:l,st:Math.abs(got-want)<0.011?"ok":"bad",got:got,want:want})};
  chk("عدد الإيداعات",sums.nCr,header.nDep);chk("عدد السحوبات",sums.nDb,header.nWd);chk("إجمالي الإيداعات",sums.cr,header.totDep);chk("إجمالي السحوبات",sums.db,header.totWd);
  if(header.open!=null&&header.close!=null)chk("الرصيد الختامي = الافتتاحي + إيداعات − سحوبات",R2(header.open+sums.cr-sums.db),header.close);
  const okAll=checks.length>0&&checks.every(c=>c.st!=="bad")&&checks.some(c=>c.st==="ok")&&!bad.length;
  return{rows:rows,header:header,sums:sums,checks:checks,bad:bad.length,ok:okAll,order:best&&{cont:best.ok,total:raw.length}}}
/* ---------- build ledger entries ---------- */
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)}
function toEntries(res,bank,cur,withExpenses){const out=[],skipped={pos:0,bill:0,payroll:0,other:0,incomingN:0};
  res.rows.forEach(r=>{if(r.date==="")return;
    const base={d:r.date,c:cur,f:0,bk:bank,u:Date.now(),imp:1};
    const sig=[bank,r.date,r.time,r.cr,r.db,r.bal,norm(r.desc),r.note].join("|");
    const mk=(t,a,p,n,w)=>Object.assign({},base,{id:"imp"+hash(sig),t:t,a:a,p:p,n:n,w:w});
    const nm=(r.desc||"").slice(0,40),w=(r.note||"").slice(0,60);
    if(r.kind==="transfer")out.push(mk("transfer",r.db,r.fee||0,nm,w));
    else if(r.kind==="withdraw")out.push(mk("withdraw",r.db,r.fee||0,nm,w));
    else if(r.kind==="deposit")out.push(mk("deposit",r.cr,0,nm,w));
    else if(r.kind==="incoming"){out.push(mk("deposit",r.cr,0,"حوالة واردة · "+w,w))}
    else if(r.kind==="fee"){if(!r.paired)out.push(mk("service",0,r.db,nm,w))}
    else{skipped[r.kind]=(skipped[r.kind]||0)+1;if(withExpenses&&r.db>0&&(r.kind==="pos"||r.kind==="bill"||r.kind==="payroll"||r.kind==="other")){out.push(mk("expense",r.db,null,nm,w))}else if(r.fee){out.push(mk("service",0,r.fee,"رسوم "+nm,w))}}
    if((r.kind==="pos"||r.kind==="bill"||r.kind==="payroll")&&r.fee&&withExpenses)out.push(Object.assign({},mk("service",0,r.fee,"رسوم "+nm,w),{id:"imp"+hash(sig+"fee")}))});
  return{entries:out,skipped:skipped}}
/* ---------- UI ---------- */
let ST=null;
const F=x=>U().F(x),E=x=>U().E(x);
function modal(h){openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3 style="text-align:center">استيراد كشف حساب PDF</h3>'+h)}
window.ykImpOpen=function(){ST=null;modal('<p class="muted" style="font-size:13px">اختار كشف الحساب (PDF) من البنك. الملف بيتقري على جهازك بس، ومابيترفعش لأي سيرفر ومحدش يشوفه. التطبيق بيحوله لعمليات ورسوم بنفس طريقة التسجيل اليدوي، ويتخطى المكرر ويقارن الأرقام بملخص الكشف.</p><input type="file" accept="application/pdf" id="impF" class="input" onchange="ykImpPick(this)"><p id="impS" class="muted"></p><div id="impR"></div>')};
async function readPdf(file){
  const buf=await file.arrayBuffer();
  const lib=await import("./vendor/pdfjs/pdf.min.mjs");lib.GlobalWorkerOptions.workerSrc=new URL("./vendor/pdfjs/pdf.worker.min.mjs",location.href).href;
  const doc=await lib.getDocument({data:buf,isEvalSupported:false,useSystemFonts:false}).promise;const lines=[];
  for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent();const items=tc.items.filter(x=>x.str&&x.str.trim()).map(x=>({s:x.str,x:x.transform[4],y:x.transform[5]}));
    items.sort((a,b)=>b.y-a.y||b.x-a.x);const rows=[];items.forEach(it=>{const r=rows.find(q=>Math.abs(q.y-it.y)<3);if(r)r.it.push(it);else rows.push({y:it.y,it:[it]})});
    rows.sort((a,b)=>b.y-a.y).forEach(r=>{r.it.sort((a,b)=>b.x-a.x);lines.push(r.it.map(i=>i.s).join(" "))})}
  return lines}
window.ykImpPick=async function(inp){const f=inp.files&&inp.files[0];if(!f)return;const s=document.getElementById("impS"),r=document.getElementById("impR");
  if(f.size>25e6){s.textContent="الملف كبير أوي (أكتر من 25 ميجا).";return}
  s.textContent="جاري قراءة الكشف على جهازك…";r.innerHTML="";
  try{const lines=await readPdf(f);const res=parseLines(lines);ST={res:res,bank:localStorage.getItem("yk_lastbank")||"الراجحي",cur:"SAR",exp:false,name:f.name};
    if(!res.rows.length){s.textContent="ماقدرتش ألاقي عمليات في الملف ده. تأكد إنه كشف حساب جاري من البنك (مش صورة). لو الكشف صورة مصورة مش هقدر أقراه.";return}
    s.textContent="";draw()}catch(e){console.warn(e);window.__impErr=String(e&&e.message||e);s.textContent="تعذّر قراءة الملف. جرب كشف تاني، أو سجل العمليات يدويًا."}};
function draw(){const r=document.getElementById("impR");if(!r||!ST)return;const res=ST.res,bk=U().BANKS||[];
  const pre=toEntries(res,ST.bank,ST.cur,ST.exp),ex=new Set(L().e.map(e=>e.id)),fresh=pre.entries.filter(e=>!ex.has(e.id)),dup=pre.entries.length-fresh.length;
  const cnt=t=>fresh.filter(e=>e.t===t),sm=(l,k)=>l.reduce((a,e)=>a+(k==="p"?(e.p||0):e.a),0);
  const tr=cnt("transfer"),wd=cnt("withdraw"),dp=cnt("deposit"),sv=cnt("service");
  const fees=R2(sm(tr,"p")+sm(wd,"p")+sm(sv,"p")+sm(dp,"p"));
  const hijri=res.rows.some(x=>x.hijri);
  const line=(a,b,c)=>'<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid #eef2f1"><span class="muted" style="font-size:13px">'+a+'</span><b style="'+(c?"color:"+c:"")+'">'+b+'</b></div>';
  let h='<div class="card" style="margin:8px 0"><b>'+(res.ok?'<span style="color:#0f7a63">الأرقام مطابقة لملخص الكشف</span>':'<span style="color:#b3261e">راجع الأرقام قبل الاستيراد</span>')+'</b>'+
    res.checks.map(c=>line(E(c.l),c.st==="ok"?"مطابق ("+F(c.got)+")":c.st==="na"?F(c.got)+" (مفيش رقم في الملخص للمقارنة)":"المقروء "+F(c.got)+" والكشف "+F(c.want),c.st==="bad"?"#b3261e":c.st==="ok"?"#0f7a63":"")).join("")+
    (res.bad?'<div style="font-size:12px;color:#b3261e;margin-top:6px">'+res.bad+' صف ماقدرتش أقراه بالكامل وتم تجاهله.</div>':'')+
    (hijri?'<div style="font-size:12px;color:#b3261e;margin-top:6px">التواريخ في الكشف هجرية. الاستيراد غير مدعوم لحد ما أضيف التحويل. اطلب كشف بالتاريخ الميلادي.</div>':'')+'</div>'+
    '<div class="card" style="margin:8px 0"><b>اللي هيتضاف ('+fresh.length+' عملية)</b>'+line("تحويلات صادرة: "+tr.length,F(sm(tr,"a"))+" · رسوم "+F(sm(tr,"p")))+line("سحب: "+wd.length,F(sm(wd,"a"))+" · رسوم "+F(sm(wd,"p")))+line("إيداع وحوالات واردة: "+dp.length,F(sm(dp,"a")))+line("رسوم أخرى منفصلة: "+sv.length,F(sm(sv,"p")))+line("إجمالي الرسوم (المفقودات)",F(fees)+" "+E(ST.cur),"#b3261e")+
    (dup?'<div class="muted" style="font-size:12px;margin-top:6px">'+dup+' عملية موجودة قبل كده وهتتخطى.</div>':'')+
    ((pre.skipped.pos+pre.skipped.bill+pre.skipped.payroll+pre.skipped.other)?'<div class="muted" style="font-size:12px;margin-top:6px">عمليات مش من شغل المكتب: شراء '+pre.skipped.pos+'، فواتير '+pre.skipped.bill+'، رواتب '+pre.skipped.payroll+'، غير ذلك '+pre.skipped.other+'. '+(ST.exp?"اتحسبت مصروفات.":"مش هتتضاف.")+'</div><label style="font-size:13px;display:block;margin-top:6px"><input type="checkbox" '+(ST.exp?"checked":"")+' onchange="ykImpExp(this.checked)"> احسبها كمصروفات مكتب</label>':'')+'</div>'+
    '<select class="input" onchange="ykImpBank(this.value)">'+bk.map(b=>'<option'+(b===ST.bank?" selected":"")+'>'+E(b)+'</option>').join("")+'</select>'+
    '<select class="input" onchange="ykImpCur(this.value)"><option'+(ST.cur==="SAR"?" selected":"")+'>SAR</option><option'+(ST.cur==="EGP"?" selected":"")+'>EGP</option></select>'+
    '<button class="primary" style="width:100%" '+((!fresh.length||hijri)?"disabled":"")+' onclick="ykImpGo()">'+(res.ok?"استيراد "+fresh.length+" عملية":"استيراد رغم الاختلاف ("+fresh.length+")")+'</button>';
  r.innerHTML=h}
window.ykImpBank=function(b){if(ST){ST.bank=b;draw()}};window.ykImpCur=function(c){if(ST){ST.cur=c;draw()}};window.ykImpExp=function(v){if(ST){ST.exp=!!v;draw()}};
window.ykImpGo=function(){if(!ST)return;const u=U(),pre=toEntries(ST.res,ST.bank,ST.cur,ST.exp),ex=new Set(L().e.map(e=>e.id)),fresh=pre.entries.filter(e=>!ex.has(e.id));
  if(!fresh.length)return msg("مفيش جديد للاستيراد");
  fresh.forEach(e=>{e.u=Date.now();L().e.push(e)});if(ST.cur&&(L().cur||[]).indexOf(ST.cur)<0)L().cur=(L().cur||[]).concat([ST.cur]);
  try{localStorage.setItem("yk_lastbank",ST.bank)}catch(e){}
  const months=[...new Set(fresh.map(e=>e.d.slice(0,7)))].sort();if(months.length)u.T.month=months[months.length-1];
  u.save();closeModal();msg("اتضافت "+fresh.length+" عملية");u.rr()};
window.ykStmt={read:readPdf,parseLines:parseLines,norm:norm,toEntries:toEntries,kind:kind};
/* entry point button in the Summary tab */
const prev=window.ykOff95&&window.ykOff95.sum;
if(prev)window.ykOff95.sum=function(){return '<button class="secondary" style="width:100%;margin-bottom:8px" onclick="ykImpOpen()">استيراد كشف حساب PDF من البنك</button>'+prev()};
})();
