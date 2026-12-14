/* Home feed: keep the following section within the active filters and avoid repeated cards.
   Composer: show feeling independently of the audience selection. */
(function(){
  const baseFeed=window.feedHome;
  window.feedHome=function(){
    const html=baseFeed.apply(this,arguments);
    if(!cs()||!html.includes('⭐ من أتابعهم'))return html;
    const box=document.createElement('template');box.innerHTML=html;
    const nodes=[...box.content.children];
    const heading=nodes.find(n=>n.classList.contains('section')&&n.querySelector('h3')?.textContent==='⭐ من أتابعهم');
    if(!heading)return html;
    const split=nodes.indexOf(heading);
    const seen=new Set(nodes.slice(0,split).filter(n=>n.classList.contains('fpost')).map(n=>n.dataset.id).filter(Boolean));
    let kept=0;
    for(let i=split+1;i<nodes.length;i++){
      const card=nodes[i];if(!card.classList.contains('fpost'))break;
      const id=card.dataset.id;
      const post=(fd.list||[]).find(p=>p.id===id);
      /* The legacy following query doesn't use the home filters. Keep it out of a filtered feed. */
      if(fd.loc||fd.cat&&fd.cat!=='all'||fd.kind||post||id&&seen.has(id))card.remove();
      else{kept++;if(id)seen.add(id)}
    }
    if(!kept){
      const next=heading.nextElementSibling;
      if(next?.classList.contains('empty')&&next.textContent.trim()==='لا جديد من المتابَعين')next.remove();
      heading.remove();
    }
    return box.innerHTML;
  };
  const baseComposer=window.svcModal;
  window.svcModal=function(id){
    const result=baseComposer.apply(this,arguments);
    if(id)return result;
    const chip=document.querySelector('#sheet .ycp .chip');
    const picker=document.querySelector('#sheet .ycfeel');
    if(!chip||!picker)return result;
    const label=document.createElement('div');label.className='yfeel';label.hidden=true;
    chip.after(label);
    let audienceNodes=[];
    picker.addEventListener('click',e=>{
      if(e.target.closest('button[data-f]'))audienceNodes=[...chip.childNodes];
    },true);
    picker.addEventListener('click',e=>{
      if(!e.target.closest('button[data-f]'))return;
      chip.replaceChildren(...audienceNodes);
      label.textContent=window.__yfeel?'يشعر '+window.__yfeel:'';
      label.hidden=!label.textContent;
    });
    return result;
  };
})();
