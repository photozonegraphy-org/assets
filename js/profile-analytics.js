/* =========================================================================
   profile-analytics.js
   CDN: https://cdn.photozonegraphy.com/js/profile-analytics.js
   Used by profile-analytics.php. Expects these globals to already be
   defined by the page's small inline <script> block before this file
   loads: IS_VER, UNAME, UID, BGSUF, INIT_BG, CD (chart data object).
   ========================================================================= */

const LS = 'pzg_ana_v3';
const DEF = {theme:'light',ac:'#2f6fed',ac2:'#1e5dd4',bgOp:85,txtBoost:0,blur:18,compact:false,sbHidden:false,cardAlpha:78,fontSize:14,fontFamily:'system'};
function gS(){try{return Object.assign({},DEF,JSON.parse(localStorage.getItem(LS)||'{}'))}catch{return{...DEF}}}
function sS(p){const s=Object.assign(gS(),p);localStorage.setItem(LS,JSON.stringify(s));return s}

function applyAll(s){
  applyThemeDOM(s.theme);
  applyAccentDOM(s.ac,s.ac2);
  applyBgOpDOM(s.bgOp);
  applyTxtBoostDOM(s.txtBoost);
  applyBlurDOM(s.blur);
  applyCardAlphaDOM(s.cardAlpha??78);
  applyFontDOM(s.fontFamily||'system');
  applyFontSize(s.fontSize||14);
  if(INIT_BG) applyBgImg(INIT_BG, s.bgOp);
  if(IS_VER) applyCompactDOM(s.compact);
  if(s.sbHidden) hideSb(false);
  syncUI(s);
}

function syncUI(s){
  document.querySelectorAll('.tsw').forEach(el=>{
    const m=el.className.match(/tsw-(\w+)/);
    el.classList.toggle('on', m && m[1]===s.theme);
  });
  document.querySelectorAll('.asw:not(.locked)').forEach(el=>el.classList.toggle('on',el.dataset.a===s.ac));
  const bo=document.getElementById('bgOp');
  if(bo){bo.value=s.bgOp;const bov=document.getElementById('bgOpVal');if(bov)bov.textContent=s.bgOp+'%'}
  const tb=document.getElementById('txtBoost');
  if(tb){tb.value=s.txtBoost;const tbv=document.getElementById('txtBoostVal');if(tbv)tbv.textContent=s.txtBoost}
  const br=document.getElementById('blurRange');
  if(br){br.value=s.blur;const brv=document.getElementById('blurVal');if(brv)brv.textContent=s.blur+'px'}
  const ca=document.getElementById('cardAlpha');
  if(ca){const v=s.cardAlpha??78;ca.value=v;const cav=document.getElementById('cardAlphaVal');if(cav)cav.textContent=v+'%'}
  const fs=document.getElementById('fsRange');
  if(fs){fs.value=s.fontSize||14;const fsv=document.getElementById('fsVal');if(fsv)fsv.textContent=(s.fontSize||14)+'px'}
  const ff=s.fontFamily||'system';
  document.querySelectorAll('[id^="ff-"]').forEach(b=>b.classList.toggle('ff-active',b.id==='ff-'+ff));
  const tc=document.getElementById('togCompact');if(tc)tc.checked=!!s.compact;
  if(s.sbHidden){document.getElementById('sb').classList.add('gone');document.getElementById('main').classList.add('sb-gone')}
  else{document.getElementById('sb').classList.remove('gone');document.getElementById('main').classList.remove('sb-gone')}
}

function setTheme(t){sS({theme:t});applyThemeDOM(t);
  document.querySelectorAll('.tsw').forEach(el=>{const m=el.className.match(/tsw-(\w+)/);el.classList.toggle('on',m&&m[1]===t)})}
const OVR={dark:'8,12,20',light:'238,241,247',dim:'17,24,38',forest:'7,16,11',ocean:'3,15,30',rose:'21,10,14'};
function applyThemeDOM(t){
  document.documentElement.setAttribute('data-theme',t);
  document.documentElement.style.setProperty('--_ovr',OVR[t]||OVR.dark);
}

function setAccent(btn){const a=btn.dataset.a,a2=btn.dataset.a2;sS({ac:a,ac2:a2});applyAccentDOM(a,a2);
  document.querySelectorAll('.asw:not(.locked)').forEach(el=>el.classList.toggle('on',el.dataset.a===a))}
function applyAccentDOM(a,a2){
  document.documentElement.style.setProperty('--ac',a);
  document.documentElement.style.setProperty('--ac2',a2||a);
  const h=parseInt(a.slice(1),16);
  document.documentElement.style.setProperty('--ac-rgb',`${(h>>16)&255},${(h>>8)&255},${h&255}`);
}
function applyBgOp(v){sS({bgOp:+v});document.getElementById('bgOpVal').textContent=v+'%';applyBgOpDOM(v)}
function applyBgOpDOM(v){document.documentElement.style.setProperty('--bg-op',v/100)}
function applyTxtBoost(v){sS({txtBoost:+v});document.getElementById('txtBoostVal').textContent=v;applyTxtBoostDOM(v)}
function applyTxtBoostDOM(v){document.documentElement.style.filter=+v>0?`contrast(${1+(+v)*0.012})`:''}
function applyBlur(v){sS({blur:+v});document.getElementById('blurVal').textContent=v+'px';applyBlurDOM(v)}
function applyBlurDOM(v){document.documentElement.style.setProperty('--blur',`blur(${v}px)`)}
function applyCardAlpha(v){
  const n=+v;sS({cardAlpha:n});
  document.documentElement.style.setProperty('--ca',n/100);
  const el=document.getElementById('cardAlphaVal');if(el)el.textContent=n+'%';
}
function applyCardAlphaDOM(v){document.documentElement.style.setProperty('--ca',(+v)/100)}
function applyBgImg(url,op){
  const el=document.getElementById('bgLayer');
  el.style.backgroundImage=url?`url('${url}')`:''
  el.classList.toggle('on',!!url);
  if(url) applyBgOpDOM(op||85);
  const g=document.getElementById('grpBgOp');if(g)g.style.display=url?'':'none';
  const rb=document.getElementById('removeBgBtn');if(rb)rb.style.display=url?'':'none';
}
function applyCompact(c){sS({compact:c});applyCompactDOM(c)}
function applyCompactDOM(c){
  const sb=document.getElementById('sb');const m=document.getElementById('main');
  sb.classList.toggle('compact',c);
  m.classList.toggle('compact',c && !m.classList.contains('sb-gone'));
}
function hideSb(save=true){
  document.getElementById('sb').classList.add('gone');
  document.getElementById('main').classList.add('sb-gone');
  document.getElementById('main').classList.remove('compact');
  if(save) sS({sbHidden:true});
}
function showSb(save=true){
  const sb=document.getElementById('sb');
  sb.classList.remove('gone');
  document.getElementById('main').classList.remove('sb-gone');
  if(save) sS({sbHidden:false});
  const s=gS();if(s.compact)applyCompactDOM(true);
}
function sbDesktopToggle(){const s=gS();if(s.sbHidden)showSb();else hideSb()}
function sbOpen(){
  document.getElementById('sb').classList.remove('gone');
  document.getElementById('sb').classList.add('mob-open');
  document.getElementById('sbOv').classList.add('on');
}
function sbClose(){
  document.getElementById('sb').classList.remove('mob-open');
  document.getElementById('sbOv').classList.remove('on');
}

