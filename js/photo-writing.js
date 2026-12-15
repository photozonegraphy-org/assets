(function(){
'use strict';
window.pzgWriteDraft=async function(mode,target,initial=''){
 const notes=prompt('Review the facts and desired outcome. Only these notes go to AI. Remove names, contact details and any private information. Uses one Help AI request.',initial.slice(0,800));
 if(!notes?.trim())return;
 try{
  const r=await fetch('/ai-search/help-ai',{method:'POST',headers:{'Content-Type':'application/json','X-PZG-Help':'1'},body:JSON.stringify({action:'ask',request:crypto.randomUUID(),writing:mode,q:notes,path:location.pathname,save:false})});
  const d=await r.json();
  if(!d.draft)throw Error(d.error||d.turn?.answer||'AI draft unavailable.');
  if(!target.isConnected)return;
  if(confirm(d.draft+'\n\nReplace this field with the draft? Review it before saving or sending.')){
   target.value=d.draft.slice(0,target.maxLength>0?target.maxLength:2000);target.dispatchEvent(new Event('input',{bubbles:true}));target.focus();
  }
 }catch(e){alert(e.message);}
};
function bind(){
 for(const t of document.querySelectorAll('#mbxBody,#mbxMsg,textarea[name="note"][id^="n"]')){
  if(t.dataset.draftAi)continue;
  t.dataset.draftAi='yes';
  const b=document.createElement('button'),appeal=t.name==='note';
  b.type='button';b.className=appeal?'b':'mb-btn sm';b.textContent=appeal?'Draft appeal reply':'Draft from notes';
  b.onclick=()=>window.pzgWriteDraft(appeal?'appeal':'client',t);
  t.before(b);
 }
}
bind();
if(location.pathname.startsWith('/clients'))new MutationObserver(bind).observe(document.body,{childList:true,subtree:true});
})();