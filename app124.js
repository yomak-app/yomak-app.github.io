/* YOMAK v151: opt-in end-to-end encryption for private chats (DM only).
   Per-device ECDH P-256 keypair (private key non-extractable in IndexedDB), public key
   in the e2e_keys table; AES-GCM 256 per message. Ciphertext rides in media_url with
   kind "e2e" and body "🔒 رسالة مشفرة", so older app versions show a lock note instead
   of gibberish. Honest limits: keys live on this device (clearing site data loses the
   ability to read old messages), a second device replaces the key and cannot read
   messages encrypted to the old one, and encrypted text is not searchable server-side. */
(function(){
"use strict";
if(!window.crypto||!crypto.subtle||!window.indexedDB)return;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const cache={},keys={};
let mePair=null;
function idb(){return new Promise((ok,no)=>{const r=indexedDB.open("yomak_e2e",1);
  r.onupgradeneeded=()=>r.result.createObjectStore("kv");
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function kvGet(k){const d=await idb();return new Promise((ok,no)=>{const q=d.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}
async function kvPut(k,v){const d=await idb();return new Promise((ok,no)=>{const q=d.transaction("kv","readwrite").objectStore("kv").put(v,k);q.onsuccess=()=>ok();q.onerror=()=>no(q.error)})}
async function myPair(){
  if(mePair)return mePair;
  let p=null;try{p=await kvGet("pair")}catch(e){}
  if(!p){
    const kp=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},false,["deriveKey"]);
    const pub=b64(await crypto.subtle.exportKey("spki",kp.publicKey));
    p={priv:kp.privateKey,pub};try{await kvPut("pair",p)}catch(e){}
  }
  mePair=p;return p;
}
async function uploadPub(){
  const u=cs()&&cs().uid;if(!u)return;
  try{const p=await myPair();await sb("/rest/v1/e2e_keys",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{user_id:u,pub:p.pub,updated_at:new Date().toISOString()}})}catch(e){}
}
async function peerKey(uid){
  if(keys[uid])return keys[uid];
  const r=await sb("/rest/v1/e2e_keys?user_id=eq."+encodeURIComponent(uid)+"&select=pub");
  if(!r||!r.length)return null;
  const pk=await crypto.subtle.importKey("spki",unb64(r[0].pub),{name:"ECDH",namedCurve:"P-256"},false,[]);
  const p=await myPair();
  const k=await crypto.subtle.deriveKey({name:"ECDH",public:pk},p.priv,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  keys[uid]=k;return k;
}
async function enc(uid,text){
  const k=await peerKey(uid);if(!k)return null;
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},k,new TextEncoder().encode(text));
  return "1."+b64(iv)+"."+b64(ct);
}
async function dec(uid,payload){
  try{
    const m=(payload||"").split(".");if(m.length!==3||m[0]!=="1")return null;
    const k=await peerKey(uid);if(!k)return null;
    const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(unb64(m[1]))},k,unb64(m[2]));
    return new TextDecoder().decode(pt);
  }catch(e){return null}
}
/* lock state per chat (this device) */
const lockKey=id=>"e2e:"+id;
const locked=id=>{try{return localStorage.getItem(lockKey(id))==="1"}catch(e){return false}};
/* send path: wrap the global dmInsert (resolved at call time by every sender) */
if(typeof window.dmInsert==="function"){
  const oi=window.dmInsert;
  window.dmInsert=async function(row){
    try{
      const cur=typeof curDm==="function"&&curDm();
      if(cur&&row&&typeof row.body==="string"&&row.body&&(!row.kind||row.kind==="text")&&locked(cur.id)){
        const peer=typeof dmOther==="function"?dmOther(cur):null;
        const payload=peer?await enc(peer,row.body.slice(0,900)):null;
        if(!payload){msg("التشفير مش متاح للطرف ده لسه (لازم يفتح التطبيق المحدّث مرة). اقفل القفل 🔓 وابعت عادي، أو استناه");return false}
        row=Object.assign({},row,{kind:"e2e",body:"🔒 رسالة مشفرة",media_url:payload,media_secs:null});
      }
    }catch(e){}
    return oi.apply(this,arguments);
  };
}
/* render path: wrap the global dmBody so mcHtml shows decrypted text from cache */
if(typeof window.dmBody==="function"){
  const od=window.dmBody;
  window.dmBody=function(t){
    if(t&&t.kind==="e2e"){
      const p=cache[t.id+""];
      const txt=p==null?"🔒 رسالة مشفرة…":(p===false?"🔒 رسالة مشفرة على جهاز تاني":p);
      return '<div>'+esc(txt).replace(/https?:\/\/[^\s<>"']+/g,u=>'<a href="'+u+'" target="_blank" rel="noopener noreferrer" dir="ltr">'+u+'</a>')+'</div><small style="opacity:.6">🔒 تشفير تام بين الطرفين</small>';
    }
    return od.apply(this,arguments);
  };
}
/* decrypt freshly loaded messages in the background, then redraw */
async function scan(){
  if(typeof curPage!=="function"||curPage()!=="dm")return;
  const cur=typeof curDm==="function"&&curDm();if(!cur)return;
  const peer=typeof dmOther==="function"?dmOther(cur):null;if(!peer)return;
  let dirty=false;
  for(const m of (cl.dmMsgs||[])){
    if(m.kind!=="e2e")continue;const id=m.id+"";
    if(cache[id]!=null)continue;
    cache[id]=null;dirty=true;
    dec(peer,m.media_url).then(p=>{cache[id]=p==null?false:p;try{dmRedraw()}catch(e){}});
  }
  if(dirty)setTimeout(()=>{try{dmRedraw()}catch(e){}},400);
}
setInterval(scan,1200);
/* composer lock toggle (private chats only) */
function injectLock(){document.querySelectorAll(".dmcomp:not([data-e2e])").forEach(c=>{c.dataset.e2e=1;
  const b=document.createElement("button");b.type="button";b.className="pact";b.id="e2eBtn";b.setAttribute("aria-label","تشفير تام");b.textContent="🔓";
  b.onclick=()=>{
    if(typeof curPage!=="function"||curPage()!=="dm"){msg("التشفير التام متاح في المحادثات الخاصة بس");return}
    const cur=curDm();if(!cur)return;
    const on=!locked(cur.id);
    try{on?localStorage.setItem(lockKey(cur.id),"1"):localStorage.removeItem(lockKey(cur.id))}catch(e){}
    paint(b,cur);msg(on?"🔒 التشفير التام شغال في المحادثة دي (على الجهازين المحدثين)":"🔓 التشفير اتقفل — الرسائل الجديدة عادية");
  };
  const i=c.querySelector("#dBody");if(i)c.insertBefore(b,i);else c.appendChild(b);
  const cur=typeof curDm==="function"&&curDm();if(cur)paint(b,cur);
})}
function paint(b,cur){b.textContent=cur&&locked(cur.id)?"🔒":"🔓"}
new MutationObserver(injectLock).observe(document.documentElement,{childList:true,subtree:true});
/* publish my public key once logged in */
const up=setInterval(()=>{if(typeof cs==="function"&&cs()){uploadPub();clearInterval(up)}},3000);
})();
