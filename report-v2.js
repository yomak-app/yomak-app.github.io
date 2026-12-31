/* يومك — تقرير حسابات المكتب (نسخة 2): تقرير A4 بصفحات، طباعة/حفظ PDF من المتصفح.
   بيقرا نفس بيانات التطبيق (localStorage yk_ledger) وبيعرض نفس أرقام شاشة الحسابات. */
(function(){
'use strict';
var R2=function(x){return Math.round((Number(x)||0)*100)/100};
var F=function(x){return '<bdi dir="ltr">'+R2(x).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2})+'</bdi>'};
var FB=function(x){return R2(x).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2})};
var FS=function(x){var v=R2(x);return '<bdi dir="ltr">'+(v>0?'+':'')+FB(v)+'</bdi>'};
var ESC=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var CN={SAR:'ريال سعودي',EGP:'جنيه مصري',USD:'دولار',AED:'درهم',KWD:'دينار كويتي',QAR:'ريال قطري'};
var TY={transfer:'تحويل',deposit:'إيداع',withdraw:'سحب',service:'خدمة',expense:'مصروف',adjust:'تسوية',settle:'استلام'};
function pad(n){return (n<10?'0':'')+n}
function lastDay(m){var y=+m.slice(0,4),mo=+m.slice(5,7);return m+'-'+pad(new Date(y,mo,0).getDate())}
function prevDay(d){var t=new Date(d+'T12:00:00');t.setDate(t.getDate()-1);return t.toISOString().slice(0,10)}
function wd(d){return DAYS[new Date(d+'T12:00:00').getDay()]}
function mLabel(m){return MONTHS[+m.slice(5,7)-1]+' '+m.slice(0,4)}
function dm(d){return d?'<bdi dir="ltr">'+d.slice(8,10)+'-'+d.slice(5,7)+'</bdi>':''}
function dmy(d){return d?'<bdi dir="ltr">'+d.slice(8,10)+'-'+d.slice(5,7)+'-'+d.slice(0,4)+'</bdi>':''}
function dNice(d){return d?d.slice(8,10)+' '+MONTHS[+d.slice(5,7)-1]:''}
function dNiceY(d){return d?d.slice(8,10)+' '+MONTHS[+d.slice(5,7)-1]+' '+d.slice(0,4):''}

/* ---------- 1) الموديل: كل الأرقام محسوبة من بيانات التطبيق ---------- */
function build(o){
  var cur=o.cur||'SAR',month=o.month,all=(o.entries||[]).filter(function(e){return e.c===cur});
  var costOf=o.costOf||function(){return 0};
  function incomeOf(e){return e.t==='service'?e.a:(e.t==='transfer'||e.t==='deposit'||e.t==='withdraw')?(e.f||0):0}
  function expOf(e){return e.t==='expense'?e.a:0}
  function netOf(e){return e.t==='adjust'?e.a:incomeOf(e)-costOf(e)-expOf(e)}
  var open=(o.open&&o.open[cur])||{d:'0000-00-00',bal:0};
  var mstart=month+'-01',mend=lastDay(month);
  function expectedTo(d){var b=open.bal||0;all.forEach(function(e){if(e.d>=open.d&&e.d<=d)b+=netOf(e)+(e.t==='settle'?e.a:0)});return R2(b)}
  var opening=expectedTo(prevDay(mstart));
  var ents=all.filter(function(e){return e.d>=mstart&&e.d<=mend}).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:(a.u||0)-(b.u||0)});
  var closing=expectedTo(mend);
  /* تجميع */
  var T={n:0,inc:0,cost:0,exp:0,adj:0,settle:0,settleList:[]};
  ents.forEach(function(e){
    T.n++;
    if(e.t==='settle'){T.settle+=e.a;T.settleList.push(e);return}
    if(e.t==='adjust'){T.adj+=e.a;return}
    T.inc+=incomeOf(e);T.cost+=costOf(e);T.exp+=expOf(e);
  });
  ['inc','cost','exp','adj','settle'].forEach(function(k){T[k]=R2(T[k])});
  T.profit=R2(T.inc-T.cost);T.net=R2(T.profit-T.exp);
  /* أيام */
  var days=[],cum=opening,active=0;
  for(var d=1;d<=+mend.slice(8);d++){
    var ds=month+'-'+pad(d),list=ents.filter(function(e){return e.d===ds});
    var inc=0,exp=0,st=0,cnt=0;
    list.forEach(function(e){cnt++;if(e.t==='settle'){st+=e.a;return}if(e.t==='adjust'){cum+=e.a;return}inc+=incomeOf(e)-costOf(e);exp+=expOf(e)});
    inc=R2(inc);exp=R2(exp);cum=R2(cum+inc-exp+st);
    if(list.length)active++;
    days.push({d:ds,n:cnt,inc:inc,exp:exp,net:R2(inc-exp),bal:cum,list:list,settle:R2(st)});
  }
  var withOps=days.filter(function(x){return x.n>0});
  var balances=days.map(function(x){return x.bal});
  var hi=Math.max.apply(null,balances),lo=Math.min.apply(null,balances);
  var hiDay=days.filter(function(x){return x.bal===hi})[0],loDay=days.filter(function(x){return x.bal===lo})[0];
  var bigIn=withOps.slice().sort(function(a,b){return b.inc-a.inc})[0],bigOut=withOps.slice().sort(function(a,b){return b.exp-a.exp})[0];
  /* دخل بالتفصيل */
  function opStats(t){var l=ents.filter(function(e){return e.t===t});return{n:l.length,vol:R2(l.reduce(function(s,e){return s+(e.a||0)},0)),fee:R2(l.reduce(function(s,e){return s+(e.f||0)},0))}}
  var incDetail={transfer:opStats('transfer'),withdraw:opStats('withdraw'),deposit:opStats('deposit')};
  var svc={},svcInc=0,svcCost=0,svcN=0;
  ents.filter(function(e){return e.t==='service'}).forEach(function(e){
    var k=(e.n||'').trim()||'خدمة بدون وصف',c=costOf(e);
    svc[k]=svc[k]||{k:k,n:0,a:0,cost:0};svc[k].n++;svc[k].a=R2(svc[k].a+e.a);svc[k].cost=R2(svc[k].cost+c);
    svcInc+=e.a;svcCost+=c;svcN++;
  });
  var svcRows=Object.keys(svc).map(function(k){return svc[k]}).sort(function(a,b){return b.a-a.a});
  /* البنوك */
  var NB='غير محدد',banks={};
  ents.forEach(function(e){
    var isOp=e.t==='transfer'||e.t==='deposit'||e.t==='withdraw';
    var isSvcCost=e.t==='service'&&costOf(e)>0;
    if(!isOp&&!isSvcCost)return;
    var k=e.bk||NB,r=banks[k]||(banks[k]={k:k,tn:0,ta:0,tf:0,wn:0,wa:0,wf:0,dn:0,da:0,df:0,of:0});
    var f=costOf(e);
    if(e.t==='transfer'){r.tn++;r.ta+=e.a;r.tf+=f}
    else if(e.t==='withdraw'){r.wn++;r.wa+=e.a;r.wf+=f}
    else if(e.t==='deposit'){r.dn++;r.da+=e.a;r.df+=f}
    else r.of+=f;
  });
  var bankRows=Object.keys(banks).map(function(k){var r=banks[k];['ta','tf','wa','wf','da','df','of'].forEach(function(x){r[x]=R2(r[x])});r.loss=R2(r.tf+r.wf+r.df+r.of);return r}).sort(function(a,b){return (a.k==='الراجحي'?-1:0)-(b.k==='الراجحي'?-1:0)||b.tn-a.tn});
  /* الديون */
  function left(d,at){var paid=(d.paid||[]).filter(function(p){return !at||p.d<=at}).reduce(function(s,p){return s+p.a},0);return Math.max(0,R2(d.a-paid))}
  var debts=(o.debts||[]).filter(function(d){return d.c===cur});
  var startDebts=debts.filter(function(d){return d.d<=mstart}).map(function(d){return {who:d.who,k:d.k,left:left(d,prevDay(mstart)),due:d.due,paid:left(d,prevDay(mstart))-left(d,mend)}}).filter(function(d){return d.left>0.004});
  var endDebts=debts.filter(function(d){return d.d<=mend}).map(function(d){return {who:d.who,k:d.k,left:left(d,mend),due:d.due}}).filter(function(d){return d.left>0.004});
  var recvStart=R2(startDebts.filter(function(d){return d.k==='recv'}).reduce(function(s,d){return s+d.left},0));
  var payStart=R2(startDebts.filter(function(d){return d.k==='pay'}).reduce(function(s,d){return s+d.left},0));
  var recvEnd=R2(endDebts.filter(function(d){return d.k==='recv'}).reduce(function(s,d){return s+d.left},0));
  var payEnd=R2(endDebts.filter(function(d){return d.k==='pay'}).reduce(function(s,d){return s+d.left},0));
  var expList=ents.filter(function(e){return e.t==='expense'}).map(function(e){return {d:e.d,a:R2(e.a),why:(e.n||'').trim()||'بدون بيان'}});
  return {
    cur:cur,cn:CN[cur]||cur,month:month,mlabel:mLabel(month),office:o.office||{name:'',addr:''},now:o.now||mend,
    opening:opening,closing:closing,mstart:mstart,mend:mend,
    T:T,days:days,active:active,ops:T.n,hi:hi,lo:lo,hiDay:hiDay,loDay:loDay,bigIn:bigIn,bigOut:bigOut,
    incDetail:incDetail,svcRows:svcRows,svcInc:R2(svcInc),svcCost:R2(svcCost),svcN:svcN,
    bankRows:bankRows,startDebts:startDebts,endDebts:endDebts,
    recvStart:recvStart,payStart:payStart,recvEnd:recvEnd,payEnd:payEnd,
    startTotal:R2(opening+recvStart-payStart),endTotal:R2(closing+recvEnd-payEnd),
    expList:expList,ents:ents,
    fmt:F,esc:ESC
  };
}
window.YkReport={build:build};
/* ---------- 2) أجزاء الصفحات ---------- */
function money(m,v){return F(v)+' '+m.cur}
function r2t(txt,val,cls,sub){return '<div class="r2'+(cls?' '+cls:'')+'"><span class="r2l">'+txt+(sub?'<i>'+sub+'</i>':'')+'</span><b class="r2v">'+val+'</b></div>'}
function band(txt,val,cls,sub){return '<div class="band'+(cls?' '+cls:'')+'"><span>'+txt+(sub?'<i>'+sub+'</i>':'')+'</span><b>'+val+'</b></div>'}
function card(title,body,cls){return '<div class="card'+(cls?' '+cls:'')+'"><div class="card-t">'+title+'</div>'+body+'</div>'}

