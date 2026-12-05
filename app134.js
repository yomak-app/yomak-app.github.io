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
