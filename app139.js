/* v195: تقرير حسابات المكتب بشكل جديد (A4، صفحات، طباعة/حفظ PDF من المتصفح).
   بيستخدم YkReport (report-v2.js) وبيقرا نفس بيانات الحسابات (yk_ledger). قراءة بس: مفيش أي تعديل على البيانات أو الحساب. */
(function(){
if(typeof window.expenses!=="function")return;
var K=window.ykLedgerCalc;
if(!K||!K.ui||!window.YkReport)return;
var OFF={name:"مكتب أرياف النبك للخدمات العامة والعقارات",addr:"الِّنبك أبو قصر · الجوف · المملكة العربية السعودية"};
window.ykOffReport=function(cur){
  var u=K.ui(),L=K.state(),m=(u.T&&u.T.month)||u.today().slice(0,7);
  var all=L.e||[],ents=all.filter(function(e){return e.d.slice(0,7)===m});
  if(!ents.length)return msg("مفيش عمليات في الشهر ده");
  var curs=(L.cur||[]).slice();
  ents.forEach(function(e){if(curs.indexOf(e.c)<0)curs.push(e.c)});
  var withData=curs.filter(function(c){return ents.some(function(e){return e.c===c})});
  var pick=cur||(withData.indexOf("SAR")>=0?"SAR":withData[0]);
  var model=window.YkReport.build({
    entries:all,debts:L.debts||[],open:L.open||{},month:m,cur:pick,
    office:(L.office&&L.office.name)?L.office:OFF,
    now:u.today(),costOf:K.costOf
  });
  window.YkReport.open(model);
  if(withData.length>1)msg("فيه "+withData.length+" عملات في الشهر ده — التقرير طلع بـ"+pick);
  return model;
};
var prev=window.ykOff95&&window.ykOff95.sum;
if(prev)window.ykOff95.sum=function(){return '<button class="secondary" style="width:100%;margin-bottom:8px" onclick="ykOffReport()">📄 تقرير PDF (الشكل الجديد)</button>'+prev()};
})();
