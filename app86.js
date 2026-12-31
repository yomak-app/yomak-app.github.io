/* v96: office accounting inside the Expenses tab (switch: personal / office). Separate private data (table user_ledger). Operations (transfer, deposit, withdraw, service, expense, adjustment) with fee and provider deduction, daily and monthly profit, and a shortfall tracker that explains each gap by day and cause. Multi-currency, no conversion. */
(function(){
if(typeof window.expenses!=="function")return;
const LS="yk_ledger",MODE="yk_exmode";
const TY={transfer:"تحويل",deposit:"إيداع",withdraw:"سحب",service:"خدمة",expense:"مصروف المكتب",adjust:"تسوية رصيد"};
const OPS=["transfer","deposit","withdraw","service"];
const CN={SAR:"ريال سعودي",EGP:"جنيه مصري",USD:"دولار",AED:"درهم",KWD:"دينار كويتي",QAR:"ريال قطري"};
Object.defineProperty(TY,"settle",{value:"سداد دين",enumerable:false});
const BANKS=["الراجحي","الأهلي SNB","الرياض","الإنماء","البلاد","ساب","الفرنسي","العربي","STC Bank","البنك الأهلي المصري","بنك مصر","CIB","بنك القاهرة","QNB","بنك الإسكندرية","إنستاباي","فودافون كاش","بنك آخر"];
const E=x=>esc(x==null?"":String(x));
const R2=x=>Math.round((Number(x)||0)*100)/100;
const F=x=>R2(x).toLocaleString("en",{maximumFractionDigits:2});
const today=()=>new Date().toLocaleDateString("en-CA");
const nid=()=>"o"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function load(){try{const x=JSON.parse(localStorage.getItem(LS)||"null");if(x&&x.e){if(!x.rules||typeof x.rules!=="object")x.rules={};if(!x.open||typeof x.open!=="object")x.open={};["closes","del","debts"].forEach(k=>{if(!Array.isArray(x[k]))x[k]=[]});if(!Array.isArray(x.cur))x.cur=["SAR","EGP"];return x}}catch(e){}return{e:[],rules:{},open:{},closes:[],del:[],debts:[],cur:["SAR","EGP"],ts:0}}
let L=load();
function save(){L.ts=Date.now();try{localStorage.setItem(LS,JSON.stringify(L))}catch(e){}schedule()}
const T={tab:"sum",day:today(),month:today().slice(0,7),form:{t:"transfer",c:"SAR"},mode:localStorage.getItem(MODE)||"personal"};
/* calculations */
function rule(c,t){return L.rules[c+"|"+t]||null}
/* v157: official bank transfer fees, computed at display time (saved rows never rewritten). Each Saudi bank below publishes, in its own official fee schedule, the same domestic transfer fee: <=2,500 SAR: 0.5 ; 2,500-20,000 SAR: 1 ; before 15% VAT. Above 20,000 depends on branch/online and timing: not auto. Sources (all read 3/12/2026): Al Rajhi alrajhibank.com.sa fees page (from 20/2/2026); SNB alahli.com banking-fees-and-charges-06-may-26.pdf; Riyad riyadbank.com retail-banking-service PDF; Alinma alinma.com fees update (from 20/2/2026); Albilad bankalbilad.com.sa tariff guide 2026; SAB schedule-of-bank-charges-as-of-22Feb26.pdf (electronic channel); BSF bsf.sa BankFees-Charges.pdf (online); ANB tariff leaflet (from 18/2/2026, instant local transfer); STC Bank stcbank.com.sa/product-and-service-fees; QNB KSA qnb.com tariff. InstaPay (Egypt): instapay.eg, 0.1% min 0.5 max 20 EGP (from 1/4/2025). */
const SAR_BANKS=["الراجحي","الأهلي SNB","الرياض","الإنماء","البلاد","ساب","الفرنسي","العربي","STC Bank","QNB"];
function bankFee(e){if(e.t!=="transfer"||!(e.a>0))return 0;
  if(e.c==="SAR"&&SAR_BANKS.indexOf(e.bk)>=0&&e.tb&&e.tb!==e.bk)return e.a<=2500?0.58:e.a<=20000?1.15:0; /* v190: fee rounded once per transfer to 2 decimals (0.5 + 15% VAT = 0.575 -> 0.58, half up), so every total is the sum of the same rounded values */
  /* v187: no automatic SAR transfer fee. Internal Al Rajhi transfers show no fee line on the bank statement; a fee counts only if entered (فاضي = صفر، أو الخصم الفعلي، أو قاعدة) */
  if(e.c==="EGP"&&e.bk==="إنستاباي")return R2(Math.min(20,Math.max(0.5,e.a*0.001)));
  return 0}
function costOf(e){if(e.p!=null&&e.p!=="")return R2(e.p);if(OPS.indexOf(e.t)<0)return 0;const r=rule(e.c,e.t);const rc=r?R2((r.fix||0)+(r.pct||0)*e.a/100):0;return rc>0?rc:bankFee(e)}
function incomeOf(e){return e.t==="service"?e.a:(e.t==="transfer"||e.t==="deposit"||e.t==="withdraw")?(e.f||0):0}
function expOf(e){return e.t==="expense"?e.a:0}
function netOf(e){return e.t==="adjust"?e.a:incomeOf(e)-costOf(e)-expOf(e)}
function currencies(){const s=new Set(L.cur||[]);L.e.forEach(e=>s.add(e.c));return[...s]}
function sumDay(list){const r={n:0,inc:0,cost:0,exp:0,adj:0};list.forEach(e=>{if(e.t==="settle")return;if(e.t==="adjust"){r.adj+=e.a;return}if(e.t!=="expense")r.n++;r.inc+=incomeOf(e);r.cost+=costOf(e);r.exp+=expOf(e)});r.profit=r.inc-r.cost;r.net=r.profit-r.exp;return r}
function expected(c,d){const o=L.open[c];const od=o?o.d:"0000-00-00";let b=o?o.bal:0;L.e.forEach(e=>{if(e.c===c&&e.d>=od&&e.d<=d)b+=netOf(e)+(e.t==="settle"?e.a:0)});return b}
function closesOf(c){return L.closes.filter(x=>x.c===c).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.u||0)-(b.u||0))}
function gaps(c){const cl=closesOf(c);const o=L.open[c];let prevD=o?o.d:"0000-00-00",prevG=0;return cl.map((x,i)=>{const g=R2(expected(c,x.d)-x.bal);const per=R2(g-prevG);const ents=L.e.filter(e=>e.c===c&&(i===0?e.d>=prevD:e.d>prevD)&&e.d<=x.d);const r={x,total:g,per,from:prevD,ents};prevD=x.d;prevG=g;return r})}
function cands(c,g){if(g<=0.005)return[];const cnt={};g.ents||0;return[]}
function explain(c,row){const g=row.per;const out=[];if(Math.abs(g)<0.01)return out;
  const cnt={};row.ents.forEach(e=>{if(["transfer","deposit","withdraw"].indexOf(e.t)>=0&&e.p==null)cnt[e.t]=(cnt[e.t]||0)+1});
  if(g>0){Object.keys(cnt).forEach(t=>{const u=g/cnt[t];if(u>=0.25&&u<=50&&Math.abs(u*4-Math.round(u*4))<0.02)out.push({t,u:R2(u),n:cnt[t]})})}
  return out.sort((a,b)=>(b.n-a.n)).slice(0,3)}
