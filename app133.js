/* v172: per-account server backup of everything that used to live only on the phone (tasks, habits, notes, events, favourites, own entries, orders, jobs, applications, home food, settings, per-chat theme/emoji, read marks, hidden posts, snooze, default audience).
   One private row per user (table user_backup, RLS own-only, no client delete policy). Three-way merge against what this device saw at its last sync:
   - nothing is ever removed because local is empty or reset: a removal is only sent when this device knew the item and it is now missing, and a mass disappearance (2+ items and over half) is treated as a wipe and restored from the server instead;
   - first upload is a union, never an overwrite;
   - a new device / reinstall pulls everything back.
   Not covered here (own sync already): expenses, budgets (user_expenses, user_budgets, user_fin), office ledger (user_ledger). Accounts without sign-in stay local. */
(function(){
"use strict";
const ARR=["tasks","habits","notes","events","market","jobs","apps","homefood","favs","added","orders"];
const KVRE=/^(ykTh:|ykQE:|yv_vis$|yomak_hid$|ykSnz$|yomak_morning$|yomak_easy$|yk_exmode$|yk_lastbank$|yk_read_)/;
const SETKEYS=["tourDone","method"];
const hs=s=>{s=typeof s==="string"?s:JSON.stringify(s);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return String(h)+":"+s.length};
const idOf=x=>x&&typeof x==="object"?(x.id!=null?"i"+x.id:"h"+hs(x)):"p"+String(x);
const isO=x=>x&&typeof x==="object"&&!Array.isArray(x);
function overlay(r,l){if(!isO(r)||!isO(l))return l;const o=Object.assign({},r);Object.keys(l).forEach(k=>{o[k]=isO(l[k])&&isO(r[k])?overlay(r[k],l[k]):l[k]});return o}
/* items: local array, server {items,del}, known {id:hash}. returns {items,del,known,changedLocal,changedRemote} */
function mergeArray(L,S,K){
  L=Array.isArray(L)?L:[];const R=(S&&Array.isArray(S.items))?S.items:[];const D=new Set((S&&S.del)||[]);K=K||{};
  const lm=new Map(),rm=new Map();L.forEach(x=>lm.set(idOf(x),x));R.forEach(x=>rm.set(idOf(x),x));
  const knownIds=Object.keys(K);const missingLocal=knownIds.filter(id=>!lm.has(id)&&rm.has(id));
  const wipe=missingLocal.length>=2&&missingLocal.length>knownIds.length*0.5;
  const out=new Map(),newDel=new Set();
  const ids=[...new Set([...lm.keys(),...rm.keys()])];
  ids.forEach(id=>{const l=lm.get(id),r=rm.get(id),k=K[id];
    if(lm.has(id)&&rm.has(id)){const hl=hs(l),hr=hs(r);
      if(hl===hr)out.set(id,l);
      else if(k===undefined)out.set(id,overlay(r,l));
      else{const lc=hl!==k,rc=hr!==k;out.set(id,lc&&!rc?l:(!lc&&rc?r:overlay(r,l)))}}
    else if(lm.has(id)){
      if(D.has(id)&&k!==undefined)return; /* deleted elsewhere on purpose, this device had it: drop */
      out.set(id,l)}
    else{ /* server only */
      if(k!==undefined&&!wipe){newDel.add(id);return} /* this device had it and removed it */
      if(D.has(id)&&k===undefined)return; /* deleted on purpose before this device ever saw it */
      out.set(id,r)}});
  const items=[...out.values()];
  /* keep local order first */
  const ord=new Map();L.forEach((x,i)=>ord.set(idOf(x),i));items.sort((a,b)=>(ord.has(idOf(a))?ord.get(idOf(a)):1e9)-(ord.has(idOf(b))?ord.get(idOf(b)):1e9));
  const del=[...new Set([...D,...newDel])].filter(id=>!out.has(id)).slice(-2000);
  const known={};items.forEach(x=>known[idOf(x)]=hs(x));
  return{items,del,known,wipe};
}
function mergeKV(L,S,K){ /* L {key:string}, S {key:{v,t}}, K {key:hash}. returns {apply:{key:string|null}, doc:{key:{v,t}}, known} */
  L=L||{};S=S||{};K=K||{};const apply={},doc={},known={};
  const knownKeys=Object.keys(K);const missingLocal=knownKeys.filter(k=>!(k in L)&&S[k]&&S[k].v!=null);
  const wipe=missingLocal.length>=2&&missingLocal.length>knownKeys.length*0.5;
  const keys=[...new Set([...Object.keys(L),...Object.keys(S)])];const now=Date.now();
  keys.forEach(k=>{const l=L[k],r=S[k],kh=K[k];
    if(l!==undefined&&r&&r.v!=null){
      if(l===r.v){doc[k]=r;known[k]=hs(l);return}
      let v;
      if(kh===undefined)v=l;
      else{const lc=hs(l)!==kh,rc=hs(r.v)!==kh;v=lc&&!rc?l:(!lc&&rc?r.v:l)}
      if(isO(safe(l))&&isO(safe(r.v))&&(kh===undefined||(hs(l)!==kh&&hs(r.v)!==kh)))v=JSON.stringify(overlay(safe(r.v),safe(l)));
      if(v!==l)apply[k]=v;
      doc[k]={v:v,t:v===r.v?r.t:now};known[k]=hs(v)}
    else if(l!==undefined){doc[k]={v:l,t:now};known[k]=hs(l)} /* local only (or server tombstone but local still has it: keep) */
    else if(r&&r.v!=null){ /* server only */
      if(kh!==undefined&&!wipe){doc[k]={v:null,t:now};return} /* removed here on purpose */
      apply[k]=r.v;doc[k]=r;known[k]=hs(r.v)}
    else if(r){doc[k]=r}});
  return{apply,doc,known,wipe};
}
function safe(s){try{return JSON.parse(s)}catch(e){return null}}
window.ykBk={mergeArray,mergeKV,idOf,hs,ARR,KVRE};
if(typeof document==="undefined"||typeof cs!=="function")return;
/* ---------- device wiring ---------- */
const uid=()=>{try{const s=cs();return s&&s.uid||null}catch(e){return null}};
const KN=u=>"yk_bk_known_"+u;
let busy=0,again=0,timer=0,lastU=null;
function localKV(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(KVRE.test(k)&&(k.indexOf("yk_read_")!==0||k==="yk_read_"+uid()))o[k]=localStorage.getItem(k)}}catch(e){}
  if(typeof d==="object"&&d&&d.settings){const s={};SETKEYS.forEach(k=>{if(d.settings[k]!==undefined)s[k]=d.settings[k]});o["d.settings"]=JSON.stringify(s)}
  return o}
