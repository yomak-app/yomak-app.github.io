/* v167: clear sign-out and account switch in "حسابي". Signing out never deletes anything: the office ledger on this device is copied to a per-account backup key (kept), the active copy is cleared so it can't merge into a different account, and it is restored when the same account signs in again. Synced (server) data is never touched. */
(function(){
const LS="yk_ledger",BK=u=>"yk_ledger@"+u;
function uid(){try{const s=typeof cs==="function"&&cs();return s&&s.uid||null}catch(e){return null}}
function hasEntries(raw){try{const x=JSON.parse(raw||"null");return !!(x&&((x.e&&x.e.length)||(x.debts&&x.debts.length)||(x.open&&Object.keys(x.open).length)||(x.closes&&x.closes.length)))}catch(e){return false}}
function stash(){const u=uid();if(!u)return;try{const cur=localStorage.getItem(LS);if(cur&&hasEntries(cur)){localStorage.setItem(BK(u),cur);localStorage.removeItem(LS)}}catch(e){}try{window.ykLedgerCalc&&window.ykLedgerCalc.reset()}catch(e){}}
function restore(u){if(!u)return;try{const bk=localStorage.getItem(BK(u)),cur=localStorage.getItem(LS);if(bk&&!hasEntries(cur)){localStorage.setItem(LS,bk);window.ykLedgerCalc&&window.ykLedgerCalc.reset()}}catch(e){}}
if(typeof window.setCs==="function"){const o=window.setCs;window.setCs=function(e){const r=o.apply(this,arguments);if(e&&e.uid)restore(e.uid);return r}}
window.ykSignOut=function(switchTo){const m=switchTo?"التبديل لحساب تاني":"تسجيل الخروج";
  if(!confirm(m+"؟\nمفيش حاجة هتتمسح: بياناتك محفوظة على حسابك وهترجعلك لما تدخل تاني."))return;
  stash();
  if(typeof sbLogout==="function"){const oc=window.confirm;window.confirm=()=>true;try{sbLogout()}finally{window.confirm=oc}}
  if(switchTo&&typeof authModal==="function")setTimeout(()=>{try{document.getElementById("gate")||authModal("login")}catch(e){}},400)};
const P=window.profile;
if(typeof P==="function"){window.profile=function(){const h=P.apply(this,arguments);if(!uid())return h;
  return h+'<div class="card"><b>الحساب</b><p class="muted" style="font-size:12px;margin:4px 0 8px">الخروج مش بيمسح أي حاجة من بياناتك، ولما تدخل تاني كل حاجة بترجع.</p><button class="secondary" style="width:100%;margin-bottom:8px" onclick="ykSignOut(true)">🔄 تبديل لحساب تاني</button><button class="secondary" style="width:100%;color:#b3261e" onclick="ykSignOut(false)">تسجيل الخروج</button></div>'}}
})();
