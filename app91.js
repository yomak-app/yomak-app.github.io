/* v104: birth date (with its own audience, default only me) added to the profile info editor. */
(function(){
if(typeof piEdit!=="function"||typeof formModal!=="function")return;
const AUD={public:"عام",friends:"الأصدقاء",me:"أنا فقط"};
const FIELDS=[["piWork","work"],["piStudy","study"],["piHome","hometown"],["piRel","relationship"],["piWeb","website"],["piBd","birthdate"]];
const REL={single:"أعزب/عزباء",engaged:"مخطوب/ة",married:"متزوج/ة"};
const aud=(p,f)=>{const v=(p.privacy||{})[f];return AUD[v]?v:(f==="birthdate"?"me":"friends")};
window.piEdit=function(){
 const me=cs().uid,p=cl.pi[me]||{};
 const sel=(id,f)=>'<select id="'+id+'_a" class="input" style="margin-top:4px">'+Object.keys(AUD).map(k=>'<option value="'+k+'"'+(aud(p,f)===k?" selected":"")+">"+AUD[k]+"</option>").join("")+"</select>";
 formModal("معلومات عني",'<p class="muted">اختار مين يشوف كل معلومة: الكل، الأصدقاء، أو أنت بس.</p>'+inp("piWork","الشغل",p.work||"",{max:80})+sel("piWork","work")+inp("piStudy","الدراسة",p.study||"",{max:80})+sel("piStudy","study")+inp("piHome","البلد الأصلية",p.hometown||"",{max:80})+sel("piHome","hometown")+'<label class="lbl">الحالة الاجتماعية</label><select id="piRel" class="input"><option value="">—</option>'+Object.keys(REL).map(k=>'<option value="'+k+'"'+(p.relationship===k?" selected":"")+">"+REL[k]+"</option>").join("")+"</select>"+sel("piRel","relationship")+inp("piWeb","الموقع",p.website||"",{max:120})+sel("piWeb","website")+inp("piBd","تاريخ الميلاد",p.birthdate||"",{type:"date"})+sel("piBd","birthdate"),async()=>{
  try{await ensureProfile();const privacy={};FIELDS.forEach(x=>{const e=document.getElementById(x[0]+"_a");privacy[x[1]]=e&&AUD[e.value]?e.value:(x[1]==="birthdate"?"me":"friends")});
   let bd=val("piBd");if(bd&&(!/^\d{4}-\d{2}-\d{2}$/.test(bd)||bd<"1900-01-01"||bd>new Date().toISOString().slice(0,10))){msg("تاريخ الميلاد غير صحيح");return false}
   await sb("/rest/v1/profile_info?on_conflict=user_id",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:{user_id:me,work:val("piWork"),study:val("piStudy"),hometown:val("piHome"),relationship:val("piRel")||null,website:val("piWeb"),birthdate:bd||null,privacy:privacy,updated_at:new Date().toISOString()}});
   closeModal();delete cl.pi[me];msg("تم ✅");renderPage()}catch(e){msg(sbErr(e).slice(0,90))}return false},{save:"حفظ"})};
})();
