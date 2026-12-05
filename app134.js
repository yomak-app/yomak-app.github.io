/* v174: expense sync never re-posts an expense the server already has.
   Before each sync, a local expense without a server link adopts one unclaimed server row with the same title/category/amount/currency/date (count-aware, so two real identical expenses stay two). Fixes the duplicate-copy loop. */
(function(){
  if(typeof xSync!=="function"||typeof ldMap!=="function"||window.__xAdopt)return;
  window.__xAdopt=1;
  const orig=xSync;
  async function adopt(){
    const rem=await sb("/rest/v1/user_expenses?select=*&order=created_at.asc&limit=5000");
    if(!Array.isArray(rem)||!rem.length)return;
    const m=ldMap(),claimed=new Set(Object.values(m).map(x=>x.u));
    const pool={};
    rem.forEach(r=>{if(claimed.has(r.id))return;(pool[rsig(r)]=pool[rsig(r)]||[]).push(r)});
    let n=0;
    for(const e of d.expenses){
      const k=String(e.id);if(m[k])continue;
      let row;try{row=toRow(e)}catch(x){continue}
      const l=pool[rsig(row)];
      if(l&&l.length){const r=l.shift();m[k]={u:r.id,s:sig(e)};n++}
    }
    if(n)svMap(m);
  }
  window.xSync=xSync=async function(){
    if(xBusy||!cs()||!navigator.onLine)return;
    xBusy=true;
    try{await adopt()}catch(e){}
    xBusy=false;
    return orig.apply(this,arguments);
  };
})();
/* Opt-in cleanup of identical expense copies on this device. Preview first, local copy kept, user confirms. Nothing runs on its own. */
window.ykDedupeExp=function(){
  try{
    const key=e=>[e.title,e.cat,Number(e.amount),e.currency,e.date].join("|");
    const g=new Map();d.expenses.forEach(e=>{const k=key(e);{if(!g.has(k))g.set(k,[]);g.get(k).push(e)}});
    let extra=0,groups=0;g.forEach(a=>{if(a.length>1){extra+=a.length-1;groups++}});
    if(!extra)return msg("مفيش مصروفات متطابقة");
    if(!confirm("في "+extra+" نسخة زيادة من "+groups+" مصروف متطابق تماماً (نفس العنوان والمبلغ والتاريخ).\nهتتساب نسخة واحدة من كل مصروف، ونسخة احتياطية بتتحفظ على جهازك.\nنكمل؟"))return;
    try{localStorage.setItem("yomak_exp_before_dedupe",JSON.stringify({t:Date.now(),exp:d.expenses}))}catch(e){return msg("تعذر حفظ نسخة احتياطية، ما اتغيرش حاجة")}
    const drop=new Set();g.forEach(a=>{for(let i=1;i<a.length;i++)drop.add(a[i].id)});
    tx(()=>{d.expenses=d.expenses.filter(e=>!drop.has(e.id))});
    try{const F=ykFin.get();drop.forEach(id=>F.del.push("out"+id));ykFin.touch()}catch(e){}
    msg("تم. اتساب نسخة واحدة من كل مصروف");
    try{render()}catch(e){}
  }catch(e){msg("حصل خطأ، ما اتغيرش حاجة")}
};
/* v176: a new sign-in (or a switch of account) pulls everything at once and redraws, so data shows on the first open without refresh or sign-out. Reuses the existing resume handlers of every sync module. */
(function(){
  if(window.__ykLoginSync||typeof setCs!=="function")return;window.__ykLoginSync=1;
  const orig=setCs;let last="";
  try{last=((typeof cs==="function"&&cs())||{}).uid||""}catch(e){}
  window.setCs=setCs=function(e){
    const r=orig.apply(this,arguments);
    try{
      const u=(e&&e.uid)||"";
      if(u&&u!==last){
        last=u;
        const go=()=>{try{document.dispatchEvent(new Event("visibilitychange"))}catch(x){}try{if(typeof xSync==="function")xSync()}catch(x){}};
        const sig=()=>{let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||"").length}}catch(x){}return n};
        const s0=sig();let s1=s0;
        const redraw=()=>{try{const s=sig();if(s!==s1){s1=s;if(!document.hidden&&!document.activeElement.matches("input,textarea"))render()}}catch(x){}};
        setTimeout(go,400);setTimeout(redraw,3500);setTimeout(go,4500);setTimeout(redraw,9000);
      }else if(!u)last="";
    }catch(x){}
    return r;
  };
})();
