if(typeof document!=='undefined')(()=>{
 const $=s=>document.querySelector(s),catalog=generalCatalog,panels=catalog.panels;
 for(const p of panels) $('#panel-choice').add(new Option(p.brand+' · '+p.watts+' W',p.model));
 let panel;
 const money=n=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:2,maximumFractionDigits:2}).format(n),num=(n,d=0)=>n.toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
 let lastQuote=null;
 const set=(id,text)=>$(id).textContent=text;
 const stat=(label,value,unit='')=>`<article class="stat"><span>${label}</span><strong>${value}</strong><small>${unit}</small></article>`;
 function demandEstimate(){
   const mode=$('#mode').value;
   $('#bill-fields').hidden=mode!=='bill';$('#energy-fields').hidden=mode==='bill';$('#scenario-field').hidden=mode==='manual';
   const hasDemand=mode!=='manual'||$('#monthly-energy').value!=='';
   $('#tariff-fields').hidden=!hasDemand;$('#yield-fields').hidden=!hasDemand;
   $('#quantity').readOnly=mode!=='manual';
   if(!hasDemand)return null;
   if(mode!=='manual')$('#quantity').value='';
   function read(id,label){const field=$(id);if(!field.checkValidity()||!Number.isFinite(field.valueAsNumber))throw Error(label);return field.valueAsNumber}
   let consumption,bill;
   const fixed=read('#fixed','Revisa los cargos ajenos al consumo.'),rate=read('#rate','Revisa el precio por kWh.');
   if(mode==='bill'){
     bill=read('#bill','Ingresa tu pago mensual para calcular la cotización.');
     
     if(fixed>=bill)throw Error('El pago debe superar los cargos ajenos al consumo.');
     consumption=(bill-fixed)/rate;
   }else consumption=read('#monthly-energy','Ingresa los kWh mensuales del recibo.');
   const hours=read('#sun-hours','Revisa las horas solares pico.'),performance=read('#performance','Revisa el rendimiento.');
   const target=consumption/(hours*30*performance/100)*1000;
   choosePanel(target);
   const yieldKWh=panel.watts/1000*hours*30*performance/100,quantity=Math.ceil(consumption/yieldKWh);
   if(!Number.isSafeInteger(quantity)||quantity>10000)throw Error('El cálculo supera el límite de paneles. Revisa las unidades.');
   if(mode!=='manual')$('#quantity').value=$('#scenario-count').value===''?quantity:read('#scenario-count','Escribe una cantidad entera de paneles entre 1 y 10 000.');
   return {mode,bill,fixed,rate,consumption,hours,performance,yieldKWh,recommended:quantity};
 }
 function renderSavings(q){
   const d=q.demand;
   $('#savings-values').innerHTML='';
   if(!d){set('#savings-note','Ingresa los kWh mensuales del recibo para estimar el ahorro y el plazo de recuperación.');return}
   const covered=Math.min(d.consumption,q.quantity*d.yieldKWh);
   const remaining=d.consumption-covered;
   const before=d.bill??(d.fixed+d.consumption*d.rate);
   const after=d.fixed+remaining*d.rate;
   const savings=covered*d.rate;
   const months=Math.ceil(q.total/savings);
   const years=Math.floor(months/12),rest=months%12;
   const duration=[years?years+(years===1?' año':' años'):'',rest?rest+(rest===1?' mes':' meses'):''].filter(Boolean).join(' y ');
   $('#savings-values').innerHTML=stat('Recibo actual',money(before),'MXN al mes')+stat('Recibo con paneles',money(after),num(remaining,2)+' kWh/mes pendientes y '+money(d.fixed)+' de cargos')+stat('Ahorro mensual estimado',money(savings),num(covered,2)+' kWh/mes cubiertos')+stat('Recuperación simple',duration,'Inversión cotizada ÷ ahorro mensual, redondeado al mes completo');
   set('#savings-note','El modelo supone que la producción hasta tu consumo mensual reduce los kWh cobrados al precio promedio indicado. Conserva los cargos fijos y asigna valor cero al excedente. El plazo usa solo los costos cotizados y supone ahorro constante, sin financiamiento ni mantenimiento. La tarifa, el contrato y la producción real pueden cambiar el resultado.');
   q.savings={before,after,savings,remaining,months};
 }

 function choosePanel(target){
   const cost=p=>target?Math.ceil(target/p.watts)*p.priceMXN:p.priceMXN/p.watts;
   const best=panels.reduce((a,b)=>cost(b)<cost(a)?b:a);
   panel=panels.find(p=>p.model===$('#panel-choice').value)||best;
   set('#panel-info',panel.brand+' · '+panel.model+' · '+money(panel.priceMXN)+' MXN por panel con IVA. '+(target?'Recomendado para cubrir tu consumo al menor precio en paneles: ':'Menor precio por watt del catálogo: ')+best.brand+'.');
 }
 function update(){try{choosePanel(0);const demand=demandEstimate();
 const quantity=$('#quantity').valueAsNumber,extras=$('#extras'),labor=$('#installation');
 if(!$('#quantity').checkValidity()||!Number.isInteger(quantity)||!extras.checkValidity()||!labor.checkValidity())throw Error('Revisa la cantidad, los gastos y el porcentaje de instalación.');
 const equipment=quantity*panel.priceMXN+(extras.valueAsNumber||0);
 const q={quantity,demand,installedKW:quantity*panel.watts/1000,total:equipment*(1+labor.valueAsNumber/100)};

 const sourceLink=document.createElement('a');
 sourceLink.href=panel.brand.startsWith('LONGi')?catalog.longiSource:catalog.leaptonSource;
 sourceLink.target='_blank';
 sourceLink.rel='noopener noreferrer';
 sourceLink.textContent=catalog.supplier;
 $('#retail-source').replaceChildren('Precio de venta por pieza de SG Energy. Referencia comercial: ',sourceLink,'. Consulta del '+catalog.consulted+'. El aula utiliza los proveedores de su propio catálogo.');
 renderSavings(q);
 $('#demand-summary').hidden=!demand;
 if(demand)set('#demand-summary',(demand.mode==='bill'?'Consumo estimado desde el pago: ':'Consumo del recibo: ')+num(demand.consumption,2)+' kWh/mes. Producción estimada por panel: '+num(demand.yieldKWh,2)+' kWh/mes. Se recomiendan '+demand.recommended+' paneles para cubrir ese consumo. Con '+q.quantity+' paneles se estiman '+num(q.quantity*demand.yieldKWh,2)+' kWh/mes. La producción varía con la estación, orientación y sombras.');lastQuote=q;set('#quote-error','');$('#quote-output').hidden=false;$('#download-quote').disabled=false;$('#print-quote').disabled=false;
 $('#sizing').innerHTML=stat('Potencia instalada',num(q.installedKW,2),'kWp');
 set('#total',money(q.total));set('#scope-note','Incluye los paneles y los conceptos adicionales ingresados.');set('#quantity-note',q.quantity+' paneles '+panel.brand+' · '+panel.model);
 }catch(e){lastQuote=null;$('#quote-output').hidden=true;set('#quote-error',e.message);$('#download-quote').disabled=true;$('#print-quote').disabled=true;}}
 function reset(){ $('#quote-form').reset();$('#quantity').value=14;$('#installation').value=40;update();}
 $('#mode').onchange=()=>{if($('#mode').value==='manual'&&!$('#quantity').value)$('#quantity').value=14;update()};
 $('#quote-form').addEventListener('input',update);$('#quote-form').addEventListener('change',update);$('#quote-form').onsubmit=e=>e.preventDefault();$('#reset-quote').onclick=reset;$('#print-quote').onclick=()=>window.print();
 $('#download-quote').onclick=()=>{if(!lastQuote)return;const q=lastQuote,rows=[['Concepto','Valor','Unidad'],['Modelo',panel.model,panel.brand],['Paneles',q.quantity,'piezas'],['Precio final por panel',panel.priceMXN,'MXN con IVA'],['Total estimado',q.total,'MXN sobre conceptos declarados'],['Referencia de venta',catalog.supplier,catalog.consulted],['Catálogo público',panel.brand.startsWith('LONGi')?catalog.longiSource:catalog.leaptonSource,'']];if(q.demand){const d=q.demand;rows.push(['Consumo mensual',d.consumption,'kWh/mes'],['Horas solares pico',d.hours,'h/día'],['Rendimiento',d.performance,'%'],['Producción por panel',d.yieldKWh,'kWh/mes']);const s=q.savings;rows.push(['Recibo actual',s.before,'MXN/mes'],['Recibo con paneles',s.after,'MXN/mes'],['Consumo pendiente',s.remaining,'kWh/mes'],['Ahorro mensual estimado',s.savings,'MXN/mes'],['Recuperación simple',s.months,'meses sobre costos declarados']);if(d.mode==='bill')rows.push(['Pago mensual',d.bill,'MXN'],['Otros cargos',d.fixed,'MXN'],['Precio promedio',d.rate,'MXN/kWh'])}const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),a=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='Cotizacion_SG_Energy.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 reset();
})();