function coverHtml(m,pages){
  var T=m.T,cls=T.net<0?'neg':'pos';
  var cards=[
    ['رصيد أول الشهر (كاش)',F(m.opening),'', 'شامل الديون '+F(m.startTotal)],
    ['إجمالي الدخل',F(T.profit),'', ''],
    ['إجمالي المصروفات',F(T.exp),'red',''],
    ['صافي الشهر',FS(T.net),cls,T.net<0?'خسارة':'ربح'],
    ['سداد ديون مستلمة',F(T.settle),'', ''],
    ['رصيد آخر الشهر (كاش)',F(m.closing),'','شامل الديون '+F(m.endTotal)]
  ];
  var mini=[
    ['أعلى رصيد (نهاية يوم)',F(m.hi),dNice(m.hiDay.d)],
    ['أيام فيها حركة',m.active+' من '+m.days.length,''],
    ['عدد العمليات',String(m.ops),''],
    ['أكبر يوم مصروفًا',F(m.bigOut.exp),dNice(m.bigOut.d)],
    ['أكثر يوم دخلًا',F(m.bigIn.inc),dNice(m.bigIn.d)],
    ['أقل رصيد (نهاية يوم)',F(m.lo),dNice(m.loDay.d)]
  ];
  var h='<section class="page cover"><div class="cv-top"><div class="cv-brand"><b>'+ESC(m.office.name)+'</b><span>'+ESC(m.office.addr)+'</span></div><div class="cv-badge">تقرير شهري</div></div>'+
   '<div class="cv-rule"></div>'+
   '<div class="cv-title"><h1>حسابات المكتب</h1><div class="cv-month">'+ESC(m.mlabel)+'</div>'+
   '<div class="cv-period">الفترة: من '+m.mstart+' إلى '+m.mend+' · العملة: '+ESC(m.cn)+' ('+ESC(m.cur)+')</div></div>'+
   '<div class="cv-cards">'+cards.map(function(c){return '<div class="cv-card"><span>'+c[0]+'</span><b class="'+(c[2]||'')+'">'+c[1]+'</b>'+(c[3]?'<i>'+c[3]+'</i>':'')+'</div>'}).join('')+'</div>'+
   '<div class="cv-mini">'+mini.map(function(c){return '<div class="cv-mi"><span>'+c[0]+'</span><b>'+c[1]+'</b>'+(c[2]?'<i>'+c[2]+'</i>':'')+'</div>'}).join('')+'</div>'+
   chartHtml(m)+
   '<div class="cv-foot">المصدر: تقرير حسابات المكتب من تطبيق «يومك» · أُنشئ في '+m.now+' · صفحة 1 من '+pages+'</div></section>';
  return h;
}
function chartHtml(m){
  var W=560,H=150,pad=6,vals=m.days.map(function(d){return d.bal});
  var hi=Math.max.apply(null,vals),lo=Math.min.apply(null,vals),span=(hi-lo)||1;
  var pts=vals.map(function(v,i){var x=W-(i*(W-2*pad)/(vals.length-1))-pad;var y=H-((v-lo)/span)*(H-2*pad)-pad;return [x,y]});
  var line=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ');
  var area='M'+pts[0][0].toFixed(1)+','+(H-pad)+' L'+line.replace(/ /g,' L')+' L'+pts[pts.length-1][0].toFixed(1)+','+(H-pad)+' Z';
  var hiIdx=vals.indexOf(hi),loIdx=vals.indexOf(lo);
  return '<div class="cv-chart"><div class="cv-ch-h"><span>حركة رصيد الصندوق خلال الشهر</span><i>من '+F(m.opening)+' إلى '+F(m.closing)+'</i></div>'+
   '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" class="cv-svg"><path d="'+area+'" fill="rgba(233,215,154,.16)"/>'+
   '<polyline points="'+line+'" fill="none" stroke="#e9d79a" stroke-width="2"/>'+
   '<circle cx="'+pts[hiIdx][0].toFixed(1)+'" cy="'+pts[hiIdx][1].toFixed(1)+'" r="4" fill="#fff"/><circle cx="'+pts[loIdx][0].toFixed(1)+'" cy="'+pts[loIdx][1].toFixed(1)+'" r="4" fill="#e25c4a"/></svg>'+
   '<div class="cv-ch-f"><span>'+dNice(m.mstart)+'</span><span>أعلى '+F(hi)+'</span><span>أقل '+F(lo)+'</span><span>'+dm(m.mend)+' '+ESC(m.mlabel.split(' ')[0])+'</span></div></div>';
}

