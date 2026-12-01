/* v123: stretch the free TURN quota. Only when a call is relayed (not direct P2P), cap bitrates: v141: voice 40 kbps, video 900 kbps (was 24k/300k). Direct calls are untouched. */
(function(){
  const Orig=window.RTCPeerConnection;if(!Orig||Orig.__yk)return;
  function Wrapped(cfg,opt){
    const pc=new Orig(cfg,opt);let capped=!1;
    const iv=setInterval(async()=>{
      if(pc.connectionState==="closed"||pc.signalingState==="closed"){clearInterval(iv);return}
      if(capped||pc.connectionState!=="connected")return;
      try{
        const st=await pc.getStats();let pairId=null,rep={};
        st.forEach(r=>{rep[r.id]=r;if(r.type==="transport"&&r.selectedCandidatePairId)pairId=r.selectedCandidatePairId});
        let pair=pairId&&rep[pairId];if(!pair)st.forEach(r=>{if(r.type==="candidate-pair"&&r.nominated&&r.state==="succeeded")pair=r});
        if(!pair)return;
        const l=rep[pair.localCandidateId],r=rep[pair.remoteCandidateId];
        if(!((l&&l.candidateType==="relay")||(r&&r.candidateType==="relay")))return;
        capped=!0;
        for(const s of pc.getSenders()){
          if(!s.track)continue;const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
          if(s.track.kind==="audio")p.encodings[0].maxBitrate=40000;
          else{p.encodings[0].maxBitrate=900000;p.encodings[0].maxFramerate=30}
          await s.setParameters(p).catch(()=>{});
        }
      }catch(e){}
    },4000);
    return pc;
  }
  Wrapped.prototype=Orig.prototype;Wrapped.__yk=1;
  ["generateCertificate"].forEach(k=>{if(Orig[k])Wrapped[k]=Orig[k].bind(Orig)});
  window.RTCPeerConnection=Wrapped;
})();