window.ykLedgerCalc={ui:()=>({BANKS,tabMonth,T,save,rr:()=>rr(),E,F,R2,TY,nid,today,closesOf,netOf,OPS,currencies}),sumDay,expected,gaps,explain,costOf,incomeOf,state:()=>L,reset:()=>{L=load()},set:x=>{L=x}};
/* sync (private table, merge by id, newest edit wins) */
let timer=0,busy=0;
function schedule(){clearTimeout(timer);timer=setTimeout(sync,3000)}
async function sync(){
  if(busy||typeof cs!=="function"||!cs())return;busy=1;
  try{
    const rows=await sb("/rest/v1/user_ledger?select=data");const rem=rows&&rows[0]&&rows[0].data;
    if(rem&&rem.e){
      const del=[...new Set((L.del||[]).concat(rem.del||[]))].slice(-1000);
      const m=new Map();(rem.e||[]).concat(L.e).forEach(x=>{const o=m.get(x.id);if(!o||(x.u||0)>=(o.u||0))m.set(x.id,x)});
      const cm=new Map();(rem.closes||[]).concat(L.closes).forEach(x=>{const o=cm.get(x.id);if(!o||(x.u||0)>=(o.u||0))cm.set(x.id,x)});
      const newer=(rem.ts||0)>(L.ts||0);
      L={e:[...m.values()].filter(x=>del.indexOf(x.id)<0),closes:[...cm.values()].filter(x=>del.indexOf(x.id)<0),del,
        rules:newer?(rem.rules||{}):L.rules,open:newer?(rem.open||{}):L.open,debts:(()=>{const dm=new Map();(rem.debts||[]).concat(L.debts||[]).forEach(x=>{const o=dm.get(x.id);if(!o||(x.u||0)>=(o.u||0))dm.set(x.id,x)});return[...dm.values()].filter(x=>del.indexOf(x.id)<0)})(),cur:[...new Set((L.cur||[]).concat(rem.cur||[]))],ts:Math.max(L.ts||0,rem.ts||0)};
      try{localStorage.setItem(LS,JSON.stringify(L))}catch(e){}
      if(typeof current!=="undefined"&&current==="expenses"&&T.mode==="office")try{render()}catch(e){}
    }
    if(!rem||JSON.stringify(rem)!==JSON.stringify(L))await sb("/rest/v1/user_ledger?on_conflict=user_id",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{data:L,updated_at:new Date().toISOString()}});
  }catch(e){console.warn("ledger sync",e)}
  busy=0}
setTimeout(sync,5000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(sync,1000)});
/* UI */
const rr=()=>{try{render()}catch(e){}};
function switchBar(){return '<div class="chips" style="margin:6px 0 12px"><button class="chip'+(T.mode==="personal"?" on":"")+'" onclick="ykExMode(\'personal\')">👤 مصروفاتي الشخصية</button><button class="chip'+(T.mode==="office"?" on":"")+'" onclick="ykExMode(\'office\')">🏢 حسابات المكتب</button></div>'}
window.ykExMode=function(m){T.mode=m;try{localStorage.setItem(MODE,m)}catch(e){}rr()};
const orig=window.expenses;
window.expenses=function(){const h=orig.apply(this,arguments);
  if(T.mode==="office")return switchBar()+office();
  return switchBar()+h};
function office(){
  if(typeof cs==="function"&&!cs())return '<div class="card"><b>🔐 سجّل دخولك</b><p class="muted">حسابات المكتب بتتحفظ على حسابك ومحدش غيرك يشوفها.</p></div>'+(typeof authCard==="function"?authCard():"");
  const tabs=[["sum","الملخص"],["debts","الديون"],["stmt","كشف الحساب"],["today","اليوم"],["month","الشهر"],["gap","الجرد والعجز"],["rules","القواعد"]];
  return '<div class="title">🏢 حسابات المكتب</div><div class="chips" style="margin-bottom:10px">'+tabs.map(x=>'<button class="chip'+(T.tab===x[0]?" on":"")+'" onclick="ykLTab(\''+x[0]+'\')">'+x[1]+'</button>').join("")+'</div>'+((window.ykOff95&&window.ykOff95[T.tab])?window.ykOff95[T.tab]():T.tab==="today"?tabToday():T.tab==="month"?tabMonth():T.tab==="gap"?tabGap():tabRules())}
