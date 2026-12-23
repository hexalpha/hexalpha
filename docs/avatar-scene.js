(() => {
  'use strict';
  const canvas = document.getElementById('avatarModel');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phi = (1 + Math.sqrt(5)) / 2;
  const vertices = [];
  for (const a of [-1, 1]) for (const b of [-phi, phi]) {
    vertices.push([0, a, b], [a, b, 0], [b, 0, a]);
  }
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const edges = [];
  for (let i = 0; i < vertices.length; i++) for (let j = i + 1; j < vertices.length; j++) {
    if (Math.abs(distance(vertices[i], vertices[j]) - 2) < .01) edges.push([i, j]);
  }
  const connected = (a, b) => Math.abs(distance(vertices[a], vertices[b]) - 2) < .01;
  const faces = [];
  for (let a = 0; a < vertices.length; a++) for (let b = a + 1; b < vertices.length; b++)
    for (let c = b + 1; c < vertices.length; c++) if (connected(a,b) && connected(b,c) && connected(c,a)) faces.push([a,b,c]);
  let angleX = .32, angleY = .55, dragging = false, lastX = 0, lastY = 0;
  let width = 160, height = 105, visible = true, pending = false, previous = 0;
  const moving = () => !reduced.matches && !document.body.classList.contains('motion-off') && !document.hidden && visible;
  function rotate(p, x, y, z = 0) {
    let [a,b,c] = p;
    [b,c] = [b*Math.cos(x)-c*Math.sin(x),b*Math.sin(x)+c*Math.cos(x)];
    [a,c] = [a*Math.cos(y)+c*Math.sin(y),-a*Math.sin(y)+c*Math.cos(y)];
    return [a*Math.cos(z)-b*Math.sin(z),a*Math.sin(z)+b*Math.cos(z),c];
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    const cx = width*.5, cy = height*.49, scale = Math.min(width,height)*.25;
    const project = ([x,y,z]) => {
      const f = 5/(5-z);
      return [cx+x*scale*f,cy+y*scale*f,z];
    };
    const points = vertices.map(v => project(rotate(v,angleX,angleY)));
    const sorted = faces.slice().sort((a,b) => a.reduce((s,i)=>s+points[i][2],0)-b.reduce((s,i)=>s+points[i][2],0));
    for (const face of sorted) {
      ctx.beginPath();face.forEach((i,n)=>n?ctx.lineTo(points[i][0],points[i][1]):ctx.moveTo(points[i][0],points[i][1]));
      ctx.closePath();ctx.fillStyle='rgba(49,255,112,.055)';ctx.fill();
    }
    ctx.strokeStyle='#63ff91';ctx.lineWidth=1.15;ctx.shadowColor='#27ff69';ctx.shadowBlur=6;
    for (const [a,b] of edges) {
      ctx.beginPath();ctx.moveTo(points[a][0],points[a][1]);ctx.lineTo(points[b][0],points[b][1]);ctx.stroke();
    }
    ctx.shadowBlur=0;
    for (let ring=0;ring<2;ring++) {
      ctx.beginPath();
      for(let i=0;i<=96;i++){
        const t=i*Math.PI*2/96;
        const p=project(rotate([Math.cos(t)*2.25,Math.sin(t)*2.25,0],.9+ring*.85,angleY*.28,ring*.7));
        i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
      }
      ctx.strokeStyle=ring?'#40ca70aa':'#8dffa9aa';ctx.lineWidth=.8;ctx.stroke();
    }
    ctx.fillStyle='#c3ffd1';
    for(const [x,y,z] of points){ctx.beginPath();ctx.arc(x,y,z>0?1.8:1,0,Math.PI*2);ctx.fill();}
  }
  function request(){if(!pending){pending=true;requestAnimationFrame(frame);}}
  function frame(time){
    pending=false;
    const dt=previous?Math.min(40,time-previous):0;previous=time;
    if(moving()&&!dragging){angleY+=dt*.00055;angleX+=dt*.00012;}
    draw();if(moving())request();
  }
  function resize(){
    const box=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    width=Math.max(1,box.width);height=Math.max(1,box.height);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);request();
  }
  canvas.addEventListener('pointerdown',e=>{
    dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!dragging)return;
    angleY+=(e.clientX-lastX)*.018;angleX+=(e.clientY-lastY)*.018;
    lastX=e.clientX;lastY=e.clientY;request();
  });
  const stop=()=>{dragging=false;request();};
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
  canvas.addEventListener('lostpointercapture',stop);
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();angleY+=e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0;
    angleX+=e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0;request();
  });
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize',resize);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;if(visible){previous=0;request();}
  }).observe(canvas);
  new MutationObserver(()=>{previous=0;request();}).observe(document.body,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',()=>{previous=0;request();});
  document.addEventListener('visibilitychange',()=>{previous=0;request();});
  resize();
})();
