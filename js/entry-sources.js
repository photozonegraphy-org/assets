/* Shared photo sources and contest availability. */
(function(){
'use strict';
if(window.PZEntry)return;
const el=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
function button(text,click){
 const b=el('button',text);b.type='button';b.onclick=click;return b;
}
function block(){
 const box=el('section');box.className='pz-entry';box.setAttribute('data-pz-private','');
 box.append(el('style',`.pz-entry{display:grid;gap:9px;margin:12px 0;color:inherit;font:inherit;font-size:14px;line-height:1.45;min-width:0;overflow-wrap:anywhere}
.pz-entry div{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.pz-entry button,.pz-entry select,.pz-entry a{box-sizing:border-box;max-width:100%;border:1px solid #a8bfba;border-radius:11px;background:#f3faf7;color:#12614e;padding:9px 12px;cursor:pointer;font:inherit;text-decoration:none;white-space:normal}
.pz-entry button:hover,.pz-entry a:hover{background:#dbf6e9}.pz-entry button:disabled{opacity:.55}
.pz-entry .primary{color:white;background:#09674f}.pz-entry small{font-size:13px}.pz-entry[hidden],.pz-entry [hidden],.pz-entry:empty{display:none}`));return box;
}
async function request(url,body){
 const res=await fetch(url,{cache:'no-store',credentials:'same-origin',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const data=await res.json().catch(()=>null);
 if(!res.ok||!data||data.success===false)throw Object.assign(Error(data?.error||'Could not load files.'),{status:res.status});
 return data;
}
function sources(anchor,choose,raw=false){
 const box=block(),buttons=el('div'),picker=el('div');
 anchor.after(box);box.append(buttons,picker);
 let serial=0;
 for(const [service,label] of [['google','Google Drive'],['dropbox','Dropbox']]){
  const base='/cloud/integrations/'+service+'/';
  async function call(action,params={}){
   const {token}=await request('/cloud/api/tool-csrf.php');
   return request(base+'import.php',{action,csrf_token:token,...params});
  }
  function close(){serial++;picker.replaceChildren();}
  function error(e){
   picker.replaceChildren(el('small',e.message),button('Close',close));
   if(e.status===401||e.status===502){
    const a=el('a','Connect '+label);a.href=base+'connect.php?mode=import';a.target='_blank';a.rel='noopener';
    picker.append(a,el('small','After connecting, select '+label+' again.'));
   }
  }
  async function list(path=[],cursor=''){
   const id=++serial;
   picker.replaceChildren(el('small','Opening '+label+'…'),button('Cancel',close));
   try{
    const d=await call('list',{folder:path.at(-1)?.id||'',cursor});
    if(id!==serial||!box.isConnected)return;
    picker.replaceChildren(el('strong',path.at(-1)?.name||label),button('Close',close));
    if(path.length)picker.append(button('Up',()=>list(path.slice(0,-1))));
    const menu=el('select');menu.setAttribute('aria-label','Files in '+label);
    const files=d.items.filter(f=>f.dir||/\.(jpe?g|png|webp)$/i.test(f.name)||raw&&/\.(tiff?|cr[23]|dng|arw|nef|raf|orf|rw2)$/i.test(f.name));
    files.forEach((f,i)=>menu.add(new Option((f.dir?'Folder · ':'')+f.name,i)));
    if(files.length)picker.append(menu,button('Open',async()=>{
     const f=files[+menu.value];if(f.dir)return list([...path,f]);
     if(!f.size||f.size>(raw?90:50)*1048576)return error(Error('Choose a smaller photo.'));
     const op=++serial;picker.replaceChildren(el('small','Reading '+f.name+'…'),button('Cancel',close));
     try{
      const {access}=await call('token');
      if(op!==serial)return;
      const drop=service==='dropbox',headers={Authorization:'Bearer '+access};
      if(drop)headers['Dropbox-API-Arg']=JSON.stringify({path:f.id});
      const res=await fetch(drop?'https://content.dropboxapi.com/2/files/download':'https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(f.id)+'?alt=media',{headers,method:drop?'POST':'GET',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok)throw Error('Could not download this file. Reconnect and try again.');
      const blob=await res.blob();if(!blob.size||blob.size!==+f.size)throw Error('The file changed. Select it again.');
      if(op!==serial||!box.isConnected)return;
      const ext=f.name.split('.').pop().toLowerCase();
      const type=({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'})[ext]||blob.type;
      picker.replaceChildren();await choose(new File([blob],f.name,{type}));
     }catch(e){if(op===serial)error(e);}
    }));
    else picker.append(el('small','No supported photos in this folder.'));
    if(d.next)picker.append(button('More files',()=>list(path,d.next)));
    if(cursor)picker.append(button('First page',()=>list(path)));
   }catch(e){if(id===serial)error(e);}
  }
  buttons.append(button(label,()=>list()));
 }
}
let cache=null,at=0,flight;
function available(force=false){
 if(!force&&cache&&Date.now()-at<8000)return Promise.resolve(cache);
 if(!flight)flight=request('/contests/available.php').then(d=>{at=Date.now();cache=d;return d;}).finally(()=>flight=null);
 return flight;
}
function url(c){return '/contests/upload/'+encodeURIComponent(c.slug);}
function chooser(anchor,state,blocked,keywords=()=>[]){
 const box=block(),open=button('Participate in contest',()=>{state.expanded=true;paint();}),form=el('div'),msg=el('small');
 box.hidden=true;box.append(open,form,msg);anchor.after(box);
 let seen='',timer;
 const limited=()=>typeof blocked==='function'?blocked():blocked;
 function paint(){
  if(!cache)return;
  const now=cache.now+(Date.now()-at)/1000;
  const options=cache.items.filter(c=>c.deadline>=now);
  const selected=options.find(c=>c.slug===state.slug);
  if(state.slug&&!selected){state.slug='';msg.textContent='This contest closed or became unavailable. Your gallery upload can continue.';}
  box.hidden=!options.length&&!msg.textContent;
  open.hidden=!options.length||!!state.expanded;
  form.replaceChildren();
  if(!options.length||!state.expanded)return;
  const select=el('select');select.setAttribute('aria-label','Select a contest');
  select.add(new Option('Skip · Gallery only',''));
  const words=keywords().map(x=>String(x).trim().toLowerCase()).filter(x=>x.length>2);
  for(const c of options){
   const match=words.some(w=>[c.name,...c.categories].join(' ').toLowerCase().includes(w));
   select.add(new Option((match?'Suggested · ':'')+c.name,c.slug));
  }
  select.value=state.slug||'';
  select.onchange=()=>{state.slug=select.value;msg.textContent='';paint();};
  form.append(select);
  if(selected){
   state.contest=selected;
   form.append(el('small',[selected.payment?'Payment required · '+selected.fee:selected.type==='paid'?'Fee covered':selected.type==='pro_only'?'Pro members':'Free entry',new Date(selected.deadline*1000).toLocaleString(),selected.left==null?'':selected.left+' spots left',selected.categories.join(', ')].filter(Boolean).join(' · ')));
   const a=el('a',limited()?'Enter on contest page':'Open contest separately');a.href=url(selected);a.target='_blank';a.rel='noopener';
   if(!limited())form.append(el('small','Your gallery allowance applies. After saving, continue to review the contest rules and confirm entry separately.'));
   form.append(a);
  }
 }
 async function tick(){
  clearTimeout(timer);
  if(!box.isConnected){document.removeEventListener('visibilitychange',tick);return;}
  if(document.hidden)return;
  try{
   const d=await available(),sig=JSON.stringify([d.items,limited()]);
   if(sig!==seen||d.items.some(c=>c.deadline<=d.now+(Date.now()-at)/1000)){seen=sig;paint();}
  }catch{seen='';form.replaceChildren();open.hidden=true;if(state.slug){state.slug='';box.hidden=false;msg.textContent='Could not confirm contest availability. Gallery upload only.';}}
  timer=setTimeout(tick,10000);
 }
 document.addEventListener('visibilitychange',tick);tick();
}
function open(c,file,title,fromGallery){
 if(!file){window.open(url(c),'_blank','noopener');return true;}
  const nonce=crypto.randomUUID();
  const win=window.open(url(c)+'#from-gallery='+nonce,'_blank');
  if(!win)return false;
  function receive(e){
   if(e.origin!==location.origin||e.source!==win||e.data?.request!==nonce)return;
   win.postMessage({nonce,file,title,fromGallery},location.origin);window.removeEventListener('message',receive);
  }
  window.addEventListener('message',receive);setTimeout(()=>window.removeEventListener('message',receive),300000);
 return true;
}
function saved(state,file,title,host){
 if(!state?.slug||!file||!state.contest)return false;
 const c=state.contest;
 const b=block(),text=el('strong','Gallery saved · Contest entry still needs confirmation'),row=el('div');
 const link=button('Continue to '+c.name,async()=>{
  if(!open(c,file,title,true))text.textContent='Allow this tab to open the contest entry page.';
 });
 link.className='primary';
 row.append(link,button('Done',()=>{b.remove();location.reload();}));
 b.append(text,el('small','Keep this tab open until the photo appears. If payment redirects you, reselect the photo and leave gallery submission unchecked. Your gallery upload has already counted toward your allowance.'),row);
 b.style.cssText='position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:2147483646;width:min(420px,92vw);box-sizing:border-box;background:white;color:#162b31;border-radius:18px;box-shadow:0 12px 44px #0003;padding:18px';
 if(host){b.style.cssText='';host.prepend(b);}else document.body.append(b);
 available(true).then(d=>{if(!d.items.some(x=>x.slug===c.slug)){text.textContent='Gallery saved. Contest entry is no longer available.';link.disabled=true;}}).catch(()=>{});
 return true;
}
function receive(pick){
 const key=location.hash.match(/^#from-gallery=([a-f0-9-]{36})$/)?.[1];
 if(!key||!window.opener)return;
 const parent=window.opener;
 window.addEventListener('message',function accept(e){
  if(e.origin!==location.origin||e.source!==parent||e.data?.nonce!==key||!(e.data.file instanceof File))return;
  window.removeEventListener('message',accept);window.opener=null;
  history.replaceState(null,'',location.pathname+location.search);
  document.getElementById('title').value=String(e.data.title||'').slice(0,180);
  const cb=document.getElementById('alsoGallery');
  if(cb&&e.data.fromGallery){cb.checked=false;cb.dispatchEvent(new Event('change'));}
  pick(e.data.file);
 });
 parent.postMessage({request:key},location.origin);
}
function existing(anchor,pick){
 const box=block(),menu=el('div');anchor.after(box);
 async function call(data){
  const r=await fetch('/contests/gallery-source.php',{method:'POST',body:new URLSearchParams({csrf:window.PZ.csrf,...data})});
  if(!r.ok)throw Error('Gallery unavailable. Choose a local copy instead.');
  return r.json();
 }
 const showError=e=>menu.replaceChildren(el('small',e.message));
 async function browse(before){
  menu.replaceChildren(el('small','Loading available originals…'));
  const d=await call(before?{before}:{});
  const select=el('select');select.setAttribute('aria-label','Your approved gallery photos');
  for(const f of d.items)select.add(new Option(f.title||f.orig_name,f.id));
  menu.replaceChildren(button('Close',()=>menu.replaceChildren()));
  if(d.items.length)menu.append(select,button('Use original',async()=>{
   try{
    const f=await call({id:select.value});menu.replaceChildren(el('small','Loading your photo…'));
    const res=await fetch(f.url,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('Original unavailable. Choose a local copy.');
    const file=new File([await res.blob()],f.name||'photo.jpg',{type:res.headers.get('Content-Type')||''});
    pick(file,f.title);menu.replaceChildren();
   }catch(e){showError(e);}
  }));
  else menu.append(el('small','No approved photos with retained originals available.'));
  if(d.more)menu.append(button('Next',()=>browse(d.items.at(-1).id).catch(showError)));
 }
 box.append(button('Choose from my gallery',()=>browse().catch(showError)),menu);
}
window.PZEntry={chooser,sources,saved,receive,existing,available,open};
})();
