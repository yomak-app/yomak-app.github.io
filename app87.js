/* v99: per-field privacy for profile info (public / friends / only me). Reads go through the server function get_profile_info, which masks fields by audience. Default audience: friends. */
(function(){
if(typeof piLoad!=="function"||typeof piEdit!=="function")return;
const FIELDS=[["piWork","work","الشغل"],["piStudy","study","الدراسة"],["piHome","hometown","البلد الأصلية"],["piRel","relationship","الحالة الاجتماعية"],["piWeb","website","الموقع"]];
const AUD={public:"عام",friends:"الأصدقاء",me:"أنا فقط"};
const aud=(p,f)=>{const v=(p.privacy||{})[f];return AUD[v]?v:"friends"};
window.piLoad=async function(uid){
  try{const r=await sb("/rest/v1/rpc/get_profile_info",{method:"POST",body:{u:uid}});cl.pi[uid]=(r&&typeof r==="object"&&!Array.isArray(r))?r:{};
    const n=await sb("/rest/v1/rpc/friend_count",{method:"POST",body:{u:uid}}).catch(()=>0);
    cl.pi[uid]._fr=new Array(Number(n)||0);
    cl.pi[uid]._mut=(cs()&&uid!==cs().uid)?((await sb("/rest/v1/rpc/mutual_friends",{method:"POST",body:{other:uid}}).catch(()=>[]))||[]).length:0;
  }catch(e){cl.pi[uid]={_fr:[]}}
  renderPage()};
window.piEdit=function(){
  const me=cs().uid,p=cl.pi[me]||{};
  const sel=(id,f)=>'<select id="'+id+'_a" class="input" style="margin-top:4px">'+Object.keys(AUD).map(k=>'<option value="'+k+'"'+(aud(p,f)===k?" selected":"")+'>'+AUD[k]+'</option>').join("")+'</select>';
  const relOpts='<label class="lbl">الحالة الاجتماعية</label><select id="piRel" class="input"><option value="">—</option>'+Object.keys(piRel).map(k=>'<option value="'+k+'"'+(p.relationship===k?" selected":"")+'>'+piRel[k]+'</option>').join("")+'</select>'+sel("piRel","relationship");
  formModal("معلومات عني",'<p class="muted">اختار مين يشوف كل معلومة: الكل، الأصدقاء، أو أنت بس.</p>'+inp("piWork","الشغل",p.work||"",{max:80})+sel("piWork","work")+inp("piStudy","الدراسة",p.study||"",{max:80})+sel("piStudy","study")+inp("piHome","البلد الأصلية",p.hometown||"",{max:80})+sel("piHome","hometown")+relOpts+inp("piWeb","الموقع",p.website||"",{max:120})+sel("piWeb","website"),async()=>{
    try{await ensureProfile();const privacy={};FIELDS.forEach(x=>{const e=document.getElementById(x[0]+"_a");privacy[x[1]]=e&&AUD[e.value]?e.value:"friends"});
      await sb("/rest/v1/profile_info?on_conflict=user_id",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{user_id:me,work:val("piWork"),study:val("piStudy"),hometown:val("piHome"),relationship:val("piRel")||null,website:val("piWeb"),privacy:privacy,updated_at:new Date().toISOString()}});
      closeModal();delete cl.pi[me];msg("تم ✅");renderPage()}catch(e){msg(sbErr(e).slice(0,90))}return!1},{save:"حفظ"})};
})();
