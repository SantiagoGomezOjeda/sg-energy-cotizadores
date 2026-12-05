(() => {
  const canvas = document.createElement('canvas');
  canvas.className='photon-field'; canvas.setAttribute('aria-hidden','true'); document.body.prepend(canvas);
  const ctx=canvas.getContext('2d'); if(!ctx)return;
  const control=document.createElement('button');control.type='button';control.className='photon-toggle';
  document.querySelector('.top-inner').append(control);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches, x=-999,y=-999,time=0,last=0,frame=0,w=0,h=0,photonCount=16;
  const stars=Array.from({length:180},()=>[Math.random(),Math.random(),Math.random()]);
  addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY},{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)x=y=-999});
  function draw(now){
    frame=0;if(!canvas.isConnected)return;time+=!paused&&last?Math.min(50,now-last)*.001:0;last=now;
    ctx.clearRect(0,0,w,h);
    stars.forEach(([u,v,k],i)=>{
      const a=(u*w+time*(i<photonCount?32:1)*(k+.25))%(w+50)-25,b=v*h;
      if(i>=photonCount){ctx.fillStyle='rgba(221,241,238,'+(.25+.55*k)+')';ctx.fillRect(a,b,1+k,1+k);return}
      const bend=px=>{const dx=px-x,dy=b-y;return Math.sign(dy||1)*18*Math.exp(-(dx*dx+dy*dy)/3400)};
      const grad=ctx.createLinearGradient(a-28,b,a,b);grad.addColorStop(0,'transparent');grad.addColorStop(1,'rgba(201,237,105,.77)');
      ctx.strokeStyle=grad;ctx.beginPath();for(let j=-28;j<=0;j+=2){const py=b+bend(a+j);if(j===-28)ctx.moveTo(a+j,py);else ctx.lineTo(a+j,py)}ctx.stroke();
    });
    if(!paused&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function refresh(){cancelAnimationFrame(frame);w=innerWidth;h=innerHeight;photonCount=w<650?32:52;const scale=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx.setTransform(scale,0,0,scale,0,0);control.textContent=paused?'Animar fotones':'Pausar fotones';last=0;draw(performance.now())}
  control.onclick=()=>{paused=!paused;refresh()};reduced.onchange=()=>{paused=reduced.matches;refresh()};
  addEventListener('resize',refresh);document.addEventListener('visibilitychange',refresh);refresh();
})();

