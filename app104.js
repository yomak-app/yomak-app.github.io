/* v122: Facebook-style story viewer (full-screen, segmented progress, pause, menu, viewers line, reply) */
(function(){
  const st=document.createElement("style");
  st.textContent="#stv{position:fixed;inset:0;z-index:10000;background:#0b0d0c;display:flex;align-items:center;justify-content:center;direction:rtl}#stv .stx{position:absolute;top:12px;inset-inline-start:12px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:22px;cursor:pointer;z-index:3}#stv .stc2{position:relative;width:min(100vw,calc(100vh*9/16));height:min(100vh,calc(100vw*16/9));max-height:100vh;border-radius:12px;overflow:hidden;color:#fff;display:flex;flex-direction:column}#stv .sth{position:absolute;top:0;inset-inline:0;padding:10px 12px 24px;background:linear-gradient(#000a,transparent);z-index:2}#stv .stbars{display:flex;gap:4px;margin-bottom:10px}#stv .stbars span{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35);overflow:hidden}#stv .stbars i{display:block;height:100%;width:0;background:#fff}#stv .stbars span.d i{width:100%}#stv .stbars span.c i{animation:stfill 7s linear forwards}#stv.pz .stbars span.c i{animation-play-state:paused}@keyframes stfill{to{width:100%}}#stv .stwho{display:flex;align-items:center;gap:8px;font-size:14px}#stv .stwho small{opacity:.8}#stv .stwho .sp{flex:1}#stv .stwho button{border:0;background:none;color:#fff;font-size:20px;cursor:pointer;padding:4px 8px;min-width:36px;min-height:36px}#stv .stm{flex:1;display:flex;align-items:center;justify-content:center}#stv .stm img{width:100%;height:100%;object-fit:contain}#stv .stm p{font-size:26px;text-align:center;margin:0;padding:0 24px;overflow-wrap:anywhere;line-height:1.5}#stv .stt{position:absolute;top:70px;bottom:70px;width:35%;z-index:1}#stv .stft{position:absolute;bottom:0;inset-inline:0;padding:24px 12px 14px;background:linear-gradient(transparent,#000a);z-index:2;display:flex;gap:8px;align-items:center;justify-content:center}#stv .stft input{flex:1;border:1px solid rgba(255,255,255,.5);background:rgba(0,0,0,.35);color:#fff;border-radius:22px;padding:10px 14px;font:inherit}#stv .stft button{border:0;border-radius:20px;background:rgba(255,255,255,.2);color:#fff;padding:10px 14px;font:inherit;cursor:pointer}#stv .stmn{position:absolute;top:62px;left:10px;right:auto;z-index:4;background:#fff;color:#111;border-radius:12px;padding:4px;box-shadow:0 6px 24px rgba(0,0,0,.4)}#stv .stmn button{display:block;width:100%;text-align:start;border:0;background:none;padding:10px 14px;font:inherit;color:inherit;cursor:pointer}";
  document.head.appendChild(st);
  let paused=!1,left=7000,t0=0;
  function close(){clearTimeout(stTm);const o=document.getElementById("stv");if(o)o.remove();stUid=null;document.removeEventListener("keydown",key)}
  function key(e){if(e.key==="Escape")close();else if(e.key==="ArrowLeft")stStep(1);else if(e.key==="ArrowRight")stStep(-1)}
  function setPause(p){
    const o=document.getElementById("stv");if(!o||paused===p)return;paused=p;o.classList.toggle("pz",p);
    if(p){clearTimeout(stTm);left=Math.max(500,left-(Date.now()-t0))}else{t0=Date.now();stTm=setTimeout(()=>stStep(1),left)}
    const b=o.querySelector(".stpp");if(b)b.textContent=p?"▶":"⏸";
  }
  stDraw=function(){
    const l=stGroups()[stUid]||[],s=l[stI];clearTimeout(stTm);const old=document.getElementById("stv");
    if(!s){close();return}
    const u=stMe(),p=cl.pp[stUid]||{id:stUid,name:"مستخدم"},mine=stUid===u,vs=(cl.st.views[s.id]||[]).filter(x=>x!==u).length;
    paused=!1;left=7000;t0=Date.now();if(old)old.remove();
    const bars=l.map((x,i)=>'<span class="'+(i<stI?"d":i===stI?"c":"")+'"><i></i></span>').join("");
    const media=s.media_url&&imgOk(s.media_url)?'<img src="'+esc(s.media_url)+'" alt="">':"";
    const o=document.createElement("div");o.id="stv";
    o.innerHTML='<button class="stx" aria-label="إغلاق" onclick="document.getElementById(\'stv\').dispatchEvent(new Event(\'stclose\'))">×</button>'+
     '<div class="stc2" style="background:'+esc(s.bg||"#155b50")+'"><div class="sth"><div class="stbars">'+bars+'</div><div class="stwho">'+avHtml(p,34)+'<b>'+esc(mine?"ستوريتي":p.name||"")+'</b><small>'+agoAr(s.created_at)+'</small><span class="sp"></span><button class="stpp" aria-label="إيقاف مؤقت">⏸</button><button class="stmb" aria-label="المزيد">⋯</button></div></div>'+
     '<div class="stt" style="right:0" data-d="-1"></div><div class="stt" style="left:0" data-d="1"></div>'+
     '<div class="stm">'+media+(s.body?'<p'+(media?' style="position:absolute;bottom:90px;inset-inline:0;background:#0007;padding:8px 24px"':"")+'>'+esc(s.body)+'</p>':"")+'</div>'+
     '<div class="stft">'+(mine?'<span style="flex:1;text-align:center">'+(vs?'👁 '+an(vs)+' مشاهد':'لا يوجد مشاهدون حتى الآن')+'</span>':'<input id="stRep" placeholder="ردّ على ستوري '+esc((p.name||"").split(" ")[0])+'…" maxlength="300" aria-label="رد"><button class="strp">إرسال</button>')+'</div></div>';
    document.body.appendChild(o);
    o.addEventListener("stclose",close);
    o.querySelectorAll(".stt").forEach(z=>z.addEventListener("click",()=>stStep(+z.dataset.d)));
    o.querySelector(".stpp").onclick=()=>setPause(!paused);
    o.querySelector(".stmb").onclick=ev=>{ev.stopPropagation();const m=o.querySelector(".stmn");if(m){m.remove();return}setPause(!0);
      const d=document.createElement("div");d.className="stmn";d.innerHTML=mine?'<button data-a="sh">مشاركة كمنشور</button><button data-a="hl">إضافة للمميّزة</button><button data-a="del">حذف الستوري</button>':'<button data-a="dm">مراسلة '+esc((p.name||"").split(" ")[0])+'</button>';
      d.onclick=e=>{const a=e.target.dataset.a;if(a==="sh"){close();svcModal();setTimeout(()=>{try{const b=document.getElementById("sBody");if(b){b.value=s.body||"";b.dispatchEvent(new Event("input",{bubbles:!0}))}if(s.media_url&&imgOk(s.media_url)){fd.imgs=[s.media_url];const p=document.getElementById("sPrev");if(p)p.innerHTML=imgsHtml()}}catch(e){}},200)}else if(a==="hl"){close();hlAdd(s)}else if(a==="del"){close();stDel(s.id)}else if(a==="dm"){close();startDm(stUid)}};o.querySelector(".stc2").appendChild(d)};
    const inp=o.querySelector("#stRep");
    if(inp){inp.addEventListener("focus",()=>setPause(!0));inp.addEventListener("blur",()=>setTimeout(()=>{if(!inp.value)setPause(!1)},200));
      const send=()=>{const v=inp.value.trim();if(!v)return;close();Promise.resolve(startDm(s.user_id)).catch(()=>{});let n=0;const iv=setInterval(()=>{const d=document.getElementById("dBody");if(d){d.value=v;d.focus();clearInterval(iv)}else if(++n>20)clearInterval(iv)},150)};
      inp.addEventListener("keydown",e=>{if(e.key==="Enter")send()});o.querySelector(".strp").onclick=send}
    document.removeEventListener("keydown",key);document.addEventListener("keydown",key);
    if(!mine&&!cl.st.seen[s.id]){cl.st.seen[s.id]=1;sb("/rest/v1/story_views",{method:"POST",prefer:"return=minimal",body:{story_id:s.id,user_id:u}}).catch(()=>{})}
    stTm=setTimeout(()=>stStep(1),7000);
  };
})();
