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
 const footer=document.querySelector('footer'), apron=document.querySelector('#contact .contact-grid');
 const figure=launch.querySelector('.a11y-figure');
 const animatedParts=[figure,...launch.querySelectorAll('[data-figure-part]')].filter(Boolean);
 const sceneClasses=['is-desktop-scene','is-mobile-scene'];
 let frame=0, textFrame=0, footerDocked=false, previousBottom=null, mobileLayout=null;
 const reducedMotion=()=>preference.matches||root.classList.contains('motion-off');
 const sceneRunning=()=>sceneClasses.some(name=>launch.classList.contains(name));
 function setGeometry(element,name,value){
  // Keep scroll-frame writes out of the style pipeline when geometry hasn't moved.
  if(element.style.getPropertyValue(name)!==value)element.style.setProperty(name,value);
 }
 function stopFooterScene(holdPosition=false){
  // Keep a moving hit target under the pointer, including on the first tap.
  if(holdPosition&&footerDocked){
   if(sceneRunning()){
    for(const el of [launch,...animatedParts]){
     const {transform,transformOrigin}=getComputedStyle(el);
     if(transform&&transform!=='none'){
      el.style.transform=transform;
      if(transformOrigin)el.style.transformOrigin=transformOrigin;
     }
    }
   }
  }else{
   for(const el of [launch,...animatedParts]){
    el.style.removeProperty('transform');
    el.style.removeProperty('transform-origin');
   }
  }
  launch.classList.remove(...sceneClasses,'is-scene-settled','is-footer-returning');
 }
 function animateFooterArrival(from,mobile,sceneRoom){
  if(reducedMotion()||document.hidden||launch.matches(':hover')||document.activeElement===launch||document.querySelector('dialog[open]')||document.body.classList.contains('editing-form'))return;
  // On fast scroll or End, the viewport may jump past the starting point.
  // Mobile still falls downward, with its start kept inside the viewport.
  const travel=mobile?-Math.min(sceneRoom,Math.max(44,-from)):Math.max(-sceneRoom,Math.min(0,from));
  launch.style.setProperty('--a11y-drop-from',`${travel}px`);
  launch.classList.add(mobile?'is-mobile-scene':'is-desktop-scene');
 }
 function position(){
  frame=0;
  const box=contact.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const mobile=innerWidth<=600;
  const left=Math.max(12,Math.min(innerWidth-56,box.left+(box.width-44)/2));
  const restBottom=Math.max(16,Math.min(innerHeight-60,innerHeight-box.top+12));
  const edge=footer?.getBoundingClientRect();
  // Rearm while a thin strip of footer is still visible. Separate entry
  // and exit thresholds keep small scroll reversals from restarting it.
  const approachDepth=footerDocked?16:Math.min(64,Math.max(36,innerHeight*.09));
  const atFooter=!!edge&&edge.height>0&&document.body.classList.contains('footer-in-view')&&edge.bottom>0&&innerHeight-edge.top>=approachDepth;
  // The phone scene lands in the existing empty green space above the
  // footer. Measure the padding, not a viewport-size guess or a spacer.
  const greenGap=atFooter&&apron?edge.top-apron.getBoundingClientRect().bottom:0;
  const inset=atFooter&&mobile?Math.max(0,Math.min(12,greenGap-51)):0;
  const bottom=atFooter?Math.max(16,Math.min(innerHeight-60,innerHeight-edge.top+inset)):restBottom;
  const roomAbove=Math.max(0,innerHeight-bottom-58);
  const sceneRoom=Math.max(0,Math.min(roomAbove,greenGap-inset-(mobile?54:49)));
  // Read the outgoing pose before writes to avoid forcing a synchronous restyle.
  const pose=!atFooter&&footerDocked&&!reducedMotion()&&!document.hidden&&document.activeElement!==launch&&!panel.open
   ?getComputedStyle(launch).transform:null;
  setGeometry(launch,'--a11y-scene-room',`${sceneRoom}px`);
  setGeometry(root,'--a11y-left',`${left}px`);
  setGeometry(root,'--a11y-bottom',`${bottom}px`);
  setGeometry(launch,'--a11y-hop',`${Math.min(mobile?35:60,sceneRoom)}px`);
  if(atFooter!==footerDocked){
   const from=previousBottom===null?0:bottom-previousBottom;
   stopFooterScene();footerDocked=atFooter;
   launch.classList.toggle('is-footer-docked',atFooter);
   if(atFooter)animateFooterArrival(from,mobile,sceneRoom);
   else if(pose!==null){
    launch.style.setProperty('--a11y-return-transform',`translateY(${from}px) ${pose&&pose!=='none'?pose:''}`.trim());
    launch.classList.add('is-footer-returning');
   }
  }else if(mobileLayout!==null&&mobile!==mobileLayout)stopFooterScene();
  mobileLayout=mobile;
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
  const scene=event.animationName==='a11y-desktop-greeting'?'is-desktop-scene':event.animationName==='a11y-mobile-green'?'is-mobile-scene':null;
  if(scene&&launch.classList.contains(scene)){
   launch.classList.remove(scene);
   if(footerDocked&&!reducedMotion()&&!document.hidden&&!panel.open)launch.classList.add('is-scene-settled');
  }else if(event.animationName==='a11y-footer-return')launch.classList.remove('is-footer-returning');
 });
 // Stop before the user aims or taps: this must remain a dependable control.
 for(const event of ['pointerenter','pointerdown','focus'])launch.addEventListener(event,()=>stopFooterScene(true));
 launch.addEventListener('click',()=>{
  stopFooterScene(true);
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
  if(event.detail.paused)stopFooterScene();
  state.motion=event.detail.userReduced??event.detail.paused;sync();persist();schedulePosition();
 });
 preference.addEventListener('change',()=>{if(preference.matches)stopFooterScene();sync();schedulePosition();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFooterScene();schedulePosition();});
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