function openingBlocks(m){
  var out=[];
  out.push({t:'atom',h:'<div class="banner"><div class="bn-r"><span>إجمالي بداية الشهر شامل الديون</span><i>كاش في المكتب '+F(m.opening)+' + ديون عند الناس '+F(m.recvStart)+'</i></div><b>'+F(m.startTotal)+'</b></div>'});
  var cash='<div class="mini">'+r2t('رصيد البداية المسجل في التطبيق (كاش فقط)',F(m.opening))+
    r2t('عليها للناس في بداية الشهر',F(m.payStart))+r2t('إجمالي الكاش',F(m.opening),'tot')+'</div>';
  var dl=m.startDebts.length?m.startDebts.map(function(d){
      var sub=d.paid>0.004?'اتحصّل خلال الشهر':(d.due?'لسه مستحق · استحقاق '+d.due:'لسه مستحق');
      return '<div class="deb"><div><b>'+ESC(d.who)+'</b><i>'+sub+'</i></div><span>'+F(d.left)+'</span></div>'}).join(''):
      '<p class="muted">مفيش ديون مسجلة في بداية الشهر.</p>';
  var debts='<div class="mini">'+dl+r2t('إجمالي الديون',F(m.recvStart),'tot')+'</div>';
  out.push({t:'atom',h:'<div class="two">'+card('① كاش المكتب',cash)+card('② ديون ليا عند الناس',debts)+'</div>'});
  out.push({t:'atom',h:'<div class="total"><span>إجمالي بداية الشهر شامل الديون</span><i><bdi dir="ltr">① + ②</bdi></i><b>'+F(m.startTotal)+'</b></div>'});
  var rows='<tr><td class="lblc">① كاش المكتب</td><td>'+F(m.opening)+'</td><td>'+F(m.closing)+'</td><td class="'+(m.closing-m.opening<0?'neg':'pos')+'">'+FS(m.closing-m.opening)+'</td></tr>'+
   '<tr><td class="lblc">② ديون ليا عند الناس</td><td>'+F(m.recvStart)+'</td><td>'+F(m.recvEnd)+'</td><td class="'+(m.recvEnd-m.recvStart<0?'neg':'pos')+'">'+FS(m.recvEnd-m.recvStart)+'</td></tr>'+
   '<tr class="totr"><td class="lblc">الإجمالي شامل الديون (<bdi dir="ltr">① + ②</bdi>)</td><td>'+F(m.startTotal)+'</td><td>'+F(m.endTotal)+'</td><td class="'+(m.endTotal-m.startTotal<0?'neg':'pos')+'">'+FS(m.endTotal-m.startTotal)+'</td></tr>';
  out.push({t:'table',cls:'tbl chg',head:'<tr><th class="lblc"></th><th>بداية الشهر<br><i>'+dmy(m.mstart)+'</i></th><th>نهاية الشهر<br><i>'+dmy(m.mend)+'</i></th><th>التغيّر</th></tr>',rows:rows});
  return out;
}

function summaryBlocks(m){
  var T=m.T,out=[];
  var inc='<div class="mini">'+
    r2t('عمولات التحويلات',F(m.incDetail.transfer.fee),'','<em>'+m.incDetail.transfer.n+' عملية · '+F(m.incDetail.transfer.vol)+'</em>')+
    r2t('عمولات السحوبات',F(m.incDetail.withdraw.fee),'','<em>'+m.incDetail.withdraw.n+' عملية · '+F(m.incDetail.withdraw.vol)+'</em>')+
    r2t('عمولات الإيداعات',F(m.incDetail.deposit.fee),'','<em>'+(m.incDetail.deposit.n===1?'عملية واحدة':m.incDetail.deposit.n+' عمليات')+' · '+F(m.incDetail.deposit.vol)+'</em>')+
    r2t('إجمالي العمولات',F(m.incDetail.transfer.fee+m.incDetail.withdraw.fee+m.incDetail.deposit.fee),'band')+
    r2t('ربح الخدمات',F(m.svcInc-m.svcCost),'','<em>'+m.svcN+' خدمة</em>')+
    r2t('إجمالي العمولات والدخل',F(T.inc),'')+
    r2t('رسوم البنك (مخصومة)',FS(-T.cost),'red')+
    r2t('إجمالي الدخل بعد الرسوم',F(T.profit),'dark')+'</div>';
  var stl=m.T.settleList.map(function(e){return ESC(e.w||e.n||'')+' '+F(e.a)}).join(' · ');
  var expc='<div class="mini">'+
    r2t('مصروفات المكتب',F(T.exp),'','<em>'+m.expList.length+' بنود في '+m.days.filter(function(d){return d.exp>0}).length+' أيام</em>')+
    r2t('إجمالي المصروفات',F(T.exp),'dark')+
    r2t('صافي الشهر (دخل − مصروفات)',FS(T.net),T.net<0?'lightred':'')+
    '<div class="sub2">حركة الصندوق</div>'+
    r2t('رصيد أول الشهر ('+dmy(m.mstart)+')',F(m.opening))+
    r2t('+ إجمالي الدخل',F(T.profit))+
    r2t('− إجمالي المصروفات',F(T.exp))+
    r2t('+ سداد ديون مستلمة',F(T.settle),'',stl?'<em>'+stl+'</em>':'')+
    r2t('رصيد آخر الشهر ('+dmy(m.mend)+')',F(m.closing),'dark')+'</div>';
  out.push({t:'atom',h:'<div class="two">'+card('الدخل',inc)+card('المصروفات',expc)+'</div>'});
  var boxes=[['(1) كاش المكتب الآن',F(m.closing)],['(2) ليا برّه عند الناس',F(m.recvEnd)],['(3) الإجمالي شامل الديون',F(m.endTotal)],['(4) عليها للناس (لم يُسدَّد)',F(m.payEnd)]];
  out.push({t:'atom',h:'<div class="four">'+boxes.map(function(b){return '<div class="fb"><span>'+b[0]+'</span><b>'+b[1]+'</b></div>'}).join('')+'</div>'});
  out.push({t:'atom',h:'<div class="total"><span>الإجمالي شامل الديون (كاش '+F(m.closing)+' + ديون '+F(m.recvEnd)+')</span><i>بداية الشهر '+F(m.startTotal)+' ← نهاية الشهر</i><b>'+F(m.endTotal)+'</b></div>'});
  out.push({t:'atom',h:barsHtml(m)});
  out.push({t:'atom',h:'<div class="sech"><span>أسباب المصروفات</span><i>'+m.expList.length+' بنود · '+F(T.exp)+'</i></div>'});
  var half=Math.ceil(m.expList.length/2),pairs=[];
  for(var i=0;i<half;i++){
    var a=m.expList[i],b=m.expList[i+half];
    pairs.push('<tr><td>'+(i+1)+'</td><td>'+dm(a.d)+'</td><td class="whyc">'+ESC(a.why)+'</td><td>'+F(a.a)+'</td>'+
      (b?'<td>'+(i+half+1)+'</td><td>'+dm(b.d)+'</td><td class="whyc">'+ESC(b.why)+'</td><td>'+F(b.a)+'</td>':'<td></td><td></td><td></td><td></td>')+'</tr>');
  }
  out.push({t:'table',cls:'tbl why',head:'<tr><th>#</th><th>التاريخ</th><th class="whyc">السبب</th><th>المبلغ</th><th>#</th><th>التاريخ</th><th class="whyc">السبب</th><th>المبلغ</th></tr>',rows:pairs.join('')});
  return out;
}
function barsHtml(m){
  var T=m.T,mx=Math.max(T.profit,T.exp)||1;
  function bar(lbl,val,cls){return '<div class="bar"><span class="bl">'+lbl+'</span><span class="bt"><i class="'+cls+'" style="width:'+(Math.max(2,(val/mx)*100)).toFixed(1)+'%"></i></span><b class="'+(cls==='red'?'neg':'')+'">'+F(val)+'</b></div>'}
  return '<div class="chartbox"><div class="ch-t">الدخل مقابل المصروفات</div>'+
    bar('إجمالي الدخل',T.profit,'green')+bar('إجمالي المصروفات',T.exp,'red')+
    '<div class="bar fin"><span class="bl">الفارق (صافي الشهر)</span><span class="bt"></span><b class="'+(T.net<0?'neg':'')+'">'+FS(T.net)+'</b></div></div>';
}