function sbScroll(btn){
  // Lazy sections (Content performance / Reach by source / Per-photo
  // detail) are handled by their own dedicated click listener below,
  // which is wired up in addition to this handler — see "LAZY SECTION
  // WIRING" near the bottom. For pre-rendered sections (everything
  // else), this scrolls to the existing anchor as before.
  if (btn.dataset.lazy) return;
  const id=btn.dataset.sec;const el=document.getElementById(id);
  if(!el)return;
  window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-62,behavior:'smooth'});
  document.querySelectorAll('.sb-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  if(window.innerWidth<=820)sbClose();
}

(function(){
  const secs=['sec-overview','sec-stats','sec-followers','sec-engagement','sec-views','sec-photos','sec-audience','sec-recent'];
  const btns=document.querySelectorAll('.sb-btn[data-sec]');
  const io=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        btns.forEach(b=>{b.classList.toggle('active',b.dataset.sec===e.target.id)});
      }
    });
  },{threshold:.3});
  secs.forEach(id=>{const el=document.getElementById(id);if(el)io.observe(el)});
})();

function spToggle(){const p=document.getElementById('sp');p.classList.toggle('open');document.getElementById('spBtn').classList.toggle('on',p.classList.contains('open'))}
const FONT_NAMES={system:'System UI',inter:'Inter',poppins:'Poppins',nunito:'Nunito',lato:'Lato',georgia:'Georgia',merriweather:'Merriweather',mono:'Monospace'};
const FONT_MAP={
  system:'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
  inter:'"Inter","Segoe UI",Roboto,sans-serif',
  mono:'ui-monospace,"SF Mono",Menlo,Consolas,monospace',
  georgia:'Georgia,"Times New Roman",serif',
  nunito:'"Nunito","Segoe UI",Roboto,sans-serif',
  poppins:'"Poppins","Segoe UI",Roboto,sans-serif',
  lato:'"Lato","Segoe UI",Roboto,sans-serif',
  merriweather:'"Merriweather",Georgia,serif',
};
function setFont(f){
  sS({fontFamily:f});
  applyFontDOM(f);
  document.querySelectorAll('[id^="ff-"]').forEach(b=>b.classList.toggle('ff-active',b.id==='ff-'+f));
  const lbl=document.getElementById('currentFontLabel');if(lbl)lbl.textContent=FONT_NAMES[f]||'Change font';
  const wrap=document.getElementById('fontPickerWrap');if(wrap)wrap.style.display='none';
  const ch=document.getElementById('fontPickerChevron');if(ch)ch.style.transform='';
}
function applyFontDOM(f){
  const ff=FONT_MAP[f]||FONT_MAP.system;
  document.documentElement.style.setProperty('--ff',ff);
  document.body.style.fontFamily=ff;
}
function applyFontSize(v){
  const n=+v;
  sS({fontSize:n});
  document.documentElement.style.setProperty('--fs-base',n+'px');
  document.body.style.fontSize=n+'px';
  const fsVal=document.getElementById('fsVal');if(fsVal)fsVal.textContent=n+'px';
  const fsRange=document.getElementById('fsRange');if(fsRange&&fsRange.value!=n)fsRange.value=n;
}
function toggleFontPicker(btn){
  const wrap=document.getElementById('fontPickerWrap');if(!wrap)return;
  const open=wrap.style.display==='flex';
  wrap.style.display=open?'none':'flex';
  const ch=document.getElementById('fontPickerChevron');
  if(ch)ch.style.transform=open?'':'rotate(180deg)';
}
function drawSparkline(elId, data, cssColor){
  const el=document.getElementById(elId);if(!el)return;
  if(!data||data.length===0){el.style.display='none';return}
  const resolved=cssColor.startsWith('rgba')
    ? cssColor
    : getComputedStyle(document.documentElement).getPropertyValue(cssColor.replace('var(','').replace(')','').trim())||'rgba(47,111,237,.4)';
  const vals=data.map(d=>typeof d==='object'?(d.cnt||0):+d);
  const mx=Math.max(...vals,1);
  const pts=vals.slice(-14);
  el.innerHTML=pts.map((v,i)=>{
    const h=Math.max(3,Math.round((v/mx)*34));
    const op=0.3+0.7*(i/pts.length);
    return `<div class="spark-bar" style="height:${h}px;opacity:${op}" title="${v}"></div>`;
  }).join('');
  el.style.setProperty('--spark-c', resolved);
}

