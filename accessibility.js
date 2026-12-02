/* Optional reading preferences. Native semantics and keyboard access stay on. */
(() => {
 'use strict';
 const root=document.documentElement, panel=document.querySelector('#accessibility-tools');
 const launch=document.querySelector('#accessibility-launch'), contact=document.querySelector('.floating-contact');
 if(!panel||!launch||!contact)return;
 const key='yanai-accessibility-v1', defaults={size:100,contrast:false,links:false,spacing:false,motion:false};
 let state={...defaults,motion:window.YanaiMotion?.userReduced===true};
 try {
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved&&typeof saved==='object'){
   if([100,125,150,175,200].includes(saved.size))state.size=saved.size;
   for(const name of ['contrast','links','spacing','motion'])state[name]=saved[name]===true;
  }
 }catch{}
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
 let frame=0, textFrame=0;
 function position(){
  frame=0;
  const box=contact.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const left=Math.max(12,Math.min(innerWidth-56,box.left+(box.width-44)/2));
  const bottom=Math.max(16,Math.min(innerHeight-60,innerHeight-box.top+12));
  root.style.setProperty('--a11y-left',`${left}px`);
  root.style.setProperty('--a11y-bottom',`${bottom}px`);
 }
 function schedulePosition(){if(!frame)frame=requestAnimationFrame(position);}
 // The illustration is deliberately excluded: text settings must not alter SVG geometry.
 function resizeText(){
  textFrame=0;
  root.classList.remove('a11y-text');
  if(state.size===100){schedulePosition();return;}
  const targets=new Set();
  for(const region of document.querySelectorAll('main,footer,#accessibility,#privacy')){
   const walker=document.createTreeWalker(region,NodeFilter.SHOW_TEXT);
   while(walker.nextNode()){
    const node=walker.currentNode, parent=node.parentElement;
    if(node.textContent.trim()&&parent&&!parent.closest('svg,script,style,noscript,[aria-hidden="true"]'))targets.add(parent);
   }
   region.querySelectorAll('input,textarea,select').forEach(el=>targets.add(el));
  }
  // Read all base sizes before writing: nested labels must never scale twice.
  const sizes=[...targets].map(el=>[el,parseFloat(getComputedStyle(el).fontSize)]);
  for(const [el,size] of sizes)if(size>0){
   el.dataset.a11yText='';el.style.setProperty('--a11y-font',`${size*state.size/100}px`);
  }
  root.classList.add('a11y-text');
  schedulePosition();
 }
 function scheduleText(){if(!textFrame)textFrame=requestAnimationFrame(resizeText);}
 function sync(){
  for(const name of ['contrast','links','spacing'])root.classList.toggle(`a11y-${name}`,state[name]);
  panel.querySelector('[data-a11y-size]').textContent=`${state.size}%`;
  panel.querySelector('[data-a11y-decrease]').disabled=state.size===100;
  panel.querySelector('[data-a11y-increase]').disabled=state.size===200;
  for(const button of panel.querySelectorAll('[data-a11y-option]')){
   const name=button.dataset.a11yOption;
   button.setAttribute('aria-pressed',String(name==='motion'?preference.matches||state.motion:state[name]));
   if(name==='motion')button.disabled=preference.matches;
  }
  panel.querySelector('[data-a11y-system-motion]').hidden=!preference.matches;
  launch.classList.toggle('has-preferences',state.size!==100||['contrast','links','spacing','motion'].some(name=>state[name]));
 }
 function apply(){sync();resizeText();persist();window.dispatchEvent(new Event('resize'));}
 launch.hidden=false;
 launch.addEventListener('click',()=>{
  panel.showModal();launch.setAttribute('aria-expanded','true');
  panel.querySelector('.dialog-close').focus({preventScroll:true});
 });
 panel.addEventListener('close',()=>{
  if(panel.open)return;
  launch.setAttribute('aria-expanded','false');
  if(!document.querySelector('dialog[open]'))launch.focus({preventScroll:true});
 });
 for(const button of panel.querySelectorAll('[data-a11y-option]'))button.addEventListener('click',()=>{
  const name=button.dataset.a11yOption;
  if(name==='motion')window.YanaiMotion?.setReduced(!state.motion);
  else {state[name]=!state[name];apply();}
 });
 panel.querySelector('[data-a11y-increase]').addEventListener('click',()=>{state.size=Math.min(200,state.size+25);apply();});
 panel.querySelector('[data-a11y-decrease]').addEventListener('click',()=>{state.size=Math.max(100,state.size-25);apply();});
 panel.querySelector('[data-a11y-reset]').addEventListener('click',()=>{
  state={...defaults};window.YanaiMotion?.setReduced(false);apply();
 });
 const statement=document.querySelector('#accessibility');
 let returnToTools=false;
 panel.querySelector('[data-a11y-statement]').addEventListener('click',()=>{
  panel.close();returnToTools=true;statement.showModal();statement.querySelector('.dialog-close').focus({preventScroll:true});
 });
 statement.addEventListener('close',()=>{
  if(!returnToTools)return;returnToTools=false;
  panel.showModal();launch.setAttribute('aria-expanded','true');panel.querySelector('[data-a11y-statement]').focus({preventScroll:true});
 });
 document.addEventListener('site-motion-change',event=>{
  state.motion=event.detail.userReduced??event.detail.paused;sync();persist();schedulePosition();
 });
 preference.addEventListener('change',sync);
 document.addEventListener('site-language-change',()=>{sync();scheduleText();});
 window.addEventListener('resize',()=>{schedulePosition();scheduleText();},{passive:true});
 window.addEventListener('scroll',schedulePosition,{passive:true});
 window.visualViewport?.addEventListener('resize',schedulePosition,{passive:true});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(schedulePosition).observe(contact);
 // Contact layout changes on scroll, translation, focus and mobile dock transitions.
 new MutationObserver(schedulePosition).observe(contact,{attributes:true,attributeFilter:['style','class']});
 new MutationObserver(schedulePosition).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(state.size!==100)scheduleText();}).observe(document.querySelector('main'),{childList:true,characterData:true,subtree:true});
 document.fonts?.ready.then(()=>{scheduleText();schedulePosition();});
 window.addEventListener('load',schedulePosition,{once:true});
 window.YanaiMotion?.setReduced(state.motion);
 sync();resizeText();schedulePosition();
})();
