/* v92: fix: call buttons missing when a private chat is opened first thing (the chat list was not loaded yet). Loads it and redraws the header. */
(function(){
const dmInfo=(id)=>(cl.dm||[]).find(x=>String(x.id)===String(id));
if(typeof PAGES==="undefined"||!PAGES.dm)return;
const dmPage=PAGES.dm,old=dmPage.act;let pend=false;
dmPage.act=function(p){
  const h=old.apply(this,arguments);
  if(h||!p||!p.id||!cs())return h;
  if(!pend){pend=true;
    (async function(){try{if(typeof loadDms==="function")await loadDms()}catch(e){}pend=false;
      try{if(curPage()==="dm"&&dmInfo(p.id))renderPage()}catch(e){}})()}
  return h};
})();