(function animateRings(){
  const rings=document.querySelectorAll('.ring-fg[data-pct]');
  const io=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(!e.isIntersecting)return;
      const el=e.target,pct=parseFloat(el.dataset.pct)||0;
      const offset=251-(251*pct/100);
      setTimeout(()=>{el.style.strokeDashoffset=offset},100);
      io.unobserve(el);
    });
  },{threshold:.3});
  rings.forEach(r=>io.observe(r));
})();

const LAYOUT_KEY='pzg_dash_layout_v1';
let dragSrc=null;

function saveDashLayout(){
  const grid=document.getElementById('dashGrid');if(!grid)return;
  const order=[...grid.children].map(el=>el.dataset.block).filter(Boolean);
  const spans={};
  [...grid.children].forEach(el=>{
    if(el.dataset.block){
      spans[el.dataset.block]=el.classList.contains('span-full')?'full':el.classList.contains('span-2')?'2':'1';
    }
  });
  localStorage.setItem(LAYOUT_KEY,JSON.stringify({order,spans}));
}

function loadDashLayout(){
  try{
    const raw=localStorage.getItem(LAYOUT_KEY);if(!raw)return;
    const {order,spans}=JSON.parse(raw);
    const grid=document.getElementById('dashGrid');if(!grid)return;
    const blocks={};
    [...grid.children].forEach(el=>{if(el.dataset.block)blocks[el.dataset.block]=el});
    order.forEach(id=>{if(blocks[id])grid.appendChild(blocks[id])});
    Object.entries(spans||{}).forEach(([id,sp])=>{
      const el=blocks[id];if(!el)return;
      el.classList.remove('span-2','span-full');
      if(sp==='2')el.classList.add('span-2');
      else if(sp==='full')el.classList.add('span-full');
    });
  }catch(e){}
}
function resetDashLayout(){
  localStorage.removeItem(LAYOUT_KEY);location.reload()}
function cycleSpan(el){
  if(el.classList.contains('span-full')){el.classList.remove('span-full')}
  else if(el.classList.contains('span-2')){el.classList.remove('span-2');el.classList.add('span-full')}
  else{el.classList.add('span-2')}
  saveDashLayout();
}

function initDragDrop(){
  const grid=document.getElementById('dashGrid');if(!grid)return;
  grid.addEventListener('dragstart',e=>{
    const block=e.target.closest('.dash-block');if(!block)return;
    dragSrc=block;block.classList.add('dragging');
    e.dataTransfer.effectAllowed='move';
  });
  grid.addEventListener('dragend',e=>{
    const block=e.target.closest('.dash-block');if(block)block.classList.remove('dragging');
    document.querySelectorAll('.dash-block').forEach(b=>b.classList.remove('drag-over'));
    dragSrc=null;saveDashLayout();
  });
  grid.addEventListener('dragover',e=>{
    e.preventDefault();e.dataTransfer.dropEffect='move';
    const block=e.target.closest('.dash-block');
    if(block&&block!==dragSrc){
      document.querySelectorAll('.dash-block').forEach(b=>b.classList.remove('drag-over'));
      block.classList.add('drag-over');
    }
  });
  grid.addEventListener('drop',e=>{
    e.preventDefault();
    const target=e.target.closest('.dash-block');
    if(!target||!dragSrc||target===dragSrc)return;
    target.classList.remove('drag-over');
    const allBlocks=[...grid.children];
    const srcIdx=allBlocks.indexOf(dragSrc);
    const tgtIdx=allBlocks.indexOf(target);
    if(srcIdx<tgtIdx)target.after(dragSrc);
    else target.before(dragSrc);
    saveDashLayout();
  });
  document.querySelectorAll('.block-drag-handle').forEach(h=>{
    h.addEventListener('mousedown',e=>{
      e.stopPropagation();
      const block=h.closest('.dash-block');
      if(block) block.draggable=true;
    });
  });
  document.addEventListener('mouseup',()=>{
    document.querySelectorAll('.dash-block[draggable="true"]').forEach(b=>b.draggable=false);
  });
}

function resetSettings(){localStorage.removeItem(LS);location.reload()}
let pvOff=0,pvLoading=false,pvDone=false;

function buildViewerItem(v){
  const isReg=!!v.is_registered;
  const tag=isReg?'a':'div';
  const href=isReg?` href="/profile/${escH(v.viewer_username)}"`:'';
  return `<${tag}${href} class="pv-item${!isReg?' pv-guest':''}">
    <div class="pv-ava">${v.viewer_avatar?`<img src="${escH(v.viewer_avatar)}" alt="">`:`<i class="fa-solid fa-${isReg?'user':'globe'}"></i>`}</div>
    <div style="min-width:0">
      <div class="pv-name">${isReg?escH(v.viewer_name):'Guest visitor'}${v.viewer_is_verified?'<i class="fa-solid fa-circle-check" style="color:var(--ac);font-size:10px;flex-shrink:0;margin-left:4px"></i>':''}</div>
      <div class="pv-sub">${isReg?('@'+escH(v.viewer_username)):(v.viewer_country?escH(v.viewer_country):'Not signed in')}</div>
    </div>
    <div class="pv-time">${timeAgo(v.viewed_at)}</div>
  </${tag}>`;
}

