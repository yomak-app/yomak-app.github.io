/* v95: no flicker on first open. (1) Entry animations (fade/slide) are off, they replayed on every re-render while data was loading. (2) During the first 15 s, re-rendering #main with identical HTML is skipped. */
(function(){
const s=document.createElement("style");
s.textContent='html body #main>*,html body #main .card,html body .fbcomp,html body .ykq,html body .fbst,html body #app .card{animation:none!important}';
document.head.appendChild(s);
const t0=Date.now();
try{
  const d=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");
  Object.defineProperty(Element.prototype,"innerHTML",{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){
    if(this.id==="main"&&Date.now()-t0<15000){
      const key=String(v);
      if(this.__ykLast===key&&this.childNodes.length)return;
      this.__ykLast=key;
    }
    return d.set.call(this,v)}});
}catch(e){}
})();
