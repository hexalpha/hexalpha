(() => {
  "use strict";
  const canvas = document.getElementById("shieldCanvas");
  const play = document.getElementById("shieldPlay");
  const slider = document.getElementById("shieldAngle");
  const reset = document.getElementById("shieldReset");
  if (!canvas || !play || !slider || !reset) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const outline = [[0,1.06],[.82,.76],[.76,.08],[.59,-.46],[.31,-.81],[0,-1.08],[-.31,-.81],[-.59,-.46],[-.76,.08],[-.82,.76]];
  const ring = (scale,z) => outline.map(([x,y])=>[x*scale,y*scale,z]);
  const back=ring(1,-.19), rim=ring(1,.02), bevel=ring(.91,.16), inner=ring(.74,.23);
  const faces=[];
  function connect(a,b,kind) {
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;faces.push({points:[a[i],a[j],b[j],b[i]],kind});}
  }
  connect(back,rim,0);connect(rim,bevel,1);connect(bevel,inner,2);
  const center=[0,.04,.46];
  for(let i=0;i<inner.length;i++)faces.push({points:[inner[i],inner[(i+1)%inner.length],center],kind:3});
  faces.push({points:back.slice().reverse(),kind:0});
  let yaw=-20*Math.PI/180, pitch=.16, playing=!reduced.matches;
  let width=500,height=400,visible=true,pending=false,last=0,drag=false,px=0,py=0;
  const globalOff=()=>document.body.classList.contains("motion-off");
  const active=()=>playing&&!reduced.matches&&!globalOff()&&visible&&!document.hidden;
  function rotate([x,y,z],rx,ry,rz=0){
    const yy=y*Math.cos(rx)-z*Math.sin(rx),zz=y*Math.sin(rx)+z*Math.cos(rx);
    const xx=x*Math.cos(ry)+zz*Math.sin(ry),zzz=-x*Math.sin(ry)+zz*Math.cos(ry);
    return [xx*Math.cos(rz)-yy*Math.sin(rz),xx*Math.sin(rz)+yy*Math.cos(rz),zzz];
  }
  function project([x,y,z]){
    const s=Math.min(width*.32,height*.35),p=4.5/(4.5-z);
    return [width*.5+x*s*p,height*.49-y*s*p,z];
  }
  const depth=points=>points.reduce((sum,p)=>sum+p[2],0)/points.length;
  function light(points){
    const [a,b,c]=points;
    const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len=Math.hypot(...n)||1;
    return Math.max(0,Math.min(1,Math.abs((-.35*n[0]+.65*n[1]+.67*n[2])/len)));
  }
  function draw(){
    ctx.clearRect(0,0,width,height);
    const scale=Math.min(width*.32,height*.35);
    const glow=ctx.createRadialGradient(width*.5,height*.84,0,width*.5,height*.84,scale*1.2);
    glow.addColorStop(0,"rgba(50,255,110,.19)");glow.addColorStop(1,"rgba(20,180,70,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    ctx.strokeStyle="rgba(88,215,117,.14)";ctx.lineWidth=1;
    function floorLine(a,b){
      const p=project(rotate(a,.22,-.18)),q=project(rotate(b,.22,-.18));
      ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
    }
    for(let i=-8;i<=8;i++){const n=i*.23;floorLine([n,-1.25,-1.84],[n,-1.25,1.84]);floorLine([-1.84,-1.25,n],[1.84,-1.25,n]);}
    const items=[];
    const transform=p=>rotate(p,pitch,yaw);
    for(const face of faces){
      const points=face.points.map(transform);
      items.push({type:"face",points,z:depth(points),kind:face.kind,brightness:light(points)});
    }
    function segment(a,b,color,lineWidth=1){
      const points=[a,b];items.push({type:"line",points,z:depth(points)+.004,color,lineWidth});
    }
    for(let r=0;r<2;r++){
      let previous=null;
      for(let i=0;i<=144;i++){
        const t=i*Math.PI*2/144,rad=r?1.42:1.27;
        const p=rotate([rad*Math.cos(t),rad*Math.sin(t),0],.95+r*.72,yaw*.28,r*.75);
        if(previous)segment(previous,p,r?"rgba(70,230,111,.52)":"rgba(140,255,166,.72)",r?.8:1.2);
        previous=p;
      }
    }
    for(const layer of [rim,bevel,inner]){
      for(let i=0;i<layer.length;i++)segment(transform(layer[i]),transform(layer[(i+1)%layer.length]),"rgba(111,255,145,.85)",1.15);
    }
    const diamond=[[0,.51,.34],[.28,.04,.39],[0,-.43,.34],[-.28,.04,.39]];
    for(let i=0;i<4;i++){
      segment(transform(diamond[i]),transform(diamond[(i+1)%4]),"#a5ffb0",1.6);
      segment(transform(diamond[i]),transform(center),"rgba(142,255,165,.9)",1);
    }
    items.sort((a,b)=>a.z-b.z);
    for(const item of items){
      const p=item.points.map(project);
      ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);
      for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);
      if(item.type==="face"){
        ctx.closePath();
        const l=item.brightness,k=item.kind;
        const g=[30,78,48,35][k]+Math.round(l*[48,118,100,130][k]);
        ctx.fillStyle="rgba("+Math.round(g*.24)+","+g+","+Math.round(g*.43)+","+(k===0?.95:.91)+")";
        ctx.fill();ctx.strokeStyle=k===1?"rgba(125,255,157,.8)":"rgba(55,203,94,.55)";ctx.lineWidth=.85;ctx.stroke();
      }else{
        ctx.strokeStyle=item.color;ctx.lineWidth=item.lineWidth;ctx.stroke();
      }
    }
  }
  function sync(){
    const blocked=reduced.matches||globalOff();
    play.disabled=blocked;play.textContent=playing&&!blocked?"Pause rotation":"Play rotation";
    play.setAttribute("aria-pressed",String(playing&&!blocked));
    slider.value=String(Math.round(yaw*180/Math.PI));
  }
  function request(){if(!pending){pending=true;requestAnimationFrame(frame);}}
  function frame(time){
    pending=false;const dt=last?Math.min(40,time-last):0;last=time;
    if(active()&&!drag){yaw+=dt*.00022;if(yaw>Math.PI)yaw-=2*Math.PI;slider.value=String(Math.round(yaw*180/Math.PI));}
    draw();if(active())request();
  }
  function resize(){
    const box=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    width=Math.max(1,box.width);height=Math.max(1,box.height);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);request();
  }
  function manual(){playing=false;sync();request();}
  play.addEventListener("click",()=>{playing=!playing;last=0;sync();request();});
  slider.addEventListener("input",()=>{yaw=Number(slider.value)*Math.PI/180;manual();});
  reset.addEventListener("click",()=>{yaw=-20*Math.PI/180;pitch=.16;manual();});
  canvas.addEventListener("pointerdown",e=>{drag=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId);manual();});
  canvas.addEventListener("pointermove",e=>{
    if(!drag)return;
    yaw+= (e.clientX-px)*.012;pitch=Math.max(-.7,Math.min(.7,pitch+(e.clientY-py)*.008));
    if(yaw>Math.PI)yaw-=2*Math.PI;if(yaw< -Math.PI)yaw+=2*Math.PI;
    px=e.clientX;py=e.clientY;sync();request();
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>{drag=false;});
  canvas.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    e.preventDefault();yaw+=e.key==="ArrowLeft"?-.12:e.key==="ArrowRight"?.12:0;
    pitch=Math.max(-.7,Math.min(.7,pitch+(e.key==="ArrowUp"?-.08:e.key==="ArrowDown"?.08:0)));
    yaw=Math.max(-Math.PI,Math.min(Math.PI,yaw));manual();
  });
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else window.addEventListener("resize",resize);
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;if(visible)request();}).observe(canvas);
  new MutationObserver(()=>{last=0;sync();request();}).observe(document.body,{attributes:true,attributeFilter:["class"]});
  reduced.addEventListener("change",()=>{last=0;sync();request();});
  document.addEventListener("visibilitychange",()=>{last=0;request();});
  sync();resize();
})();