window.ykLTab=function(t){T.tab=t;rr()};
const curOpts=(sel)=>currencies().map(c=>'<option value="'+E(c)+'"'+(c===sel?" selected":"")+'>'+E(c)+(CN[c]?" - "+CN[c]:"")+'</option>').join("");
function entryRow(e){const c=costOf(e);const net=netOf(e);
  let line=e.t==="service"?"دخل "+F(e.a):e.t==="expense"?"مصروف "+F(e.a):e.t==="adjust"?"تسوية "+F(e.a):"المبلغ "+F(e.a)+" · عمولتك "+F(e.f||0)+" · خصم "+F(c);
  return '<div class="card" style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+E(TY[e.t])+(e.bk?' · '+E(e.bk):'')+(e.tb?' ← إلى '+E(e.tb):'')+(e.w?' · '+E(e.w):'')+' · '+E(e.c)+'</b><span style="display:flex;gap:6px"><button class="chip" aria-label="تعديل" onclick="ykLEdit(\''+e.id+'\')">✏️ تعديل</button><button class="chip" aria-label="حذف" onclick="ykLDel(\''+e.id+'\')">🗑</button></span></div><div class="muted" style="font-size:13px">'+E(line)+'</div><div style="font-size:13px">'+(e.t==="adjust"?'':'الصافي: <b>'+F(net)+'</b>')+(e.n?' · '+E(e.n):'')+'</div></div>'}
function sumCards(list,title){
  const by={};list.forEach(e=>{(by[e.c]=by[e.c]||[]).push(e)});
  const cs_=Object.keys(by);if(!cs_.length)return '<p class="muted">مفيش عمليات.</p>';
  return cs_.map(c=>{const s=sumDay(by[c]);return '<div class="card"><b>'+E(c)+'</b> <span class="muted">'+s.n+' عملية</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><div><small class="muted">عمولات ودخل</small><div class="big">'+F(s.inc)+'</div></div><div><small class="muted">خصومات التحويل</small><div class="big">'+F(s.cost)+'</div></div><div><small class="muted">ربح العمليات</small><div class="big">'+F(s.profit)+'</div></div><div><small class="muted">مصروفات المكتب</small><div class="big">'+F(s.exp)+'</div></div></div><div style="margin-top:8px"><small class="muted">الصافي بعد المصروفات</small><div class="big" style="color:'+(s.net<0?"#b3261e":"#0f7a63")+'">'+F(s.net)+' '+E(c)+'</div></div></div>'}).join("")}
function form(){const f=T.form;const isOp=OPS.indexOf(f.t)>=0;
  return '<div class="card"><b>➕ عملية جديدة</b><div class="chips" style="margin:8px 0">'+Object.keys(TY).map(t=>'<button class="chip'+(f.t===t?" on":"")+'" onclick="ykLType(\''+t+'\')">'+TY[t]+'</button>').join("")+'</div>'+
  '<select class="input" id="lC" onchange="ykLPrev()">'+curOpts(f.c)+'</select>'+
  '<input class="input" id="lA" inputmode="decimal" placeholder="'+(f.t==="service"?"دخل الخدمة":f.t==="expense"?"قيمة المصروف":f.t==="adjust"?"المبلغ (سالب لو نقص)":"مبلغ العملية (مثلا 1000)")+'" oninput="ykLPrev()">'+
  (OPS.indexOf(f.t)>=0&&f.t!=="service"?'<select class="input" id="lB"><option value="">الحساب البنكي المستخدم (اختر البنك)</option>'+BANKS.map(b=>'<option'+(b===(localStorage.getItem("yk_lastbank")||"")?" selected":"")+'>'+E(b)+'</option>').join("")+'</select>':'')+(f.t==="transfer"?'<select class="input" id="lTB" onchange="ykLPrev()"><option value="">التحويل لنفس البنك (بدون رسوم)</option>'+BANKS.map(b=>'<option>'+E(b)+'</option>').join("")+'</select>':'')+(f.t==="transfer"||f.t==="deposit"||f.t==="withdraw"?'<input class="input" id="lF" inputmode="decimal" placeholder="عمولتك اللي أخدتها من العميل (مثلا 10)" oninput="ykLPrev()"><input class="input" id="lP" inputmode="decimal" placeholder="الخصم الفعلي اللي البنك خصمه (فاضي = تلقائي من القواعد)" oninput="ykLPrev()"><input class="input" id="lW" maxlength="60" placeholder="لمين / من مين (اختياري)">':'')+
  (f.t==="service"?'<input class="input" id="lP" inputmode="decimal" placeholder="تكلفة الخدمة عليك (اختياري)" oninput="ykLPrev()">':'')+
  '<input class="input" id="lN" maxlength="80" placeholder="ملاحظة (اختياري)"><div id="lPrev" class="muted" style="margin:4px 0"></div><button class="primary" style="width:100%" onclick="ykLSave()">حفظ</button></div>'}
function tabToday(){const day=T.day;const list=L.e.filter(e=>e.d===day).sort((a,b)=>(b.u||0)-(a.u||0));
  return '<input class="input" type="date" value="'+E(day)+'" onchange="ykLDay(this.value)">'+form()+'<div class="title" style="font-size:16px">ملخص '+(day===today()?"اليوم":E(day))+'</div>'+sumCards(list)+list.map(entryRow).join("")}
window.ykLDay=function(v){if(v){T.day=v;rr()}};
window.ykLType=function(t){T.form={t:t,c:(document.getElementById("lC")||{}).value||T.form.c};rr()};
function readForm(){const g=id=>{const x=document.getElementById(id);return x?x.value.trim():""};const num=s=>{const n=parseFloat(String(s).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(",","."));return isFinite(n)?n:null};
  const a=num(g("lA"));const f=num(g("lF"));const p=g("lP")===""?null:num(g("lP"));return{id:nid(),d:T.day,c:g("lC")||T.form.c,t:T.form.t,a:a,f:f||0,p:p,n:g("lN"),w:g("lW"),bk:g("lB"),tb:T.form.t==="transfer"?g("lTB"):"",u:Date.now()}}
window.ykLPrev=function(){const e=readForm();const el_=document.getElementById("lPrev");if(!el_)return;if(e.a==null){el_.textContent="";return}
  const c=costOf(e),inc=incomeOf(e);el_.textContent=OPS.indexOf(e.t)>=0?"الخصم المتوقع "+F(c)+" · صافي ربح العملية "+F(inc-c)+" "+e.c:e.t==="expense"?"هيتخصم من الربح "+F(e.a):""};
window.ykLSave=function(){const e=readForm();if(e.a==null||(e.t!=="adjust"&&e.a<=0))return msg("اكتب المبلغ");if(e.t==="adjust"&&e.a===0)return msg("اكتب المبلغ");
  if(e.bk)try{localStorage.setItem("yk_lastbank",e.bk)}catch(x){}L.e.push(e);save();msg("اتسجلت");rr()};
/* v161: edit an entry in place (same id; saved over it; fee logic stays automatic via costOf) */
window.ykLEdit=function(id){const e=L.e.find(x=>x.id===id);if(!e)return;const isOp=e.t==="transfer"||e.t==="deposit"||e.t==="withdraw",hasBk=OPS.indexOf(e.t)>=0&&e.t!=="service",v=x=>E(x==null?"":x);
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>تعديل '+E(TY[e.t]||"")+'</h3>'+
  '<label class="lbl">التاريخ</label><input class="input" type="date" id="eD" value="'+v(e.d)+'">'+
  '<label class="lbl">العملة</label><select class="input" id="eC">'+curOpts(e.c)+'</select>'+
  '<label class="lbl">'+(e.t==="service"?"دخل الخدمة":e.t==="expense"?"قيمة المصروف":e.t==="adjust"?"المبلغ (سالب لو نقص)":"مبلغ العملية")+'</label><input class="input" id="eA" inputmode="decimal" value="'+v(e.a)+'">'+
  (hasBk?'<label class="lbl">البنك</label><select class="input" id="eB"><option value="">بدون بنك</option>'+BANKS.map(b=>'<option'+(b===e.bk?" selected":"")+'>'+E(b)+'</option>').join("")+(e.bk&&BANKS.indexOf(e.bk)<0?'<option selected>'+E(e.bk)+'</option>':'')+'</select>':'')+
  (e.t==="transfer"?'<label class="lbl">محوّل إلى بنك (فاضي = نفس البنك بدون رسوم)</label><select class="input" id="eTB"><option value="">نفس البنك (بدون رسوم)</option>'+BANKS.map(b=>'<option'+(b===e.tb?" selected":"")+'>'+E(b)+'</option>').join("")+'</select>':'')+(isOp?'<label class="lbl">عمولتك</label><input class="input" id="eF" inputmode="decimal" value="'+v(e.f||0)+'"><label class="lbl">الخصم الفعلي (فاضي = تلقائي)</label><input class="input" id="eP" inputmode="decimal" value="'+v(e.p)+'"><label class="lbl">لمين / من مين</label><input class="input" id="eW" maxlength="60" value="'+v(e.w)+'">':'')+
  (e.t==="service"?'<label class="lbl">تكلفة الخدمة عليك (اختياري)</label><input class="input" id="eP" inputmode="decimal" value="'+v(e.p)+'">':'')+
  '<label class="lbl">ملاحظة</label><input class="input" id="eN" maxlength="80" value="'+v(e.n)+'"><button class="primary" style="width:100%;margin-top:8px" onclick="ykLEditGo(\''+id+'\')">حفظ التعديل</button>')};
