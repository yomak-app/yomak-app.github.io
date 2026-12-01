/* YOMAK v146: Easy Mode (وضع سهل) — big-icon, voice-guided overlay so a user who
   cannot read can request a service in about a minute. Fully additive: nothing here
   runs unless the user turns easy mode on. Toggle is a floating button; the overlay
   sits on top of the normal app and closes back to it. */
(function(){
"use strict";
var K="yomak_easy", ov=null, step="cats", cat=null, prov=null, list=[];
var ICONS={"مطاعم":"🍽️","كافيهات":"☕","صيدليات":"💊","خدمات المنزل":"🔧","بقالة":"🛒","مواصلات":"🚗","أخرى":"⭐"};
function speak(t){try{var s=window.speechSynthesis;if(!s)return;s.cancel();var u=new SpeechSynthesisUtterance(t);u.lang="ar-SA";u.rate=.95;s.speak(u)}catch(e){}}
function css(){var d=document.createElement("style");d.textContent=
"#ezBtn{position:fixed;bottom:86px;left:12px;z-index:900;width:64px;height:64px;border-radius:50%;border:0;background:#1f6feb;color:#fff;font-size:15px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer}"+
"#ezOv{position:fixed;inset:0;z-index:950;background:#0f1420;color:#fff;display:flex;flex-direction:column;direction:rtl;overflow-y:auto}"+
"#ezOv .ezH{display:flex;align-items:center;gap:10px;padding:14px}"+
"#ezOv .ezH h1{font-size:26px;margin:0;flex:1}"+
"#ezOv button{cursor:pointer;font-family:inherit}"+
".ezSpk{width:56px;height:56px;border-radius:50%;border:0;background:#24304a;font-size:26px}"+
".ezX{width:56px;height:56px;border-radius:50%;border:0;background:#5a2430;color:#fff;font-size:24px}"+
".ezGrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:14px}"+
".ezTile{min-height:130px;border:0;border-radius:20px;background:#1b2438;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px}"+
".ezTile .i{font-size:52px;line-height:1}"+
".ezTile .t{font-size:24px;font-weight:700}"+
".ezCard{display:flex;align-items:center;gap:12px;width:calc(100% - 28px);margin:7px 14px;min-height:96px;border:0;border-radius:18px;background:#1b2438;color:#fff;padding:12px;text-align:right}"+
".ezCard .i{font-size:44px}"+
".ezCard .n{font-size:24px;font-weight:700;flex:1}"+
".ezBig{display:block;width:calc(100% - 28px);margin:10px 14px;min-height:90px;border:0;border-radius:20px;font-size:30px;font-weight:800;color:#fff}"+
".ezGo{background:#1a7f37}.ezCall{background:#1f6feb}.ezBack{background:#24304a;font-size:22px;min-height:64px}"+
".ezMsg{font-size:24px;text-align:center;padding:20px}"+
".ezOk{font-size:90px;text-align:center;margin-top:40px}";
document.head.appendChild(d)}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function head(title,say){var h=el("div","ezH");var b=el("button","ezSpk","🔊");b.setAttribute("aria-label","اسمع");b.onclick=function(){speak(say||title)};var x=el("button","ezX","✕");x.setAttribute("aria-label","خروج");x.onclick=off;h.appendChild(b);h.appendChild(el("h1",null,title));h.appendChild(x);return h}
function clearOv(){if(ov)ov.remove();ov=null}
function on(){clearOv();ov=el("div");ov.id="ezOv";document.body.appendChild(ov);step="cats";drawCats();speak("الوضع السهل شغال. اختار اللي تحتاجه من الأزرار الكبيرة")}
function off(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}clearOv();try{localStorage.removeItem(K)}catch(e){}var b=document.getElementById("ezBtn");if(b)b.style.display=""}
function drawCats(){if(!ov)return;ov.innerHTML="";ov.appendChild(head("اختار اللي تحتاجه","اختار نوع الخدمة اللي تحتاجها بالضغط على زر من الأزرار الكبيرة"));var g=el("div","ezGrid");(window.SVC_CATS||Object.keys(ICONS)).forEach(function(c){var t=el("button","ezTile");t.appendChild(el("span","i",ICONS[c]||"⭐"));t.appendChild(el("span","t",c));t.onclick=function(){pickCat(c)};g.appendChild(t)});ov.appendChild(g)}
async function pickCat(c){cat=c;step="provs";speak(c+". لحظة وبنجيبلك المتاح");ov.innerHTML="";ov.appendChild(head(c,"استنى شوية بنجهز القائمة"));
 if(!cs()){ov.appendChild(el("div","ezMsg","لازم تسجل دخولك الأول"));var lb=el("button","ezBig ezGo","🔑 سجل دخول");lb.onclick=function(){off();authModal("login")};ov.appendChild(lb);var bk0=el("button","ezBig ezBack","↩️ رجوع");bk0.onclick=function(){step="cats";drawCats()};ov.appendChild(bk0);speak("لازم تسجل دخولك الأول");return}
 ov.appendChild(el("div","ezMsg","⏳"));
 try{list=await sb("/rest/v1/service_providers?select=id,name,category,city,phone,whatsapp,verified&category=eq."+encodeURIComponent(c)+"&active=is.true&order=verified.desc&limit=30")}catch(e){list=[]}
 drawProvs()}
function drawProvs(){if(!ov)return;ov.innerHTML="";ov.appendChild(head(cat,"اختار مقدم الخدمة بالضغط على اسمه"));
 if(!list.length){ov.appendChild(el("div","ezMsg","مفيش حد متاح دلوقتي هنا"));speak("مفيش حد متاح دلوقتي في "+cat)}
 list.forEach(function(p){var b=el("button","ezCard");b.appendChild(el("span","i",ICONS[p.category]||"👷"));b.appendChild(el("span","n",p.name+(p.verified?" ✅":"")));b.onclick=function(){pickProv(p)};ov.appendChild(b)});
 var bk=el("button","ezBig ezBack","↩️ رجوع");bk.onclick=function(){step="cats";drawCats();speak("اختار اللي تحتاجه")};ov.appendChild(bk)}
function pickProv(p){prov=p;step="confirm";if(!ov)return;ov.innerHTML="";ov.appendChild(head(p.name,"اضغط على الزر الأخضر الكبير عشان تطلب "+p.name));
 ov.appendChild(el("div","ezOk",ICONS[p.category]||"👷"));
 var go=el("button","ezBig ezGo","✅ اطلب "+p.name);go.onclick=sendReq;ov.appendChild(go);
 if(p.phone){var c=el("button","ezBig ezCall","📞 اتصل بيه");c.onclick=function(){speak("بنفتح الاتصال");location.href="tel:"+p.phone};ov.appendChild(c)}
 var bk=el("button","ezBig ezBack","↩️ رجوع");bk.onclick=function(){step="provs";drawProvs()};ov.appendChild(bk);
 speak(p.name+". اضغط الزر الأخضر عشان تطلب، أو الأزرق عشان تتصل بيه")}
async function sendReq(){if(!cs()){speak("لازم تسجل دخول الأول");off();return authModal("login")}
 speak("لحظة واحدة، بنبعت طلبك");
 try{await sb("/rest/v1/service_requests",{method:"POST",prefer:"return=minimal",body:{provider_id:prov.id,category:prov.category,city:prov.city,details:"طلب سريع من الوضع السهل، برجاء التواصل مع العميل",phone:null}});
  ov.innerHTML="";ov.appendChild(head("تم ✅","اتبعت طلبك بنجاح"));ov.appendChild(el("div","ezOk","🎉"));ov.appendChild(el("div","ezMsg","اتبعت طلبك لـ "+prov.name+" وهو هيتواصل معاك"));
  var bk=el("button","ezBig ezGo","🏠 الرئيسية");bk.onclick=function(){off()};ov.appendChild(bk);
  speak("تمام! اتبعت طلبك لـ "+prov.name+" وهو هيتواصل معاك")}
 catch(e){ov.appendChild(el("div","ezMsg","حصلت مشكلة، جرب تاني"));speak("حصلت مشكلة. جرب تاني")}}
function boot(){css();var b=document.createElement("button");b.id="ezBtn";b.type="button";b.innerHTML="🗣️<br>سهل";b.setAttribute("aria-label","الوضع السهل");b.onclick=function(){if(ov){off()}else{try{localStorage.setItem(K,"1")}catch(e){}on()}};document.body.appendChild(b);
 try{if(localStorage.getItem(K)==="1")on()}catch(e){}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