async function loadProfileViewers(initial=false){
  if(pvLoading||(pvDone&&!initial))return;
  if(initial){pvOff=0;pvDone=false;}
  pvLoading=true;
  const list=document.getElementById('viewersList');
  const lmWrap=document.getElementById('viewersLM');
  const btn=document.getElementById('viewersLMBtn');
  const spin=document.getElementById('viewersLMSpin');
  if(initial&&list){list.innerHTML='<div style="text-align:center;color:var(--tx3);font-size:13px;padding:12px"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Loading viewers…</div>';}
  if(btn)btn.style.display='none';
  if(spin)spin.style.display='block';
  try{
    const url=`get_profile_views?user_id=${UID}&offset=${pvOff}`;
    const r=await fetch(url);
    const d=await r.json();
    if(!d.success)throw new Error(d.error||'Request failed');
    if(!d.is_owner_verified){
      if(list)list.innerHTML='<div style="text-align:center;color:var(--tx3);font-size:13px;padding:12px">Verified members can see profile viewers</div>';
      pvDone=true;if(lmWrap)lmWrap.style.display='none';return;
    }
    const views=d.views||[];
    if(initial&&list)list.innerHTML='';
    if(views.length>0){
      views.forEach(v=>{if(list)list.insertAdjacentHTML('beforeend',buildViewerItem(v))});
      pvOff+=views.length;
      pvDone=!d.has_more;
    } else if(initial&&list){
      list.innerHTML='<div style="text-align:center;color:var(--tx3);font-size:13px;padding:12px">No profile views recorded yet</div>';
      pvDone=true;
    }
    if(lmWrap)lmWrap.style.display=pvDone?'none':'flex';
    if(btn&&!pvDone)btn.style.display='inline-block';
  }catch(err){
    console.error('Viewers error:',err);
    if(initial&&list)list.innerHTML=`<div style="text-align:center;color:var(--tx3);font-size:13px;padding:12px"><i class="fa-solid fa-triangle-exclamation" style="color:var(--red);margin-right:6px"></i>Could not load viewers</div>`;
    if(btn)btn.style.display='inline-block';
  }finally{pvLoading=false;if(spin)spin.style.display='none';}
}
function loadMoreViewers(){loadProfileViewers(false)}
const cuObs=new IntersectionObserver(entries=>{
  entries.forEach(e=>{
    if(!e.isIntersecting)return;
    const el=e.target,tgt=parseFloat(el.dataset.target)||0,isF=el.dataset.float==='1';
    const dur=1100,t0=performance.now();
    const tick=now=>{const p=Math.min((now-t0)/dur,1),ease=1-Math.pow(1-p,3);
      el.textContent=isF?(tgt*ease).toFixed(1):Math.floor(tgt*ease).toLocaleString();
      if(p<1)requestAnimationFrame(tick);else el.textContent=isF?tgt.toFixed(1):tgt.toLocaleString()};
    requestAnimationFrame(tick);cuObs.unobserve(el);
  });
},{threshold:.3});
document.querySelectorAll('.cu').forEach(el=>cuObs.observe(el));
const barObs=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting){e.target.style.width=e.target.dataset.pct+'%';barObs.unobserve(e.target)}})
},{threshold:.2});
document.querySelectorAll('.hbar-fill[data-pct]').forEach(el=>barObs.observe(el));
function themeCtx(){
  const t=document.documentElement.getAttribute('data-theme')||'dark';
  const light=t==='light';
  return{
    grid:light?'rgba(0,0,0,.05)':'rgba(255,255,255,.05)',
    tick:light?'#8b93a8':'#4a5570',
    tbg: light?'rgba(255,255,255,.97)':'rgba(16,22,38,.97)',
    ttx: light?'#1a1f2e':'#e6eaf4',
    tb2: light?'#4a5268':'#8894ab',
    leg: light?'#8b93a8':'#4a5570',
  };
}
function mkGrad(ctx,h,c1,c2){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,c1);g.addColorStop(1,c2);return g}
function ttOpts(tc){return{backgroundColor:tc.tbg,borderColor:'rgba(128,128,128,.12)',borderWidth:1,titleColor:tc.ttx,bodyColor:tc.tb2,padding:10,cornerRadius:8}}
function scOpts(tc){return{x:{grid:{color:tc.grid,drawBorder:false},ticks:{color:tc.tick,maxTicksLimit:7,maxRotation:0}},y:{grid:{color:tc.grid,drawBorder:false},ticks:{color:tc.tick,precision:0},beginAtZero:true}}}

function lineChart(id,data,label,lc,gc1,gc2){
  const cv=document.getElementById(id);if(!cv)return null;
  const ctx=cv.getContext('2d');
  const tc=themeCtx();
  const grad=mkGrad(ctx,cv.offsetHeight||190,gc1,gc2);
  return new Chart(ctx,{type:'line',
    data:{labels:data.map(r=>r.day||r),
      datasets:[{label,data:data.map(r=>r.cnt!==undefined?r.cnt:r),
        borderColor:lc,backgroundColor:grad,
        borderWidth:2,pointRadius:0,pointHoverRadius:5,
        pointHoverBackgroundColor:lc,tension:.42,fill:true}]},
    options:{responsive:true,maintainAspectRatio:false,
      interaction:{mode:'index',intersect:false},
      plugins:{legend:{display:false},tooltip:ttOpts(tc)},
      scales:scOpts(tc),
      animation:{duration:800,easing:'easeOutCubic'}}});
}