window.ykLEditGo=function(id){const e=L.e.find(x=>x.id===id);if(!e)return;const g=k=>{const x=document.getElementById(k);return x?x.value.trim():null};
  const num=s=>{const n=parseFloat(String(s).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(",","."));return isFinite(n)?n:null};
  const a=num(g("eA"));if(a==null||(e.t!=="adjust"&&a<=0)||(e.t==="adjust"&&a===0))return msg("اكتب المبلغ");
  const d=g("eD");if(!d)return msg("اكتب التاريخ");
  e.d=d;e.c=g("eC")||e.c;e.a=a;e.n=g("eN")||"";
  if(g("eB")!==null)e.bk=g("eB");
  if(g("eTB")!==null)e.tb=g("eTB");
  if(g("eF")!==null)e.f=num(g("eF"))||0;
  if(g("eP")!==null)e.p=g("eP")===""?null:num(g("eP"));
  if(g("eW")!==null)e.w=g("eW");
  e.u=Date.now();save();closeModal();msg("اتعدلت");rr()};
function undoBar(txt,fn){let b=document.getElementById("ykUndo");if(b)b.remove();b=document.createElement("div");b.id="ykUndo";b.style.cssText="position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#123c3a;color:#fff;padding:10px 14px;border-radius:14px;z-index:99999;display:flex;gap:12px;align-items:center;font-size:14px";const t=document.createElement("span");t.textContent=txt;const k=document.createElement("button");k.textContent="↩ تراجع";k.style.cssText="background:#f2a54a;border:0;border-radius:10px;padding:8px 12px;font-weight:700";k.onclick=()=>{b.remove();fn()};b.append(t,k);document.body.appendChild(b);setTimeout(()=>{if(b.parentNode)b.remove()},12000)}
window.ykLDel=function(id){const e=L.e.find(x=>x.id===id);if(!e)return;if(!confirm("حذف "+(TY[e.t]||"العملية")+" "+F(e.a)+" "+e.c+" بتاريخ "+e.d+"؟ (تقدر تتراجع بعدها مباشرة)"))return;L.e=L.e.filter(x=>x.id!==id);L.del=(L.del||[]).concat([id]);save();rr();
  undoBar("اتحذفت العملية",()=>{L.del=(L.del||[]).filter(x=>x!==id);e.u=Date.now();L.e.push(e);save();msg("اتسترجعت");rr()})};
window.ykLCloseDel=function(id){const x=L.closes.find(q=>q.id===id);if(!x)return;if(!confirm("حذف جرد يوم "+x.d+" ("+F(x.bal)+" "+x.c+")؟ ده بيمسح الجرد بس. العمليات ورصيد البداية ما بيتأثروش. تقدر تتراجع بعدها."))return;L.closes=L.closes.filter(q=>q.id!==id);L.del=(L.del||[]).concat([id]);save();rr();
  undoBar("اتحذف الجرد",()=>{L.del=(L.del||[]).filter(q=>q!==id);x.u=Date.now();L.closes.push(x);save();msg("اتسترجع الجرد");rr()})};