function quickBlocks(m){
  var rows=m.days.map(function(d){
    var dim=d.n===0?'dim':'';
    return '<tr class="'+dim+'"><td>'+wd(d.d)+'</td><td>'+dm(d.d)+'</td><td>'+d.n+'</td><td>'+F(d.inc)+'</td><td>'+F(d.exp)+'</td><td class="'+(d.net<0?'neg':'')+'">'+F(d.net)+'</td><td><b>'+F(d.bal)+'</b></td></tr>'}).join('');
  var tot='<tr class="totr"><td colspan="2">إجمالي الشهر</td><td>'+m.ops+'</td><td>'+F(m.T.profit)+'</td><td>'+F(m.T.exp)+'</td><td class="'+(m.T.net<0?'neg':'')+'">'+F(m.T.net)+'</td><td>'+F(m.closing)+'</td></tr>';
  return [{t:'table',cls:'tbl quick',head:'<tr><th>اليوم</th><th>التاريخ</th><th>عدد العمليات</th><th>دخل اليوم</th><th>مصروف اليوم</th><th>صافي اليوم</th><th>الرصيد التراكمي</th></tr>',rows:rows,tail:tot}];
}
function dayBlocks(m){
  var out=[];
  m.days.filter(function(d){return d.n>0}).forEach(function(d){
    var rows=d.list.map(function(e,i){
      var type=e.t==='settle'?'استلام':(TY[e.t]||e.t);
      var amt=e.t==='service'?'—':(e.t==='expense'?F(e.a):F(e.a));
      var fee=(e.t==='transfer'||e.t==='withdraw'||e.t==='deposit')?F(e.f||0):'—';
      var prof=e.t==='expense'?'—':F(e.t==='service'?R2(e.a-(e.p||0)):R2((e.f||0)-(e.p||0)));
      var why='';
      if(e.t==='expense')why='مصروف المكتب · '+ESC(e.n||'بدون بيان');
      else if(e.t==='settle')why=ESC(e.n||'استلام');
      else if(e.t==='service')why='خدمة · دخل '+F(e.a);
      else why=ESC((TY[e.t]||'')+(e.w?' · '+e.w:''))+' · مبلغ '+F(e.a);
      return '<tr><td>'+(i+1)+'</td><td><span class="chip c-'+e.t+'">'+ESC(type)+'</span></td><td class="why2">'+why+'</td><td>'+amt+'</td><td>'+fee+'</td><td>'+prof+'</td></tr>'}).join('');
    var head='<tr><th>#</th><th>النوع</th><th class="why2">البيان</th><th>المبلغ</th><th>العمولة</th><th>الربح</th></tr>';
    var foot='<tr class="dfoot"><td class="dbal"><i>الرصيد التراكمي (نهاية اليوم)</i><b>'+F(d.bal)+'</b></td><td colspan="2"></td><td><i>صافي اليوم</i><b>'+F(d.net)+'</b></td><td><i>إجمالي مصروف اليوم</i><b>'+F(d.exp)+'</b></td><td><i>إجمالي دخل اليوم</i><b>'+F(d.inc)+'</b></td></tr>';
    var title='<div class="dh"><div class="dh-r"><b>يوم '+dNiceY(d.d)+'</b><span>'+wd(d.d)+'</span></div><div class="dh-l"><span class="pill">'+(d.n===1?'عملية واحدة':d.n+' عمليات')+'</span><span class="opb">رصيد بداية اليوم '+F(R2(d.bal-d.net-d.settle))+'</span></div></div>';
    out.push({t:'day',title:title,head:head,rows:rows,foot:foot,label:'يوم '+dNiceY(d.d)});
  });
  return out;
}
function servicesBlocks(m){
  var out=[];
  if(!m.svcRows.length)out.push({t:'atom',h:'<div class="sech"><span>تفصيل الخدمات</span><i>مفيش خدمات الشهر ده</i></div>'});
  if(!m.bankRows.length)out.push({t:'atom',h:'<div class="sech"><span>الحسابات البنكية</span><i>مفيش تحويلات أو إيداعات في الشهر ده</i></div>'});
  if(m.svcRows.length){
    var rows=m.svcRows.map(function(r,i){return '<tr><td>'+(i+1)+'</td><td>'+ESC(r.k)+'</td><td>'+r.n+'</td><td>'+F(r.a)+'</td></tr>'}).join('');
    out.push({t:'table',cls:'tbl',head:'<tr><th>#</th><th>الخدمة</th><th>عدد المرات</th><th>الدخل</th></tr>',rows:rows,
      tail:'<tr class="totr"><td colspan="2">الإجمالي</td><td>'+m.svcN+'</td><td>'+F(m.svcInc)+'</td></tr>',sec:{t:'تفصيل الخدمات',i:m.svcN+' خدمة · إجمالي '+F(m.svcInc)}});
  }
  var b=m.bankRows;
  if(!b.length)return out;
  var t=b.reduce(function(a,r){return {tn:a.tn+r.tn,ta:a.ta+r.ta,wn:a.wn+r.wn,wa:a.wa+r.wa,dn:a.dn+r.dn,da:a.da+r.da,loss:a.loss+r.loss}},{tn:0,ta:0,wn:0,wa:0,dn:0,da:0,loss:0});
  var brows=b.map(function(r){return '<tr><td class="bkc">'+ESC(r.k)+'</td><td>'+r.tn+'</td><td>'+F(r.ta)+'</td><td>'+r.wn+'</td><td>'+F(r.wa)+'</td><td>'+F(r.da)+'</td><td>'+F(r.loss)+'</td></tr>'}).join('');
  out.push({t:'table',cls:'tbl',head:'<tr><th>البنك</th><th>عدد التحويلات</th><th>إجمالي المحوّل</th><th>عدد السحوبات</th><th>إجمالي المسحوب</th><th>الإيداعات</th><th>خصومات</th></tr>',rows:brows,
    tail:'<tr class="totr"><td>الإجمالي</td><td>'+t.tn+'</td><td>'+F(t.ta)+'</td><td>'+t.wn+'</td><td>'+F(t.wa)+'</td><td>'+F(t.da)+'</td><td>'+F(t.loss)+'</td></tr>',sec:{t:'الحسابات البنكية',i:'توزيع الحركات على البنوك'}});
  return out;
}
function auditBlocks(m){
  var b=m.bankRows;
  if(!b.length)return [{t:'atom',h:'<div class="sech"><span>التدقيق</span><i>مفيش خصومات بنوك الشهر ده</i></div>'}];
  if(!b.length)return out;
  var t=b.reduce(function(a,r){return {tn:a.tn+r.tn,ta:a.ta+r.ta,tf:a.tf+r.tf,wf:a.wf+r.wf,o:a.o+r.df+r.of,loss:a.loss+r.loss}},{tn:0,ta:0,tf:0,wf:0,o:0,loss:0});
  var rows=b.map(function(r){return '<tr><td class="bkc">'+ESC(r.k)+'</td><td>'+r.tn+'</td><td>'+F(r.ta)+'</td><td>'+F(r.tf)+'</td><td>'+F(r.wf)+'</td><td>'+F(r.df+r.of)+'</td><td>'+F(r.loss)+'</td></tr>'}).join('');
  return [{t:'table',cls:'tbl',head:'<tr><th>البنك</th><th>عدد التحويلات</th><th>إجمالي المحوّل</th><th>عمولات التحويل</th><th>عمولات السحب</th><th>خصومات أخرى</th><th>الإجمالي</th></tr>',rows:rows,
    tail:'<tr class="totr"><td>الإجمالي</td><td>'+t.tn+'</td><td>'+F(t.ta)+'</td><td>'+F(t.tf)+'</td><td>'+F(t.wf)+'</td><td>'+F(t.o)+'</td><td>'+F(t.loss)+'</td></tr>',sec:{t:'التدقيق',i:'المفقودات (خصومات البنوك)'}}];
}

