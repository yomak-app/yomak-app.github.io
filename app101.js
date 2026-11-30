/* v118: Facebook-style comments: bubbles, nested replies, reaction chip, dislike, menu */
(function(){
  fd.cx=fd.cx||{};fd.cs=fd.cs||{};
  const st=document.createElement("style");
  st.textContent=".cmt2{display:flex;gap:8px;margin:8px 0;align-items:flex-start}.cmt2 .cmw{min-width:0;flex:1}.cmbub{position:relative;display:inline-block;max-width:92%;background:rgba(128,140,135,.16);border-radius:18px;padding:7px 12px;font-size:14px;line-height:1.5;word-break:break-word}.cmbub.hc{margin-bottom:14px}.cmbub b{display:block;font-size:13px}.cmchip{position:absolute;bottom:-11px;inset-inline-end:-8px;white-space:nowrap;background:var(--card,#fff);border-radius:12px;padding:1px 6px;font-size:12px;box-shadow:0 1px 4px rgba(0,0,0,.25);display:flex;gap:2px;align-items:center}.cmact{display:flex;gap:12px;align-items:center;font-size:12px;margin:5px 10px 0;color:var(--muted,#667);flex-wrap:wrap}.cmact a{color:inherit;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;gap:3px}.cmact a.on{color:#1877f2}.cmact small{font-weight:400}.cmsort{margin:2px 4px 6px}.cmsort a{font-weight:700;font-size:13px;color:inherit;text-decoration:none}.cmnest{margin-inline-start:34px}.cmnest2{margin-inline-start:0}.cmmenu{position:fixed;z-index:9999;background:var(--card,#fff);color:inherit;border:1px solid var(--line,#ddd);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.2);padding:4px;min-width:130px}.cmmenu button{display:block;width:100%;text-align:start;border:0;background:none;padding:9px 12px;border-radius:8px;font:inherit;color:inherit;cursor:pointer}.cmmenu button:hover{background:rgba(128,140,135,.16)}";
  document.head.appendChild(st);
  const TD='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.7a2 2 0 0 0-2 1.7l-1.4 9a2 2 0 0 0 2 2.3z"/><path d="M17 2h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"/></svg>';
  async function loadX(e){
    const ids=(fd.cm[e]||[]).map(x=>x.id).filter(x=>UUID_RE.test(x));if(!ids.length||fd.cx[e]==="p")return;
    fd.cx[e]="p";const u=(cs()||{}).uid,kinds={},dis={};
    try{const L=await sb("/rest/v1/comment_likes?select=comment_id,kind&comment_id=in.("+ids.join(",")+")&limit=5000");(L||[]).forEach(x=>{const o=kinds[x.comment_id]=kinds[x.comment_id]||{};o[x.kind]=(o[x.kind]||0)+1})}catch(_){}
    try{const D=await sb("/rest/v1/comment_dislikes?select=comment_id,user_id&comment_id=in.("+ids.join(",")+")&limit=5000");(D||[]).forEach(x=>{const o=dis[x.comment_id]=dis[x.comment_id]||{n:0,me:!1};o.n++;if(x.user_id===u)o.me=!0})}catch(_){}
    fd.cx[e]={kinds,dis};cmDraw(e);
  }
  cmDraw=function(e){
    const u=cs(),all=fd.cm[e]||[],post=allFeedPosts().find(x=>x.id===e),mine=post&&u&&post.user_id===u.uid,X=fd.cx[e]&&fd.cx[e]!=="p"?fd.cx[e]:{kinds:{},dis:{}};
    if(!fd.cx[e])setTimeout(()=>loadX(e),0);
    const byP={};all.forEach(c=>{const p=c.parent_id&&all.some(x=>x.id===c.parent_id)?c.parent_id:"";(byP[p]=byP[p]||[]).push(c)});
    const one=(s,depth)=>{
      const a=cl.pp[s.user_id]||{id:s.user_id,name:""},c=UUID_RE.test(s.id)?s.id:"",lk=fd.cl[s.id]||{n:0,me:!1},ds=X.dis[s.id]||{n:0,me:!1};
      const ks=Object.entries(X.kinds[s.id]||{}).sort((p,q)=>q[1]-p[1]).slice(0,3).map(p=>RXM[p[0]]&&RXM[p[0]][1]).filter(Boolean);
      const total=Math.max(lk.n,0);if(lk.me&&!ks.length)ks.push(RXM[lk.k||"like"][1]);
      const chip=total?'<span class="cmchip">'+(ks.length?ks.join(""):"👍")+" "+an(total)+'</span>':"";
      const r=lk.me&&RXM[lk.k||"like"],lbl=r?r[2]:"أعجبني";
      const kids=byP[s.id]||[],nd=Math.min(depth+1,2);
      return '<div class="cmt2"><div>'+avHtml({...a,id:s.user_id},depth?26:32)+'</div><div class="cmw"><div class="cmbub'+(total?" hc":"")+'"><b>'+esc(a.name||"مستخدم")+vfMark(a)+'</b>'+esc(s.body)+chip+'</div>'+
        '<div class="cmact"><small>'+agoAr(s.created_at)+'</small>'+
        '<a href="#" class="cmlk'+(lk.me?" on":"")+'" data-pe="'+e+'" data-pc="'+c+'" onclick="cmLike(\''+e+'\',\''+c+'\');return false">'+lbl+'</a>'+
        '<a href="#" class="'+(ds.me?"on":"")+'" aria-label="لم يعجبني" onclick="cmDis(\''+e+'\',\''+c+'\');return false">'+TD+(ds.n?" "+an(ds.n):"")+'</a>'+
        '<a href="#" onclick="cmReplyTo(\''+e+'\',\''+c+'\');return false">رد</a>'+
        '<a href="#" aria-label="المزيد" onclick="cmMenu(this,\''+e+'\',\''+c+'\',\''+(UUID_RE.test(s.user_id)?s.user_id:"")+'\');return false">⋯</a></div>'+
        (kids.length?'<div class="'+(depth<1?"cmnest":"cmnest2")+'">'+kids.map(k=>one(k,nd)).join("")+'</div>':"")+'</div></div>';
    };
    const SM=fd.cs&&fd.cs[e]||"rel",top=(byP[""]||[]).slice(),sc=c=>(fd.cl[c.id]&&fd.cl[c.id].n||0)+(byP[c.id]||[]).length;
    if(SM==="new")top.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));else if(SM==="rel")top.sort((a,b)=>sc(b)-sc(a)||String(a.created_at).localeCompare(String(b.created_at)));
    const SL={rel:"الأكثر ملاءمة",new:"الأحدث",all:"كل التعليقات"};
    const sortbar=all.length>1?'<div class="cmsort"><a href="#" onclick="cmSortMenu(this,\''+e+'\');return false">'+SL[SM]+' ▾</a></div>':"";
    const tree=sortbar+top.map(c=>one(c,0)).join("")||'<p class="muted" style="margin:4px 0">كن أول من يعلّق</p>';
    const rp=cmReply[e],rpc=rp&&all.find(x=>x.id===rp),rpn=rpc?((cl.pp[rpc.user_id]||{}).name||"مستخدم"):"";
    const box=(rp&&rpc?'<div class="cmrpl">ردًا على <b>'+esc(rpn)+'</b> <a href="#" onclick="cmReplyTo(\''+e+'\',\'\');return false">إلغاء</a></div>':"")+
      '<div class="cmin"><input id="cmi-'+e+'" class="input" maxlength="500" placeholder="'+(rpc?"اكتب ردًا…":"اكتب تعليقًا…")+'" aria-label="تعليق" onkeydown="if(event.key===\'Enter\')cmSend(\''+e+'\')"><button class="pact" onclick="cmSend(\''+e+'\')">إرسال</button></div>';
    document.querySelectorAll("#cm-"+e).forEach(x=>{if(!x.classList.contains("hide"))x.innerHTML=tree+box});
    document.querySelectorAll("#cmn-"+e).forEach(t=>t.textContent=an(fd.cc[e]||0));
  };
  window.cmDis=async function(e,c){
    const u=cs();if(!u){authModal("login");return}if(!UUID_RE.test(c)||banStop())return;
    const X=fd.cx[e]&&fd.cx[e]!=="p"?fd.cx[e]:(fd.cx[e]={kinds:{},dis:{}}),o=X.dis[c]||(X.dis[c]={n:0,me:!1}),was=o.me;
    o.me=!was;o.n=Math.max(0,o.n+(was?-1:1));cmDraw(e);
    try{was?await delRow("/rest/v1/comment_dislikes?comment_id=eq."+c+"&user_id=eq."+u.uid):await sb("/rest/v1/comment_dislikes?on_conflict=comment_id,user_id",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{comment_id:c}})}
    catch(err){o.me=was;o.n=Math.max(0,o.n+(was?1:-1));cmDraw(e);msg(sbErr(err).slice(0,80))}
  };
  window.cmSortMenu=function(a,e){
    document.querySelectorAll(".cmmenu").forEach(x=>x.remove());
    const O=[["rel","الأكثر ملاءمة","التعليقات الأكتر تفاعلًا والردود الكتيرة تظهر أولًا."],["new","الأحدث","كل التعليقات، الأحدث أولًا."],["all","كل التعليقات","كل التعليقات بالترتيب من الأقدم للأحدث."]];
    const m=document.createElement("div");m.className="cmmenu";m.style.minWidth="230px";
    m.innerHTML=O.map(o=>'<button data-k="'+o[0]+'"><b>'+o[1]+((fd.cs[e]||"rel")===o[0]?" ✓":"")+'</b><br><small style="opacity:.7">'+o[2]+'</small></button>').join("");
    document.body.appendChild(m);const r=a.getBoundingClientRect();m.style.top=Math.min(innerHeight-m.offsetHeight-8,r.bottom+4)+"px";m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.left))+"px";
    m.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;m.remove();fd.cs[e]=b.dataset.k;cmDraw(e)});
    setTimeout(()=>document.addEventListener("click",function f(){m.remove();document.removeEventListener("click",f)},{once:!0}),0);
  };
  window.cmMenu=function(a,e,c,uid){
    document.querySelectorAll(".cmmenu").forEach(x=>x.remove());
    const u=cs(),me=u&&uid===u.uid,post=allFeedPosts().find(x=>x.id===e),mine=post&&u&&post.user_id===u.uid;
    const it=[["نسخ","copyItem('comment','"+c+"')"]];
    if(me)it.push(["تعديل","editItem('comment','"+c+"')"]);else it.push(["إبلاغ","reportItem('comment','"+c+"')"]);
    if(me||mine||cl.admin)it.push(["حذف","cmDel('"+e+"','"+c+"')"]);
    if(cl.admin&&!me&&uid)it.push(["حظر","banModal('"+uid+"')"]);
    const m=document.createElement("div");m.className="cmmenu";
    m.innerHTML=it.map((x,i)=>'<button data-i="'+i+'">'+x[0]+'</button>').join("");
    document.body.appendChild(m);const r=a.getBoundingClientRect();m.style.top=Math.min(innerHeight-m.offsetHeight-8,r.bottom+4)+"px";m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.left-40))+"px";
    m.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;m.remove();new Function(it[+b.dataset.i][1])()});
    setTimeout(()=>document.addEventListener("click",function f(){m.remove();document.removeEventListener("click",f)},{once:!0}),0);
  };
})();