function tabMonth(){const m=T.month;const list=L.e.filter(e=>e.d.slice(0,7)===m);
  const days=[...new Set(list.map(e=>e.d))].sort().reverse();
  const nav='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><button class="chip" onclick="ykLMonth(1)">‹</button><b>'+E(m)+'</b><button class="chip" onclick="ykLMonth(-1)">›</button></div>';
  let h=nav+'<button class="secondary" style="width:100%;margin-bottom:8px" onclick="ykOffReport()">📄 تقرير PDF للشهر</button><div class="title" style="font-size:16px">أرباح ومصروفات الشهر</div>'+sumCards(list);
  if(days.length){h+='<div class="card"><b>يوم بيوم</b>'+days.map(d=>{const bc={};list.filter(e=>e.d===d).forEach(e=>{(bc[e.c]=bc[e.c]||[]).push(e)});return '<div style="padding:8px 0;border-top:1px solid #eee"><b>'+E(d)+'</b>'+Object.keys(bc).map(c=>{const s=sumDay(bc[c]);return '<div class="muted" style="font-size:13px">'+E(c)+': عمليات '+s.n+' · ربح '+F(s.profit)+' · مصروفات '+F(s.exp)+' · صافي <b>'+F(s.net)+'</b></div>'}).join("")+'</div>'}).join("")+'</div>'}
  return h}