/* ---------- 3) الاستايل ---------- */
var CSS=[
'@page{size:A4;margin:0}',
'*{box-sizing:border-box}html,body{margin:0;padding:0}',
"html,body{-webkit-text-size-adjust:100%;text-size-adjust:100%}",
"body{background:#e7ece9;font-family:'Tajawal',system-ui,Tahoma,Arial,sans-serif;color:#123c3a;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:9pt}",
'.page{position:relative;width:210mm;height:297mm;background:#fff;overflow:hidden;padding:10mm 11mm 12mm}',
'@media screen{.page{margin:6mm auto;box-shadow:0 3px 14px #123c3a22}}',
'@media print{.page{margin:0;box-shadow:none;break-after:page;page-break-after:always}.ui{display:none!important}body{background:#fff}}',
'.phead{display:flex;justify-content:space-between;align-items:center;height:9mm;font-size:8.5pt;color:#7d8d87;border-bottom:1px solid #dfe8e3;margin-bottom:4mm}',
'.phead b{color:#0e5a3c;font-size:9.5pt}',
'.pbody{height:252mm;overflow:hidden}',
'.pfoot{display:flex;justify-content:space-between;align-items:center;height:7mm;font-size:7.5pt;color:#93a29c;border-top:1px solid #eef2ef}',
'.sech{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #e9d79a;padding-bottom:2mm;margin-bottom:4mm}',
'.sech span{font-size:15pt;font-weight:800;color:#0e5a3c}.sech i{font-style:normal;font-size:8.5pt;color:#7d8d87}',
'.banner{background:#0e5a3c;color:#fff;border-radius:3mm;padding:4mm 5mm;display:flex;justify-content:space-between;align-items:center;margin-bottom:4mm}',
'.banner .bn-r span{display:block;font-weight:800;font-size:11.5pt}.banner .bn-r i{display:block;font-style:normal;font-size:8.5pt;color:#c9dcd3;margin-top:1mm}',
'.banner b{font-size:22pt;color:#e9d79a;letter-spacing:.5px}',
'.two{display:grid;grid-template-columns:1fr 1fr;gap:4mm;align-items:start}',
'.card{border:1px solid #dfe8e3;border-radius:3mm;padding:3.5mm 4mm}',
'.card-t{font-weight:800;font-size:10.5pt;margin-bottom:1.5mm;color:#0e5a3c}',
'.mini .r2{display:flex;justify-content:space-between;align-items:baseline;gap:3mm;padding:1.5mm 0;border-bottom:1px solid #f1f5f3}',
'.mini .r2:last-child{border-bottom:0}',
'.r2l{font-size:8.8pt;color:#41544e}.r2l i,.r2l em{display:block;font-style:normal;font-size:7.3pt;color:#93a29c;margin-top:.6mm}',
'.r2v{font-size:9.5pt;white-space:nowrap}',
'.r2.tot{border-top:1px solid #0e5a3c;border-bottom:0;margin-top:1mm;padding-top:2mm}.r2.tot .r2v{font-size:11pt}',
'.r2.band{background:#eef6f1;border-radius:1.5mm;padding:1.8mm 2mm;border-bottom:0;margin:1mm 0}.r2.band .r2l,.r2.band .r2v{font-weight:800;color:#0e5a3c}',
'.r2.dark{background:#0e5a3c;border-radius:1.5mm;padding:2mm;border-bottom:0;margin-top:1mm}.r2.dark .r2l,.r2.dark .r2v{color:#fff;font-weight:800}',
'.r2.lightred{background:#fbeceb;border-radius:1.5mm;padding:1.8mm 2mm;border-bottom:0}.r2.lightred .r2l,.r2.lightred .r2v{color:#b3261e;font-weight:800}',
'.r2.red .r2v{color:#b3261e}',
'.sub2{font-weight:800;font-size:9.5pt;color:#0e5a3c;margin:3mm 0 1mm}',
'.deb{display:flex;justify-content:space-between;gap:3mm;padding:1.6mm 0;border-bottom:1px solid #f1f5f3}',
'.deb b{font-size:9pt;font-weight:700}.deb i{display:block;font-style:normal;font-size:7.3pt;color:#93a29c}',
'.deb span{font-weight:700;white-space:nowrap}',
'.muted{color:#93a29c;font-size:8.5pt;margin:2mm 0}',
'.total{display:flex;align-items:center;gap:4mm;background:#eef6f1;border:1px solid #0e5a3c;border-radius:3mm;padding:3mm 4mm;margin:4mm 0}',
'.total span{font-weight:800;font-size:10pt;color:#0e5a3c;flex:1}.total i{font-style:normal;font-size:8.5pt;color:#41544e}',
'.total b{font-size:14pt;color:#0e5a3c}',
'.four{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:3mm 0}',
'.fb{border:1px solid #dfe8e3;border-radius:2.5mm;padding:2.5mm 3mm;text-align:center}',
'.fb span{display:block;font-size:7.8pt;color:#7d8d87}.fb b{font-size:12pt;display:block;margin-top:1mm}',
'.chartbox{border:1px solid #dfe8e3;border-radius:3mm;padding:3.5mm 4mm;margin-top:2mm}',
'.ch-t{font-weight:800;font-size:10pt;color:#0e5a3c;margin-bottom:2.5mm}',
'.bar{display:grid;grid-template-columns:32mm 1fr 22mm;align-items:center;gap:3mm;margin:2mm 0}',
'.bar .bl{font-size:8.5pt;color:#41544e}.bar .bt{display:block;height:4mm;background:#f2f6f4;border-radius:2mm;overflow:hidden}',
'.bar .bt i{display:block;height:100%;border-radius:2mm}.bar .bt i.green{background:#0e5a3c}.bar .bt i.red{background:#c0392b}',
'.bar b{text-align:left;font-size:9.5pt;direction:ltr}.bar.fin{border-top:1px solid #eef2ef;padding-top:2mm}',
'.tbl{width:100%;border-collapse:collapse;font-size:8.3pt}',
'.tbl th{background:#0e5a3c;color:#fff;font-weight:700;padding:2mm 1.5mm;font-size:7.8pt;text-align:center}',
'.tbl td{padding:1.5mm 1.5mm;border-bottom:1px solid #eef2ef;text-align:center}',
'.tbl tbody tr:nth-child(even) td,.tbl tr:nth-child(even) td{background:#f8fbf9}',
'.tbl .totr td{background:#eef6f1!important;font-weight:800;color:#0e5a3c}',
'.tbl td.lblc,.tbl th.lblc{text-align:right}.tbl td.bkc{text-align:right;font-weight:700}',
'.tbl tr.dim td{color:#a9b6b1}',
'.tbl.quick td,.tbl.quick th{padding:1.1mm 1mm;font-size:7.8pt}',
'.tbl.chg th{background:#eef6f1;color:#0e5a3c;border-bottom:1px solid #dfe8e3}',
'.tbl.chg th i{font-style:normal;font-weight:400;color:#7d8d87;font-size:7.2pt}',
'.tbl.why td.half{padding:0;border:0;background:#fff!important;vertical-align:top}',
'.tbl.why .inner th{font-size:7.5pt}.tbl.why .inner td{font-size:7.8pt}',
'.tbl.why .whyc{text-align:right}',
'.neg{color:#b3261e}.pos{color:#0f7a63}',
'.day{border:1px solid #dfe8e3;border-radius:3mm;margin-bottom:3.5mm;overflow:hidden}',
'.dh{display:flex;justify-content:space-between;align-items:center;padding:2mm 3mm;background:#f8fbf9;border-bottom:1px solid #eef2ef}',
'.dh-r b{font-size:9.5pt}.dh-r span{font-size:8pt;color:#7d8d87;margin-right:2mm}',
'.dh-l{display:flex;gap:2mm;align-items:center}',
'.pill{background:#eef6f1;color:#0e5a3c;border-radius:20px;padding:.9mm 3mm;font-size:7.8pt;font-weight:700}',
'.opb{border:1px solid #dfe8e3;border-radius:20px;padding:.9mm 3mm;font-size:7.8pt;color:#41544e}',
'.day .tbl th{background:#f2f6f4;color:#41544e;border-bottom:1px solid #dfe8e3}',
'.day .tbl td{padding:1.3mm 1.5mm;font-size:8pt}',
'.day .tbl td.why2{text-align:right}',
'.chip{display:inline-block;border-radius:1.5mm;padding:.6mm 2mm;font-size:7.3pt;font-weight:700}',
'.c-transfer{background:#eef0f7;color:#3b4a8a}.c-withdraw{background:#f3eef8;color:#6a3b8a}',
'.c-deposit{background:#eaf3ee;color:#1c6b4d}.c-service{background:#fdf3e3;color:#8a5a00}',
'.c-expense{background:#fbeceb;color:#b3261e}.c-settle{background:#eef6f1;color:#0e5a3c}',
'.dfoot td{background:#fff;border-top:1px solid #dfe8e3;padding:2mm 3mm;text-align:center}',
'.dfoot td i{display:block;font-style:normal;font-size:7.3pt;color:#93a29c;margin-bottom:.6mm}',
'.dfoot td b{font-size:9.5pt}',
'.dfoot .dbal{background:#0e5a3c;color:#fff;text-align:right}.dfoot .dbal i{color:#c9dcd3}.dfoot .dbal b{font-size:11pt;color:#fff}',
'.ui{position:fixed;bottom:0;right:0;left:0;background:#0e5a3c;color:#fff;padding:3mm;display:flex;gap:3mm;justify-content:center;align-items:center;font-size:9pt}',
'.ui button{background:#e9d79a;border:0;border-radius:2mm;padding:2.5mm 6mm;font-weight:800;font-size:10pt;font-family:inherit;color:#0e3b2e}',
'.ui button.ghost{background:#ffffff26;color:#fff;border:1px solid #ffffff40}',
'.ui span{font-size:8.5pt;opacity:.9}',
'.ui button[disabled]{opacity:.6}',
/* cover */
'.cover{background:linear-gradient(160deg,#0b4a31 0%,#0e5a3c 45%,#116846 100%);color:#fff;padding:16mm 15mm 12mm;display:flex;flex-direction:column}',
'.cv-top{display:flex;justify-content:space-between;align-items:flex-start}',
'.cv-brand b{display:block;font-size:15pt;font-weight:800}.cv-brand span{display:block;font-size:9pt;color:#bcd8cf;margin-top:1mm}',
'.cv-badge{border:1px solid #e9d79a88;color:#e9d79a;border-radius:2mm;padding:1.5mm 4mm;font-size:9pt}',
'.cv-rule{height:1px;background:#e9d79a55;margin:5mm 0 12mm}',
'.cv-title h1{font-size:34pt;margin:0;font-weight:800;letter-spacing:-.5px}',
'.cv-month{font-size:22pt;color:#e9d79a;font-weight:700;margin-top:1mm}',
'.cv-period{font-size:9.5pt;color:#c9dcd3;margin-top:4mm}',
'.cv-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-top:10mm}',
'.cv-card{background:#ffffff12;border:1px solid #ffffff22;border-radius:3mm;padding:3.5mm 4mm}',
'.cv-card span{display:block;font-size:8.5pt;color:#c9dcd3}.cv-card b{display:block;font-size:14pt;margin-top:1mm}',
'.cv-card i{display:block;font-style:normal;font-size:7.8pt;color:#a8c7bc;margin-top:.8mm}',
'.cv-card b.red{color:#f3a79c}.cv-card b.neg{color:#f3a79c}',
'.cv-mini{display:grid;grid-template-columns:repeat(3,1fr);gap:0 6mm;margin-top:6mm}',
'.cv-mi{border-right:2px solid #e9d79a;padding:2mm 3mm}',
'.cv-mi span{display:block;font-size:8pt;color:#bcd8cf}.cv-mi b{display:block;font-size:11pt;margin-top:.6mm}',
'.cv-mi i{display:block;font-style:normal;font-size:7.5pt;color:#a8c7bc;margin-top:.5mm}',
'.cv-chart{margin-top:auto;padding-top:6mm}',
'.cv-ch-h{display:flex;justify-content:space-between;align-items:baseline;font-size:9pt;color:#dfeae5;margin-bottom:3mm}',
'.cv-ch-h i{font-style:normal;color:#bcd8cf;font-size:8.5pt}',
'.cv-svg{width:100%;height:42mm;display:block}',
'.cv-ch-f{display:flex;justify-content:space-between;font-size:7.8pt;color:#a8c7bc;margin-top:1.5mm}',
'.cv-foot{border-top:1px solid #ffffff22;margin-top:6mm;padding-top:3mm;font-size:7.8pt;color:#a8c7bc}'
].join('\n');

