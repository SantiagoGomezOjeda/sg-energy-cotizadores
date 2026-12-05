(() => {
  const root = document.querySelector('#panel-explorer');
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const slider = root.querySelector('input'), button = root.querySelector('button'), select = root.querySelector('select');
  const layers = [
    ['Marco de aluminio','El perfil rígido sujeta los bordes del laminado. El sello perimetral ayuda a impedir la entrada de humedad.'],
    ['Vidrio frontal','El vidrio templado deja pasar la luz y protege las celdas contra impactos y desgaste.'],
    ['Encapsulante frontal','Esta película transparente adhiere el vidrio a las celdas y amortigua esfuerzos mecánicos.'],
    ['Celdas de silicio','Cada celda convierte parte de la luz en electricidad de corriente continua. Las celdas trabajan conectadas entre sí.'],
    ['Interconexiones metálicas','Las cintas conductoras unen los contactos de las celdas para formar cadenas eléctricas. Su disposición depende de la tecnología.'],
    ['Encapsulante posterior','Una segunda película fija y aísla las conexiones por la parte posterior.'],
    ['Cubierta posterior','La lámina trasera sella y aísla el conjunto. Algunos diseños emplean un segundo vidrio.'],
    ['Caja, diodos y conectores','La caja reúne las salidas y aloja diodos de derivación que permiten rodear grupos de celdas sombreadas. Los cables terminan en conectores.']
  ];
  layers.forEach(([name],i)=>select.add(new Option(name,i)));
  let focus=3, progress=0, playing=false, visible=false, frame=0, last=0, interacted=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function describe(){select.value=String(focus);root.querySelector('[data-description]').textContent=layers[focus][1];}
  function paint(){
    if(!ctx)return;
    const ratio=canvas.width/640;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,640,330);
    const t=progress/100, spread=t*t*(3-2*t);
    const pos=(x,y,z)=>[285+x*.92-y*.53,164+x*.16+y*.34-z];
    const poly=(points,fill,stroke,width=.8)=>{
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    };
    const line=(points,color,width)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()};
    const rect=(x,y,w,h,z,fill,edge)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>pos(a,b,z)),fill,edge);
    const gradient=(a,b,c)=>{const g=ctx.createLinearGradient(60,20,490,285);g.addColorStop(0,a);g.addColorStop(.48,b);g.addColorStop(1,c);return g};
    const sheet=(z,fill,edge,depth=1.3)=>{
      poly([pos(-184,79,z),pos(184,79,z),pos(184,79,z-depth),pos(-184,79,z-depth)],edge);
      poly([pos(184,-79,z),pos(184,79,z),pos(184,79,z-depth),pos(184,-79,z-depth)],edge);
      rect(-184,-79,368,158,z,fill,edge);
    };
    const z=[5,4,3,2,1,0,-1,-5].map((n,i)=>n+spread*[102,74,44,16,-9,-33,-60,-88][i]);
    ctx.save();ctx.translate(275,260);ctx.scale(1,.14);const shadow=ctx.createRadialGradient(0,0,1,0,0,210);shadow.addColorStop(0,'#000a');shadow.addColorStop(1,'transparent');ctx.fillStyle=shadow;ctx.fillRect(-215,-215,430,430);ctx.restore();
    const box=z[7]-23*spread;
    for(const sign of [-1,1]){
      const cable=[pos(sign*26,0,box),pos(sign*52,35,box-4),pos(sign*86,48,box-8),pos(sign*126,33,box-9)];
      line(cable,'#040a0d',5);line(cable,'#475760',1.2);
      line([cable[3],pos(sign*146,33,box-9)],'#83949a',7);line([cable[3],pos(sign*142,33,box-9)],'#242e33',5);
    }
    rect(-32,-16,64,35,box-4,'#111a20','#718187');rect(-32,-16,64,35,box,'#28343b','#829096');
    for(let n=-1;n<=1;n++){rect(n*17-5,-5,10,10,box+1,'#101517','#88979a');rect(n*17-5,-4,2,8,box+1,'#c4c8bd')}
    sheet(z[6],gradient('#e7eae6','#afbfbd','#e1e7e1'),'#849497',2);
    sheet(z[5],'rgba(210,237,224,.21)','#8fb4b4');
    for(let row=0;row<6;row++){const y=-70+row*25;rect(-178,y,356,1.8,z[4],'#d9a76c');}
    for(let col=0;col<12;col++) for(let row=0;row<6;row++){
      const x=-180+col*30,y=-75+row*25,v=z[3],w=29,h=24,k=2;
      poly([[k,0],[w-k,0],[w,k],[w,h-k],[w-k,h],[k,h],[0,h-k],[0,k]].map(([a,b])=>pos(x+a,y+b,v)),gradient('#204366',(row+col)%3?'#101e36':'#142941','#29465d'),'#889ca4',.45);
      for(let j=3;j<h;j+=3)line([pos(x+1,y+j,v),pos(x+w-1,y+j,v)],'rgba(177,205,225,.37)',.45);
    }
    sheet(z[2],'rgba(196,225,218,.12)','#a9c4c2');
    sheet(z[1],gradient('rgba(160,218,232,.28)','rgba(233,255,255,.08)','rgba(94,161,177,.28)'),'#a2d6db',2);
    poly([pos(-144,-78,z[1]),pos(-90,-78,z[1]),pos(0,78,z[1]),pos(-54,78,z[1])],'rgba(225,250,255,.11)');
    const metal=gradient('#f6fbfb','#687f8d','#dce5e8'), f=z[0];
    for(const [x,y,w,h] of [[-190,-85,380,6],[-190,79,380,6],[-190,-79,6,158],[184,-79,6,158]]){
      rect(x,y,w,h,f,metal,'#a5b3b6');line([pos(x,y+h,f-3),pos(x+w,y+h,f-3)],'#607580',2.2);
    }
    if(t>.12){
      const endpoint=focus===7?pos(32,0,box):pos(182,-62,z[focus]);
      line([endpoint,[510,endpoint[1]],[522,endpoint[1]-9]],'#d0ea91',1.3);
      ctx.fillStyle='#d0ea91';ctx.beginPath();ctx.arc(...endpoint,2.8,0,Math.PI*2);ctx.fill();
      ctx.font='bold 14px Arial';ctx.fillText(['Marco','Vidrio','Encapsulante','Celdas','Conexiones','Encapsulante','Cubierta','Caja de unión'][focus],524,endpoint[1]-7);
    }
  }
  function resize(){canvas.width=Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2));canvas.height=Math.round(canvas.width*330/640);paint()}
  function sync(){slider.value=String(Math.round(progress));button.textContent=playing?'Pausar':progress>=100?'Repetir apertura':'Ver apertura';paint()}
  function schedule(){cancelAnimationFrame(frame);last=0;if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick)}
  function tick(now){if(!root.isConnected)return;progress=Math.min(100,progress+(last?Math.min(80,now-last)/55:0));last=now;if(progress>=100)playing=false;sync();if(playing)frame=requestAnimationFrame(tick)}
  button.onclick=()=>{interacted=true;if(progress>=100)progress=0;playing=!playing;sync();schedule()};
  slider.oninput=()=>{interacted=true;playing=false;progress=Number(slider.value);sync();schedule()};
  select.onchange=()=>{interacted=true;playing=false;focus=Number(select.value);progress=100;describe();sync();schedule()};
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible&&!interacted&&!reduced.matches&&progress<100)playing=true;sync();schedule()},{threshold:.15}).observe(canvas);
  new ResizeObserver(resize).observe(canvas);document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;interacted=true;sync();schedule()}});
  describe();resize();sync();
})();
