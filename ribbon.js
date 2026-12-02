/* One repeated six-word motif, wrapped in physical screen coordinates. */
(() => {
  const track=document.querySelector('.kinetic-track');
  if(!track)return;
  const ribbon=track.parentElement;
  let cycle=0,offset=0,scrollOffset=0,travel=140,drag=null,frame=0;
  const wrap=value=>cycle?((value+cycle/2)%cycle+cycle)%cycle-cycle/2:0;
  function paint(){
    frame=0;
    track.style.transform=`translate3d(${wrap(offset+scrollOffset).toFixed(2)}px,0,0)`;
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
  function layout(){
    const items=[...track.children],home=items.indexOf(track.querySelector('[data-ribbon-home]'));
    if(home<0)return;
    const oldCycle=cycle;
    cycle=items[home+12].offsetLeft-items[home].offsetLeft;
    if(oldCycle&&cycle)offset=wrap(offset/oldCycle*cycle);
    const compact=innerWidth<=600;
    const first=items[home+(compact?0:2)],last=items[home+(compact?2:6)];
    const center=(first.offsetLeft+last.offsetLeft+last.offsetWidth)/2;
    const width=ribbon.clientWidth;
    track.style.marginLeft=`${width/2-center}px`;
    travel=compact?Math.min(176,width*.44):Math.min(240,width*.16);
    ribbon.setAttribute('aria-label',[...track.querySelectorAll('span')].slice(0,3).map(node=>node.textContent).join(' '));
    paint();
  }
  ribbon.tabIndex=0;
  ribbon.setAttribute('role','group');
  track.setAttribute('aria-hidden','true');
  ribbon.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,active:false};
    // Capture the mouse immediately; touch keeps native vertical scrolling.
    if(event.pointerType==='mouse')ribbon.setPointerCapture(event.pointerId);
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
    offset=wrap(offset+event.clientX-drag.lastX);
    drag.lastX=event.clientX;
    schedule();
  });
  function finish(){
    const id=drag?.id;drag=null;
    ribbon.classList.remove('is-dragging');
    if(id!==undefined&&ribbon.hasPointerCapture(id))ribbon.releasePointerCapture(id);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])ribbon.addEventListener(event,finish);
  window.addEventListener('blur',finish);
  ribbon.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
    event.preventDefault();
    offset=event.key==='Home'?0:wrap(offset+(event.key==='ArrowLeft'?-1:1)*Math.min(200,ribbon.clientWidth*.4));
    schedule();
  });
  window.YanaiRibbon={layout,scroll(progress){scrollOffset=(.5-progress)*travel;schedule();}};
  layout();
  new ResizeObserver(layout).observe(ribbon);
  document.fonts?.ready.then(layout);
  document.addEventListener('site-language-change',layout);
})();