/* ---------- 4) بناء الصفحات ---------- */
function rowsOf(html){var t=document.createElement('tbody');t.innerHTML=html;return Array.prototype.slice.call(t.children)}
function renderInto(stage,m,opt){
  opt=opt||{};
  stage.innerHTML='';
  var pages=[],body=null,cur=ESC(m.cn)+' ('+ESC(m.cur)+')',office=ESC(m.office.name),title='تقرير حسابات المكتب · '+ESC(m.mlabel);
  function over(){return body.scrollHeight>body.clientHeight+1}
  function newPage(){
    var p=document.createElement('section');p.className='page';
    p.innerHTML='<div class="phead"><b>'+title+'</b><span>'+office+'</span></div><div class="pbody"></div><div class="pfoot"><span class="pn"></span><span>'+cur+'</span></div>';
    stage.appendChild(p);pages.push(p);body=p.querySelector('.pbody');return body;
  }
  function ensure(){if(!body)newPage();return body}
  function startSection(sec){
    newPage();
    if(sec)body.insertAdjacentHTML('beforeend','<div class="sech"><span>'+sec.t+'</span><i>'+sec.i+'</i></div>');
  }
  function addAtom(html){
    ensure();
    var d=document.createElement('div');d.innerHTML=html;var el=d.firstElementChild||d;
    body.appendChild(el);
    if(over()){
      body.removeChild(el);
      if(body.children.length>0){body=newPage();body.appendChild(el)}
      else body.appendChild(el);
    }
  }
  function buildTable(b,rows,tail){
    var t=document.createElement('table');t.className=b.cls||'tbl';
    t.innerHTML='<thead>'+b.head+'</thead>';
    var tb=document.createElement('tbody');rows.forEach(function(r){tb.appendChild(r)});t.appendChild(tb);
    if(tail&&tail.length){var tf=document.createElement('tbody');tf.className='tail';tail.forEach(function(r){tf.appendChild(r)});t.appendChild(tf)}
    return t;
  }
  function addTable(b){
    ensure();
    var rows=rowsOf(b.rows),tail=b.tail?rowsOf(b.tail):[];
    var t=buildTable(b,rows,tail);
    body.appendChild(t);
    if(!over())return;
    var fullH=t.offsetHeight;body.removeChild(t);
    if(fullH<=body.clientHeight){body=newPage();body.appendChild(t);return}
    var i=0,tailHtml=b.tail||'';
    while(i<rows.length){
      var t2=document.createElement('table');t2.className=b.cls||'tbl';
      t2.innerHTML='<thead>'+b.head+'</thead><tbody></tbody>';
      var tb=t2.tBodies[0];body.appendChild(t2);
      var added=0;
      while(i<rows.length){tb.appendChild(rows[i]);if(over()){tb.removeChild(rows[i]);break}i++;added++}
      if(added===0&&body.children.length===1&&i<rows.length){tb.appendChild(rows[i]);i++}
      if(i>=rows.length){
        if(tailHtml){var tf=document.createElement('tbody');tf.className='tail';tf.innerHTML=tailHtml;t2.appendChild(tf);
          if(over()){t2.removeChild(tf);var lr=tb.lastElementChild;if(lr){tb.removeChild(lr);i--}}}
        if(i>=rows.length)break;
      }
      body=newPage();
    }
  }
  function addDay(b){
    ensure();
    var rows=rowsOf(b.rows);
    var card=document.createElement('div');card.className='day';
    card.innerHTML=b.title+'<table class="tbl"><thead>'+b.head+'</thead><tbody></tbody><tfoot>'+b.foot+'</tfoot></table>';
    var tb0=card.querySelector('tbody');rows.forEach(function(r){tb0.appendChild(r)});
    body.appendChild(card);
    if(!over())return;
    var fullH=card.offsetHeight;body.removeChild(card);
    if(fullH<=body.clientHeight){body=newPage();body.appendChild(card);return}
    var i=0,part=0;
    while(i<rows.length){
      part++;
      var c2=document.createElement('div');c2.className='day';
      var ttl=part>1?b.title.replace(/<\/div>\s*$/,'<span class="pill">تكملة</span></div>'):b.title;
      c2.innerHTML=ttl+'<table class="tbl"><thead>'+b.head+'</thead><tbody></tbody></table>';
      var tb=c2.querySelector('tbody');body.appendChild(c2);
      var added=0;
      while(i<rows.length){tb.appendChild(rows[i]);if(over()){tb.removeChild(rows[i]);break}i++;added++}
      if(added===0&&body.children.length===1){tb.appendChild(rows[i]);i++}
      if(i>=rows.length){
        var tf=document.createElement('tfoot');tf.innerHTML=b.foot;c2.querySelector('table').appendChild(tf);
        if(over()){c2.querySelector('table').removeChild(tf);var lr=tb.lastElementChild;if(lr){tb.removeChild(lr);i--}}
        if(i>=rows.length)break;
      }
      body=newPage();
    }
  }
  /* الغلاف */
  var cover=document.createElement('div');cover.innerHTML=coverHtml(m,1);var cEl=cover.firstElementChild;
  stage.appendChild(cEl);pages.push(cEl);
  /* الأقسام */
  startSection({t:'بداية الشهر شامل الديون',i:dmy(m.mstart)+' · '+ESC(m.cn)});
  openingBlocks(m).forEach(function(b){b.t==='table'?addTable(b):addAtom(b.h)});
  startSection({t:'ملخص الشهر',i:ESC(m.mlabel)+' · '+ESC(m.cn)});
  summaryBlocks(m).forEach(function(b){b.t==='table'?addTable(b):addAtom(b.h)});
  startSection({t:'نظرة سريعة على الشهر',i:'كل يوم في سطر واحد'});
  quickBlocks(m).forEach(function(b){addTable(b)});
  newPage();
  dayBlocks(m).forEach(function(b){addDay(b)});
  newPage();
  servicesBlocks(m).forEach(function(b){
    if(b.sec)body.insertAdjacentHTML('beforeend','<div class="sech"><span>'+b.sec.t+'</span><i>'+b.sec.i+'</i></div>');
    addTable(b);
    body.insertAdjacentHTML('beforeend','<div style="height:6mm"></div>');
  });
  newPage();
  auditBlocks(m).forEach(function(b){
    if(b.sec)body.insertAdjacentHTML('beforeend','<div class="sech"><span>'+b.sec.t+'</span><i>'+b.sec.i+'</i></div>');
    addTable(b);
  });
  /* أرقام الصفحات */
  var n=pages.length;
  pages.forEach(function(p,i){
    var pn=p.querySelector('.pn');if(pn)pn.textContent='صفحة '+(i+1)+' من '+n;
  });
  var cf=cEl.querySelector('.cv-foot');
  if(cf)cf.textContent='المصدر: تقرير حسابات المكتب من تطبيق «يومك» · أُنشئ في '+m.now+' · صفحة 1 من '+n;
  if(opt.autoPrint)setTimeout(function(){window.print()},500);
  return {pages:n};
}
function documentHtml(m,opt){
  opt=opt||{};
  var mm=JSON.parse(JSON.stringify(m));
  var BASE=(typeof location!=='undefined'&&location.href)?new URL('.',location.href).href:'';
  var fname='تقرير-حسابات-المكتب-'+m.month+'.pdf';
  var run='window.addEventListener("load",function(){var M='+JSON.stringify(mm)+';'+
   'function build(){return window.YkReport.renderInto(document.getElementById("stage"),M,{autoPrint:false})}'+
   'function check(){var bad=false;var ps=document.querySelectorAll(".pbody");for(var i=0;i<ps.length;i++){if(ps[i].scrollHeight>ps[i].clientHeight+1)bad=true}return bad}'+
   'function go(){build();setTimeout(function(){if(check())build()},300)}'+
   'var msg=document.getElementById("ykMsg"),dl=document.getElementById("ykDl"),pr=document.getElementById("ykPr");'+
   'if(dl)dl.onclick=function(){if(dl.disabled)return;dl.disabled=true;msg.textContent="جاري تجهيز الملف…";'+
   'window.YkReport.download(msg,{name:'+JSON.stringify(fname)+'}).catch(function(){msg.textContent="مقدرناش نجهّز الملف — جرّب زرار «طباعة»"})'+
   '.then(function(){dl.disabled=false})};'+
   'if(pr)pr.onclick=function(){window.print()};'+
   'if(document.fonts&&document.fonts.load){document.fonts.load("12px Tajawal").then(function(){return document.fonts.ready}).then(go).catch(go)}else{go()}});';
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+
   '<meta name="viewport" content="width=device-width,initial-scale=1">'+
   '<title>'+ESC('تقرير حسابات المكتب · '+m.mlabel)+'</title>'+
   '<link rel="stylesheet" href="'+BASE+'fonts.css"><style>'+CSS+'</style></head><body><div id="stage"></div>'+
   '<div class="ui"><button type="button" id="ykDl">⬇ تنزيل PDF</button><button type="button" id="ykPr" class="ghost">طباعة</button><span id="ykMsg">الملف بيتنزّل على جهازك مباشرة</span></div>'+
   '<script src="'+BASE+'report-v2.js"><\/script>'+
   '<script>'+run+'<\/script></body></html>';
}
function openReport(m){
  var w=window.open('','_blank');
  if(!w){alert('المتصفح منع فتح نافذة التقرير');return null}
  w.document.open();w.document.write(documentHtml(m));w.document.close();
  return w;
}