function donutChart(id,labels,data,colors,sz){
  const cv=document.getElementById(id);if(!cv)return null;
  const tc=themeCtx();
  return new Chart(cv.getContext('2d'),{type:'doughnut',
    data:{labels,datasets:[{data,backgroundColor:colors,borderColor:'transparent',borderWidth:0,hoverOffset:5}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:sz||'65%',
      plugins:{legend:{position:'bottom',labels:{color:tc.leg,font:{size:11},padding:10,boxWidth:11,borderRadius:4}},
        tooltip:ttOpts(tc)},animation:{duration:800}}});
}

if(typeof Chart!=='undefined'){
  Chart.defaults.font.size=11;
  Chart.defaults.font.family='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';

  if(IS_VER){
    const ac=getComputedStyle(document.documentElement).getPropertyValue('--ac').trim()||'#2f6fed';
    const acRgb=getComputedStyle(document.documentElement).getPropertyValue('--ac-rgb').trim()||'47,111,237';
    lineChart('followersChart',CD.followers,'Followers',ac,`rgba(${acRgb},.25)`,`rgba(${acRgb},0)`);
    lineChart('likesChart',CD.likes,'Likes','#e23a3a','rgba(226,58,58,.22)','rgba(226,58,58,0)');
    lineChart('viewsChart',CD.views,'Views','#0891b2','rgba(8,145,178,.22)','rgba(8,145,178,0)');
    const stotal=CD.status[0]+CD.status[1]+CD.status[2];
    if(stotal>0)
      donutChart('statusChart',['Approved','Pending','Rejected'],CD.status,['#16a34a','#b8872c','#e23a3a']);
    if(CD.ctry.length>0){
      const pal=['#2f6fed','#16a34a','#0891b2','#b8872c','#e23a3a','#c97a12','#f472b6','#64748b'];
      donutChart('countryChart',CD.ctry.map(r=>r.l),CD.ctry.map(r=>r.c),pal.slice(0,CD.ctry.length));
    }
  } else {
    const pc=document.getElementById('previewChart');
    if(pc){const fake=[2,3,1,5,4,6,5,8,7,9,6,11,8,13];
      lineChart('previewChart',fake.map((_,i)=>({day:`D${i+1}`,cnt:fake[i]})),'','#2f6fed','rgba(47,111,237,.22)','rgba(47,111,237,0)');}
  }
}
let fOffset=8, fLoading=false, fDone=false;

function timeAgo(iso){
  const diff=Math.floor((Date.now()-new Date(iso.includes('T')||iso.endsWith('Z')?iso:iso.replace(' ','T')+'Z'))/1000);
  if(diff<60)return'Just now';if(diff<3600)return Math.floor(diff/60)+'m ago';
  if(diff<86400)return Math.floor(diff/3600)+'h ago';if(diff<604800)return Math.floor(diff/86400)+'d ago';
  return new Date(iso.includes('T')||iso.endsWith('Z')?iso:iso.replace(' ','T')+'Z').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
}

function escH(s){const d=document.createElement('div');d.textContent=String(s||'');return d.innerHTML}
function buildFollowerItem(u){
  return `<a href="/profile/${escH(u.username)}" class="f-item">
    <div class="f-ava">${u.profile_image?`<img src="${escH(u.profile_image)}" alt="">`:'<i class="fa-solid fa-user"></i>'}</div>
    <div style="min-width:0">
      <div class="f-name">${escH(u.full_name)}${u.is_verified?'<i class="fa-solid fa-circle-check" style="color:var(--ac);font-size:10px;flex-shrink:0"></i>':''}</div>
      <div class="f-sub">@${escH(u.username)}</div>
    </div>
    <div class="f-time">${timeAgo(u.followed_at)}</div>
  </a>`;
}

async function loadMoreFollowers(){
  if(fLoading||fDone)return;
  fLoading=true;
  const btn=document.getElementById('followersLMBtn');
  const spin=document.getElementById('followersLMSpin');
  btn.style.display='none';spin.style.display='block';
  try{
    const res=await fetch(`get_analytics_followers?uid=${UID}&offset=${fOffset}&limit=8`);
    const d=await res.json();
    if(!d.success)throw new Error(d.error||'Failed');
    const list=document.getElementById('followersList');
    d.followers.forEach(u=>{list.insertAdjacentHTML('beforeend',buildFollowerItem(u))});
    fOffset+=d.followers.length;
    fDone=!d.has_more;
    if(fDone)document.getElementById('followersLM').style.display='none';
    else btn.style.display='inline-block';
  }catch(e){toast('Could not load more: '+e.message,'error');btn.style.display='inline-block';}
  finally{spin.style.display='none';fLoading=false;}
}

function isOkFile(f){
  const e=(f.name.split('.').pop()||'').toLowerCase();
  return['image/png','image/jpeg','image/jpg','image/heic','image/heif'].includes((f.type||'').toLowerCase())||['png','jpg','jpeg','heic','heif'].includes(e);
}
async function img2cv(file){
  let src;
  try{src=await createImageBitmap(file)}catch{src=await new Promise((res,rej)=>{const url=URL.createObjectURL(file),i=new Image();i.onload=()=>{URL.revokeObjectURL(url);res(i)};i.onerror=rej;i.src=url})}
  const max=2560,sc=Math.min(1,max/Math.max(src.width,src.height));
  const w=Math.round(src.width*sc),h=Math.round(src.height*sc);
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,w,h);
  if(src.close)src.close();return cv;
}
async function cv2webp(cv){
  let q=0.88,b,mx=3*1024*1024;
  for(let i=0;i<14;i++){b=await new Promise(r=>cv.toBlob(r,'image/webp',q));if(b.size<=mx||q<=.5)break;q=Math.max(.5,q-.07)}
  return b;
}

async function handleBgUpload(input){
  const file=input.files[0];if(!file)return;
  if(!isOkFile(file)){toast('Please choose a JPG, PNG, or HEIC image','error');input.value='';return}
  if(file.size>30*1024*1024){toast('File too large — maximum 30 MB','error');input.value='';return}
  input.value='';
  const st=document.getElementById('bgStatus');
  st.innerHTML='<i class="fa-solid fa-gear fa-spin"></i> Processing…';
  try{
    const cv=await img2cv(file);
    st.innerHTML='<i class="fa-solid fa-upload"></i> Uploading…';
    const blob=await cv2webp(cv);
    const key=`premium-users/analytics-background/${UNAME}_analytics_bg_${BGSUF}.webp`;
    const fd=new FormData();fd.append('file',blob,'bg.webp');fd.append('type','analytics_bg');fd.append('key',key);
    const res=await fetch('https://img.photozonegraphy.com/',{method:'POST',body:fd});
    if(!res.ok)throw new Error(`Upload failed (${res.status})`);
    const result=await res.json();if(!result.url)throw new Error('No URL returned');
    const url=result.url+'?v='+Date.now();
    const sv=await fetch('update_profile_analytics_bg',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bg_url:url})});
    const sd=await sv.json();if(!sd.success)throw new Error(sd.error||'Could not save');
    applyBgImg(url,gS().bgOp);st.textContent='';toast('Background updated','success');
  }catch(e){toast('Upload failed: '+e.message,'error');st.textContent=''}
}

