/* v109: accountant-grade office accounts: summary, debts (receivable/payable), running-balance statement, combined PDF. Private data only (same user_ledger row, own-only RLS). */
(function(){
const K=window.ykLedgerCalc;if(!K||!K.ui)return;
const U=()=>K.ui(),L=()=>{const l=K.state();if(!l.debts)l.debts=[];return l};
const SEP="9999-12-31";
const bal=c=>K.expected(c,SEP);
const debtLeft=d=>Math.max(0,U().R2(d.a-(d.paid||[]).reduce((s,p)=>s+p.a,0)));
function dsum(c){let recv=0,pay=0;L().debts.forEach(d=>{if(d.c!==c)return;const r=debtLeft(d);if(d.k==="recv")recv+=r;else pay+=r});return{recv:U().R2(recv),pay:U().R2(pay)}}
function curs(){const u=U(),s=new Set(u.currencies());L().debts.forEach(d=>s.add(d.c));return[...s]}
const col=n=>n<-0.004?"#b3261e":"#0f7a63";
const sgn=(n,F)=>(n>0.004?"+":"")+F(n);
function stat(c,list){return K.sumDay(list.filter(e=>e.c===c))}
/* v159: reconciliation of the real office cash: opening + commissions/income - bank fees - expenses +/- adjustments +/- debt settlements (exactly how K.expected builds it). Display only. */
function reco(c){const o=L().open[c],od=o?o.d:"0000-00-00",ob=o?o.bal:0;const ents=L().e.filter(e=>e.c===c&&e.d>=od&&e.d<=SEP);const r=K.sumDay(ents);let st=0;ents.forEach(e=>{if(e.t==="settle")st+=e.a});const R=U().R2;const calc=R(ob+r.inc-r.cost-r.exp+r.adj+st);const sc=R(ents.filter(e=>e.t==="service").reduce((x,e)=>x+K.costOf(e),0));const mo0=U().today().slice(0,7),xs=o?L().e.filter(e=>e.c===c&&e.d<od&&e.d.slice(0,7)===mo0&&e.t!=="settle"):[],xv=R(xs.reduce((q,e)=>q+U().netOf(e),0));return{xn:xs.length,xv:xv,o:o,od:od,ob:ob,inc:r.inc,cost:r.cost,bank:R(r.cost-sc),svc:sc,exp:r.exp,adj:r.adj,st:R(st),calc:calc}}
function opsBreak(c,list){const u=U(),o={};list.filter(e=>e.c===c&&u.OPS.indexOf(e.t)>=0&&e.t!=="service").forEach(e=>{const r=o[e.t]||(o[e.t]={n:0,a:0,f:0,cost:0});r.n++;r.a+=e.a;r.f+=e.f||0;r.cost+=K.costOf(e)});return o}
/* v160: split profit: operations (transfer/deposit/withdraw) vs services, plus per-service-type counts. Service "type" is the entry note (n); empty = uncategorized. Display only. */
function opsProf(c,list){let inc=0,cost=0;list.filter(e=>e.c===c&&isOp(e)).forEach(e=>{inc+=K.incomeOf(e);cost+=K.costOf(e)});const u=U();return{inc:u.R2(inc),cost:u.R2(cost),profit:u.R2(inc-cost)}}
function svcStats(c,list){const m={};let inc=0,cost=0;list.filter(e=>e.c===c&&e.t==="service").forEach(e=>{const k=(e.n||"").trim()||"خدمة بدون وصف";const co=K.costOf(e);const r=m[k]||(m[k]={k:k,n:0,a:0,cost:0});r.n++;r.a+=e.a;r.cost+=co;inc+=e.a;cost+=co});const u=U();return{rows:Object.values(m).sort((a,b)=>b.a-a.a),inc:u.R2(inc),cost:u.R2(cost),profit:u.R2(inc-cost)}}
function row(label,val,color,big){return '<div style="display:flex;justify-content:space-between;align-items:baseline;padding:'+(big?'10':'6')+'px 0;border-top:1px solid #eef2f1"><span class="muted" style="font-size:'+(big?15:13)+'px">'+label+'</span><b style="font-size:'+(big?20:15)+'px;'+(color?'color:'+color:'')+'">'+val+'</b></div>'}
function periodBlock(c,title,list){const u=U(),F=u.F,E=u.E,s=stat(c,list),ob=opsBreak(c,list),op=opsProf(c,list),sv=svcStats(c,list);
  const lbl={deposit:"الإيداعات",withdraw:"السحوبات",transfer:"التحويلات"};
  let h='<div style="margin-top:12px"><b>'+title+'</b>'+row("عمولات ودخل",F(s.inc))+row("رسوم البنك على التحويل والإيداع والسحب",F(op.cost),op.cost>0?"#8a5a00":"")+(sv.cost>0?row("تكلفة الخدمات",F(sv.cost)):"")+row("ربح التحويلات والإيداع والسحب",F(op.profit))+row("ربح الخدمات",F(sv.profit))+row("إجمالي الربح قبل المصروفات",F(u.R2(op.profit+sv.profit)))+row("مصروفات المكتب",F(s.exp))+row(s.net<-0.004?"صافي الخسارة":"صافي الربح",F(Math.abs(s.net))+' '+E(c),col(s.net),1);
  if(sv.rows.length)h+='<div style="margin-top:6px">'+sv.rows.map(r=>'<div class="muted" style="font-size:12px">'+E(r.k)+': '+r.n+' '+(r.n>1?'خدمات':'خدمة')+' · دخل '+F(r.a)+' · تكلفة '+F(r.cost)+' · ربح '+F(u.R2(r.a-r.cost))+'</div>').join("")+'</div>';
  const ks=Object.keys(ob);if(ks.length){h+='<div style="margin-top:6px">'+ks.map(t=>'<div class="muted" style="font-size:12px">'+lbl[t]+': '+ob[t].n+' عملية بمبلغ '+F(ob[t].a)+' · عمولة '+F(ob[t].f)+' · رسوم '+F(ob[t].cost)+'</div>').join("")+'</div>'}
  return h+'</div>'}
function sum(){const u=U(),F=u.F,E=u.E,now=u.today(),mo=now.slice(0,7),all=L().e;
  const td=all.filter(e=>e.d===now),mn=all.filter(e=>e.d.slice(0,7)===mo);
  let h='<button class="secondary" style="width:100%;margin-bottom:8px" onclick="ykOffPdf()">تقرير PDF شامل (للشهر ده)</button><button class="secondary" style="width:100%;margin-bottom:8px" onclick="ykOffCsv()">📊 تصدير الشهر لملف Excel (CSV)</button>';
  curs().forEach(c=>{const b=bal(c),d=dsum(c),pos=U().R2(b+d.recv-d.pay),o=L().open[c],cl=u.closesOf(c).slice(-1)[0];
    h+='<div class="card"><div style="display:flex;justify-content:space-between"><b>'+E(c)+'</b><span class="muted" style="font-size:12px">'+E(now)+'</span></div>'+
    '<small class="muted">رصيد المكتب الحالي (حسب تسجيلك)</small><div class="big" style="font-size:30px;color:'+col(b)+'">'+F(b)+' '+E(c)+'</div>'+
    (o?'':'<div style="font-size:12px;color:#8a5a00;margin:4px 0">لسه ماحددتش رصيد البداية. الرصيد ده يبدأ من صفر. حدده من تبويب العجز.</div>')+
    (cl?'<div class="muted" style="font-size:12px">آخر جرد فعلي: '+F(cl.bal)+' في '+E(cl.d)+'</div>':'')+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0"><div style="background:#eef7f3;border-radius:12px;padding:10px"><small class="muted">ليا بره (مدينون)</small><div class="big" style="color:#0f7a63">'+F(d.recv)+'</div></div><div style="background:#fbf1ef;border-radius:12px;padding:10px"><small class="muted">عليا (دائنون)</small><div class="big" style="color:#b3261e">'+F(d.pay)+'</div></div></div>'+
    (function(){const r=reco(c),F2=u.F,sg=n=>(n>0.004?"+ ":n<-0.004?"− ":"")+F2(Math.abs(n));
      return '<div style="margin-top:8px"><b>حساب الكاش الفعلي في المكتب</b>'+
      row("رصيد البداية"+(r.o?" (من "+E(r.od)+")":" (لسه ما اتحددش)"),F2(r.ob))+
      row("+ عمولات ودخل",F2(r.inc))+row("− رسوم البنك المخصومة",F2(r.bank),"#8a5a00")+(r.svc>0?row("− تكلفة الخدمات",F2(r.svc)):"")+row("− مصروفات المكتب",F2(r.exp))+
      (Math.abs(r.adj)>0.004?row("± تسويات",sg(r.adj)):"")+(Math.abs(r.st)>0.004?row("± سداد ديون (اللي اتسدد فعلاً)",sg(r.st)):"")+
      row("① الكاش الفعلي في المكتب دلوقتي",F2(b)+' '+E(c),col(b),1)+(r.xn?'<div style="font-size:12px;color:#b3261e;margin:4px 0">تنبيه: '+r.xn+' عملية في الشهر تاريخها قبل '+E(r.od)+' (يوم رصيد البداية) فمش داخلة في الكاش، صافيها '+F2(r.xv)+'. رصيد البداية هو كاش أول يوم التاريخ ده، والعمليات من نفس اليوم وبعده بتتحسب.</div>':'')+
      (Math.abs(r.calc-b)>0.01?'<div style="font-size:12px;color:#b3261e">تنبيه: الحساب من الأرقام فوق ('+F2(r.calc)+') مختلف عن الرصيد المحسوب، راجع التفاصيل.</div>':'')+
      row("② ليا بره عند الناس (لسه ما وصلش)",F2(d.recv)+' '+E(c),"#0f7a63",1)+
      row("عليا للناس (لسه ما اتسددش، مش متخصوم من الكاش)","− "+F2(d.pay)+' '+E(c),"#b3261e")+
      row("③ الإجمالي شامل الديون (① + ② − عليا)",F2(pos)+' '+E(c),col(pos),1)+
      '<div class="muted" style="font-size:12px;margin-top:4px">الديون اللي عليك بتتخصم من الكاش بس لما تسددها وتسجّل السداد. قبل كده بتظهر في الإجمالي بس.</div></div>'})()+
    periodBlock(c,"النهارده",td)+periodBlock(c,"الشهر ("+E(mo)+")",mn)+
    '<div class="muted" style="font-size:12px;margin-top:8px">الرصيد بالفعل بعد خصم رسوم البنك المسجلة على كل عملية، فمتتخصمش مرتين. صافي الربح = ربح التحويلات والإيداع والسحب + ربح الخدمات − المصروفات.</div></div>'});
  return h+bankSection(mn,u.E(mo))}
/* per-bank accounts and losses (bank deductions) */
let BF="";
const NB="غير محدد";
const isOp=e=>e.t==="transfer"||e.t==="deposit"||e.t==="withdraw";
function bankStats(c,list){const m={};list.filter(e=>e.c===c&&(isOp(e)||(e.t==="service"&&K.costOf(e)>0))).forEach(e=>{const k=e.bk||NB,r=m[k]||(m[k]={k:k,tn:0,ta:0,tf:0,man:0,dn:0,da:0,df:0,wn:0,wa:0,wf:0,of:0,tl:[]});const f=K.costOf(e);
  if(e.t==="transfer"){r.tn++;r.ta+=e.a;r.tf+=f;if(e.p!=null&&e.p!=="")r.man++;r.tl.push(e)}else if(e.t==="deposit"){r.dn++;r.da+=e.a;r.df+=f}else if(e.t==="withdraw"){r.wn++;r.wa+=e.a;r.wf+=f}else r.of+=f});
  return Object.values(m).sort((a,b)=>(a.k==="الراجحي"?-1:0)-(b.k==="الراجحي"?-1:0)||b.tn-a.tn)}
const lossOf=r=>r.tf+r.wf+r.df+r.of;
function bankSection(list,title){const u=U(),F=u.F,E=u.E;let h='<div class="card"><b>الحسابات البنكية · '+title+'</b>';
  const banks=new Set();curs().forEach(c=>bankStats(c,list).forEach(r=>banks.add(r.k)));
  if(!banks.size)return h+'<p class="muted">مفيش تحويلات أو إيداعات في الفترة دي.</p></div>';
  if(BF&&!banks.has(BF))BF="";
  h+='<div class="chips" style="margin:8px 0"><button class="chip'+(!BF?" on":"")+'" onclick="ykBankF(\'\')">كل البنوك</button>'+[...banks].map(b=>'<button class="chip'+(BF===b?" on":"")+'" onclick="ykBankF(\''+E(b)+'\')">'+E(b)+'</button>').join("")+'</div>';
  curs().forEach(c=>{let rows=bankStats(c,list);if(BF)rows=rows.filter(r=>r.k===BF);if(!rows.length)return;
    h+='<div style="border-top:1px solid #eef2f1;margin-top:8px;padding-top:6px"><b>'+E(c)+'</b></div>';
    rows.forEach(r=>{h+='<div style="padding:8px 0;border-top:1px solid #f3f6f5"><b>'+E(r.k)+'</b>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:4px"><div><small class="muted">عدد التحويلات</small><div class="big">'+r.tn+'</div></div><div><small class="muted">إجمالي المحوّل</small><div class="big">'+F(r.ta)+'</div></div><div><small class="muted">عمولة التحويل</small><div class="big" style="color:#8a5a00">'+F(r.tf)+'</div></div></div>'+
      (r.man?'<div class="muted" style="font-size:12px">'+r.man+' تحويل بخصم فعلي مدخل يدويًا والباقي من قاعدة البنك.</div>':'')+
      ((r.dn||r.wn)?'<div class="muted" style="font-size:12px">سحب: '+r.wn+' بمبلغ '+F(r.wa)+' (عمولة '+F(r.wf)+') · إيداع: '+r.dn+' بمبلغ '+F(r.da)+' (رسوم '+F(r.df)+')</div>':'')+
      (BF?'<div style="margin-top:6px">'+r.tl.sort((a,b)=>a.d<b.d?-1:1).map(e=>'<div class="muted" style="font-size:12px;display:flex;justify-content:space-between"><span>'+E(e.d.slice(5))+(e.w?' · '+E(e.w):'')+' · '+F(e.a)+'</span><span>رسوم '+F(K.costOf(e))+'</span></div>').join("")+'</div>':'')+
      row("إجمالي خصومات "+E(r.k),F(lossOf(r))+" "+E(c),"#b3261e")+'</div>'});
    const t=rows.reduce((a,r)=>({n:a.n+r.tn,a:a.a+r.ta,tf:a.tf+r.tf,wf:a.wf+r.wf,o:a.o+r.df+r.of}),{n:0,a:0,tf:0,wf:0,o:0});
    h+='<div style="background:#fbf1ef;border-radius:12px;padding:10px;margin-top:8px"><b>المفقودات'+(BF?" ("+E(BF)+")":" (كل البنوك)")+' · '+E(c)+'</b>'+row("تحويلات: "+t.n+" بمبلغ "+F(t.a)+" · عمولات",F(t.tf))+row("عمولات السحب",F(t.wf))+row("خصومات أخرى (إيداع وخدمات)",F(t.o))+row("إجمالي المفقودات",F(t.tf+t.wf+t.o)+" "+E(c),"#b3261e",1)+'</div>'});
  const nb=list.filter(e=>isOp(e)&&!e.bk).length;if(nb)h+='<div style="font-size:12px;color:#8a5a00;margin-top:6px">'+nb+' عملية من غير بنك محدد (ظاهرة تحت "'+NB+'"). اختر البنك عند تسجيل العملية.</div>';
  return h+'<div class="muted" style="font-size:12px;margin-top:6px">الرسوم هي الخصم الفعلي المسجل لكل عملية لو دخلته يدويًا، أو من قاعدة البنك لو سيبته فاضي.</div></div>'}
window.ykBankF=function(b){BF=b;U().rr()};
function month(){const u=U(),m=u.T.month,list=L().e.filter(e=>e.d.slice(0,7)===m);return bankSection(list,u.E(m))+u.tabMonth()}
/* debts */
const DF={k:"recv"};
function debts(){const u=U(),F=u.F,E=u.E,cs_=curs();
  const open=L().debts.filter(d=>debtLeft(d)>0.004).sort((a,b)=>(a.due||"9")<(b.due||"9")?-1:1),done=L().debts.filter(d=>debtLeft(d)<=0.004);
  const item=d=>{const left=debtLeft(d),late=d.due&&d.due<u.today()&&left>0.004;return '<div class="card" style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+E(d.who)+'</b><b style="color:'+(d.k==="recv"?"#0f7a63":"#b3261e")+'">'+F(left)+' '+E(d.c)+'</b></div><div class="muted" style="font-size:12px">'+(d.k==="recv"?"ليا عنده":"عليا ليه")+' · الأصل '+F(d.a)+' · من '+E(d.d)+(d.due?' · الاستحقاق '+E(d.due):'')+(late?' <span style="color:#b3261e">متأخر</span>':'')+(d.n?' · '+E(d.n):'')+'</div>'+((d.paid||[]).length?'<div class="muted" style="font-size:12px">'+d.paid.map(p=>'سداد '+F(p.a)+' في '+E(p.d)).join(" · ")+'</div>':'')+
    '<div style="display:flex;gap:6px;margin-top:6px">'+(left>0.004?'<button class="chip" onclick="ykDebtPay(\''+d.id+'\')">تسجيل سداد</button>':'<span class="muted" style="font-size:12px">اتسدد بالكامل</span>')+'<button class="chip" aria-label="حذف" onclick="ykDebtDel(\''+d.id+'\')">حذف</button></div></div>'};
  const tot=cs_.map(c=>{const d=dsum(c);return d.recv||d.pay?'<div class="muted" style="font-size:13px">'+E(c)+': ليا '+F(d.recv)+' · عليا '+F(d.pay)+' · الفرق <b style="color:'+col(d.recv-d.pay)+'">'+F(d.recv-d.pay)+'</b></div>':''}).join("");
  return '<div class="card"><b>إضافة دين</b><div class="chips" style="margin:8px 0"><button class="chip'+(DF.k==="recv"?" on":"")+'" onclick="ykDebtKind(\'recv\')">ليا بره</button><button class="chip'+(DF.k==="pay"?" on":"")+'" onclick="ykDebtKind(\'pay\')">عليا</button></div>'+
  '<input class="input" id="dW" maxlength="60" placeholder="'+(DF.k==="recv"?"مين عليه ليا فلوس":"لمين عليا فلوس")+'"><select class="input" id="dC">'+cs_.map(c=>'<option value="'+E(c)+'">'+E(c)+'</option>').join("")+'</select><input class="input" id="dA" inputmode="decimal" placeholder="المبلغ"><label class="muted" style="font-size:12px;display:block;margin:4px 4px 0">تاريخ الاستحقاق (اختياري)</label><input class="input" type="date" id="dD"><input class="input" id="dN" maxlength="80" placeholder="ملاحظة (اختياري)"><button class="primary" style="width:100%" onclick="ykDebtAdd()">حفظ</button></div>'+
  (tot?'<div class="card"><b>الإجمالي</b>'+tot+'</div>':'')+
  '<div class="title" style="font-size:16px">المفتوحة</div>'+(open.length?open.map(item).join(""):'<p class="muted">مفيش ديون مفتوحة.</p>')+(done.length?'<div class="title" style="font-size:16px">اتسددت</div>'+done.map(item).join(""):'')}
const num=s=>{const n=parseFloat(String(s||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(",","."));return isFinite(n)?n:null};
const gv=id=>((document.getElementById(id)||{}).value||"").trim();
window.ykDebtKind=function(k){DF.k=k;U().rr()};
window.ykDebtAdd=function(){const u=U(),a=num(gv("dA")),who=gv("dW");if(!who)return msg("اكتب الاسم");if(a==null||a<=0)return msg("اكتب المبلغ");
  L().debts.push({id:u.nid(),k:DF.k,who:who,a:a,c:gv("dC")||"SAR",d:u.today(),due:gv("dD")||"",n:gv("dN"),paid:[],u:Date.now()});u.save();msg("اتسجل");u.rr()};
window.ykDebtDel=function(id){if(!confirm("حذف الدين ده؟ (سدادات الدين المسجلة في الرصيد هتفضل)"))return;const l=L();l.debts=l.debts.filter(x=>x.id!==id);l.del=(l.del||[]).concat([id]);U().save();U().rr()};
window.ykDebtPay=function(id){const d=L().debts.find(x=>x.id===id);if(!d)return;const u=U(),left=debtLeft(d);
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>تسجيل سداد</h3><p>'+u.E(d.who)+' · المتبقي '+u.F(left)+' '+u.E(d.c)+'</p><input class="input" id="dPA" inputmode="decimal" value="'+left+'"><p class="muted" style="font-size:12px">'+(d.k==="recv"?"المبلغ هيدخل رصيد المكتب.":"المبلغ هيتخصم من رصيد المكتب.")+'</p><button class="primary" style="width:100%" onclick="ykDebtPayGo(\''+id+'\')">تأكيد السداد</button>')};
window.ykDebtPayGo=function(id){const d=L().debts.find(x=>x.id===id);if(!d)return;const u=U(),a=num(gv("dPA")),left=debtLeft(d);if(a==null||a<=0)return msg("اكتب المبلغ");if(a>left+0.004)return msg("المبلغ أكبر من المتبقي");
  d.paid=(d.paid||[]).concat([{d:u.today(),a:a}]);d.u=Date.now();
  L().e.push({id:u.nid(),d:u.today(),c:d.c,t:"settle",a:d.k==="recv"?a:-a,f:0,p:null,n:(d.k==="recv"?"استلام من ":"سداد إلى ")+d.who,w:d.who,u:Date.now()});
  u.save();closeModal();msg("اتسجل السداد");u.rr()};
/* statement with running balance */
let SC="";
function stmtRows(c,from,to){const u=U(),o=L().open[c],od=o?o.d:"0000-00-00";let b=o?o.bal:0;const rows=[];
  L().e.filter(e=>e.c===c&&e.d>=od).sort((a,b2)=>a.d<b2.d?-1:a.d>b2.d?1:(a.u||0)-(b2.u||0)).forEach(e=>{const ch=u.netOf(e)+(e.t==="settle"?e.a:0);b+=ch;rows.push({e:e,ch:ch,b:b})});
  const before=rows.filter(r=>from&&r.e.d<from);const start=before.length?before[before.length-1].b:(o?o.bal:0);
  return{start:start,open:o,rows:rows.filter(r=>(!from||r.e.d>=from)&&(!to||r.e.d<=to))}}
function desc(e){const T=U().TY,F=U().F;if(e.t==="settle")return e.n||"سداد دين";const base=T[e.t]+(e.w?" · "+e.w:"");if(e.t==="service")return base+" · دخل "+F(e.a);if(e.t==="expense")return base+" · "+F(e.a);if(e.t==="adjust")return base;return base+" · مبلغ "+F(e.a)+" · عمولة "+F(e.f||0)+" · رسوم "+F(K.costOf(e))}
function stmt(){const u=U(),F=u.F,E=u.E,cs_=curs();if(!SC||cs_.indexOf(SC)<0)SC=cs_[0];const r=stmtRows(SC);
  let h='<div class="chips" style="margin-bottom:8px">'+cs_.map(c=>'<button class="chip'+(c===SC?" on":"")+'" onclick="ykStmtC(\''+E(c)+'\')">'+E(c)+'</button>').join("")+'</div>';
  const cur=r.rows.length?r.rows[r.rows.length-1].b:(r.open?r.open.bal:0);
  h+='<div class="card"><small class="muted">رصيد المكتب الحالي</small><div class="big" style="font-size:28px;color:'+col(cur)+'">'+F(cur)+' '+E(SC)+'</div>'+(r.open?'<div class="muted" style="font-size:12px">البداية: '+F(r.open.bal)+' في '+E(r.open.d)+'</div>':'<div class="muted" style="font-size:12px">من غير رصيد بداية (يبدأ من صفر)</div>')+'</div>';
  const rows=r.rows.slice(-150).reverse();
  if(!rows.length)return h+'<p class="muted">مفيش حركة بعد.</p>';
  h+=rows.map(x=>'<div class="card" style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><span style="font-size:13px">'+E(desc(x.e))+'</span><b style="color:'+col(x.ch)+'" dir="ltr">'+sgn(x.ch,F)+'</b></div><div style="display:flex;justify-content:space-between;margin-top:4px"><span class="muted" style="font-size:12px">'+E(x.e.d)+(x.e.n&&x.e.t!=="settle"?" · "+E(x.e.n):"")+'</span><span style="font-size:13px">الرصيد بعدها <b>'+F(x.b)+'</b></span></div></div>').join("");
  if(r.rows.length>150)h+='<p class="muted" style="font-size:12px">معروض آخر 150 حركة. الـ PDF فيه حركة الشهر كاملة.</p>';
  return h}
window.ykStmtC=function(c){SC=c;U().rr()};
window.ykOff95={sum:sum,debts:debts,stmt:stmt,month:month};
/* combined PDF */
window.ykOffPdf=function(){
  const u=U(),F=u.F,T=u.T,m=T.month||u.today().slice(0,7),first=m+"-01",last=m+"-31";
  const W=1240,H=1754,M=48,pages=[];let cv,cx,y;const FT="Tahoma,Arial,sans-serif";
  const np=()=>{cv=document.createElement("canvas");cv.width=W;cv.height=H;cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,W,H);cx.direction="rtl";cx.textAlign="right";y=110;pages.push(cv)};
  const line=(t,f,c2,gap)=>{if(y>H-90)np();cx.font=f||("26px "+FT);cx.fillStyle=c2||"#123c3a";cx.textAlign="right";cx.fillText(t,W-M,y);y+=gap||40};
  const two=(l,r,f,c2,gap)=>{if(y>H-90)np();cx.font=f||("26px "+FT);cx.fillStyle=c2||"#123c3a";cx.textAlign="right";cx.fillText(l,W-M,y);cx.textAlign="left";cx.fillText(r,M,y);y+=gap||40};
  const hr=()=>{cx.strokeStyle="#dfe9e5";cx.lineWidth=2;cx.beginPath();cx.moveTo(M,y-28);cx.lineTo(W-M,y-28);cx.stroke()};
  const all=curs().filter(c=>L().e.some(e=>e.c===c)||L().debts.some(d=>d.c===c));
  if(!all.length)return msg("مفيش بيانات للتقرير");
  np();line("تقرير حسابات المكتب","bold 46px "+FT,null,60);line("الفترة: "+m+"   ·   اتعمل في "+u.today(),"24px "+FT,"#5b6f6b",56);
  const fin=[],bfin=[];
  all.forEach(c=>{const list=L().e.filter(e=>e.c===c&&e.d.slice(0,7)===m),s=K.sumDay(list),d=dsum(c),b=bal(c),pos=u.R2(b+d.recv-d.pay),st=stmtRows(c,first,last),ob=opsBreak(c,list);
    line("العملة: "+c,"bold 36px "+FT,"#0f7a63",56);
    line("رصيد المكتب الحالي: "+F(b)+"   ·   رصيد أول الشهر: "+F(st.start),"bold 28px "+FT,null,48);
    const lb={deposit:"إيداعات",withdraw:"سحوبات",transfer:"تحويلات"};
    Object.keys(ob).forEach(t=>line(lb[t]+": "+ob[t].n+" عملية · بمبلغ "+F(ob[t].a)+" · عمولة "+F(ob[t].f)+" · رسوم بنك "+F(ob[t].cost),"24px "+FT,null,38));
    y+=8;hr();
    const sv=svcStats(c,list),op=opsProf(c,list);
    two("العمولات والدخل",F(s.inc));two("رسوم البنك على التحويل والإيداع والسحب","- "+F(op.cost));if(sv.cost>0)two("تكلفة الخدمات","- "+F(sv.cost));
    two("ربح التحويلات والإيداع والسحب",F(op.profit),"26px "+FT,null,42);two("ربح الخدمات",F(sv.profit),"26px "+FT,null,42);
    if(sv.rows.length){line("الخدمات","bold 26px "+FT,null,44);sv.rows.forEach(r=>two("   "+r.k+": "+r.n+" "+(r.n>1?"خدمات":"خدمة")+" · دخل "+F(r.a),"تكلفة "+F(r.cost)+" · ربح "+F(u.R2(r.a-r.cost)),"22px "+FT,"#5b6f6b",32))}
    two("إجمالي الربح قبل المصروفات",F(u.R2(op.profit+sv.profit)),"26px "+FT,null,42);two("مصروفات المكتب","- "+F(s.exp));
    two(s.net<0?"صافي الخسارة":"صافي الربح",F(Math.abs(s.net))+" "+c,"bold 30px "+FT,s.net<0?"#b3261e":"#0f7a63",54);
    fin.push({c:c,s:s,d:d,b:b,pos:pos,opP:op.profit,svP:sv.profit,opC:op.cost,svC:sv.cost});
    const bs=bankStats(c,list);
    if(bs.length){line("الحسابات البنكية","bold 32px "+FT,null,52);
      bs.forEach(r=>{line("البنك: "+r.k,"bold 28px "+FT,"#0f7a63",42);two("عدد التحويلات: "+r.tn+" · إجمالي المحوّل "+F(r.ta),"عمولة التحويل "+F(r.tf),"24px "+FT,null,36);
        r.tl.sort((a,b)=>a.d<b.d?-1:1).forEach(e=>two("   "+e.d.slice(5)+(e.w?" · "+e.w:"")+" · "+F(e.a),"رسوم "+F(K.costOf(e)),"21px "+FT,"#5b6f6b",30));
        if(r.wn||r.dn)two("   سحب "+r.wn+" بمبلغ "+F(r.wa)+" · إيداع "+r.dn+" بمبلغ "+F(r.da),"عمولة سحب "+F(r.wf)+" · رسوم إيداع "+F(r.df),"21px "+FT,"#5b6f6b",32);y+=8});y+=10}
    bfin.push({c:c,bs:bs});
    line("كشف الحساب (برصيد بعد كل حركة)","bold 30px "+FT,null,50);
    two("رصيد أول الشهر",F(st.start),"24px "+FT,"#5b6f6b",38);
    st.rows.forEach(x=>{const t=x.e.d.slice(5)+"  "+desc(x.e);two(t.length>62?t.slice(0,60)+"…":t,sgn(x.ch,F)+"   |   "+F(x.b),"22px "+FT,x.ch<0?"#b3261e":null,34)});
    y+=24;
    const od=L().debts.filter(x=>x.c===c&&debtLeft(x)>0.004);
    if(od.length){line("الديون المفتوحة","bold 30px "+FT,null,50);od.forEach(x=>two((x.k==="recv"?"ليا عند ":"عليا ل")+x.who+(x.due?" (استحقاق "+x.due+")":""),F(debtLeft(x)),"24px "+FT,x.k==="recv"?"#0f7a63":"#b3261e",36))}
    y+=40});
  np();line("الخلاصة النهائية · "+m,"bold 44px "+FT,null,70);
  fin.forEach(f=>{line("العملة: "+f.c,"bold 34px "+FT,"#0f7a63",56);hr();
    two("العمولات والدخل",F(f.s.inc),"26px "+FT,null,42);
    two("رسوم البنك على العمليات (مخصومة)","- "+F(f.opC),"26px "+FT,null,42);
    if(f.svC>0)two("تكلفة الخدمات (مخصومة)","- "+F(f.svC),"26px "+FT,null,42);
    two("ربح التحويلات والإيداع والسحب",F(f.opP),"26px "+FT,null,42);
    two("ربح الخدمات",F(f.svP),"26px "+FT,null,42);
    two(f.s.net<0?"صافي الخسارة بعد الرسوم والمصروفات":"صافي الربح بعد الرسوم والمصروفات",F(Math.abs(f.s.net))+" "+f.c,"bold 30px "+FT,f.s.net<0?"#b3261e":"#123c3a",54);
    {const r=reco(f.c),sg=n=>(n>0.004?"+ ":n<-0.004?"- ":"")+F(Math.abs(n));
    two("رصيد البداية"+(r.o?" ("+r.od+")":""),F(r.ob),"24px "+FT,null,40);
    two("+ عمولات ودخل",F(r.inc),"24px "+FT,null,40);
    two("- رسوم البنك المخصومة","- "+F(r.bank),"24px "+FT,"#8a5a00",40);
    if(r.svc>0)two("- تكلفة الخدمات","- "+F(r.svc),"24px "+FT,null,40);
    two("- مصروفات المكتب","- "+F(r.exp),"24px "+FT,null,40);
    if(Math.abs(r.adj)>0.004)two("± تسويات",sg(r.adj),"24px "+FT,null,40);
    if(Math.abs(r.st)>0.004)two("± سداد ديون",sg(r.st),"24px "+FT,null,40);
    two("1) الكاش الفعلي في المكتب الآن",F(f.b)+" "+f.c,"bold 32px "+FT,f.b<0?"#b3261e":"#123c3a",60);
    if(r.xn)two("تنبيه: "+r.xn+" عملية تاريخها قبل "+r.od+" غير داخلة في الكاش","صافيها "+F(r.xv),"22px "+FT,"#b3261e",36);
    two("2) ليا بره عند الناس",F(f.d.recv)+" "+f.c,"bold 30px "+FT,"#0f7a63",54);
    two("عليا للناس (لم يسدد، غير مخصوم من الكاش)","- "+F(f.d.pay),"24px "+FT,"#b3261e",40);
    two("3) الإجمالي شامل الديون",F(f.pos)+" "+f.c,"bold 36px "+FT,f.pos<0?"#b3261e":"#123c3a",70)}});
  bfin.filter(x=>x.bs.length).forEach(x=>{const c=x.c;np();line("المفقودات (خصومات البنوك) · "+m+" · "+c,"bold 40px "+FT,"#b3261e",64);
    x.bs.forEach(r=>{line("البنك: "+r.k,"bold 30px "+FT,"#0f7a63",48);two("عدد التحويلات "+r.tn+" · بمبلغ "+F(r.ta),"عمولات التحويل "+F(r.tf),"24px "+FT,null,38);two("عمولات السحب ("+r.wn+" عملية)",F(r.wf),"24px "+FT,null,38);two("خصومات أخرى (إيداع وخدمات)",F(r.df+r.of),"24px "+FT,null,38);two("إجمالي "+r.k,F(lossOf(r))+" "+c,"bold 26px "+FT,"#b3261e",52);hr()});
    const t=x.bs.reduce((a,r)=>({n:a.n+r.tn,a:a.a+r.ta,tf:a.tf+r.tf,wf:a.wf+r.wf,o:a.o+r.df+r.of}),{n:0,a:0,tf:0,wf:0,o:0});
    y+=10;line("الإجمالي لكل البنوك","bold 32px "+FT,null,50);two("التحويلات: "+t.n+" بمبلغ "+F(t.a),"العمولات "+F(t.tf),"26px "+FT,null,42);two("عمولات السحب",F(t.wf),"26px "+FT,null,42);two("خصومات أخرى",F(t.o),"26px "+FT,null,42);two("إجمالي المفقودات",F(t.tf+t.wf+t.o)+" "+c,"bold 34px "+FT,"#b3261e",60)});
  const jp=pages.map(c=>{const s=atob(c.toDataURL("image/jpeg",.85).split(",")[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a});
  const enc=new TextEncoder(),parts=[],off=[];let len=0;const put=x=>{const v=typeof x==="string"?enc.encode(x):x;parts.push(v);len+=v.length};
  const n=jp.length;put("%PDF-1.4\n");const obj=(i,f)=>{off[i]=len;put(i+" 0 obj\n");f();put("\nendobj\n")};
  obj(1,()=>put("<</Type/Catalog/Pages 2 0 R>>"));obj(2,()=>put("<</Type/Pages/Count "+n+"/Kids["+jp.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"]>>"));
  jp.forEach((a,i)=>{const p=3+i*3,im=p+1,ct=p+2,c3="q 595 0 0 842 0 0 cm /Im0 Do Q";
    obj(p,()=>put("<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</Im0 "+im+" 0 R>>>>/Contents "+ct+" 0 R>>"));
    obj(im,()=>{put("<</Type/XObject/Subtype/Image/Width "+W+"/Height "+H+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+a.length+">>\nstream\n");put(a);put("\nendstream")});
    obj(ct,()=>put("<</Length "+c3.length+">>\nstream\n"+c3+"\nendstream"))});
  const xo=len,tn=3+n*3;put("xref\n0 "+tn+"\n0000000000 65535 f \n");for(let i=1;i<tn;i++)put(String(off[i]).padStart(10,"0")+" 00000 n \n");
  put("trailer\n<</Size "+tn+"/Root 1 0 R>>\nstartxref\n"+xo+"\n%%EOF");
  const blob=new Blob(parts,{type:"application/pdf"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="yomak-office-"+m+".pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);msg("تم حفظ التقرير");
  return{pages:n,bytes:len,blob:blob}};
window.ykLPdf=window.ykOffPdf;
/* v166: CSV export of the month for the accountant (read-only, display data computed like the report) */
window.ykOffCsv=function(){const u=U(),m=u.T.month||u.today().slice(0,7),list=L().e.filter(e=>e.d.slice(0,7)===m).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.u||0)-(b.u||0));
  if(!list.length)return msg("مفيش عمليات في الشهر ده");
  const q=v=>{let t=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(t)&&isNaN(Number(t)))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
  const rows=[["التاريخ","النوع","البنك","البنك المستلم","الاسم","العملة","المبلغ","العمولة/الدخل","رسوم البنك أو التكلفة","الصافي","ملاحظة"]];
  list.forEach(e=>{const net=e.t==="settle"?e.a:u.netOf(e)+(e.t==="settle"?e.a:0);rows.push([e.d,u.TY[e.t]||e.t,e.bk||"",e.tb||"",e.w||"",e.c,e.a,e.t==="service"?e.a:(e.t==="transfer"||e.t==="deposit"||e.t==="withdraw")?(e.f||0):0,K.costOf(e),u.R2(net),e.n||""])});
  const csv="\ufeff"+rows.map(r=>r.map(q).join(",")).join("\r\n"),blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="yomak-office-"+m+".csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);msg("تم حفظ الملف");return{rows:rows.length-1,csv:csv}};
})();
