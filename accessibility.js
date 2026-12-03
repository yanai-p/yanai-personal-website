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
 const footer=document.querySelector('footer');
 const figureParts=[...launch.querySelectorAll('[data-figure-part]')];
 let frame=0, textFrame=0, footerDocked=false, previousBottom=null, footerDanceInterrupted=false;
 const reducedMotion=()=>preference.matches||root.classList.contains('motion-off');
 function stopFooterDance(holdPosition=false){
  footerDanceInterrupted=true;
  // Freeze where the user found it; a wider stroll must never dodge their tap.
  if(holdPosition&&footerDocked){
   const pose=getComputedStyle(launch).transform;
   if(pose&&pose!=='none')launch.style.transform=pose;
   for(const part of figureParts){
    const pose=getComputedStyle(part).transform;
    if(pose&&pose!=='none')part.style.transform=pose;
   }
  }else{
   launch.style.removeProperty('transform');
   figureParts.forEach(part=>part.style.removeProperty('transform'));
  }
  launch.classList.remove('is-footer-landing','is-footer-dancing','is-footer-returning');
 }
 function animateFooterArrival(from){
  if(reducedMotion()||document.hidden||launch.matches(':hover')||document.activeElement===launch||panel.open)return;
  // A fresh, bounded improvisation on each visit: mostly jumping, little travel.
  launch.style.setProperty('--a11y-dance-duration',`${(3.5+Math.random()*.6).toFixed(2)}s`);
  let previous='0px';
  for(let hop=1;hop<=6;hop++){
   const ratio=(Math.random()*1.4-.4).toFixed(3);
   const next=hop===6?'0px':`clamp(calc(var(--a11y-left-room)*-1),calc(var(--a11y-roam)*${ratio}),var(--a11y-roam))`;
   launch.style.setProperty(`--a11y-step-${hop}`,next);
   launch.style.setProperty(`--a11y-apex-${hop}`,`calc((${previous} + ${next}) / 2)`);
   launch.style.setProperty(`--a11y-height-${hop}`,`calc(var(--a11y-hop)*-${(.7+Math.random()*.3).toFixed(3)})`);
   launch.style.setProperty(`--a11y-tilt-${hop}`,`${(Math.random()*28-14).toFixed(1)}deg`);
   // Articulate the small figure on the very same six beats as the button.
   // A two-arm cheer, a one-arm wave, or alternating little kicks.
   const gesture=Math.floor(Math.random()*3),leftLeads=Math.random()<.5;
   const lift=42+Math.random()*14;
   launch.style.setProperty(`--figure-arm-l-${hop}`,`${(gesture===1&&!leftLeads?12:lift).toFixed(1)}deg`);
   launch.style.setProperty(`--figure-arm-r-${hop}`,`${-(gesture===1&&leftLeads?12:lift).toFixed(1)}deg`);
   launch.style.setProperty(`--figure-hand-l-${hop}`,`${gesture===1&&leftLeads?-32:-18}deg`);
   launch.style.setProperty(`--figure-hand-r-${hop}`,`${gesture===1&&!leftLeads?32:18}deg`);
   launch.style.setProperty(`--figure-leg-l-${hop}`,`${gesture===2&&leftLeads?28:12}deg`);
   launch.style.setProperty(`--figure-leg-r-${hop}`,`${gesture===2&&!leftLeads?-28:-12}deg`);
   launch.style.setProperty(`--figure-knee-l-${hop}`,`${gesture===2&&leftLeads?-58:-10}deg`);
   launch.style.setProperty(`--figure-knee-r-${hop}`,`${gesture===2&&!leftLeads?58:10}deg`);
   launch.style.setProperty(`--figure-head-${hop}`,`${leftLeads?-9:9}deg`);
   previous=next;
  }
  launch.style.setProperty('--a11y-drop-from',`${from}px`);
  launch.classList.add('is-footer-landing');
 }
 function position(){
  frame=0;
  const box=contact.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const left=Math.max(12,Math.min(innerWidth-56,box.left+(box.width-44)/2));
  const restBottom=Math.max(16,Math.min(innerHeight-60,innerHeight-box.top+12));
  const edge=footer?.getBoundingClientRect();
  const atFooter=!!edge&&edge.height>0&&document.body.classList.contains('footer-in-view')&&edge.top<innerHeight&&edge.bottom>0;
  // The button's bottom edge lands on the footer border, above its content.
  // Clamp at the viewport edges so the accessibility control is always reachable.
  const bottom=atFooter?Math.max(16,Math.min(innerHeight-60,innerHeight-edge.top)):restBottom;
  root.style.setProperty('--a11y-left',`${left}px`);
  root.style.setProperty('--a11y-bottom',`${bottom}px`);
  launch.style.setProperty('--a11y-roam',`${Math.max(0,Math.min(innerWidth<=600?48:72,innerWidth-left-60))}px`);
  launch.style.setProperty('--a11y-left-room',`${Math.max(0,Math.min(24,left-16))}px`);
  launch.style.setProperty('--a11y-hop',`${Math.max(0,Math.min(innerWidth<=600?44:60,innerHeight-bottom-56))}px`);
  if(atFooter!==footerDocked){
   const from=previousBottom===null?0:bottom-previousBottom;
   const pose=getComputedStyle(launch).transform;
   stopFooterDance();footerDocked=atFooter;
   launch.classList.toggle('is-footer-docked',atFooter);
   if(atFooter){footerDanceInterrupted=false;animateFooterArrival(from);}
   else if(!reducedMotion()&&!document.hidden&&document.activeElement!==launch&&!panel.open){
    launch.style.setProperty('--a11y-return-from',`${from}px`);
    launch.style.setProperty('--a11y-return-transform',`translateY(${from}px) ${pose&&pose!=='none'?pose:''}`.trim());
    launch.classList.add('is-footer-returning');
   }
  }
  previousBottom=bottom;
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
 launch.addEventListener('animationend',event=>{
  if(event.target!==launch)return;
  if(event.animationName==='a11y-footer-land'){
   launch.classList.remove('is-footer-landing');
   if(footerDocked&&!footerDanceInterrupted&&!reducedMotion()&&!document.hidden&&!panel.open)launch.classList.add('is-footer-dancing');
  }else if(event.animationName==='a11y-footer-dance')launch.classList.remove('is-footer-dancing');
  else if(event.animationName==='a11y-footer-return')launch.classList.remove('is-footer-returning');
 });
 // Stop before the user aims or taps: this must remain a dependable control.
 for(const event of ['pointerenter','pointerdown','focus'])launch.addEventListener(event,()=>stopFooterDance(true));
 launch.addEventListener('click',()=>{
  stopFooterDance(true);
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
  if(event.detail.paused)stopFooterDance();
  state.motion=event.detail.userReduced??event.detail.paused;sync();persist();schedulePosition();
 });
 preference.addEventListener('change',()=>{if(preference.matches)stopFooterDance();sync();schedulePosition();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFooterDance();schedulePosition();});
 document.addEventListener('site-language-change',()=>{sync();scheduleText();});
 window.addEventListener('resize',()=>{schedulePosition();scheduleText();},{passive:true});
 window.addEventListener('scroll',schedulePosition,{passive:true});
 window.visualViewport?.addEventListener('resize',schedulePosition,{passive:true});
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(schedulePosition);observer.observe(contact);if(footer)observer.observe(footer);
 }
 // Contact layout changes on scroll, translation, focus and mobile dock transitions.
 new MutationObserver(schedulePosition).observe(contact,{attributes:true,attributeFilter:['style','class']});
 new MutationObserver(schedulePosition).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(state.size!==100)scheduleText();}).observe(document.querySelector('main'),{childList:true,characterData:true,subtree:true});
 document.fonts?.ready.then(()=>{scheduleText();schedulePosition();});
 window.addEventListener('load',schedulePosition,{once:true});
 window.YanaiMotion?.setReduced(state.motion);
 sync();resizeText();schedulePosition();
})();