async function removeBg(){
  if(!confirm('Remove the analytics background image?'))return;
  try{
    const r=await fetch('update_profile_analytics_bg',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bg_url:''})});
    const d=await r.json();
    if(d.success){applyBgImg('',85);toast('Background removed','success')}
    else toast('Error: '+d.error,'error');
  }catch(e){toast('Error: '+e.message,'error')}
}
function toast(msg,type='info',dur=3200){
  const c=document.getElementById('toasts'),d=document.createElement('div');
  const ic={success:'fa-circle-check',error:'fa-circle-exclamation',info:'fa-circle-info'};
  d.className=`toast ${type}`;
  d.innerHTML=`<i class="fa-solid ${ic[type]||ic.info}"></i><span></span>`;
  d.querySelector('span').textContent=msg;c.appendChild(d);
  setTimeout(()=>{d.style.cssText='opacity:0;transition:opacity .3s';setTimeout(()=>d.remove(),300)},dur);
}

/* =========================================================================
   LAZY-LOADED SECTIONS: Content performance, Reach by source,
   Per-photo detail. Fetched from profile_analytics_api.php on first
   sidebar click only, cached client-side in LAZY_CACHE / photoDetailCache
   so re-clicking is instant. Kept server-side as precomputed cache
   tables (photographer_category_stats / photographer_tag_stats),
   regenerated periodically — see includes/photographer_analytics.php —
   so even the FIRST fetch per section is a cheap indexed read, not a
   live aggregate.
   ========================================================================= */

const LAZY_CACHE = {};

async function openLazySection(sectionId, fetchFn, renderFn) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  el.style.display = 'block';

  if (LAZY_CACHE[sectionId]) {
    renderFn(LAZY_CACHE[sectionId], el);
    return;
  }

  el.innerHTML = lazySkeletonHtml();
  try {
    const data = await fetchFn();
    if (!data.success) {
      el.innerHTML = lazyErrorHtml(data.error === 'verified_required' ? 'Verified members only.' : 'Could not load this section.');
      return;
    }
    LAZY_CACHE[sectionId] = data;
    renderFn(data, el);
  } catch (e) {
    el.innerHTML = lazyErrorHtml('Network error — please try again.');
  }
}

function lazySkeletonHtml() {
  return `<div class="sec-hd"><div class="sec-title"><i class="fa-solid fa-spinner fa-spin" style="color:var(--ac)"></i> Loading…</div></div>
    <div class="card card-p lazy-skeleton-box">Fetching your latest stats…</div>`;
}
function lazyErrorHtml(msg) {
  return `<div class="card card-p" style="text-align:center;color:var(--tx3);font-size:13px;padding:24px">
    <i class="fa-solid fa-triangle-exclamation" style="color:var(--red);margin-right:6px"></i>${escH(msg)}
  </div>`;
}

/* ---- Content performance (category / tag breakdown) ---- */
function fetchContentPerformance() {
  return fetch('profile_analytics_api?action=content_performance').then(r => r.json());
}
function renderContentPerformance(data, el) {
  const cats = data.categories || [];
  const tags = data.tags || [];

  const insightHtml = data.insight
    ? `<div class="summary" style="margin-bottom:14px"><i class="fa-solid fa-lightbulb" style="color:var(--gold);margin-right:6px"></i>${escH(data.insight)}</div>`
    : '';

  const catRows = cats.length
    ? cats.map(c => {
        const pct = cats[0].total_likes > 0 ? Math.round((c.total_likes / cats[0].total_likes) * 100) : 0;
        return `<div class="hbar-row">
          <span class="hbar-lbl" title="${escH(c.category)}">${escH(c.category)}</span>
          <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%"></div></div>
          <span class="hbar-val">${c.total_likes}</span>
        </div>`;
      }).join('')
    : '<div style="text-align:center;color:var(--tx3);font-size:13px;padding:14px">Not enough data yet</div>';

  const tagChips = tags.length
    ? tags.map(t => `<span class="m-tag-pill" style="display:inline-flex;gap:5px;align-items:center;margin:3px" title="${t.photo_count} photo${t.photo_count!==1?'s':''}, avg ${t.avg_likes_per_photo} likes">#${escH(t.tag)} <strong style="color:var(--gold)">${t.total_likes}</strong></span>`).join('')
    : '<span style="color:var(--tx3);font-size:12.5px">No tag data yet</span>';

  el.innerHTML = `
    <div class="sec-hd">
      <div class="sec-title"><i class="fa-solid fa-chart-simple" style="color:var(--ac)"></i> Content performance</div>
      <span class="badge badge-pro ml-auto"><i class="fa-solid fa-star"></i> Verified</span>
    </div>
    ${insightHtml}
    <div class="g2">
      <div class="chart-card">
        <div class="chart-ttl"><i class="fa-solid fa-layer-group" style="color:var(--ac)"></i> Likes by category</div>
        <div class="hbars">${catRows}</div>
      </div>
      <div class="chart-card">
        <div class="chart-ttl"><i class="fa-solid fa-hashtag" style="color:var(--sky)"></i> Top-performing tags</div>
        <div style="display:flex;flex-wrap:wrap;gap:2px">${tagChips}</div>
      </div>
    </div>
    <div style="font-size:10.5px;color:var(--tx3);margin-top:10px;text-align:center">${escH(data.generated_note || '')}</div>
  `;
  el.querySelectorAll('.hbar-fill').forEach(bar => { const w = bar.style.width; bar.style.width = '0%'; requestAnimationFrame(() => setTimeout(() => bar.style.width = w, 50)); });
}