/* ---------- 5) تنزيل PDF مباشر: canvas → JPEG → PDF (نفس طريقة التصدير القديم) ---------- */
var BASE_URL=(function(){try{var sc=document.currentScript&&document.currentScript.src;return sc?new URL('.',sc).href:''}catch(e){return ''}})();
var FONTS_CSS=null;
function fontsText(){
  if(FONTS_CSS!==null)return Promise.resolve(FONTS_CSS);
  var url=(BASE_URL||'')+'fonts.css';
  return fetch(url).then(function(r){return r.text()}).then(function(t){FONTS_CSS=t||'';return FONTS_CSS}).catch(function(){FONTS_CSS='';return ''});
}
function pageJpeg(el,fcss,scale){
  return new Promise(function(res,rej){
    var W=el.offsetWidth||794,H=el.offsetHeight||1123;
    var ser=new XMLSerializer().serializeToString(el.cloneNode(true));
    var extra='.page{margin:0!important;box-shadow:none!important;break-after:auto!important;page-break-after:auto!important}';
    var inner='<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+W+'px;height:'+H+'px;overflow:hidden;background:#fff">'+
      '<style type="text/css"><![CDATA['+(fcss||'')+CSS+extra+']]></style>'+ser+'</div>';
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+
      '<foreignObject width="100%" height="100%">'+inner+'</foreignObject></svg>';
    var img=new Image();
    img.onload=function(){
      try{
        var cw=Math.round(W*scale),ch=Math.round(H*scale);
        var cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
        var cx=cv.getContext('2d');cx.fillStyle='#ffffff';cx.fillRect(0,0,cw,ch);
        cx.drawImage(img,0,0,cw,ch);
        var data=cv.toDataURL('image/jpeg',0.9);
        cv.width=0;cv.height=0;
        var b=atob(data.split(',')[1]),a=new Uint8Array(b.length);
        for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
        res({jpeg:a,w:cw,h:ch});
      }catch(e){rej(e)}
    };
    img.onerror=function(){rej(new Error('svg-render-failed'))};
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  });
}
function assemble(pages){
  var enc=new TextEncoder(),parts=[],off=[],len=0;
  function put(x){var v=typeof x==='string'?enc.encode(x):x;parts.push(v);len+=v.length}
  var n=pages.length;put('%PDF-1.4\n');
  function obj(i,f){off[i]=len;put(i+' 0 obj\n');f();put('\nendobj\n')}
  obj(1,function(){put('<</Type/Catalog/Pages 2 0 R>>')});
  obj(2,function(){put('<</Type/Pages/Count '+n+'/Kids['+pages.map(function(_,i){return (3+i*3)+' 0 R'}).join(' ')+']>>')});
  pages.forEach(function(p,i){
    var pg=3+i*3,im=pg+1,ct=pg+2,c3='q 595 0 0 842 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</Im0 '+im+' 0 R>>>>/Contents '+ct+' 0 R>>')});
    obj(im,function(){put('<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.jpeg.length+'>>\nstream\n');put(p.jpeg);put('\nendstream')});
    obj(ct,function(){put('<</Length '+c3.length+'>>\nstream\n'+c3+'\nendstream')});
  });
  var xo=len,tn=3+n*3;
  put('xref\n0 '+tn+'\n0000000000 65535 f \n');
  for(var i=1;i<tn;i++)put(String(off[i]).padStart(10,'0')+' 00000 n \n');
  put('trailer\n<</Size '+tn+'/Root 1 0 R>>\nstartxref\n'+xo+'\n%%EOF');
  return new Blob(parts,{type:'application/pdf'});
}
function downloadPdf(msgEl,opt){
  opt=opt||{};
  var pages=[].slice.call(document.querySelectorAll('.page'));
  if(!pages.length)return Promise.reject(new Error('no-pages'));
  var scale=opt.scale||1.5,t0=Date.now();
  return fontsText().then(function(fcss){
    var out=[];
    return pages.reduce(function(chain,el,i){
      return chain.then(function(){
        if(msgEl)msgEl.textContent='جاري تجهيز الملف… ('+(i+1)+' من '+pages.length+')';
        return pageJpeg(el,fcss,scale).then(function(p){out.push(p)});
      });
    },Promise.resolve()).then(function(){
      if(msgEl)msgEl.textContent='جاري حفظ الملف…';
      var blob=assemble(out);
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download=opt.name||'report.pdf';a.rel='noopener';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(function(){URL.revokeObjectURL(a.href)},60000);
      if(msgEl)msgEl.textContent='تم تنزيل الملف · '+out.length+' صفحة · '+Math.round(blob.size/1024)+' ك.ب';
      return {pages:out.length,sum:out.reduce(function(a,p){return a+p.jpeg.length},0),bytes:blob.size,ms:Date.now()-t0};
    });
  });
}
window.YkReport.download=downloadPdf;
window.YkReport._pageJpeg=pageJpeg;
window.YkReport._fonts=fontsText;
window.YkReport._assemble=assemble;

window.YkReport.renderInto=renderInto;
window.YkReport.documentHtml=documentHtml;
window.YkReport.open=openReport;
})();
