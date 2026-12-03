/* One repeated six-word motif, wrapped in physical screen coordinates. */
(() => {
  const track=document.querySelector('.kinetic-track');
  if(!track)return;
  const ribbon=track.parentElement;
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>preference.matches||document.documentElement.classList.contains('motion-off');
  let cycle=0,offset=0,shownOffset=0,scrollOffset=0,shownScroll=0,travel=140,drag=null,frame=0,lastFrame=0,velocity=0,visible=true;
  const wrap=value=>cycle?((value+cycle/2)%cycle+cycle)%cycle-cycle/2:0;
  function render(){track.style.transform=`translate3d(${wrap(shownOffset+shownScroll).toFixed(2)}px,0,0)`;}
  function paint(now){
    frame=0;
    const dt=lastFrame?Math.min(40,Math.max(0,now-lastFrame)):1000/60;
    lastFrame=now;
    if(reduced()||!visible||document.hidden){
      velocity=0;shownOffset=offset;shownScroll=scrollOffset;
    }else{
      // Time-based damping feels the same on 60 Hz and high-refresh displays.
      if(!drag&&Math.abs(velocity)>.008){
        const decay=Math.exp(-dt/180);
        offset+=velocity*180*(1-decay);velocity*=decay;
      }else velocity=0;
      shownOffset+=(offset-shownOffset)*(1-Math.exp(-dt/(drag?.active?32:75)));
      shownScroll+=(scrollOffset-shownScroll)*(1-Math.exp(-dt/115));
      if(Math.abs(offset-shownOffset)<.05)shownOffset=offset;
      if(Math.abs(scrollOffset-shownScroll)<.05)shownScroll=scrollOffset;
    }
    // Rebase both positions together: crossing a repeated motif never reverses
    // the easing direction or animates across an entire cycle.
    if(cycle){const shift=shownOffset-wrap(shownOffset);shownOffset-=shift;offset-=shift;}
    render();
    if(visible&&!document.hidden&&(velocity||shownOffset!==offset||shownScroll!==scrollOffset))schedule();
    else lastFrame=0;
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
  function layout(){
    const items=[...track.children],home=items.indexOf(track.querySelector('[data-ribbon-home]'));
    if(home<0)return;
    const oldCycle=cycle;
    cycle=items[home+12].offsetLeft-items[home].offsetLeft;
    if(oldCycle&&cycle){offset=offset/oldCycle*cycle;shownOffset=shownOffset/oldCycle*cycle;}
    const compact=innerWidth<=600;
    const first=items[home+(compact?0:2)],last=items[home+(compact?2:6)];
    const center=(first.offsetLeft+last.offsetLeft+last.offsetWidth)/2;
    const width=ribbon.clientWidth;
    track.style.marginLeft=`${width/2-center}px`;
    travel=compact?Math.min(176,width*.44):Math.min(240,width*.16);
    ribbon.setAttribute('aria-label',[...track.querySelectorAll('span')].slice(0,3).map(node=>node.textContent).join(' '));
    render();schedule();
  }
  ribbon.tabIndex=0;
  ribbon.setAttribute('role','group');
  track.setAttribute('aria-hidden','true');
  ribbon.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    velocity=0;offset=shownOffset;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,time:event.timeStamp,speed:0,active:false};
    // Own the gesture from its start, including touches over a word. Native
    // vertical pan and pinch zoom still belong to the browser via touch-action.
    ribbon.setPointerCapture(event.pointerId);
  });
  ribbon.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    if(!drag.active){
      const dx=Math.abs(event.clientX-drag.x),dy=Math.abs(event.clientY-drag.y);
      if(Math.max(dx,dy)<6)return;
      if(dy>dx){finish();return;}
      drag.active=true;ribbon.setPointerCapture(event.pointerId);
      ribbon.classList.add('is-dragging');
    }
    event.preventDefault();
    const delta=event.clientX-drag.lastX,elapsed=Math.max(8,event.timeStamp-drag.time);
    const speed=delta/elapsed;
    drag.speed=Math.sign(speed)!==Math.sign(drag.speed)?speed:drag.speed*.35+speed*.65;
    offset+=delta;
    drag.lastX=event.clientX;drag.time=event.timeStamp;
    schedule();
  });
  function finish(event){
    // Touch browsers implicitly capture the original child. Transferring that
    // capture to the ribbon emits a bubbling loss on the child, not a release.
    if(event?.type==='lostpointercapture'&&event.target!==ribbon)return;
    if(event?.pointerId!==undefined&&drag&&event.pointerId!==drag.id)return;
    if(event?.type==='lostpointercapture'&&!drag)return;
    const released=event?.type==='pointerup';
    velocity=released&&drag?.active&&!reduced()&&event.timeStamp-drag.time<80?Math.max(-.65,Math.min(.65,drag.speed*.45)):0;
    if(!released)offset=shownOffset;
    const id=drag?.id;drag=null;
    ribbon.classList.remove('is-dragging');
    if(id!==undefined&&ribbon.hasPointerCapture(id))ribbon.releasePointerCapture(id);
    schedule();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])ribbon.addEventListener(event,finish);
  window.addEventListener('blur',finish);
  ribbon.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
    event.preventDefault();
    velocity=0;
    offset=event.key==='Home'?shownOffset-wrap(shownOffset):offset+(event.key==='ArrowLeft'?-1:1)*Math.min(200,ribbon.clientWidth*.4);
    schedule();
  });
  window.YanaiRibbon={layout,scroll(progress){scrollOffset=(.5-progress)*travel;schedule();}};
  layout();
  new ResizeObserver(layout).observe(ribbon);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)finish();schedule();}).observe(ribbon);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();schedule();});
  document.addEventListener('site-motion-change',()=>{velocity=0;schedule();});
  preference.addEventListener('change',()=>{velocity=0;schedule();});
  document.fonts?.ready.then(layout);
  document.addEventListener('site-language-change',layout);
})();