/* ---- Reach by source (For You / Following / Popular / More like this) ---- */
function fetchReachBySource(days) {
  return fetch('profile_analytics_api?action=reach_by_source&days=' + (days || 30)).then(r => r.json());
}
function renderReachBySource(data, el) {
  const b = data.breakdown || [];
  const total = data.total_impressions || 0;
  const colors = { personalized: '#2f6fed', following: '#16a34a', popular: '#c97a12', recommended: '#0891b2', other: '#8b93a8' };

  el.innerHTML = `
    <div class="sec-hd">
      <div class="sec-title"><i class="fa-solid fa-route" style="color:var(--ac)"></i> Reach by source</div>
      <span class="badge badge-pro ml-auto"><i class="fa-solid fa-star"></i> Verified</span>
    </div>
    <div class="summary" style="margin-bottom:14px">
      Over the last <strong>${data.window_days}</strong> days, your photos were seen <strong>${total.toLocaleString()}</strong> times across the gallery.
      ${total > 0 ? `The largest share came from <strong>${escH((b.slice().sort((x,y)=>y.count-x.count)[0]||{}).label || '—')}</strong>.` : ''}
    </div>
    <div class="g2">
      <div class="chart-card">
        <div class="chart-ttl"><i class="fa-solid fa-chart-pie" style="color:var(--ac)"></i> Where impressions come from</div>
        <div class="chart-wrap" style="height:200px;display:flex;align-items:center;justify-content:center">
          <canvas id="reachSourceChart" style="max-height:200px;max-width:200px"></canvas>
        </div>
      </div>
      <div class="chart-card">
        <div class="chart-ttl"><i class="fa-solid fa-list" style="color:var(--sky)"></i> Breakdown</div>
        <div class="hbars">
          ${b.map(row => {
            const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
            return `<div class="hbar-row">
              <span class="hbar-lbl" style="width:130px">${escH(row.label)}</span>
              <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:${colors[row.key]}"></div></div>
              <span class="hbar-val" style="width:auto;font-size:10.5px">${pct}%</span>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  if (typeof Chart !== 'undefined' && total > 0) {
    const canvas = document.getElementById('reachSourceChart');
    if (canvas) {
      new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: b.map(r => r.label),
          datasets: [{ data: b.map(r => r.count), backgroundColor: b.map(r => colors[r.key]), borderColor: 'transparent', hoverOffset: 5 }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { display: false } } }
      });
    }
  }
}

/* ---- Per-photo drill-down: picker + detail ---- */
let photoDetailState = { offset: 0, loading: false, hasMore: true };

function fetchPhotoList(reset) {
  if (reset) photoDetailState = { offset: 0, loading: false, hasMore: true };
  return fetch('profile_analytics_api?action=photo_list&offset=' + photoDetailState.offset).then(r => r.json());
}

async function renderPhotoDetailSection(data, el) {
  el.innerHTML = `
    <div class="sec-hd">
      <div class="sec-title"><i class="fa-solid fa-magnifying-glass-chart" style="color:var(--ac)"></i> Per-photo detail</div>
      <span class="badge badge-pro ml-auto"><i class="fa-solid fa-star"></i> Verified</span>
    </div>
    <div class="summary" style="margin-bottom:14px">Pick a photo below to see its own impressions, clicks, and likes over time — including which feed surfaced it.</div>
    <div class="card card-p">
      <div class="tp-list" id="photoPickerList"></div>
      <div class="lm-wrap" id="photoPickerLM">
        <button class="lm-btn" id="photoPickerLMBtn" onclick="loadMorePhotoPicker()">Load more</button>
        <div class="lm-spin" id="photoPickerLMSpin"></div>
      </div>
    </div>
    <div id="photoDetailBody" style="margin-top:16px"></div>
  `;
  renderPhotoPickerItems(data.photos || [], true);
  photoDetailState.offset = data.next_offset;
  photoDetailState.hasMore = data.has_more;
  document.getElementById('photoPickerLM').style.display = photoDetailState.hasMore ? 'flex' : 'none';
}

function renderPhotoPickerItems(photos, reset) {
  const list = document.getElementById('photoPickerList');
  if (!list) return;
  if (reset) list.innerHTML = '';
  if (!photos.length && reset) {
    list.innerHTML = '<div style="text-align:center;color:var(--tx3);font-size:13px;padding:10px">No approved photos yet</div>';
    return;
  }
  photos.forEach(p => {
    const item = document.createElement('div');
    item.className = 'tp-item';
    item.style.cursor = 'pointer';
    item.innerHTML = `
      <img class="tp-thumb" src="${escH(p.image_url)}" alt="" loading="lazy">
      <span class="tp-name">${escH(p.title || 'Untitled')}</span>
      <span class="tp-likes"><i class="fa-solid fa-heart"></i>${p.like_count}</span>
    `;
    item.addEventListener('click', () => loadPhotoDetail(p.id, p.title, p.image_url));
    list.appendChild(item);
  });
}

async function loadMorePhotoPicker() {
  if (photoDetailState.loading || !photoDetailState.hasMore) return;
  photoDetailState.loading = true;
  const btn = document.getElementById('photoPickerLMBtn');
  const spin = document.getElementById('photoPickerLMSpin');
  if (btn) btn.style.display = 'none';
  if (spin) spin.style.display = 'block';
  try {
    const data = await fetchPhotoList(false);
    if (data.success) {
      renderPhotoPickerItems(data.photos || [], false);
      photoDetailState.offset = data.next_offset;
      photoDetailState.hasMore = data.has_more;
    }
  } finally {
    photoDetailState.loading = false;
    if (spin) spin.style.display = 'none';
    const lm = document.getElementById('photoPickerLM');
    if (lm) lm.style.display = photoDetailState.hasMore ? 'flex' : 'none';
    if (btn) btn.style.display = 'inline-block';
  }
}

const photoDetailCache = {};

async function loadPhotoDetail(imageId, title, imageUrl) {
  const body = document.getElementById('photoDetailBody');
  if (!body) return;
  body.innerHTML = lazySkeletonHtml();
  body.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  if (photoDetailCache[imageId]) {
    renderPhotoDetail(photoDetailCache[imageId], body);
    return;
  }

  try {
    const res = await fetch('profile_analytics_api?action=photo_detail&image_id=' + imageId + '&days=30');
    const data = await res.json();
    if (!data.success) {
      body.innerHTML = lazyErrorHtml('Could not load this photo\'s stats.');
      return;
    }
    photoDetailCache[imageId] = data;
    renderPhotoDetail(data, body);
  } catch (e) {
    body.innerHTML = lazyErrorHtml('Network error — please try again.');
  }
}

