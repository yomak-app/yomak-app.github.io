/* v113: Facebook-style post composer ("إنشاء منشور") for new posts. Wraps svcModal, keeps every existing field and handler. */
(function(){
const osm=window.svcModal;if(typeof osm!=="function")return;
const st=document.createElement("style");st.textContent=`
#sheet.ycomp{padding:0 0 12px}
#sheet.ycomp>h3{text-align:center;margin:0;padding:16px 48px 12px;font-size:20px;border-bottom:1px solid #dadde1}
#sheet.ycomp>.close{top:10px}
.ycp{padding:12px 16px 4px}
.ycp .who{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.ycp .who b{display:block;font-size:15px}
.ycp .chip{display:inline-block;background:#e4e6eb;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600;margin-top:2px}
#sheet.ycomp #sBody{border:0;box-shadow:none;background:transparent;font-size:22px;min-height:120px;padding:4px 0;resize:none;width:100%}
#sheet.ycomp #sBody:focus{outline:none}
.ycadd{display:flex;align-items:center;justify-content:space-between;margin:8px 16px;border:1px solid #ced0d4;border-radius:8px;padding:6px 12px}
.ycadd>span{font-weight:600;font-size:15px}
.ycadd div{display:flex;gap:4px}
.ycadd button{width:36px;height:36px;border-radius:50%;border:0;background:transparent;font-size:20px;cursor:pointer}
.ycadd button:hover{background:#f0f2f5}
#sheet.ycomp .ycmore{margin:4px 16px}
#sheet.ycomp .ycmore>summary{cursor:pointer;color:#65676b;font-weight:600;padding:8px 0}
#sheet.ycomp>.primary{margin:8px 16px 0;width:calc(100% - 32px);border-radius:6px}
#sheet.ycomp>.primary[disabled]{background:#e4e6eb!important;color:#bcc0c4!important;cursor:not-allowed;box-shadow:none!important}
.ycp .chip{line-height:1.6}
#sheet.ycomp #sPrev{padding:0 16px}`;
st.textContent+=`
.ybg{border-radius:12px;min-height:150px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:24px;font-weight:700;padding:24px 16px;color:#fff;overflow-wrap:anywhere}
.ybg-g1,#sheet.ycomp #sBody.ybg-g1{background:linear-gradient(135deg,#0b6e5f,#2fa58f)}.ybg-g2,#sheet.ycomp #sBody.ybg-g2{background:linear-gradient(135deg,#1d4ed8,#60a5fa)}.ybg-g3,#sheet.ycomp #sBody.ybg-g3{background:linear-gradient(135deg,#7c2d6e,#c75bb5)}.ybg-g4,#sheet.ycomp #sBody.ybg-g4{background:linear-gradient(135deg,#b45309,#f0a23a)}.ybg-g5,#sheet.ycomp #sBody.ybg-g5{background:linear-gradient(135deg,#9f1d2e,#e0566a)}.ybg-g6,#sheet.ycomp #sBody.ybg-g6{background:linear-gradient(135deg,#1f2937,#4b5563)}.ybg-g7,#sheet.ycomp #sBody.ybg-g7{background:linear-gradient(135deg,#3b5b0a,#8fbf3a)}.ybg-g8,#sheet.ycomp #sBody.ybg-g8{background:linear-gradient(135deg,#312e81,#7c6fe0)}
 #sheet.ycomp #sBody.ybg{color:#fff;text-align:center;font-size:26px;font-weight:700;padding:50px 16px;min-height:170px;border-radius:12px;display:block}
#sheet.ycomp #sBody.ybg::placeholder{color:rgba(255,255,255,.8)}
.ycpal{display:flex;gap:8px;margin:6px 16px;flex-wrap:wrap;align-items:center}
.ycpal button{width:30px;height:30px;border-radius:8px;border:2px solid #fff;box-shadow:0 0 0 1px #ced0d4;cursor:pointer;padding:0}
.ycpal button.on{box-shadow:0 0 0 2px #1877f2}
.ycfeel{margin:4px 16px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.ycfeel button{border:1px solid #ced0d4;background:#fff;border-radius:8px;padding:8px 4px;font-size:14px;cursor:pointer}
.ycfeel button.on{background:#e7f3ff;border-color:#1877f2}
.yfeel{font-weight:400;color:#65676b;font-size:13px}`;
document.head.appendChild(st);
const KEYS=["g1","g2","g3","g4","g5","g6","g7","g8"];
const FEEL=[["😊","سعيد"],["🙏","ممتن"],["🤩","متحمس"],["🍀","محظوظ"],["😢","حزين"],["😠","غاضب"],["😴","متعب"],["💪","فخور"],["😌","مرتاح"],["🥳","مبسوط"],["😍","واقع في الحب"],["😮","مصدوم"]];
window.__ybg=null;window.__yfeel=null;
function has(){const g=id=>document.getElementById(id);const t=((g("sBody")||{}).value||"").trim(),ti=((g("sTitle")||{}).value||"").trim();const im=(window.fd&&fd.imgs&&fd.imgs.length)||0;const v=!!((g("pvFile")||{}).files||[])[0];const m=((g("sMenu")||{}).value||"").trim();const p=((g("plQ")||{}).value||"").trim();return !!(t||ti||im||v||m||p)}
window.svcModal=function(){window.__ybg=null;window.__yfeel=null;
  const r=osm.apply(this,arguments);
  if(arguments[0])return r;
  try{
    const sh=document.getElementById("sheet"),body=document.getElementById("sBody");if(!sh||!body||sh.querySelector(".ycp"))return r;
    sh.classList.add("ycomp");
    const h3=sh.querySelector("h3");if(h3)h3.textContent="إنشاء منشور";
    const nm=(window.cl&&cl.pp&&window.cs&&cs()&&(cl.pp[cs().uid]||{}).name)||(JSON.parse(localStorage.getItem("yomak")||"{}").name)||"أنا";
    const uid=(window.cs&&cs()||{}).uid||"";
    const top=document.createElement("div");top.className="ycp";
    top.innerHTML='<div class="who"><span>'+(window.avHtml?avHtml(Object.assign({},(window.cl&&cl.pp&&cl.pp[uid])||{name:nm},{id:uid}),40):"")+'</span><div><b>'+(window.esc?esc(nm):nm)+'</b><span class="chip">العامة</span></div></div>';
    body.placeholder="بم تفكر يا "+nm+"؟";
    top.appendChild(body);
    /* the rest of the old fields go into a collapsible block */
    const more=document.createElement("details");more.className="ycmore";more.innerHTML="<summary>تفاصيل إضافية (القسم، النوع، العنوان، الهاتف، السعر)</summary>";
    const keep=new Set([h3,sh.querySelector(".close"),sh.querySelector(".primary"),document.getElementById("sPrev")]);
    const kids=[...sh.children].filter(c=>!keep.has(c)&&c!==top);
    const sprev=document.getElementById("sPrev");
    kids.forEach(c=>{if(c.contains(body))return;if(c.tagName==="DETAILS"&&(c.querySelector("#plQ")||c.querySelector("#sMenu")))return;more.appendChild(c)});
    h3.after(top);if(sprev)top.appendChild(sprev);
    const poll=sh.querySelector("#plQ")&&sh.querySelector("#plQ").closest("details"),menu=sh.querySelector("#sMenu")&&sh.querySelector("#sMenu").closest("details");
    const vid=document.getElementById("pvFile");
    const vwrap=vid&&vid.parentNode;
    const bar=document.createElement("div");bar.className="ycadd";
    bar.innerHTML='<span>إضافة إلى منشورك</span><div><button type="button" id="ycPh" aria-label="صورة">🖼</button><button type="button" id="ycVd" aria-label="فيديو">🎬</button><button type="button" id="ycPl" aria-label="استطلاع">📊</button><button type="button" id="ycMn" aria-label="قائمة">📋</button><button type="button" id="ycFl" aria-label="الإحساس">😊</button></div>';
    top.after(bar);bar.after(more);
    [poll,menu,vwrap].forEach(x=>{if(x&&x!==top)more.parentNode.insertBefore(x,more)});
    if(vwrap)vwrap.style.margin="4px 16px";if(poll){poll.style.margin="4px 16px";poll.style.display="none"}if(menu){menu.style.margin="4px 16px";menu.style.display="none"}
    document.getElementById("ycPh").onclick=()=>{const i=document.getElementById("sImg");i&&i.click()};
    document.getElementById("ycVd").onclick=()=>{const i=document.getElementById("pvFile");i&&i.click()};
    document.getElementById("ycPl").onclick=()=>{if(poll){poll.style.display="";poll.open=true;const q=document.getElementById("plQ");q&&q.focus()}};
    document.getElementById("ycMn").onclick=()=>{if(menu){menu.style.display="";menu.open=true;const q=document.getElementById("sMenu");q&&q.focus()}};
    window.__ybg=null;window.__yfeel=null;
    const pal=document.createElement("div");pal.className="ycpal";pal.style.display="none";
    pal.innerHTML='<span style="font-size:13px;color:#65676b">خلفية</span>'+KEYS.map(k=>'<button type="button" data-k="'+k+'" class="ybg-'+k+'" aria-label="خلفية"></button>').join("");
    top.insertBefore(pal,top.querySelector("#sPrev"));
    const fl=document.createElement("div");fl.className="ycfeel";fl.style.display="none";
    fl.innerHTML=FEEL.map(f=>'<button type="button" data-f="'+f[0]+" "+f[1]+'">'+f[0]+" "+f[1]+'</button>').join("");
    bar.after(fl);
    const chip=top.querySelector(".chip");
    const showPal=()=>{const g=id=>document.getElementById(id),t=(body.value||"");const plain=t.length>0&&t.length<=130&&!(window.fd&&fd.imgs&&fd.imgs.length)&&!((g("pvFile")||{}).files||[])[0]&&!((g("plQ")||{}).value||"").trim()&&!((g("sMenu")||{}).value||"").trim();pal.style.display=plain?"flex":"none";if(!plain&&window.__ybg){window.__ybg=null;body.className=body.className.replace(/ybg\S*/g,"");pal.querySelectorAll("button").forEach(b=>b.classList.remove("on"))}};
    pal.onclick=e=>{const b=e.target.closest("button[data-k]");if(!b)return;const k=b.dataset.k;if(window.__ybg===k){window.__ybg=null;b.classList.remove("on");body.classList.remove("ybg","ybg-"+k);return}window.__ybg=k;pal.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));body.className=body.className.replace(/\s*ybg\S*/g,"")+" ybg ybg-"+k};
    document.getElementById("ycFl").onclick=()=>{fl.style.display=fl.style.display==="none"?"grid":"none"};
    fl.onclick=e=>{const b=e.target.closest("button[data-f]");if(!b)return;const on=window.__yfeel===b.dataset.f;window.__yfeel=on?null:b.dataset.f;fl.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b&&!on));if(chip)chip.textContent=window.__yfeel?"يشعر "+window.__yfeel+" · العامة":"العامة";fl.style.display="none"};
    sh.addEventListener("input",showPal);
    const btn=sh.querySelector(".primary");
    const upd=()=>{btn.disabled=!has()};
    sh.addEventListener("input",upd);sh.addEventListener("change",upd);setInterval(()=>{if(document.getElementById("sBody"))upd()},400);upd();
    setTimeout(()=>body.focus(),50);
  }catch(e){window.__compErr=String(e)}
  return r};

const osb=window.sb;
window.sb=function(u,o){
  if(o&&o.method==="POST"&&/\/rest\/v1\/service_posts/.test(u)&&o.body&&typeof o.body==="object"){
    if(window.__ybg&&KEYS.includes(window.__ybg)&&!(o.body.images&&o.body.images.length)&&!o.body.image&&String(o.body.body||"").length<=130)o.body.bg=window.__ybg;
    if(window.__yfeel&&String(window.__yfeel).length<=40)o.body.feeling=window.__yfeel}
  return osb.apply(this,arguments)};
const osc=window.svcCard;
window.svcCard=function(e){
  let h=osc.apply(this,arguments);
  if(!e)return h;
  try{
    if(e.bg&&KEYS.includes(e.bg)&&e.body)h=h.replace('<p class="fb">','<p class="fb ybg ybg-'+e.bg+'">');
    if(e.feeling){const f=String(e.feeling).slice(0,40).replace(/[<>&"']/g,"");const k=h.indexOf('class="fhn"');if(k>0){const j=h.indexOf("</b>",k);if(j>0)h=h.slice(0,j+4)+' <span class="yfeel">يشعر '+f+'</span>'+h.slice(j+4)}}
  }catch(x){}
  return h};
})();
