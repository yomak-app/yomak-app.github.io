/* YOMAK v150: Messenger-parity chat wave 1, Yomak identity:
   1) 📎 file sharing (any type, up to 25MB) with a name/size/download card
   2) 🎥 video notes (record up to 60s, playable in chat)
   3) 😀 reactions with ANY emoji (picker added to the message sheet, existing row kept)
   4) 🖼️ media gallery per conversation (photos/videos/files in one grid)
   Reuses the existing dmUpload/dmInsert pipeline so DM + group routing, RLS and
   storage policies are unchanged. Older app versions show the plain body text. */
(function(){
"use strict";
const MAXF=25*1024*1024;
/* ---------- rendering hooks (wrap global dmBody once) ---------- */
function fmtSize(n){n=+n||0;return n>1048576?(n/1048576).toFixed(1)+" ميجا":n>1024?Math.round(n/1024)+" ك.ب":n+" ب"}
if(typeof window.dmBody==="function"&&!window.dmBody.__v150){
  const od=window.dmBody;
  const nf=function(t){
    if(t&&t.kind==="file"&&t.media_url){
      return '<a class="yfile" href="'+esc(t.media_url)+'" target="_blank" rel="noopener noreferrer" download>'+
        '<span class="yfic">📄</span><span class="yfnm">'+esc(t.body||"ملف")+'</span>'+
        (t.media_secs?'<small class="yfsz">'+fmtSize(t.media_secs)+'</small>':"")+'</a>';
    }
    if(t&&t.kind==="video"&&t.media_url&&/^https?:/.test(t.media_url)){
      return '<video class="yvid" controls playsinline preload="metadata" src="'+esc(t.media_url)+'"></video>';
    }
    return od.apply(this,arguments);
  };
  nf.__v150=1;window.dmBody=nf;
}
const st=document.createElement("style");st.textContent=
".yfile{display:flex;align-items:center;gap:8px;background:#00000014;border-radius:12px;padding:10px;text-decoration:none;color:inherit;min-width:170px}"+
".yfic{font-size:26px}.yfnm{font-weight:700;word-break:break-all;flex:1}.yfsz{opacity:.65;white-space:nowrap}"+
".yvid{max-width:230px;max-height:300px;border-radius:12px;background:#000;display:block}"+
".ygal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}"+
".ygal img,.ygal video{width:100%;height:96px;object-fit:cover;border-radius:10px;background:#000;cursor:pointer}"+
".ygal .ygf{display:flex;flex-direction:column;align-items:center;justify-content:center;height:96px;background:#00000010;border-radius:10px;text-decoration:none;color:inherit;font-size:12px;text-align:center;padding:4px}"+
".yem{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;margin-top:8px;max-height:200px;overflow-y:auto}"+
".yem button{font-size:22px;border:0;background:none;cursor:pointer;padding:6px;border-radius:8px}"+
".yem button:active{background:#00000018}";
document.head.appendChild(st);
/* ---------- 1) file sharing + 2) video notes: composer buttons ---------- */
async function sendFile(inp){
  const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
  if(f.size>MAXF)return msg("الملف أكبر من 25 ميجا");
  if(/^image\//.test(f.type)&&typeof dmPickImg==="function"){const i={files:[f],value:""};return dmPickImg(i)}
  try{
    msg("جاري رفع الملف…");
    const ext=((f.name||"").split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,8)||"bin";
    const url=await dmUpload(f,ext,f.type||"application/octet-stream");
    await dmInsert({body:(f.name||"ملف").slice(0,120),kind:"file",media_url:url,media_secs:f.size});
  }catch(e){msg("تعذّر رفع الملف")}
}
let vRec=null;
function vRecUi(on,secs){
  let b=document.getElementById("dmRecBar");
  if(!b){return}
  if(!on){b.className="dmrec hide";b.innerHTML="";return}
  b.className="dmrec";b.innerHTML='<span>🎥 بتسجل فيديو… '+(secs||0)+' ث (الحد 60)</span><button type="button" class="pact" onclick="window.yVStop(1)">✅ إرسال</button><button type="button" class="pact" onclick="window.yVStop(0)">✖ إلغاء</button>';
}
async function vNoteStart(){
  if(typeof cs==="function"&&!cs())return authModal("login");
  if(vRec)return;
  if(!navigator.mediaDevices||!window.MediaRecorder)return msg("جهازك لا يدعم تسجيل الفيديو");
  try{
    const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640}},audio:true});
    const mt=["video/webm;codecs=vp8,opus","video/webm","video/mp4"].find(t=>MediaRecorder.isTypeSupported(t))||"";
    const rec=new MediaRecorder(st,mt?{mimeType:mt}:undefined),chunks=[];
    rec.ondataavailable=e=>e.data&&e.data.size&&chunks.push(e.data);
    vRec={rec,st,chunks,t0:Date.now(),mt:rec.mimeType||mt||"video/webm"};
    rec.onstop=async()=>{
      st.getTracks().forEach(t=>t.stop());const r=vRec;vRec=null;vRecUi(false);
      if(!r||!r.send)return;
      const secs=Math.round((Date.now()-r.t0)/1000);if(secs<1)return msg("الفيديو قصير أوي");
      try{
        msg("جاري رفع الفيديو…");
        const ext=/mp4/.test(r.mt)?"mp4":"webm";
        const url=await dmUpload(new Blob(r.chunks,{type:r.mt}),ext,r.mt);
        await dmInsert({body:"🎥 فيديو ("+secs+" ث)",kind:"video",media_url:url,media_secs:secs});
      }catch(e){msg("تعذّر رفع الفيديو")}
    };
    rec.start(500);
    let s=0;vRecUi(true,0);
    vRec.iv=setInterval(()=>{s++;vRecUi(true,s);if(s>=60)window.yVStop(1)},1000);
  }catch(e){msg(e&&e.name==="NotAllowedError"?"اسمح بالكاميرا والمايك من إعدادات المتصفح":"تعذّر بدء تسجيل الفيديو")}
}
window.yVStop=function(send){const r=vRec;if(!r)return;r.send=!!send;clearInterval(r.iv);try{r.rec.stop()}catch(e){vRec=null;vRecUi(false)}};
function injectWave1(){document.querySelectorAll(".dmcomp:not([data-w1])").forEach(c=>{c.dataset.w1=1;
  const i=c.querySelector("#dBody");
  const mk=(label,aria,fn)=>{const b=document.createElement("button");b.type="button";b.className="pact";b.setAttribute("aria-label",aria);b.textContent=label;b.onclick=fn;return b};
  const fb=document.createElement("label");fb.className="pact";fb.setAttribute("aria-label","إرسال ملف");fb.textContent="📎";
  const fi=document.createElement("input");fi.type="file";fi.hidden=true;fi.onchange=()=>sendFile(fi);fb.appendChild(fi);
  const vb=mk("🎥","رسالة فيديو",vNoteStart);
  if(i){c.insertBefore(vb,i);c.insertBefore(fb,i)}else{c.appendChild(fb);c.appendChild(vb)}
})}
new MutationObserver(injectWave1).observe(document.documentElement,{childList:true,subtree:true});
/* ---------- 3) any-emoji reactions ---------- */
const EMO="😀 😁 😂 🤣 😊 😍 😘 🤔 😎 🥳 😅 😭 😡 👍 👎 ❤️ 💔 🙏 👏 🔥 ✨ 🎉 💯 😮 😴 🤝 💪 🌹 🍰 ☕ ✅ ❌ ⭐ 🌙 ☀️ 🎁 🤲 🕌 🐎".split(" ");
function addRxPlus(){
  document.querySelectorAll(".mcrx:not([data-plus])").forEach(row=>{
    row.dataset.plus=1;
    const b=document.createElement("button");b.type="button";b.textContent="➕";b.title="إيموجي تاني";
    b.onclick=()=>{
      const mid=(row.parentElement&&row.parentElement.querySelector("[onclick*='mcReply'],[onclick*='dmReact']")||{}).getAttribute&&null;
      const wrap=row.closest(".mcmenu")||row.parentElement;
      let panel=wrap.querySelector(".yem");if(panel){panel.remove();return}
      panel=document.createElement("div");panel.className="yem";
      panel.innerHTML=EMO.map(e=>'<button type="button">'+e+'</button>').join("");
      panel.onclick=ev=>{
        const em=ev.target.textContent;if(!em||em.length>4)return;
        const btn=[...wrap.querySelectorAll("button[onclick*='React(']")].find(x=>/(dmReact|gmReact)\('/.test(x.getAttribute("onclick")||""));
        const oc=btn&&btn.getAttribute("onclick");const m=oc&&oc.match(/(dmReact|gmReact)\('([^']+)'/);
        if(!m)return;panel.remove();closeModal();
        try{window[m[1]](m[2],em)}catch(e){}
      };
      wrap.insertBefore(panel,wrap.children[1]||null);
    };
    row.appendChild(b);
  });
}
new MutationObserver(addRxPlus).observe(document.documentElement,{childList:true,subtree:true});
/* ---------- 4) media gallery ---------- */
function galBtn(){document.querySelectorAll("#mcTop .mcbar:not([data-gal])").forEach(bar=>{bar.dataset.gal=1;
  const b=document.createElement("button");b.type="button";b.className="pact";b.setAttribute("aria-label","صور وملفات المحادثة");b.textContent="🖼️";b.onclick=yGallery;bar.appendChild(b)})}
new MutationObserver(galBtn).observe(document.documentElement,{childList:true,subtree:true});
window.yGallery=async function(){
  const dm=typeof curPage==="function"&&curPage()==="dm",g=!dm&&typeof curPage==="function"&&curPage()==="group";
  const ref=dm?(typeof curDm==="function"&&curDm()):(g?(typeof curGroup==="function"&&curGroup()):null);
  if(!ref)return;
  openModal('<button class="close" aria-label="إغلاق" onclick="closeModal()">×</button><h3>🖼️ الصور والفيديوهات والملفات</h3><div id="ygalB"><p class="muted">جاري التحميل…</p></div>');
  try{
    const sel="id,body,kind,media_url,media_secs,created_at";
    const q=dm?"/rest/v1/dm_messages?chat_id=eq."+encodeURIComponent(ref.id)+"&kind=in.(image,video,file)&select="+sel+"&order=id.desc&limit=60"
              :"/rest/v1/messages?group_id=eq."+encodeURIComponent(ref.id)+"&kind=in.(image,video,file)&select="+sel+"&order=id.desc&limit=60";
    const r=await sb(q)||[],box=document.getElementById("ygalB");if(!box)return;
    if(!r.length){box.innerHTML='<p class="muted">مفيش وسائط في المحادثة دي لسه.</p>';return}
    box.innerHTML='<div class="ygal">'+r.map(m=>{
      if(m.kind==="image")return '<img loading="lazy" src="'+esc(m.media_url)+'" alt="" onclick="dmZoom(this.src)">';
      if(m.kind==="video")return '<video preload="metadata" src="'+esc(m.media_url)+'" onclick="this.setAttribute(\'controls\',\'\');this.play()"></video>';
      return '<a class="ygf" href="'+esc(m.media_url)+'" target="_blank" rel="noopener noreferrer" download><span style="font-size:24px">📄</span>'+esc((m.body||"ملف").slice(0,24))+(m.media_secs?'<small>'+fmtSize(m.media_secs)+'</small>':"")+'</a>';
    }).join("")+'</div>';
  }catch(e){const b=document.getElementById("ygalB");if(b)b.textContent=sbErr(e).slice(0,80)}
};
})();