function renderPhotoDetail(data, el) {
  const p = data.photo;
  const wt = data.window_totals;
  const sb = data.source_breakdown;
  const sbTotal = Object.values(sb).reduce((a, b) => a + b, 0);
  const colors = { personalized: '#2f6fed', following: '#16a34a', popular: '#c97a12', recommended: '#0891b2', other: '#8b93a8' };
  const sbLabels = { personalized: 'For You', following: 'Following', popular: 'Popular', recommended: 'More like this', other: 'Other' };

  el.innerHTML = `
    <div class="chart-card" style="margin-bottom:12px">
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">
        <img src="${escH(p.image_url)}" alt="" style="width:56px;height:56px;border-radius:8px;object-fit:cover;flex-shrink:0">
        <div style="min-width:0">
          <div style="font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escH(p.title || 'Untitled')}</div>
          <div style="font-size:11px;color:var(--tx3)">Uploaded ${new Date(p.created_at.replace(' ', 'T') + 'Z').toLocaleDateString()}</div>
        </div>
      </div>
      <div class="stats-grid" style="margin-bottom:14px">
        <div class="pv-item" style="justify-content:center;flex-direction:column;text-align:center;gap:2px">
          <div style="font-size:18px;font-weight:800">${p.lifetime_views.toLocaleString()}</div>
          <div style="font-size:10px;color:var(--tx3)">Lifetime views</div>
        </div>
        <div class="pv-item" style="justify-content:center;flex-direction:column;text-align:center;gap:2px">
          <div style="font-size:18px;font-weight:800;color:var(--red)">${p.lifetime_likes.toLocaleString()}</div>
          <div style="font-size:10px;color:var(--tx3)">Lifetime likes</div>
        </div>
        <div class="pv-item" style="justify-content:center;flex-direction:column;text-align:center;gap:2px">
          <div style="font-size:18px;font-weight:800;color:var(--sky)">${wt.impressions.toLocaleString()}</div>
          <div style="font-size:10px;color:var(--tx3)">Impressions (${data.window_days}d)</div>
        </div>
        <div class="pv-item" style="justify-content:center;flex-direction:column;text-align:center;gap:2px">
          <div style="font-size:18px;font-weight:800;color:var(--grn)">${wt.impressions > 0 ? Math.round((wt.clicks / wt.impressions) * 100) : 0}%</div>
          <div style="font-size:10px;color:var(--tx3)">Click-through rate</div>
        </div>
      </div>
      <div class="chart-ttl"><i class="fa-solid fa-chart-line" style="color:var(--ac)"></i> Impressions per day — last ${data.window_days} days</div>
      <div class="chart-wrap" style="height:170px"><canvas id="photoDetailChart"></canvas></div>
    </div>
    <div class="chart-card">
      <div class="chart-ttl"><i class="fa-solid fa-route" style="color:var(--ac)"></i> Where this photo was discovered</div>
      ${sbTotal > 0 ? `
      <div class="hbars">
        ${Object.entries(sb).map(([key, count]) => {
          const pct = sbTotal > 0 ? Math.round((count / sbTotal) * 100) : 0;
          return `<div class="hbar-row">
            <span class="hbar-lbl" style="width:110px">${sbLabels[key]}</span>
            <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:${colors[key]}"></div></div>
            <span class="hbar-val" style="width:auto;font-size:10.5px">${count}</span>
          </div>`;
        }).join('')}
      </div>` : '<div style="text-align:center;color:var(--tx3);font-size:13px;padding:14px">Not enough impressions yet to break down by source</div>'}
    </div>
  `;

  if (typeof Chart !== 'undefined') {
    const canvas = document.getElementById('photoDetailChart');
    if (canvas) {
      const ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#2f6fed';
      const ctx = canvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 170);
      const acRgb = getComputedStyle(document.documentElement).getPropertyValue('--ac-rgb').trim() || '47,111,237';
      grad.addColorStop(0, `rgba(${acRgb},.25)`);
      grad.addColorStop(1, `rgba(${acRgb},0)`);
      new Chart(ctx, {
        type: 'line',
        data: {
          labels: data.series.map(s => s.day),
          datasets: [{ label: 'Impressions', data: data.series.map(s => s.impressions), borderColor: ac, backgroundColor: grad, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: .4, fill: true }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ticks: { maxTicksLimit: 6 } }, y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    }
  }
}

/* ---- LAZY SECTION WIRING ---- */
document.querySelectorAll('.sb-btn[data-lazy]').forEach(btn => {
  btn.addEventListener('click', () => {
    const sectionId = btn.dataset.sec;
    document.querySelectorAll('.sb-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.sec[data-lazy-section]').forEach(s => { if (s.id !== sectionId) s.style.display = 'none'; });
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });

    if (btn.dataset.lazy === 'content') openLazySection(sectionId, fetchContentPerformance, renderContentPerformance);
    else if (btn.dataset.lazy === 'reach') openLazySection(sectionId, () => fetchReachBySource(30), renderReachBySource);
    else if (btn.dataset.lazy === 'photodetail') openLazySection(sectionId, () => fetchPhotoList(true), renderPhotoDetailSection);

    if (window.innerWidth <= 820) sbClose();
  });
});

/* ---- Boot ---- */
(function(){
  const s=gS();
  document.documentElement.setAttribute('data-theme',s.theme||'light');
  applyAll(s);
  if(CD.followers.length) drawSparkline('spark-followers',CD.followers,'rgba(47,111,237,.45)');
  if(CD.likes.length)     drawSparkline('spark-likes',CD.likes,'rgba(226,58,58,.45)');
  if(CD.views.length)     drawSparkline('spark-views',CD.views,'rgba(8,145,178,.45)');
  loadDashLayout();
  initDragDrop();
  if(IS_VER) loadProfileViewers(true);
  const ff=s.fontFamily||'system';
  const lbl=document.getElementById('currentFontLabel');
  if(lbl)lbl.textContent=FONT_NAMES[ff]||'System UI';
  document.querySelectorAll('[id^="ff-"]').forEach(b=>b.classList.toggle('ff-active',b.id==='ff-'+ff));
})();
