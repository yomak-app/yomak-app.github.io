/* v142: local-only call diagnostics. Enable with ?calldiag=1 (stored on this device; ?calldiag=0 turns it off). Shows connection type, bitrate, resolution, fps, RTT and loss in a small overlay during a call. Reads getStats locally only: nothing is recorded, sent or stored. */
(function(){
  try{var q=new URLSearchParams(location.search).get("calldiag");if(q==="1")localStorage.setItem("yk_calldiag","1");else if(q==="0")localStorage.removeItem("yk_calldiag")}catch(e){}
  const Prev=window.RTCPeerConnection;if(!Prev||Prev.__ykd)return;
  let box=null,active=0;
  function on(){try{return localStorage.getItem("yk_calldiag")==="1"}catch(e){return false}}
  function el(){if(box&&box.isConnected)return box;box=document.createElement("div");box.id="ykDiag";box.style.cssText="position:fixed;top:4px;left:4px;right:4px;z-index:2147483647;pointer-events:none;font:11px/1.4 monospace;color:#fff;background:rgba(0,0,0,.65);padding:4px 6px;border-radius:6px;direction:ltr;white-space:pre-wrap";document.body.appendChild(box);return box}
  function Wrapped(cfg,opt){
    const pc=new Prev(cfg,opt);let last={},iv=null;
    function start(){if(iv||!on())return;active++;iv=setInterval(tick,2000)}
    async function tick(){
      if(pc.connectionState==="closed"){stop();return}
      try{
        const st=await pc.getStats(),rep={};let pairId=null,o={},now=Date.now();
        st.forEach(r=>{rep[r.id]=r;if(r.type==="transport"&&r.selectedCandidatePairId)pairId=r.selectedCandidatePairId});
        let pair=pairId&&rep[pairId];if(!pair)st.forEach(r=>{if(r.type==="candidate-pair"&&r.nominated&&r.state==="succeeded")pair=r});
        const l=pair&&rep[pair.localCandidateId],r2=pair&&rep[pair.remoteCandidateId];
        const lt=l&&l.candidateType,rt=r2&&r2.candidateType;
        const conn=!pair?"?":(lt==="relay"||rt==="relay")?"RELAY":"DIRECT";
        let lines=["call: "+conn+" ("+(lt||"?")+"/"+(rt||"?")+") "+(l&&l.protocol||"")+" rtt="+(pair&&pair.currentRoundTripTime!=null?Math.round(pair.currentRoundTripTime*1000)+"ms":"?")];
        st.forEach(s=>{
          if(s.type==="outbound-rtp"&&!s.isRemote){
            const p=last[s.id];let kbps="?";if(p&&s.timestamp>p.timestamp)kbps=Math.round((s.bytesSent-p.bytesSent)*8/(s.timestamp-p.timestamp));
            last[s.id]={timestamp:s.timestamp,bytesSent:s.bytesSent};
            lines.push("out "+s.kind+": "+kbps+"kbps"+(s.kind==="video"?" "+(s.frameWidth||"?")+"x"+(s.frameHeight||"?")+"@"+Math.round(s.framesPerSecond||0)+(s.qualityLimitationReason&&s.qualityLimitationReason!=="none"?" limit="+s.qualityLimitationReason:""):""));
          }else if(s.type==="inbound-rtp"){
            const p=last["i"+s.id];let kbps="?";if(p&&s.timestamp>p.timestamp)kbps=Math.round((s.bytesReceived-p.bytesReceived)*8/(s.timestamp-p.timestamp));
            last["i"+s.id]={timestamp:s.timestamp,bytesReceived:s.bytesReceived};
            const tot=(s.packetsReceived||0)+(s.packetsLost||0);
            lines.push("in "+s.kind+": "+kbps+"kbps loss="+(tot?Math.round(100*(s.packetsLost||0)/tot):0)+"% jitter="+Math.round((s.jitter||0)*1000)+"ms"+(s.kind==="video"?" "+(s.frameWidth||"?")+"x"+(s.frameHeight||"?")+"@"+Math.round(s.framesPerSecond||0):""));
          }
        });
        el().textContent=lines.join("\n");
      }catch(e){}
    }
    function stop(){if(iv){clearInterval(iv);iv=null;active=Math.max(0,active-1)}if(!active&&box){box.remove();box=null}}
    pc.addEventListener("connectionstatechange",()=>{if(pc.connectionState==="connected")start();else if(["closed","failed","disconnected"].includes(pc.connectionState))stop()});
    return pc;
  }
  Wrapped.prototype=Prev.prototype;Wrapped.__ykd=1;
  ["generateCertificate"].forEach(k=>{if(Prev[k])Wrapped[k]=Prev[k].bind(Prev)});
  window.RTCPeerConnection=Wrapped;
})();
