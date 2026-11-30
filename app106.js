/* v124: featured stories (profile highlights) card + "add to featured" from the story viewer */
(function(){
  fd.hl=fd.hl||{};
  const st=document.createElement("style");
  st.textContent=".hlr{display:flex;gap:10px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none}.hlr::-webkit-scrollbar{display:none}.hlt{flex:0 0 74px;text-align:center;border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer}.hlt i{display:block;width:68px;height:68px;border-radius:50%;margin:0 auto 4px;background:#155b50 center/cover;border:3px solid var(--card,#fff);box-shadow:0 0 0 2px #1877f2;color:#fff;font-style:normal;font-size:11px;line-height:1.2;overflow:hidden;display:grid;place-items:center;padding:6px;box-sizing:border-box}.hlt span{display:block;font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}";
  document.head.appendChild(st);
  async function load(uid){
    if(fd.hl[uid]!==undefined)return;fd.hl[uid]=null;
    try{fd.hl[uid]=await sb("/rest/v1/story_highlights?select=*&user_id=eq."+uid+"&order=created_at.desc&limit=30")||[]}catch(e){fd.hl[uid]=[]}
    try{renderPage()}catch(e){}
  }
  function card(uid,mine){
    const l=fd.hl[uid];
    if(l===undefined){setTimeout(()=>load(uid),0);return""}
    if(l===null)return"";
    if(!l.length&&!mine)return"";
    const tiles=l.map(h=>'<button class="hlt" onclick="hlOpen('+h.id+',\''+uid+'\')"><i style="'+(h.media_url&&imgOk(h.media_url)?"background-image:url(\\'"+esc(h.media_url)+"\\')":"background:"+esc(h.bg||"#155b50"))+'">'+(!(h.media_url&&imgOk(h.media_url))&&h.body?esc(String(h.body).slice(0,22)):"")+'</i><span>'+esc(h.title||"مميز")+'</span></button>').join("");
    return '<div class="bx"><h3>الستوريز المميزة</h3>'+(l.length?'<div class="hlr">'+tiles+'</div>':'')+(mine?'<p class="muted" style="font-size:12px;margin:6px 0 0">افتح أي ستوري ليك واضغط ⋯ ثم "إضافة للمميّزة" عشان تفضل على بروفايلك.</p>':"")+'</div>';
  }
  function inject(r,uid,mine){
    if(typeof r!=="string")return r;const k='<div class="bd two"><div class="sd">',i=r.indexOf(k);if(i<0)return r;
    return r.slice(0,i+k.length)+card(uid,mine)+r.slice(i+k.length);
  }
  const R=PAGES.user.render;
  PAGES.user.render=function(e){const r=R.apply(this,arguments),u=cs();return inject(r,e.id,!!u&&u.uid===e.id)};
  const P=window.profile;
  window.profile=function(){const r=P.apply(this,arguments),u=cs();return u?inject(r,u.uid,!0):r};
  window.hlOpen=function(id,uid){
    const l=fd.hl[uid]||[],h=l.find(x=>x.id===id);if(!h)return;const u=cs(),mine=u&&u.uid===uid;
    const media=h.media_url&&imgOk(h.media_url)?'<img src="'+esc(h.media_url)+'" alt="" style="width:100%;max-height:60vh;object-fit:contain;border-radius:10px">':"";
    openModal('<div style="background:'+esc(h.bg||"#155b50")+';color:#fff;border-radius:16px;min-height:50vh;padding:14px;display:flex;flex-direction:column;gap:10px"><div class="row between"><b>'+esc(h.title||"مميز")+'</b><button class="close" onclick="closeModal()">×</button></div>'+media+(h.body?'<p style="font-size:22px;text-align:center;margin:30px 8px;overflow-wrap:anywhere">'+esc(h.body)+'</p>':"")+(mine?'<button class="chip" onclick="hlDel('+id+',\''+uid+'\')">إزالة من المميّزة</button>':"")+'</div>');
  };
  window.hlDel=async function(id,uid){
    if(!confirm("إزالة الستوري من المميّزة؟"))return;
    try{await sb("/rest/v1/story_highlights?id=eq."+id,{method:"DELETE",prefer:"return=minimal"});fd.hl[uid]=(fd.hl[uid]||[]).filter(x=>x.id!==id);closeModal();renderPage()}catch(e){msg(sbErr(e).slice(0,90))}
  };
  window.hlAdd=async function(s){
    const u=cs();if(!u||!s||s.user_id!==u.uid)return;
    try{await ensureProfile();
      const t=(s.body?String(s.body).slice(0,14):"مميز");
      const row=await sb("/rest/v1/story_highlights",{method:"POST",prefer:"return=representation",body:{user_id:u.uid,title:t,media_url:s.media_url||null,body:s.body||null,bg:s.bg||"#155b50"}});
      delete fd.hl[u.uid];msg("اتضافت للمميّزة ✅")}catch(e){msg(sbErr(e).slice(0,90))}
  };
})();
