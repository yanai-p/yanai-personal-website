/* One original accessibility silhouette, one timeline, one anchor at every width. */
((scope) => {
 'use strict';
 const END=4.12, RUN=5.12, floor=58.4;
 // Keep the two jumps brisk and give the mechanical lift and set-down
 // more time to read. [elapsed seconds, original choreography seconds]
 const timing=[[0,0],[.42,.42],[.92,.81],[1.46,1.24],[1.68,1.34],
  [2.87,2.28],[3.18,2.50],[3.48,2.75],[4.53,3.53],[RUN,END]];
 function sourceTime(seconds){
  const t=Math.max(0,Math.min(RUN,seconds));
  for(let i=1;i<timing.length;i++){
   const [a,p]=timing[i-1],[b,q]=timing[i];
   if(t<=b)return p+(q-p)*(t-a)/(b-a);
  }
  return END;
 }
 const clamp=v=>Math.max(0,Math.min(1,v));
 const ease=v=>{const f=clamp(v);return f*f*(3-2*f);};
 const span=(t,a,b)=>clamp((t-a)/(b-a));
 const ramp=(t,a,b)=>ease(span(t,a,b));
 const mix=(a,b,f)=>a+(b-a)*f;
 const v=(x,y)=>[x,y];
 const lerp=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)];
 const sample=(rows,t)=>{
  for(let i=1;i<rows.length;i++)if(t<=rows[i][0]){
   const [ta,...a]=rows[i-1],[tb,...b]=rows[i],f=ramp(t,ta,tb);
   return a.map((n,i)=>mix(n,b[i],f));
  }
  return rows.at(-1).slice(1);
 };
 // The driver, steering, wheels, mast and carried pallet share the same
 // world translation until the forks lower and withdraw from the pallet.
 const travel=t=>37*ramp(t,1.63,2.28)-9*ramp(t,2.52,2.75);
 const body=[
  [0,28,51.3,0],[.42,28,51.3,0],
  [.51,28,53.6,0],[.62,28,40.8,0],[.72,28,51.8,0],[.81,28,53,1.1],
  // One grounded step, a loaded knee, then a short hop under the cab roof.
  [.90,35.5,51.7,1.65],[.94,38,53.7,2.2],[.972,42,49,2.55],
  [1.036,51,43.6,2.25],[1.15,64,48.5,1],
  [1.26,63,49.4,.4],[2.68,63,48.8,.4],[2.76,63,49.5,-1.5],
  [2.92,79,35.8,-2.6],[3.10,63,51.8,-1.2],
  [3.20,55,51.6,-1.3],[3.33,43,33.6,-1.6],[3.53,28,52.9,0],
  [3.70,28,51.3,0],[END,28,51.3,0]
 ];
 // Independent foot paths keep the lead foot planted through takeoff,
 // then tuck both feet before they clear the side of the cab.
 const feetL=[
  [0,22.65,floor],[.51,22.65,floor],[.62,24,48.5],[.72,22.65,floor],
  [.81,22.65,floor],[.857,27,55.7],[.905,33,57.2],[.954,35,55.2],
  [1.033,48,51],[1.15,66,54],
  [1.26,68,52.5],[2.76,68,52.5],
  [2.92,83,42],[3.10,66,floor],[3.20,60,floor],[3.33,47,39],
  [3.53,33.35,floor],[3.70,33.35,floor]
 ];
 const feetR=[
  [0,33.35,floor],[.51,33.35,floor],[.62,33.5,47],[.72,33.35,floor],
  [.81,33.35,floor],[.853,37.5,54.7],[.90,41.5,floor],[.953,41.5,floor],
  [1.038,55,47.4],[1.15,70,54.5],
  [1.26,71,54],[2.76,71,54],
  [2.92,77,43],[3.10,59,floor],[3.20,59,floor],[3.33,39.5,40],
  [3.53,22.65,floor],[3.70,22.65,floor]
 ];
 // Circular arc like a real bent limb, keeping all endpoints exact. A small
 // length reserve handles foreshortening on airborne/crouched poses.
 function joint(a,b,length,which,share=.5){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.01,Math.hypot(dx,dy));
  const h=Math.sqrt(Math.max(.16,length*length-(d*.5)**2))*which;
  return [a[0]+dx*share-dy/d*h,a[1]+dy*share+dx/d*h];
 }
 function pose(t){
  const dx=travel(t), [baseX,y,lean]=sample(body,t);
  // Keep horizontal momentum through the apex; only height reverses there.
  const px=t>.94&&t<1.15?mix(38,64,ramp(t,.94,1.15)):baseX;
  const offset=t<=2.76?dx:28*(1-ramp(t,2.76,2.92)),x=px+offset;
  const hip=v(x,y),head=v(x+lean,y-12.1);
  const farShoulder=v(x+lean-1.1,y-6.7),nearShoulder=v(x+lean+1.25,y-6.1);
  const a=sample(feetL,t),b=sample(feetR,t);a[0]+=offset;b[0]+=offset;
  const turn=ramp(t,2.68,2.84),facing=mix(1,-1,turn);
  // joint() offsets knees toward -x for a positive bend. Flip that sign
  // for travel to the right and reverse it when the driver turns left.
  const legDirection=mix(1,-1,ramp(t,2.72,2.89));
  let near=v(x+facing*5.6,y+2),far=v(x-facing*4.9,y+1.7);
  const reachHat=ramp(t,.06,.2)*(1-ramp(t,.42,.51));
  const brim=ramp(t,.72,.805)*(1-ramp(t,.83,.90));
  const onHat=v(head[0],head[1]-2);
  let hat=lerp(v(39,48),onHat,ramp(t,.20,.42)),spin=0;
  if(t>=.42)hat=onHat;
  if(t>=3.17){
   const [tx,ty,tl]=sample(body,3.17),f=span(t,3.17,3.51);
   hat=v(mix(tx+tl,14,f),mix(ty-14.1,53,f)-Math.sin(Math.PI*f)*19);
   spin=-245*f;
  }
  near=lerp(near,v(hat[0]+2.8,hat[1]),Math.max(reachHat,brim));
  const pushLid=ramp(t,.49,.61)*(1-ramp(t,.64,.72));
  far=lerp(far,v(24,26-ramp(t,.55,.65)*3),pushLid);
  const leap=ramp(t,.935,.994)*(1-ramp(t,1.015,1.16));
  near=lerp(near,v(x+9,y-9),leap);far=lerp(far,v(x-7,y-7),leap);
  const grasp=ramp(t,1.10,1.31)*(1-ramp(t,2.66,2.78));
  near=lerp(near,v(75.1+dx,40),grasp);
  far=lerp(far,v(78+dx,40.5),grasp);
  const returning=ramp(t,2.75,2.89)*(1-ramp(t,3.41,3.56));
  far=lerp(far,v(x+6,y-7.5),returning);
  near=lerp(near,v(x-6,y-6.5),returning);
  const toss=ramp(t,3.03,3.17)*(1-ramp(t,3.22,3.37));
  near=lerp(near,t<3.17?v(hat[0]-3,hat[1]):v(x-7,y-12),toss);
  const rest=(1-ramp(t,0,.13))+ramp(t,3.53,3.70);
  near=lerp(near,v(x+10.45,y-9.1),rest);
  far=lerp(far,v(x-10.45,y-9.1),rest);
  const hatch=ramp(t,.535,.67)*(1-ramp(t,3.38,3.63));
  const deco=ramp(t,.77,1.02)*(1-ramp(t,2.56,2.77));
  const machine=ramp(t,.79,1.04)*(1-ramp(t,3.25,3.64));
  const payload=ramp(t,.92,1.18)*(1-ramp(t,3.31,3.70));
  const lift=8.4*ramp(t,1.34,1.62)*(1-ramp(t,2.28,2.50));
  const pallet=v(100+Math.min(37,37*ramp(t,1.63,2.28)),56.5-lift);
  const helmetAlpha=ramp(t,.02,.115)*(1-ramp(t,3.42,3.52));
  const tick=ramp(t,2.53,2.64)*(1-ramp(t,2.95,3.20));
  return {hip,head,farShoulder,nearShoulder,near,far,a,b,
   aJoint:joint(hip,a,5.35,-legDirection),bJoint:joint(hip,b,5.35,-legDirection),
   nearJoint:joint(nearShoulder,near,6,1),farJoint:joint(farShoulder,far,6,-1),
   dx,machine,pallet,payload,lift,hat,spin,helmetAlpha,hatch,deco,tick,rest};
 }
 const xy=([x,y])=>x.toFixed(2)+' '+y.toFixed(2);
 function legStroke(hip,knee,foot,sign,rest,straight){
  if(rest>.999)return 'M'+xy(hip)+'L'+xy(v(hip[0]+sign*5.35,hip[1]+7.1));
  // Keep the direction in the bend, not in a right-angled toe. A single
  // rounded curve has neither a hard knee corner nor a horizontal hook.
  const start=v(hip[0]+sign*.5*(1-straight),hip[1]);
  const mid=lerp(start,foot,.5),bend=lerp(mid,knee,1.27*(1-straight));
  const within=(x,a,b)=>Math.max(Math.min(a,b),Math.min(Math.max(a,b),x));
  const control=v(within(bend[0],start[0],foot[0]),within(bend[1],start[1],foot[1]));
  return 'M'+xy(start)+'Q'+xy(control)+' '+xy(foot);
 }
 function attach(svg,button){
  const parts=Object.fromEntries([...svg.querySelectorAll('[data-mini]')].map(e=>[e.dataset.mini,e]));
  if(!parts.head||!parts['near-arm'])return null;
  const attr=(e,k,x)=>e.setAttribute(k,typeof x==='number'?String(Math.round(x*100)/100):x);
  const poly=(a,b,c)=>`M${xy(a)}L${xy(b)} ${xy(c)}`;
  const line=(a,b)=>`M${xy(a)}L${xy(b)}`;
  let id=0,start=0,last=-1,playing=false;
  function paint(t){
   if(t===last)return;last=t;
   const p=pose(t), {head,hip,rest}=p;
   attr(parts.head,'cx',head[0]);attr(parts.head,'cy',head[1]);
   attr(parts.body,'d',line(v(head[0],head[1]+5.2),hip));
   const straight=Math.max(rest,1-ramp(t,.39,.51));
   attr(parts['far-leg'],'d',legStroke(hip,p.aJoint,p.a,-1,rest,straight));
   attr(parts['near-leg'],'d',legStroke(hip,p.bJoint,p.b,1,rest,straight));
   const shoulder=v(hip[0],hip[1]-6.2);
   function arm(which,s,j,h,sign){
    const a=lerp(s,shoulder,rest), b=lerp(j,v(hip[0]+sign*6.95,hip[1]-6.95),rest);
    // At the seam, use the exact launcher curve, not a pose that merely looks similar.
    attr(parts[which],'d',rest>.999
     ?`M${xy(a)}C${xy(v(hip[0]+sign*3.2,hip[1]-6.2))} ${xy(b)} ${xy(h)}`
     :poly(a,b,h));
   }
   arm('far-arm',p.farShoulder,p.farJoint,p.far,-1);
   arm('near-arm',p.nearShoulder,p.nearJoint,p.near,1);
   attr(parts['far-arm'],'opacity',mix(.78,1,rest));
   attr(parts['far-leg'],'opacity',mix(.82,1,rest));
   attr(parts.helmet,'transform',`translate(${xy(p.hat)}) rotate(${p.spin.toFixed(1)})`);
   attr(parts.helmet,'opacity',p.helmetAlpha);
   for(const layer of [parts.machine,parts.chassis]){
    attr(layer,'transform',`translate(${p.dx.toFixed(2)} 0)`);attr(layer,'opacity',p.machine);
   }
   attr(parts.forks,'transform',`translate(0 ${(-p.lift).toFixed(2)})`);
   attr(parts.pallet,'transform',`translate(${xy(p.pallet)})`);attr(parts.pallet,'opacity',p.payload);
   attr(parts['rear-wheel'],'transform',`rotate(${(p.dx*16).toFixed(1)} 53 55.5)`);
   attr(parts['front-wheel'],'transform',`rotate(${(p.dx*12.45).toFixed(1)} 75 54.5)`);
   const hatch=p.hatch;
   attr(parts.hatch,'transform',`translate(0 26) rotate(${(-45*hatch).toFixed(1)} 9 1)`);
   attr(parts.hatch,'opacity',hatch);
   button.classList.toggle('is-hatch-open',hatch>.12);
   attr(parts.site,'opacity',p.deco*.54);
   for(const [name,a,b] of [['ground',.77,.99],['crane',.82,1.12],['generator',.88,1.11]]){
    attr(parts[name],'stroke-dasharray',1);attr(parts[name],'stroke-dashoffset',1-ramp(t,a,b));
   }
   attr(parts.tick,'opacity',p.tick*.76);
  }
  function stop(){
   if(!playing)return;
   playing=false;
   if(id)cancelAnimationFrame(id);
   id=0;last=-1;svg.setAttribute("hidden","");
   button.classList.remove('is-performing','is-hatch-open');
  }
  function advance(now){
   const t=(now-start)/1000;
   if(t>=RUN){stop();return;}
   paint(sourceTime(t));id=requestAnimationFrame(advance);
  }
  function play(){
   stop();playing=true;paint(0);svg.removeAttribute("hidden");button.classList.add('is-performing');
   start=performance.now();id=requestAnimationFrame(advance);
  }
  return {play,stop};
 }
 const api={attach,pose,legStroke,sourceTime,duration:RUN};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else scope.YanaiMiniature=api;
})(globalThis);
