(function classroomScene(){
 const root=document.querySelector('#aula-scene'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const slider=root.querySelector('input'),toggle=root.querySelector('button'),note=root.querySelector('output');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let paused=reduced,visible=false,frame=0,time=0,last=0,yaw=.43,cut=.35,manual=false;
 let faces=[],paths=[],count=20,roof=0;
 function face(points,color,edge=null){const [a,b,,d]=points;
  const length=(p,q)=>Math.hypot(...p.map((n,i)=>n-q[i]));
  const nx=edge?1:Math.ceil(length(a,b)/.9),ny=edge?1:Math.ceil(length(a,d)/.9);
  if(nx<=1&&ny<=1){faces.push({points,color,edge});return}
  const at=(u,v)=>a.map((n,i)=>n+u*(b[i]-n)+v*(d[i]-n));
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)faces.push({color,edge:null,points:[at(i/nx,j/ny),at((i+1)/nx,j/ny),at((i+1)/nx,(j+1)/ny),at(i/nx,(j+1)/ny)]})}
 function box(x,y,z,w,h,d,top,front,side){
  const a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d];
  const upper=p=>[p[0],p[1]+h,p[2]], A=upper(a),B=upper(b),C=upper(c),E=upper(e);
  face([a,b,B,A],front);face([b,c,C,B],side);face([A,B,C,E],top);
 }
 function beam(a,b,color,width,energy=false){paths.push({a,b,color,width,energy})}
 function model(){
  faces=[];paths=[];roof=3.48+cut*2.4;
  box(-5.8,-.28,-3.65,11.6,.26,7.3,'#c0c8c3','#859291','#727f81');
  box(-5.3,0,-3.15,10.6,.16,6.3,'#e3d9c4','#b0a38f','#a39c8f');
  for(let x=-5;x<5;x+=1)beam([x,.163,-3.13],[x,.163,3.13],'#bcb7a9',.5);
  for(let z=-3;z<3;z+=1)beam([-5.28,.163,z],[5.28,.163,z],'#bcb7a9',.5);
  box(-5.27,.16,2.98,10.54,3.08,.15,'#ebeee9','#e5e5d9','#bbc5bd');
  for(let x=-4.8;x<-1;x+=1.22){
   box(x,1.03,2.88,1.15,1.52,.08,'#74878c','#94bfcb','#7999a0');
   box(x+.54,1.05,2.78,.045,1.5,.06,'#f4f4ed','#e0e4df','#bac7c5');
  }
  box(-.45,1.01,2.75,3.45,1.54,.12,'#68777a','#f7f6ea','#819295');
  box(-.15,2.96,2.62,2.85,.34,.28,'#faf8ed','#d7dcd5','#9ca9a8');
  box(-.05,2.99,2.60,2.6,.055,.035,'#849794','#627475','#899898');
  for(const x of [-5.2,5.03])for(const z of [-3.05,2.89])box(x,.16,z,.18,3.15,.18,'#dde1d6','#c1cbc4','#96aaa4');
  for(let z=-2.3;z<=1.3;z+=1.65)for(let x=-4.25;x<4.2;x+=1.8){
   for(const dx of [.05,1.18])box(x+dx,.17,z+.12,.075,.63,.53,'#919b96','#72817d','#5c6a67');
   box(x,.8,z,1.37,.085,.76,'#c59560','#a6784f','#896a4c');
   box(x+.37,.89,z+.13,.63,.035,.38,'#acb8ba','#697d83','#536971');
   box(x+.37,.92,z+.48,.63,.38,.045,'#485963','#344b59','#192e37');
   box(x+.4,.95,z+.465,.57,.31,.01,'#7cbaca','#6da8be','#547e87');
   box(x+.41,.48,z-.43,.53,.075,.46,'#668783','#4f716f','#466762');
   box(x+.42,.52,z-.44,.52,.44,.055,'#72988d','#577e75','#446b65');
  }
  box(.7,2.45,.02,.49,.19,.39,'#edefe9','#aebdb9','#9caaa8');
  box(.9,2.64,.18,.055,.53,.055,'#859797','#81908b','#667976');
  for(let n=0;n<7;n++){let x=-4.2+n*1.38;box(x,3.12,-.84,.1,.06,1.9,'#e5e9e4','#fff4c8','#fff6cf')}
  box(4.47,1.1,2.61,.65,.85,.25,'#c9d4cf','#e9e9dd','#a8b7ae');
  box(4.56,1.62,2.595,.44,.18,.02,'#50666a','#304750','#20323a');
  box(-5.35,roof,-3.18,10.7,.15,6.36,'#c3beb1','#a79e91','#978f84');
  const shown=Math.min(count,24),cols=Math.min(6,Math.max(1,Math.ceil(shown/4))),rows=Math.ceil(shown/cols);
  const w=Math.min(1.70,9.8/cols),d=Math.min(1.42,5.72/rows);
  for(let n=0;n<shown;n++){const x=-(cols*w)/2+n%cols*w,z=-(rows*d)/2+Math.floor(n/cols)*d;
   const a=w-.10,b=d-.10,at=(u,v)=>[x+u*a,roof+.26+v*.22,z+v*b];
   box(x+.08,roof+.15,z+b*.84,a-.16,.25,.06,'#919d9f','#737e7c','#656e70');
   face([at(0,0),at(1,0),at(1,1),at(0,1)],n%3===0?'#223d59':'#1d344e','#cbdae0');
   for(let j=1;j<6;j++)beam(at(j/6,0),at(j/6,1),'#7795a6',.6);
   for(let j=1;j<10;j++)beam(at(0,j/10),at(1,j/10),'#708ca2',.5);
  }
  const trunk=[[4.1,roof+.27,1.6],[4.79,roof+.27,1.6],[4.79,roof+.27,2.48],[4.79,1.94,2.48]];
  const lines=[trunk,[[4.8,1.1,2.48],[4.8,.29,2.48],[4.8,.29,-1.99],[2.15,.29,-1.99],[2.15,.89,-1.99]],[[4.44,1.4,2.55],[3.91,1.4,2.55],[3.91,3.16,2.55],[3.91,3.16,.18],[.97,3.16,.18],[.97,2.6,.18]]];
  lines.forEach((line,k)=>line.slice(1).forEach((p,i)=>beam(line[i],p,k?'#52dacc':'#e9ca60',2.3,true)));
 }
 function draw(){
  const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;
  const ratio=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#c8dce0');bg.addColorStop(.47,'#f1e9d8');bg.addColorStop(1,'#a7bbb9');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const cs=Math.cos(yaw),sn=Math.sin(yaw),scale=Math.min(W/14.8,H/12.3);
  function proj([x,y,z]){const depth=x*sn-z*cs,dist=depth*.85+y*.48,k=scale*28/(28-dist);return [W*.5+(x*cs+z*sn)*k,H*.65+(depth*.48-y*.85+.92)*k,dist]}
  ctx.save();ctx.translate(W*.5,H*.76);ctx.scale(scale*5.9,scale*1.45);const shadow=ctx.createRadialGradient(0,0,.2,0,0,1);shadow.addColorStop(0,'#203a3e55');shadow.addColorStop(1,'#203a3e00');ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  const sunlight=proj([-5,roof+3.2,-.6]);
  for(let j=0;j<4;j++){const end=proj([-2.8+j*.68,roof+.48,-.9]);const g=ctx.createLinearGradient(sunlight[0],sunlight[1],end[0],end[1]);g.addColorStop(0,'#fff2b500');g.addColorStop(.75,'#fff0a59c');g.addColorStop(1,'#fff6c5');ctx.beginPath();ctx.moveTo(sunlight[0]+j*9,sunlight[1]);ctx.lineTo(end[0],end[1]);ctx.strokeStyle=g;ctx.lineWidth=2;ctx.stroke()}
  const items=[];
  for(const f of faces){const pp=f.points.map(proj);items.push({pp,f,z:pp.reduce((s,p)=>s+p[2],0)/pp.length})}
  for(const l of paths){const pp=[proj(l.a),proj(l.b)];items.push({pp,l,z:(pp[0][2]+pp[1][2])/2+(l.energy?.3:.10)})}
  items.sort((a,b)=>a.z-b.z);
  for(const {pp,f,l} of items){
   ctx.beginPath();ctx.moveTo(pp[0][0],pp[0][1]);for(const p of pp.slice(1))ctx.lineTo(p[0],p[1]);
   if(f){ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.lineWidth=f.edge?1:.65;ctx.strokeStyle=f.edge||f.color;ctx.stroke()}
   else {ctx.lineWidth=l.width;ctx.strokeStyle=l.color;ctx.stroke();if(l.energy){const t=(time*.68)%1;ctx.beginPath();ctx.arc(pp[0][0]+(pp[1][0]-pp[0][0])*t,pp[0][1]+(pp[1][1]-pp[0][1])*t,2.6,0,2*Math.PI);ctx.fillStyle='#fffee0';ctx.fill()}}
  }
 }
 function tick(now){frame=0;if(!visible||paused||document.hidden)return;if(last&&now-last<40){frame=requestAnimationFrame(tick);return}time+=last?Math.min(.15,(now-last)/1000):0;last=now;draw();frame=requestAnimationFrame(tick)}
 function sync(){cancelAnimationFrame(frame);last=0;frame=0;draw();if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(tick);toggle.textContent=paused?'Animar flujo':'Pausar flujo'}
 function setCut(v){cut=Math.max(0,Math.min(1,v));slider.value=Math.round(cut*100);model();draw()}
 slider.oninput=()=>{manual=true;setCut(+slider.value/100)};
 toggle.onclick=()=>{paused=!paused;sync()};
 canvas.onpointermove=e=>{if(reduced||e.pointerType==='touch')return;const r=canvas.getBoundingClientRect();yaw=.43+((e.clientX-r.left)/r.width-.5)*.32;draw()};
 function scroll(){if(reduced||manual||!visible)return;const host=window.frameElement,r=canvas.getBoundingClientRect(),top=r.top+(host?host.getBoundingClientRect().top:0),vh=host?parent.innerHeight:innerHeight;setCut((vh-top)/(vh+r.height))}
 (window.frameElement?parent:window).addEventListener('scroll',scroll,{passive:true});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)scroll();sync()}).observe(canvas);
 new ResizeObserver(draw).observe(canvas);document.addEventListener('visibilitychange',sync);
 window.updateClassScene=(n,p)=>{count=n;note.textContent=n+' paneles · '+p.brand+' · '+(n*p.watts/1000).toLocaleString('es-MX',{maximumFractionDigits:2})+' kWp'+(n>24?' · vista parcial del arreglo':'');model();draw()};
 model();sync();
})();