let rawSave=null;
function persist(){try{if(rawSave)rawSave();else if(typeof save==="function")save()}catch(e){}}
async function sync(){
  const u=uid();if(!u||!navigator.onLine)return;if(busy){again=1;return}busy=1;
  try{
    const rows=await sb("/rest/v1/user_backup?select=data,updated_at");const row=rows&&rows[0];
    const S=(row&&row.data)||{};const SA=S.arrays||{},SK=S.kv||{};
    let K={};try{K=JSON.parse(localStorage.getItem(KN(u))||"{}")}catch(e){}
    const KA=K.arrays||{},KK=K.kv||{};
    const docA={},newKA={};let changedLocal=false;
    ARR.forEach(f=>{const loc=(typeof d==="object"&&d&&Array.isArray(d[f]))?d[f]:[];
      const m=mergeArray(loc,SA[f],KA[f]);docA[f]={items:m.items,del:m.del};newKA[f]=m.known;
      if(hs(loc)!==hs(m.items)){d[f]=m.items;changedLocal=true}});
    const mk=mergeKV(localKV(),SK,KK);
    Object.keys(mk.apply).forEach(k=>{
      if(k==="d.settings"){const v=safe(mk.apply[k])||{};d.settings=d.settings||{};SETKEYS.forEach(x=>{if(v[x]!==undefined)d.settings[x]=v[x]});changedLocal=true}
      else{try{if(mk.apply[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,mk.apply[k])}catch(e){}}});
    if(changedLocal)persist();
    const doc={v:1,arrays:docA,kv:mk.doc,ts:Date.now()};
    if(JSON.stringify(doc)!==JSON.stringify(S)){
      if(JSON.stringify(doc).length<7500000){
        if(row){const r=await sb("/rest/v1/user_backup?user_id=eq."+u+"&updated_at=eq."+encodeURIComponent(row.updated_at),{method:"PATCH",prefer:"return=representation",body:{data:doc,updated_at:new Date().toISOString()}});
          if(!r||!r.length){again=1;busy=0;setTimeout(sync,1500);return}} /* someone else wrote first: merge again, never overwrite */
        else await sb("/rest/v1/user_backup",{method:"POST",prefer:"return=minimal",body:{data:doc}})}}
    try{localStorage.setItem(KN(u),JSON.stringify({arrays:newKA,kv:mk.known}))}catch(e){}
    if(changedLocal&&typeof render==="function")try{render()}catch(e){}
  }catch(e){console.warn("backup sync",e)}
  busy=0;if(again){again=0;schedule(2500)}
}
function schedule(ms){clearTimeout(timer);timer=setTimeout(sync,ms||4000)}
if(typeof window.save==="function"){rawSave=window.save;window.save=function(){const r=rawSave.apply(this,arguments);schedule(4000);return r}}
window.ykBkSync=sync;
setInterval(()=>{const u=uid();if(u!==lastU){lastU=u;if(u)schedule(1500)}},1500);
setInterval(()=>{if(uid()&&!document.hidden)schedule(100)},300000);
document.addEventListener("visibilitychange",()=>{if(document.hidden&&uid())schedule(200);else if(uid())schedule(1500)});
window.addEventListener("online",()=>schedule(1500));
window.addEventListener("storage",()=>schedule(5000));
})();
