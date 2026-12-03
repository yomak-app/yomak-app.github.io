/* v155: automatic bank deduction (خصم) for NEW transfer entries only.
   Source: Al Rajhi official fee schedule (effective 20/2/2026), alrajhibank.com.sa/en/Personal/Accounts/Products-And-Services-Fees
   domestic transfer <=2,500: 0.5 ; 2,500-20,000: 1 ; max fee before 15% VAT. Above 20,000 depends on branch/online and timing: left for manual entry.
   Never touches saved entries: only fills the empty deduction box of the open form. */
(function(){
if(window.__v155)return;window.__v155=1;
const FEES={"الراجحي":{SAR:function(a){if(a<=2500)return 0.5*1.15;if(a<=20000)return 1*1.15;return null}}};
const SRC="من جدول رسوم الراجحي الرسمي (سارٍ من 20/2/2026، شامل ضريبة 15%)";
function note(txt){let n=document.getElementById("lAutoFee");const p=document.getElementById("lP");if(!p)return;
  if(!n){n=document.createElement("div");n.id="lAutoFee";n.className="muted";n.style.cssText="font-size:12px;margin:-4px 0 8px";p.insertAdjacentElement("afterend",n)}
  n.textContent=txt||""}
function auto(){
  const p=document.getElementById("lP");if(!p)return;
  const A=document.getElementById("lA"),B=document.getElementById("lB"),C=document.getElementById("lC");
  if(!A||!B||!C)return;
  if(p.value&&!p.dataset.auto){note("");return} /* user typed it: never override */
  const a=parseFloat(String(A.value).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const f=FEES[B.value]&&FEES[B.value][C.value];
  if(!f||!(a>0)){if(p.dataset.auto){p.value="";delete p.dataset.auto}note("");return}
  const v=f(a);
  if(v==null){if(p.dataset.auto){p.value="";delete p.dataset.auto}note("المبلغ فوق 20,000: الرسم بيختلف حسب الفرع/الأونلاين ووقت التنفيذ، اكتبه بنفسك.");return}
  p.value=String(Math.round(v*1000)/1000);p.dataset.auto=1;
  note("خصم تلقائي "+SRC+". تقدر تعدله.");
}
document.addEventListener("input",function(e){const t=e.target;if(!t)return;
  if(t.id==="lP"){delete t.dataset.auto;note("");return}
  if(t.id==="lA")setTimeout(auto,0)},true);
document.addEventListener("change",function(e){const t=e.target;if(t&&(t.id==="lB"||t.id==="lC")){auto();if(typeof window.ykLPrev==="function")window.ykLPrev()}},true);
if(typeof window.ykLPrev==="function"){const o=window.ykLPrev;window.ykLPrev=function(){auto();return o.apply(this,arguments)}}
})();
