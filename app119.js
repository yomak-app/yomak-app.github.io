/* v143: 1:1 call media through LiveKit (free Build plan). Signalling still goes through call_signals; the join token comes from the livekit-token edge function.
   Falls back to the old direct (P2P) path when LiveKit is unreachable or the free allowance is used up. Opt out on a device with ?lk=0 (back on with ?lk=1). */
(function(){
try{var q=new URLSearchParams(location.search).get("lk");if(q==="0")localStorage.setItem("yk_lk","0");else if(q==="1")localStorage.removeItem("yk_lk")}catch(e){}
const LIB="https://cdn.jsdelivr.net/npm/livekit-client@2/dist/livekit-client.umd.min.js";
let lk=null;
function loadLib(){return new Promise((ok,no)=>{if(window.LivekitClient)return ok(window.LivekitClient);const s=document.createElement("script");s.src=LIB;s.onload=()=>window.LivekitClient?ok(window.LivekitClient):no(new Error("lib"));s.onerror=()=>no(new Error("lib"));document.head.append(s);setTimeout(()=>no(new Error("lib timeout")),12000)})}
function diagOn(){try{return localStorage.getItem("yk_calldiag")==="1"}catch(e){return false}}
async function prep(peer){
  lk=await loadLib();
  const r=await sb("/functions/v1/livekit-token",{method:"POST",body:{peer:String(peer)}});
  if(!r||!r.token||!r.url)throw new Error("token");
  return {token:r.token,url:r.url};
}
// H: {audio(el), vid(mediaStreamTrack), vidOff(), gone(), back(), lost(), blocked()}
async function join(p,H){
  const T=lk.Track,P=lk.VideoPresets;
  const room=new lk.Room({
    adaptiveStream:false,dynacast:false,
    audioCaptureDefaults:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},
    videoCaptureDefaults:{resolution:P.h720.resolution},
    publishDefaults:{dtx:false,red:true,forceStereo:false,audioPreset:{maxBitrate:40000},simulcast:false,videoEncoding:{maxBitrate:1700000,maxFramerate:30},degradationPreference:"maintain-resolution"}
  });
  room.on(lk.RoomEvent.TrackSubscribed,(t)=>{
    if(t.kind===T.Kind.Audio){let a=document.getElementById("callAudio");if(a)a.remove();a=t.attach();a.id="callAudio";a.setAttribute("playsinline","");document.body.append(a);H.audio&&H.audio(a)}
    else if(t.kind===T.Kind.Video){H.vid&&H.vid(t.mediaStreamTrack)}
  });
  room.on(lk.RoomEvent.TrackUnsubscribed,(t)=>{if(t.kind===T.Kind.Video)H.vidOff&&H.vidOff();else{t.detach().forEach(a=>{if(a.id==="callAudio")a.remove()})}});
  room.on(lk.RoomEvent.TrackMuted,(pub,part)=>{if(pub.kind==="video"&&part!==room.localParticipant)H.vidOff&&H.vidOff()});
  room.on(lk.RoomEvent.TrackUnmuted,(pub,part)=>{if(pub.kind==="video"&&part!==room.localParticipant&&pub.track)H.vid&&H.vid(pub.track.mediaStreamTrack)});
  room.on(lk.RoomEvent.ParticipantDisconnected,()=>H.gone&&H.gone());
  room.on(lk.RoomEvent.ParticipantConnected,()=>H.back&&H.back());
  room.on(lk.RoomEvent.Reconnecting,()=>H.lost&&H.lost(true));
  room.on(lk.RoomEvent.Reconnected,()=>H.lost&&H.lost(false));
  room.on(lk.RoomEvent.Disconnected,()=>H.ended&&H.ended());
  room.on(lk.RoomEvent.AudioPlaybackStatusChanged,()=>{if(!room.canPlaybackAudio){H.blocked&&H.blocked();const f=()=>{room.startAudio().catch(()=>{})};window.addEventListener("pointerdown",f,{once:true})}});
  await room.connect(p.url,p.token,{autoSubscribe:true});
  await room.localParticipant.setMicrophoneEnabled(true);
  try{await room.startAudio()}catch(e){}
  window.__lkroom=room;
  if(room.remoteParticipants&&room.remoteParticipants.size)H.back&&H.back();
  return room;
}
function leave(room){try{room.disconnect()}catch(e){}if(window.__lkroom===room)window.__lkroom=null}
async function mute(room,m){try{await room.localParticipant.setMicrophoneEnabled(!m)}catch(e){}}
async function cam(room,on,face){
  if(!on){await room.localParticipant.setCameraEnabled(false);return null}
  const pub=await room.localParticipant.setCameraEnabled(true,{resolution:lk.VideoPresets.h720.resolution,facingMode:face||"user"});
  return pub&&pub.track?pub.track.mediaStreamTrack:null;
}
async function flip(room,face){
  const pub=room.localParticipant.getTrackPublication(lk.Track.Source.Camera);
  if(!pub||!pub.track)return null;
  await pub.track.restartTrack({facingMode:face,resolution:lk.VideoPresets.h720.resolution});
  return pub.track.mediaStreamTrack;
}
// what the camera really produced, what was really sent, what was really received (local, nothing is recorded or sent)
async function report(room){
  room=room||window.__lkroom;if(!room)return null;
  const o={captured:null,published:[],received:[]};
  const cp=room.localParticipant.getTrackPublication(lk.Track.Source.Camera),lt=cp&&cp.track;
  if(lt){const s=lt.mediaStreamTrack.getSettings();o.captured={w:s.width,h:s.height,fps:Math.round(s.frameRate||0),facing:s.facingMode||null};
    try{const sr=lt.sender&&await lt.sender.getStats();sr&&sr.forEach(r=>{if(r.type==="outbound-rtp"&&r.kind==="video")o.published.push({w:r.frameWidth,h:r.frameHeight,fps:Math.round(r.framesPerSecond||0),limit:r.qualityLimitationReason||"none",bytes:r.bytesSent})})}catch(e){}}
  for(const p of Array.from(room.remoteParticipants.values())){for(const pub of Array.from(p.trackPublications.values())){
    const t=pub.track;if(!t||t.kind!=="video")continue;const s=t.mediaStreamTrack.getSettings(),x={settings:{w:s.width,h:s.height}};
    try{const rr=t.receiver&&await t.receiver.getStats();rr&&rr.forEach(r=>{if(r.type==="inbound-rtp"&&r.kind==="video"){x.w=r.frameWidth;x.h=r.frameHeight;x.fps=Math.round(r.framesPerSecond||0);x.decoded=r.framesDecoded;x.loss=r.packetsLost}})}catch(e){}
    o.received.push(x)}}
  return o;
}
window.YKLK={enabled:()=>{try{return localStorage.getItem("yk_lk")!=="0"}catch(e){return true}},prep,join,leave,mute,cam,flip,report};
// optional overlay line (only with ?calldiag=1)
setInterval(async()=>{
  if(!diagOn()||!window.__lkroom)return;
  try{const r=await report(window.__lkroom);let b=document.getElementById("ykDiagLk");
    if(!b){b=document.createElement("div");b.id="ykDiagLk";b.style.cssText="position:fixed;bottom:4px;left:4px;right:4px;z-index:2147483647;pointer-events:none;font:11px/1.4 monospace;color:#fff;background:rgba(0,0,0,.65);padding:4px 6px;border-radius:6px;direction:ltr;white-space:pre-wrap";document.body.append(b)}
    const f=x=>x?(x.w||"?")+"x"+(x.h||"?")+"@"+(x.fps||"?"):"-";
    b.textContent="LiveKit relay\ncam captured "+f(r&&r.captured)+"\nsent "+((r&&r.published||[]).map(f).join(",")||"-")+" limit="+((r&&r.published[0]&&r.published[0].limit)||"-")+"\nreceived "+((r&&r.received||[]).map(f).join(",")||"-")}catch(e){}
},2000);
setInterval(()=>{if(!window.__lkroom){const b=document.getElementById("ykDiagLk");if(b)b.remove()}},3000);
})();
