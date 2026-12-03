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
 const storyStages={desktop:document.querySelector('[data-a11y-story="desktop"]'),mobile:document.querySelector('[data-a11y-story="mobile"]')};
 if(storyStages.desktop||storyStages.mobile)root.classList.add('a11y-story-ready');
 let frame=0, textFrame=0, footerDocked=false, previousBottom=null, activeStory=null, mobileLayout=null, played=false;
 const reducedMotion=()=>preference.matches||root.classList.contains('motion-off');
 function setGeometry(element,name,value){
  if(element.style.getPropertyValue(name)!==value)element.style.setProperty(name,value);
 }
 function stopFooterScene(){
  activeStory?.classList.remove('is-playing');activeStory=null;
 }
 function position(){
  frame=0;
  const box=contact.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const mobile=innerWidth<=600;
  const left=Math.max(12,Math.min(innerWidth-56,box.left+(box.width-44)/2));
  const restBottom=Math.max(16,Math.min(innerHeight-60,innerHeight-box.top+12));
  const edge=footer?.getBoundingClientRect();
  // A separate exit threshold keeps tiny scroll reversals from replaying.
  const approachDepth=footerDocked?16:Math.min(64,Math.max(36,innerHeight*.09));
  const atFooter=!!edge&&edge.height>0&&document.body.classList.contains('footer-in-view')&&edge.bottom>0&&innerHeight-edge.top>=approachDepth;
  const bottom=atFooter?Math.max(16,Math.min(innerHeight-60,innerHeight-edge.top+(mobile?10:0))):restBottom;
  const canAnimate=!reducedMotion()&&!document.hidden&&!root.classList.contains('a11y-contrast');
  const blocked=!canAnimate||panel.open||document.body.classList.contains('editing-form')||!!document.querySelector('dialog[open]');
  const stage=storyStages[mobile?'mobile':'desktop'];
  const layoutChanged=mobileLayout!==null&&mobile!==mobileLayout;
  // The art sits in a fixed strip in the document, never on top of a control.
  // Check the bounds before writing the new launcher position.
  let stageVisible=false;
  if(atFooter&&!blocked&&!layoutChanged&&stage&&(!played||activeStory)){
   const r=stage.getBoundingClientRect(), visible=Math.min(innerHeight,r.bottom)-Math.max(0,r.top);
   stageVisible=r.height>0&&visible>=r.height*(activeStory?0.32:0.9);
  }
  setGeometry(root,'--a11y-left',`${left}px`);
  setGeometry(root,'--a11y-bottom',`${bottom}px`);
  if(atFooter!==footerDocked){
   const from=previousBottom===null?0:bottom-previousBottom;
   stopFooterScene();footerDocked=atFooter;played=false;
   launch.classList.toggle('is-footer-docked',atFooter);
   launch.classList.remove('is-footer-returning');
   if(!atFooter&&canAnimate&&document.activeElement!==launch&&!panel.open){
    setGeometry(launch,'--a11y-return-transform',`translateY(${from}px)`);
    launch.classList.add('is-footer-returning');
   }
  }
  if(layoutChanged){stopFooterScene();played=atFooter;}
  if(activeStory&&(!stageVisible||blocked))stopFooterScene();
  if(atFooter&&!played&&stageVisible&&!layoutChanged){
   activeStory=stage;stage.classList.add('is-playing');played=true;
  }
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
  if(event.target===launch&&event.animationName==='a11y-footer-return')launch.classList.remove('is-footer-returning');
 });
 launch.addEventListener('click',()=>{
  stopFooterScene();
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
