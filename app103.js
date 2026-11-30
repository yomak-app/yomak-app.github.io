/* v120: developer-only aggregate stats card (admin overview) + anonymous usage counters */
(function(){
  const standalone=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===!0}catch(e){return!1}};
  const day=new Date().toISOString().slice(0,10);
  function track(kind,mode,once){
    try{const k="yk_trk_"+kind;if(once){if(localStorage.getItem(k)===day)return;localStorage.setItem(k,day)}
      sb("/rest/v1/rpc/track_event",{method:"POST",body:{p_kind:kind,p_mode:mode}}).catch(()=>{})}catch(e){}
  }
  window.addEventListener("appinstalled",()=>track("installed","pwa",!1));
  setTimeout(()=>track("open",standalone()?"standalone":"browser",!0),4000);
  let busy=!1;
  const N=v=>{try{return an(v||0)}catch(e){return String(v||0)}};
  async function card(){
    const b=document.getElementById("dshBody");if(!b||busy||b.querySelector("#devcard")||!b.querySelector(".dshg"))return;
    busy=!0;
    try{
      const s=await sb("/rest/v1/rpc/dev_stats",{method:"POST",body:{}});if(!document.getElementById("dshBody")||document.getElementById("devcard"))return;
      const g=(k,l)=>'<div><b>'+N(s[k])+'</b><small>'+l+'</small></div>',inact=Math.max(0,(s.users||0)-(s.active_7d||0));
      const h='<div id="devcard" style="margin-top:14px;border:1px solid var(--line,#ddd);border-radius:16px;padding:12px"><h4 style="margin:0 0 8px">إحصائيات المطوّر (أرقام مجمّعة فقط)</h4>'+
       '<div class="dshg">'+g("users","سجّلوا (إجمالي)")+g("signups_7d","تسجيل آخر ٧ أيام")+g("signups_30d","تسجيل آخر ٣٠ يوم")+g("active_1d","نشِط اليوم")+g("active_7d","نشِط آخر ٧ أيام")+g("active_30d","نشِط آخر ٣٠ يوم")+'<div><b>'+N(inact)+'</b><small>غير نشِط (٧ أيام+)</small></div>'+g("opens_7d","مرات فتح آخر ٧ أيام")+g("opens_7d_standalone","منها من التطبيق المثبّت")+g("installed_total","تثبيتات مسجّلة")+g("installed_7d","تثبيت آخر ٧ أيام")+'</div>'+
       '<p class="muted" style="font-size:12px;line-height:1.6;margin:8px 0 0">حدود القياس: التطبيق ويب (PWA)، فالمتصفح مش بيقول عدد التحميلات بالظبط. "تثبيتات مسجّلة" = المرات اللي المستخدم ضغط فيها تثبيت داخل المتصفح وتم تسجيلها'+(s.tracking_since?' من '+esc(String(s.tracking_since)):'')+' بس، وبتشمل بس الأجهزة اللي فتحت النسخة دي. التثبيت من قائمة المتصفح أو أي تحميل من متجر خارجي ما بيتقاسش. "نشِط" = دخل التطبيق وهو مسجّل في الفترة. كله أعداد بدون أي هوية أو بيانات شخصية.</p></div>';
      b.insertAdjacentHTML("beforeend",h);
    }catch(e){}finally{busy=!1}
  }
  new MutationObserver(()=>{setTimeout(card,50)}).observe(document.body,{childList:!0,subtree:!0});
})();
