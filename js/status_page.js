/* status_page.js - the Check now button of /status. Turnstile first, then one POST to /status_check.php. */
(function(){
  var w=document.getElementById('stWrap'),btn=document.getElementById('stCheck'),msg=document.getElementById('stMsg');
  if(!w||!btn)return;
  var wid=null,busy=false;
  function say(t){msg.textContent=t;msg.hidden=!t}
  function box(){var b=document.getElementById('stCf');if(!b){b=document.createElement('div');b.id='stCf';b.className='st-cf';w.querySelector('.st-top').after(b)}return b}
  function apply(d){
    var ok=d.all,top=document.getElementById('stTop'),bad=[];
    Object.keys(d.comps).forEach(function(k){var c=d.comps[k];if(!c.ok)bad.push(c.label);
      var li=w.querySelector('li[data-k="'+k+'"] .st-state');if(li){li.className='st-state '+(c.ok?'ok':'bad');li.textContent=c.ok?'Operational':'Not answering'}});
    top.className='st-top '+(ok?'ok':'bad');
    document.getElementById('stTopT').textContent=ok?'All systems are running normally':bad.join(', ')+' may be slow or down';
    var t=new Date(d.ts*1000);document.getElementById('stWhen').textContent='Checked just now ('+t.toLocaleTimeString()+')';
  }
  function send(token){
    fetch('/status_check.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:token}),credentials:'same-origin'})
      .then(function(r){return r.json().catch(function(){return{ok:false,error:'Something went wrong.'}})})
      .then(function(d){ if(d&&d.ok){apply(d);say('')} else say((d&&d.error)||'Something went wrong.') })
      .catch(function(){say('Could not reach the server. Please try again.')})
      .then(function(){busy=false;btn.disabled=false;btn.textContent='Check now';if(wid!==null&&window.turnstile)try{turnstile.remove(wid)}catch(e){};wid=null;var b=document.getElementById('stCf');if(b)b.remove()});
  }
  btn.addEventListener('click',function(){
    if(busy)return;
    if(!window.turnstile){say('The security check is still loading. Please try again in a moment.');return}
    busy=true;btn.disabled=true;btn.textContent='Checking...';say('');
    wid=turnstile.render(box(),{sitekey:w.getAttribute('data-sitekey'),callback:send,
      'error-callback':function(){say('The security check failed. Please try again.');busy=false;btn.disabled=false;btn.textContent='Check now'},
      'expired-callback':function(){}});
  });
})();