window.ykLMonth=function(dir){const [y,mo]=T.month.split("-").map(Number);const d=new Date(y,mo-1+dir,1);T.month=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");rr()};
function tabGap(){
  let h='<div class="card"><p class="muted">العجز هو الفرق بين الرصيد المتوقع (حسب اللي سجلته والقواعد) والرصيد الفعلي (كاش + حسابات) لكل عملة. حدد رصيد البداية مرة، وبعدين اقفل اليوم بالرصيد الفعلي، والتطبيق يوضحلك العجز.</p></div>';
  currencies().forEach(c=>{
    const o=L.open[c];h+='<div class="card"><b>'+E(c)+'</b>';
    if(!o){h+='<p class="muted">رصيد البداية (كل فلوس المكتب بالعملة دي، كاش + حسابات):</p><input class="input" id="gO_'+E(c)+'" inputmode="decimal" placeholder="رصيد المكتب في أول اليوم ده"><label class="lbl">الرصيد ده في أول يوم (التاريخ)</label><input class="input" type="date" id="gOD_'+E(c)+'" value="'+E(today().slice(0,7)+"-01")+'"><button class="primary" style="width:100%" onclick="ykLOpen(\''+c+'\')">تثبيت رصيد البداية</button></div>';return}
    h+='<div class="muted" style="font-size:13px">بداية الحساب: '+F(o.bal)+' في '+E(o.d)+' </div><div class="muted" style="font-size:12px;margin-top:6px">الرصيد ده هو كاش أول يوم التاريخ ده. تغيير التاريخ بس (من غير مسح حاجة):</div><div style="display:flex;gap:6px"><input class="input" type="date" id="gOE_'+E(c)+'" value="'+E(o.d)+'"><button class="chip" onclick="ykLOpenDate(\''+c+'\')">حفظ التاريخ</button></div><div style="display:flex;gap:6px;margin-top:6px"><button class="chip" onclick="ykLOpenMo1(\''+c+'\')">رجّع لأول الشهر ('+E(today().slice(0,7)+"-01")+')</button></div><div class="muted" style="font-size:12px;margin-top:6px">تغيير قيمة رصيد البداية (من غير مسح الأقفال أو تغيير التاريخ):</div><div style="display:flex;gap:6px"><input class="input" id="gOV_'+E(c)+'" inputmode="decimal" value="'+E(o.bal)+'"><button class="chip" onclick="ykLOpenVal(\''+c+'\')">حفظ الرصيد</button></div><div style="display:flex;gap:6px;margin-top:8px"><input class="input" type="date" id="gD_'+E(c)+'" value="'+E(today())+'"><input class="input" id="gB_'+E(c)+'" inputmode="decimal" placeholder="الرصيد الفعلي الآن"></div><button class="primary" style="width:100%" onclick="ykLClose(\''+c+'\')">سجّل جرد (مطابقة الكاش الفعلي)</button><div class="muted" style="font-size:12px">الجرد بيقارن الكاش الفعلي بالمتوقع ويوضح العجز، ومش بيغيّر الرصيد ولا بيمسح عمليات.</div>';
    const gp=gaps(c).reverse();const tot=gp.reduce((s,r)=>s+r.per,0);
    if(gp.length)h+='<div style="margin-top:10px"><small class="muted">إجمالي العجز حتى الآن</small><div class="big" style="color:'+(tot>0.005?"#b3261e":"#0f7a63")+'">'+(tot>0.005?F(tot):tot<-0.005?"زيادة "+F(-tot):"مظبوط ✓")+' '+E(c)+'</div></div>';
    gp.forEach(r=>{const ex=explain(c,r);const byDay={};r.ents.forEach(e=>{const k=e.d;byDay[k]=byDay[k]||{};byDay[k][e.t]=(byDay[k][e.t]||0)+1});
      const nr={};OPS.forEach(t=>{if(r.ents.some(e=>e.t===t&&e.p==null)&&!rule(c,t))nr[t]=1});
      h+='<div style="border-top:1px solid #eee;margin-top:10px;padding-top:8px"><div style="display:flex;justify-content:space-between"><b>'+E(r.x.d)+'</b><span style="color:'+(r.per>0.005?"#b3261e":"#0f7a63")+'">'+(Math.abs(r.per)<0.01?"مظبوط ✓":r.per>0?"عجز "+F(r.per):"زيادة "+F(-r.per))+'</span></div><div class="muted" style="font-size:13px">المتوقع '+F(expected(c,r.x.d))+' · الفعلي '+F(r.x.bal)+' · الفترة من '+(r.from==="0000-00-00"?"البداية":E(r.from))+'</div>'+
      Object.keys(byDay).sort().map(d=>'<div class="muted" style="font-size:12px">'+E(d)+': '+Object.keys(byDay[d]).map(t=>byDay[d][t]+' '+TY[t]).join("، ")+'</div>').join("")+
      (Math.abs(r.per)>=0.01?(r.per>0?(ex.length?'<div style="margin-top:6px"><small><b>الأسباب المحتملة:</b></small>'+ex.map(x=>'<div style="font-size:13px">• لو كل '+TY[x.t]+' ('+x.n+' عملية) اتخصم منها زيادة <b>'+F(x.u)+'</b> '+E(c)+' <button class="chip" onclick="ykLRuleAdd(\''+c+'\',\''+x.t+'\','+x.u+')">اعتمدها كقاعدة</button></div>').join("")+'</div>':'<div class="muted" style="font-size:13px;margin-top:6px">ماقدرتش أحدد سبب واضح. جرب تقفل كل يوم لوحده عشان العجز يتحدد باليوم.</div>'):'<div class="muted" style="font-size:13px;margin-top:6px">الرصيد الفعلي أكتر من المتوقع: غالبًا عملية ما اتسجلتش أو خصم زيادة في القواعد.</div>'):'')+
      (Object.keys(nr).length?'<div style="font-size:13px;margin-top:4px;color:#8a5a00">⚠ مفيش قاعدة خصم لـ: '+Object.keys(nr).map(t=>TY[t]).join("، ")+' (من تبويب القواعد)</div>':'')+
      '<div style="text-align:left"><button class="chip" aria-label="حذف" onclick="ykLCloseDel(\''+r.x.id+'\')">حذف الجرد 🗑</button></div></div>'});
    h+='</div>'});
  return h}
window.ykLOpen=function(c){const v=parseFloat(String((document.getElementById("gO_"+c)||{}).value||"").replace(",","."));if(!isFinite(v))return msg("اكتب الرصيد");const od_=((document.getElementById("gOD_"+c)||{}).value||"")||(today().slice(0,7)+"-01");L.open[c]={d:od_,bal:v};save();rr()};
window.ykLOpenDate=function(c){const o=L.open[c],v=(document.getElementById("gOE_"+c)||{}).value;if(!o||!v)return msg("اختار التاريخ");o.d=v;save();msg("اتغير تاريخ رصيد البداية");rr()};
window.ykLOpenMo1=function(c){const o=L.open[c];if(!o)return;o.d=today().slice(0,7)+"-01";save();msg("اتحط تاريخ رصيد البداية "+o.d);rr()};
window.ykLOpenVal=function(c){const o=L.open[c],v=parseFloat(String((document.getElementById("gOV_"+c)||{}).value||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(",","."));if(!o||!isFinite(v))return msg("اكتب الرصيد");o.bal=v;save();msg("اتغير رصيد البداية، التاريخ زي ما هو");rr()};
window.ykLOpenDel=function(){msg("اتشال الزرار ده. غيّر القيمة أو التاريخ من تبويب الجرد من غير مسح")};
window.ykLClose=function(c){const d=(document.getElementById("gD_"+c)||{}).value||today();const v=parseFloat(String((document.getElementById("gB_"+c)||{}).value||"").replace(",","."));if(!isFinite(v))return msg("اكتب الرصيد الفعلي");
  const o=L.open[c];if(o&&d<o.d)return msg("التاريخ لازم يكون في يوم رصيد البداية أو بعده");
  const dup=L.closes.find(x=>x.c===c&&x.d===d);if(dup&&!confirm("فيه جرد متسجل ليوم "+d+" ("+F(dup.bal)+"). استبداله بـ "+F(v)+"؟"))return;L.closes=L.closes.filter(x=>!(x.c===c&&x.d===d));L.closes.push({id:nid(),c:c,d:d,bal:v,u:Date.now()});save();rr()};
function tabRules(){
  let h='<div class="card"><p class="muted">القواعد بتحسب الخصم على كل عملية تلقائي. تقدر تعدله في أي عملية لوحدها.</p>'+bankPicker()+'</div>';

  currencies().forEach(c=>{h+='<div class="card"><b>'+E(c)+'</b>'+OPS.map(t=>{const r=rule(c,t)||{fix:0,pct:0};return '<div style="display:flex;gap:6px;align-items:center;margin-top:8px"><span style="min-width:62px">'+TY[t]+'</span><input class="input" style="margin:0" id="rf_'+c+'_'+t+'" inputmode="decimal" placeholder="ثابت" value="'+(r.fix||"")+'"><input class="input" style="margin:0" id="rp_'+c+'_'+t+'" inputmode="decimal" placeholder="%" value="'+(r.pct||"")+'"></div>'}).join("")+'<button class="primary" style="width:100%;margin-top:10px" onclick="ykLRuleSave(\''+c+'\')">حفظ قواعد '+E(c)+'</button></div>'});
  h+='<div class="card"><b>إضافة عملة</b><input class="input" id="lNC" maxlength="4" placeholder="كود العملة مثل USD" style="text-transform:uppercase"><button class="secondary" onclick="ykLCur()">إضافة</button></div>';
  return h}
const V=1.15;
const PRE=[
{f:"🇸🇦",n:"الراجحي",ok:1,d:"سارٍ من 20/2/2026",u:"alrajhibank.com.sa/en/Personal/Accounts/Products-And-Services-Fees",t:"إيداع وسحب نقدي (ATM أو فرع): مجاني. تحويل لبنك محلي حتى 2,500: 0.5. من 2,500 إلى 20,000: 1. داخل الراجحي: مجاني. (حد أقصى، قبل الضريبة)",b:[{l:"تحويل محلي حتى 2,500 ريال (0.575 بالضريبة)",c:"SAR",v:{transfer:[0.5*V,0],deposit:[0,0],withdraw:[0,0]}},{l:"تحويل محلي 2,500 إلى 20,000 (1.15 بالضريبة)",c:"SAR",v:{transfer:[1*V,0],deposit:[0,0],withdraw:[0,0]}}]},
{f:"🇸🇦",n:"الأهلي SNB",ok:1,d:"جدول 7/2024 (ممكن يكون اتحدّث بعد 20/2/2026)",u:"alahli.com (جدول الرسوم والتعرفة PDF 2024)",t:"داخل SNB: مجاني. تحويل سريع حتى 500: 0.5. من 500 إلى 20,000: 1. سحب خليجي: 10. الإيداع النقدي مش مذكور في الجدول: غير مؤكد.",b:[{l:"تحويل سريع حتى 500 ريال (0.575 بالضريبة)",c:"SAR",v:{transfer:[0.5*V,0]}},{l:"تحويل سريع 500 إلى 20,000 (1.15 بالضريبة)",c:"SAR",v:{transfer:[1*V,0]}}]},
{f:"🇸🇦",n:"الراجحي/SNB: سقف SAMA العام",ok:1,d:"دليل 22/12/2025 ساري",u:"rulebook.sama.gov.sa/en/guide-financial-institutions-services-fees",t:"أقصى ما يحق لأي بنك: إيداع وسحب نقدي مجاني، تحويل حتى 2,500: 0.5، حتى 20,000: 1.",b:[]},
{f:"🇸🇦",n:"الرياض، الإنماء، البلاد، ساب، الفرنسي، العربي",ok:0,t:"فيه جداول رسمية بس ما قدرت أقرأ أرقامها بشكل موثوق (ملفات مشوّهة). يلزم مراجعة جدول البنك مباشرة. السقف العام لـ SAMA ينطبق عليها."},
{f:"🇪🇬",n:"البنك الأهلي المصري",ok:1,d:"تعريفة بطاقات منشورة (تاريخ غير مكتوب)",u:"nbe.com.eg/AssetsManager/2509f4d1-1a32-40df-87fc-8b3a4e5ae66a.pdf",t:"سحب من ATM الأهلي: مجاني. سحب من ATM بنك آخر: 5 جنيه للعملية. رسوم التحويل والإيداع: غير مؤكدة (الملف مشوّه).",b:[{l:"سحب من ATM بنك آخر: 5 جنيه",c:"EGP",v:{withdraw:[5,0]}}]},
{f:"🇪🇬",n:"إنستاباي (شبكة المدفوعات)",ok:1,d:"من 1/4/2025",u:"instapay.eg/?lang=en",t:"تحويل: 0.1% من المبلغ، أدنى 0.5 وأقصى 20 جنيه. التطبيق بيحسب 0.1% بس (من غير الحد الأدنى والأقصى).",b:[{l:"تحويل إنستاباي 0.1%",c:"EGP",v:{transfer:[0,0.1]}}]},
{f:"🇪🇬",n:"بنك مصر، CIB، القاهرة، QNB، الإسكندرية",ok:0,t:"ما لقيتش رقم رسمي واضح للتحويل أو الإيداع يتأكد منه (الجداول مشوّهة أو الخبر مش من البنك). مراجعة جدول البنك مباشرة."}
];
let bkOpen=false,bkSel=-1;
function bankPicker(){
  if(!bkOpen)return '<button class="secondary" style="width:100%" onclick="ykLBank(-2)">🏦 اختر بنك</button>';
  let h='<b>🏦 اختر بنك</b>';
  if(bkSel<0){h+='<div class="desc" style="margin:4px 0 6px">اختار بنك وهتتحط رسومه الرسمية في القواعد. تقدر تعدلها بعد كده.</div>'+PRE.map((x,i)=>'<button class="secondary" style="width:100%;margin-top:6px;display:flex;justify-content:space-between" onclick="ykLBank('+i+')"><span>'+x.f+" "+x.n+'</span><span class="desc" style="font-size:12px">'+(x.ok?"مؤكد":"غير مؤكد")+'</span></button>').join("")+'<button class="chip" style="margin-top:8px" onclick="ykLBank(-3)">إغلاق</button>';return h}
  const x=PRE[bkSel];
  h+='<div style="margin-top:6px"><b>'+x.f+" "+x.n+'</b> <span class="desc" style="font-size:12px">'+(x.ok?"مؤكد · "+x.d:"غير مؤكد")+'</span></div><div class="desc" style="font-size:13px;margin-top:4px">'+x.t+'</div>'+(x.ok?x.b.map((q,j)=>'<button class="primary" style="width:100%;margin-top:8px" onclick="ykLApply('+bkSel+','+j+')">'+q.l+'</button>').join(""):"")+(x.u?'<div class="desc" style="font-size:11px;word-break:break-all;margin-top:6px">المصدر: '+x.u+'</div>':"")+'<button class="chip" style="margin-top:8px" onclick="ykLBank(-2)">رجوع للبنوك</button>';
  return h}
window.ykLBank=function(i){if(i===-2){bkOpen=true;bkSel=-1}else if(i===-3){bkOpen=false;bkSel=-1}else bkSel=i;rr()};
window.ykLApply=function(i,j){const q=PRE[i].b[j];if(!confirm("تطبيق رسوم "+PRE[i].n+" هيغيّر قواعد الخصم الحالية لنفس العملة. متأكد؟"))return;L.cur=L.cur||[];if(L.cur.indexOf(q.c)<0&&!currencies().includes(q.c))L.cur.push(q.c);
  Object.keys(q.v).forEach(t=>{const f=Math.round(q.v[t][0]*1000)/1000,pc=q.v[t][1]||0;if(f||pc)L.rules[q.c+"|"+t]={fix:f,pct:pc};else delete L.rules[q.c+"|"+t]});
  save();bkOpen=false;bkSel=-1;msg("اتطبقت رسوم "+PRE[i].n+"، تقدر تعدلها");ykLTab("today")};
window.ykLRuleSave=function(c){if(!confirm("حفظ قواعد "+c+"؟ الخانات الفاضية بتشيل القاعدة، وده بيغيّر خصم كل العمليات اللي من غير خصم يدوي."))return;OPS.forEach(t=>{const f=parseFloat(String((document.getElementById("rf_"+c+"_"+t)||{}).value||"").replace(",","."))||0,p=parseFloat(String((document.getElementById("rp_"+c+"_"+t)||{}).value||"").replace(",","."))||0;if(f||p)L.rules[c+"|"+t]={fix:f,pct:p};else delete L.rules[c+"|"+t]});save();msg("اتحفظت القواعد");rr()};
window.ykLRuleAdd=function(c,t,u){const r=rule(c,t)||{fix:0,pct:0};if(!confirm("إضافة "+u+" لقاعدة خصم "+TY[t]+" ("+c+") هتأثر على كل العمليات. متأكد؟"))return;L.rules[c+"|"+t]={fix:R2((r.fix||0)+u),pct:r.pct||0};save();msg("اتضافت القاعدة");rr()};
window.ykLCur=function(){const v=((document.getElementById("lNC")||{}).value||"").trim().toUpperCase().replace(/[^A-Z]/g,"");if(v.length<2)return msg("اكتب كود العملة");if(currencies().indexOf(v)<0)L.cur=(L.cur||[]).concat([v]);save();rr()};

/* PDF report of the month (canvas drawn, same method as the personal report) */
window.ykLPdf=function(){
  const m=T.month,list=L.e.filter(e=>e.d.slice(0,7)===m).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.u||0)-(b.u||0));
  if(!list.length)return msg("مفيش عمليات في الشهر ده");
  const W=1240,H=1754,M=44,pages=[];let cv,cx,y;const FT="Tahoma,Arial,sans-serif";
  const np=()=>{cv=document.createElement("canvas");cv.width=W;cv.height=H;cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,W,H);cx.direction="rtl";cx.textAlign="right";cx.fillStyle="#123c3a";y=100;pages.push(cv)};
  const line=(t,f,col,gap)=>{if(y>H-80){np()}cx.font=f||("28px "+FT);cx.fillStyle=col||"#123c3a";cx.textAlign="right";cx.fillText(t,W-M,y);y+=gap||44};
  const rule2=()=>{cx.strokeStyle="#dfe9e5";cx.beginPath();cx.moveTo(M,y-26);cx.lineTo(W-M,y-26);cx.stroke()};
  np();line("تقرير حسابات المكتب · "+m,"bold 44px "+FT,null,70);
  const by={};list.forEach(e=>{(by[e.c]=by[e.c]||[]).push(e)});
  Object.keys(by).forEach(c=>{const s=sumDay(by[c]);
    line("العملة: "+c,"bold 34px "+FT,"#0f7a63",54);
    line("عدد العمليات: "+s.n+"   ·   العمولات والدخل: "+F(s.inc)+"   ·   خصومات التحويل: "+F(s.cost));
    line("ربح العمليات: "+F(s.profit)+"   ·   مصروفات المكتب: "+F(s.exp)+"   ·   الصافي: "+F(s.net)+" "+c,"bold 30px "+FT,s.net<0?"#b3261e":"#123c3a",56);
    const gp=gaps(c).filter(r=>r.x.d.slice(0,7)===m);
    if(gp.length){const tot=gp.reduce((a,r)=>a+r.per,0);line("العجز في الشهر: "+(Math.abs(tot)<0.01?"مظبوط":tot>0?F(tot):"زيادة "+F(-tot))+" "+c,"bold 28px "+FT,tot>0.005?"#b3261e":"#123c3a",44);
      gp.forEach(r=>{line(r.x.d+": المتوقع "+F(expected(c,r.x.d))+" · الفعلي "+F(r.x.bal)+" · "+(Math.abs(r.per)<0.01?"مظبوط":r.per>0?"عجز "+F(r.per):"زيادة "+F(-r.per)),"26px "+FT,null,40)})}
    y+=14;
    const days=[...new Set(by[c].map(e=>e.d))].sort();
    line("يوم بيوم","bold 30px "+FT,null,48);
    days.forEach(d=>{const s2=sumDay(by[c].filter(e=>e.d===d));line(d+"   عمليات "+s2.n+"   ربح "+F(s2.profit)+"   مصروفات "+F(s2.exp)+"   صافي "+F(s2.net),"26px "+FT,null,40)});
    y+=30});
  line("تفاصيل العمليات","bold 32px "+FT,null,56);
  list.forEach(e=>{const c=costOf(e);const t=e.d+"  "+TY[e.t]+" "+e.c+"  "+(e.t==="service"?"دخل "+F(e.a):e.t==="expense"?"مصروف "+F(e.a):e.t==="adjust"?"تسوية "+F(e.a):"مبلغ "+F(e.a)+" · عمولة "+F(e.f||0)+" · خصم "+F(c))+(e.n?"  ("+e.n+")":"");line(t,"24px "+FT,null,38);rule2()});
  const jp=pages.map(c=>{const s=atob(c.toDataURL("image/jpeg",.85).split(",")[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a});
  const enc=new TextEncoder(),parts=[],off=[];let len=0;
  const put=x=>{const u=typeof x==="string"?enc.encode(x):x;parts.push(u);len+=u.length};
  const n=jp.length;put("%PDF-1.4\n");
  const obj=(i,f)=>{off[i]=len;put(i+" 0 obj\n");f();put("\nendobj\n")};
  obj(1,()=>put("<</Type/Catalog/Pages 2 0 R>>"));
  obj(2,()=>put("<</Type/Pages/Count "+n+"/Kids["+jp.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"]>>"));
  jp.forEach((a,i)=>{const p=3+i*3,im=p+1,ct=p+2,cs_="q 595 0 0 842 0 0 cm /Im0 Do Q";
    obj(p,()=>put("<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</Im0 "+im+" 0 R>>>>/Contents "+ct+" 0 R>>"));
    obj(im,()=>{put("<</Type/XObject/Subtype/Image/Width "+W+"/Height "+H+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+a.length+">>\nstream\n");put(a);put("\nendstream")});
    obj(ct,()=>put("<</Length "+cs_.length+">>\nstream\n"+cs_+"\nendstream"))});
  const xo=len,tn=3+n*3;put("xref\n0 "+tn+"\n0000000000 65535 f \n");
  for(let i=1;i<tn;i++)put(String(off[i]).padStart(10,"0")+" 00000 n \n");
  put("trailer\n<</Size "+tn+"/Root 1 0 R>>\nstartxref\n"+xo+"\n%%EOF");
  const blob=new Blob(parts,{type:"application/pdf"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="yomak-office-"+m+".pdf";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),6e4);msg("تم حفظ التقرير");
  return {pages:n,bytes:len}};
})();
