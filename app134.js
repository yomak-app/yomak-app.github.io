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
