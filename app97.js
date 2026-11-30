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
document.head.appendChild(st);
function has(){const g=id=>document.getElementById(id);const t=((g("sBody")||{}).value||"").trim(),ti=((g("sTitle")||{}).value||"").trim();const im=(window.fd&&fd.imgs&&fd.imgs.length)||0;const v=!!((g("pvFile")||{}).files||[])[0];const m=((g("sMenu")||{}).value||"").trim();const p=((g("plQ")||{}).value||"").trim();return !!(t||ti||im||v||m||p)}
window.svcModal=function(){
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
    bar.innerHTML='<span>إضافة إلى منشورك</span><div><button type="button" id="ycPh" aria-label="صورة">🖼</button><button type="button" id="ycVd" aria-label="فيديو">🎬</button><button type="button" id="ycPl" aria-label="استطلاع">📊</button><button type="button" id="ycMn" aria-label="قائمة">📋</button></div>';
    top.after(bar);bar.after(more);
    [poll,menu,vwrap].forEach(x=>{if(x&&x!==top)more.parentNode.insertBefore(x,more)});
    if(vwrap)vwrap.style.margin="4px 16px";if(poll){poll.style.margin="4px 16px";poll.style.display="none"}if(menu){menu.style.margin="4px 16px";menu.style.display="none"}
    document.getElementById("ycPh").onclick=()=>{const i=document.getElementById("sImg");i&&i.click()};
    document.getElementById("ycVd").onclick=()=>{const i=document.getElementById("pvFile");i&&i.click()};
    document.getElementById("ycPl").onclick=()=>{if(poll){poll.style.display="";poll.open=true;const q=document.getElementById("plQ");q&&q.focus()}};
    document.getElementById("ycMn").onclick=()=>{if(menu){menu.style.display="";menu.open=true;const q=document.getElementById("sMenu");q&&q.focus()}};
    const btn=sh.querySelector(".primary");
    const upd=()=>{btn.disabled=!has()};
    sh.addEventListener("input",upd);sh.addEventListener("change",upd);setInterval(()=>{if(document.getElementById("sBody"))upd()},400);upd();
    setTimeout(()=>body.focus(),50);
  }catch(e){window.__compErr=String(e)}
  return r};
})();
