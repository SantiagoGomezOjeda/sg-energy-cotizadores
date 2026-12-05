const get = id => document.getElementById(id);
const format = new Intl.NumberFormat('es-MX', {maximumFractionDigits:2});
const currency = new Intl.NumberFormat('es-MX', {style:'currency', currency:'MXN'});
const num = n => format.format(n);
const money = n => currency.format(n);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const label = item => `${item.brand} ${item.model}`;
const scenario = get('scenario');
const equipment = get('equipment');
const battery = catalog.battery;
const core = [
  ['days','Días lectivos al mes',20,1,31,1],['months','Meses lectivos al año',8,1,12,1],
  ['sun','Horas solares pico al día',5.5,.1,24,'any'],['rate','Tarifa variable (MXN/kWh)',4.067,0,1000,'any'],
  ['goal','Cobertura solar objetivo (%)',85,1,100,'any'],['backup','Respaldo objetivo (h)',2,.1,72,'any'],
  ['extras','Instalación y otros costos (MXN)',8000,0,1e7,'any'],['fixed','Cargos fijos (MXN/mes)',0,0,1e6,'any']
];
const advanced = [
  ['performance','Rendimiento solar (%)',80,1,100,'any'],['use','Aprovechamiento en horario lectivo (%)',80,1,100,'any'],
  ['pf','Factor de potencia de diseño (%)',95,1,100,'any'],['cold','Temperatura mínima de celda (°C)',5,-40,25,'any'],
  ['hot','Temperatura máxima de celda (°C)',70,25,85,'any'],['dod','Profundidad de descarga (%)',90,1,90,'any'],
  ['backupEfficiency','Eficiencia de descarga a CA (%)',90,1,93,'any']
];
const manual = [
  ['series1','Paneles en serie · MPPT 1',5,1,20,1],['parallel1','Cadenas paralelas · MPPT 1',2,0,3,1],
  ['series2','Paneles en serie · MPPT 2',5,1,20,1],['parallel2','Cadenas paralelas · MPPT 2',2,0,3,1]
];
function fields(target, definitions) {
  get(target).innerHTML = definitions.map(([id,name,value,min,max,step]) => `<label for="${id}">${name}<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${value}" required></label>`).join('');
}
fields('parameters', core);
fields('advanced', advanced);
fields('manual-parameters', manual);
for (const panel of catalog.panels) get('panel').add(new Option(`${label(panel)} · ${panel.watts} W`, panel.id));
for (const inverter of catalog.inverters) get('inverter').add(new Option(`${label(inverter)} · ${inverter.watts / 1000} kW`, inverter.id));

function addRow(item) {
  const row = get('equipment-row').content.firstElementChild.cloneNode(true);
  row.querySelectorAll('[data-key]').forEach(field => { field.value = item[field.dataset.key]; });
  equipment.append(row);
  return row;
}

function table(headers, rows, caption) {
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(caption)}"><table><thead><tr>${headers.map(head => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const list = pairs => `<dl class="data-list">${pairs.map(([name,value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('')}</dl>`;
const metric = (name,value,description = '',primary = false) => `<div class="metric${primary ? ' primary' : ''}"><span>${name}</span><strong>${value}</strong><small>${description}</small></div>`;
const link = (url,name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;
const displayPayback = n => n === null ? 'Sin retorno calculable' : `${num(n)} años`;
const circuitName = circuit => circuit === '240' ? '240 V L1–L2' : `120 V ${circuit}`;
const distribution = catalog.distribution;
const distributionSpec = 'Distribución del banco · 4 pares de conexiones · 9–60 V CC · 1,000 A nominales';
const glossary = `<dl class="guide"><dt>kW, kWh y kWp</dt><dd>Los kW miden la potencia que pide el aula en un instante. Los kWh miden la energía consumida durante un periodo. Los kWp indican la potencia nominal de los paneles.</dd>
<dt>HSP y MPPT</dt><dd>Las horas solares pico expresan el sol recibido en un día como horas equivalentes de sol pleno. El MPPT es el control del inversor que busca el punto donde los paneles producen más potencia.</dd>
<dt>Voc, Isc, Vmp e Imp</dt><dd>Voc es el voltaje sin carga e Isc es la corriente de cortocircuito. Vmp e Imp son el voltaje y la corriente cuando el panel produce su máxima potencia. STC indica condiciones estándar de prueba.</dd>
<dt>CA, CC, BMS y CAN</dt><dd>La corriente alterna alimenta el salón. Los paneles y baterías usan corriente continua. El BMS supervisa la batería y CAN es el medio de comunicación con el inversor.</dd></dl>`;
get('glossary').innerHTML = glossary;
const taxNote = input => ({
  pending:'IVA del inversor pendiente de confirmación. La inversión y el plazo de recuperación son provisionales.',
  included:'El usuario indicó que el proveedor incluye el IVA del inversor.',
  add:'El escenario suma 16 % al precio publicado del inversor.'
})[input.taxStatus];
const chargeAssumption = 'Autonomía a demanda simultánea, con batería inicialmente cargada.';
const invalidMessage = 'Ajusta los datos para obtener una propuesta que cumpla los límites eléctricos modelados.';

function chart(rows, maximum, caption) {
  return `<div class="chart" role="group" aria-label="${caption}">${rows.map(([name,value,style = '']) => `<div class="chart-row ${style}"><div class="chart-label"><span>${name}</span><b>${num(value)} kWh</b></div><div class="chart-track" aria-hidden="true"><i style="width:${maximum > 0 ? 100 * value / maximum : 0}%"></i></div></div>`).join('')}</div>`;
}

function solarChart(load, design) {
  return chart([['Consumo del aula',load.monthly],['Solar aprovechada',design.usedMonthly,'alt'],['Energía facturada de red',design.residual,'grid-power']],load.monthly,'Balance de un mes lectivo');
}

function stats(load, design) {
  const valid = design && !design.issues.length;
  return metric('Inversión inicial · MXN', valid ? money(design.total) : 'Por definir',valid && get('tax-status').value === 'pending' ? 'IVA del inversor por confirmar' : 'Equipos y gastos declarados',true) +
    metric('Consumo del salón', `${num(load.monthly)} kWh`, 'Por mes lectivo') +
    metric('Ahorro anual · MXN', valid ? money(design.annualSavings) : 'Por definir', 'Solo energía del aula') +
    metric('Autonomía estimada', valid ? `${num(design.bank.autonomy)} h` : 'Por definir', 'A demanda simultánea');
}

function warnings(design) {
  const issues = design.issues.concat(design.bank.advisory);
  if (!design.meetsTarget) issues.push('El arreglo queda por debajo de la cobertura solar elegida.');
  if (!issues.length) return '<p class="callout">Cumple los límites eléctricos modelados. Verificación preliminar con fichas comerciales.</p>';
  return `<div class="callout warning"><b>${design.issues.length ? 'Configuración fuera de límites' : 'Observaciones del escenario'}</b><ul>${issues.map(issue => `<li>${issue}</li>`).join('')}</ul></div>`;
}

function pvTable(design, expanded = false) {
  const heads = expanded ? ['MPPT','Serie × paralelo','Potencia (kWp)','Voc STC / frío (V)','Vmp STC / calor / frío (V)','Imp STC / calor (A)','Isc STC / diseño (A)'] : ['MPPT','Serie × paralelo','kWp','Vmp (V)','Imp (A)'];
  const rows = design.trackers.map((tracker, index) => {
    const first = [`${index + 1}`,tracker.strings ? `${tracker.series} × ${tracker.strings}` : 'Libre',num(tracker.watts / 1000)];
    if (!tracker.strings) return first.concat(Array(heads.length - first.length).fill('—'));
    if (!expanded) return first.concat(num(tracker.vmp),num(tracker.imp));
    return first.concat(`${num(tracker.voc)} / ${num(tracker.vocCold)}`,`${num(tracker.vmp)} / ${num(tracker.vmpHot)} / ${num(tracker.vmpCold)}`,`${num(tracker.imp)} / ${num(tracker.impHot)}`,`${num(tracker.isc)} / ${num(tracker.iscDesign)}`);
  });
  return table(heads,rows,'Configuración por MPPT');
}

function arraySummary(design) {
  return `<p><b>${design.count} módulos · ${num(design.watts / 1000)} kWp</b> en ${label(design.panel)}. Superficie de módulos de ${num(design.count * design.panel.area)} m², antes de separaciones y pasillos.</p>`;
}

function bankSummary(design) {
  const bank = design.bank;
  return `<p><b>${bank.modules} módulos ${label(battery)}</b> en paralelo, uno por cadena. ${num(battery.volts)} V nominales, ${num(battery.ah * bank.modules)} Ah, ${num(bank.nominal)} kWh nominales y ${num(bank.usable)} kWh útiles en CA.</p>${bank.distributors ? `<p>Se presupuestan ${bank.distributors} módulos de distribución ${label(distribution)}. El proveedor de la batería admite hasta tres unidades sin barras colectoras.</p>` : ''}`;
}

function showResults(input, load, design) {
  get('snapshot').innerHTML = stats(load, design);
  get('print').disabled = !design || Boolean(design.issues.length);
  if (!design) {
    get('result').innerHTML = '<p class="callout warning">El catálogo no ofrece un arreglo viable para estos parámetros. Revisa las temperaturas o elige otro componente.</p>';
    get('aula-scene').querySelector('output').textContent = 'Arreglo pendiente';
    return;
  }
  window.updateClassScene?.(design.count,design.panel);
  const power = `${num(load.watts / 1000)} kW`;
  const current = `${num(load.legs[0])} / ${num(load.legs[1])} A`;
  const summary = warnings(design) + list([['Demanda simultánea',power],['Corriente estimada L1 / L2',current],['Consumo anual',`${num(load.yearly)} kWh`]]);
  const array = `<section class="result-block"><h3>Arreglo fotovoltaico</h3>${arraySummary(design)}${pvTable(design)}<p class="note">${design.theoretical} módulos según la meta energética, antes de ajustar a las cadenas y a los límites del inversor.</p></section>`;
  const hardware = `<section class="result-block"><h3>Inversor y respaldo</h3><p>${label(design.inverter)} · ${num(design.inverter.watts / 1000)} kW · 120/240 V CA · 60 Hz.</p>${bankSummary(design)}<p class="note">${chargeAssumption}</p></section>`;
  const economy = design.issues.length ? `<p class="note">${invalidMessage}</p>` : `<section class="result-block"><h3>Balance por mes lectivo</h3>${solarChart(load,design)}${list([['Cobertura solar',`${num(design.coverage * 100)} %`],['Ahorro mensual',`${money(design.usedMonthly * input.rate)} MXN`],['Pago mensual estimado de red',`${money(design.after)} MXN`],['Recuperación simple',displayPayback(design.payback)]])}</section>`;
  get('result').innerHTML = summary + array + hardware + economy + (design.issues.length ? '' : `<section class="result-block"><h3>Presupuesto del aula</h3>${budgetTable(input,design)}<p class="note">${taxNote(input)}</p></section>`);
}

function currentInput() {
  const editable = get('manual').checked;
  const values = Object.fromEntries([...core,...advanced].map(([id]) => [id,get(id).valueAsNumber]));
  const rows = [...equipment.rows].map(row => Object.fromEntries([...row.querySelectorAll('[data-key]')].map(field => [field.dataset.key,field.type === 'number' ? field.valueAsNumber : field.value.trim()])));
  return {...values,taxStatus:get('tax-status').value,equipment:rows,panel:get('panel').value,inverter:get('inverter').value,batteries:get('batteries').valueAsNumber,manual:editable,
    strings:editable ? [[get('series1').valueAsNumber,get('parallel1').valueAsNumber],[get('series2').valueAsNumber,get('parallel2').valueAsNumber]] : []};
}

let state;
function update() {
  const selected = get('manual').checked;
  get('strings').hidden = !selected;
  get('strings').disabled = !selected;
  const input = currentInput();
  const message = !scenario.checkValidity() ? 'Revisa los campos vacíos o fuera de rango.' :
    input.equipment.length === 0 ? 'Agrega al menos un equipo.' :
    input.equipment.some(row => !row.name) ? 'Escribe el nombre de cada equipo.' :
    input.equipment.every(row => !row.hours) ? 'Registra horas de uso para al menos un equipo.' : '';
  get('error').textContent = message;
  get('error').hidden = !message;
  scenario.classList.toggle('attempted',Boolean(message));
  get('report').replaceChildren();
  if (message) {
    state = undefined;
    get('snapshot').replaceChildren();
    get('result').innerHTML = '<p class="note">Completa el inventario y los parámetros para calcular el escenario.</p>';
    get('print').disabled = true;
    get('aula-scene').querySelector('output').textContent = 'Arreglo pendiente';
    return;
  }
  state = {input,...engineering.calculate(input)};
  showResults(input,state.load,state.design);
}

function restore() {
  scenario.reset();
  equipment.replaceChildren();
  engineering.demo.forEach(addRow);
  update();
}

const panelSpec = panel => `${panel.watts} Wp · Voc ${num(panel.voc)} V · Vmp ${num(panel.vmp)} V · Imp ${num(panel.imp)} A · Isc ${num(panel.isc)} A`;
const inverterSpec = inverter => `${num(inverter.watts / 1000)} kW CA · 120/240 V · 60 Hz · 2 MPPT de ${inverter.mpptMin}–${inverter.mpptMax} V`;
const batterySpec = () => `LiFePO₄ · ${num(battery.volts)} V · ${battery.ah} Ah · ${num(battery.kWh)} kWh · CAN`;
const products = [...catalog.panels.map(item => [item,'Panel',panelSpec(item)]),...catalog.inverters.map(item => [item,'Inversor',inverterSpec(item)]),[battery,'Batería',batterySpec()],[distribution,'Distribución',distributionSpec]];
get('catalog-table').innerHTML = table(['Componente','Equipo y especificación','Precio publicado','Proveedor y ficha'],products.map(([item,type,spec]) => [type,`<b>${label(item)}</b><br>${spec}${item.revision ? `<br><small>${item.revision}</small>` : ''}`,`${money(item.price)}<br><small>${item.tax}</small>`,`${link(item.store,item.supplier)} · ${link(item.spec,'Ficha técnica')}`]),'Equipos del catálogo') + `<p class="note">Consultas del ${catalog.consulted}. Los precios, impuestos, fletes y existencias se confirman con el proveedor.</p>`;

function budgetTable(input, design) {
  const items = [[design.panel, design.count], [design.inverter, 1], [battery, design.bank.modules]];
  if (design.bank.distributors) items.push([distribution, design.bank.distributors]);
  const rows = items.map(([item, qty]) => [label(item),num(qty),money(item.price),money(qty * item.price)]);
  if (design.inverterTax) rows.push(['IVA adicional del inversor','1',money(design.inverterTax),money(design.inverterTax)]);
  rows.push(['Instalación y otros materiales estimados','1',money(input.extras),money(input.extras)],
    ['<b>Inversión inicial</b>','','',`<b>${money(design.total)}</b>`]);
  return table(['Concepto','Cant.','MXN/unidad','Importe MXN'],rows,'Presupuesto detallado');
}

function reportSection(title,body) {
  return `<section class="sheet"><div class="print-brand">SG Energy · Propuesta técnico-comercial</div><h2>${title}</h2>${body}</section>`;
}

function buildReport(state) {
  const {input,load,design} = state;
  const {inverter,panel,bank} = design;
  const client = escapeHtml(get('client').value.trim());
  const author = escapeHtml(get('author').value.trim());
  const student = escapeHtml(get('student').value.trim());
  const today = new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeZone:'America/Mazatlan'}).format(new Date());
  const cover = `<section class="sheet cover"><div class="brand"><img src="assets/sg-energy-logo.webp" alt="Logotipo de SG Energy" width="56" height="56">SG <b>Energy</b></div><div><p class="eyebrow">Propuesta técnico-comercial</p><h1>${client}</h1><h3>Resumen ejecutivo</h3><p>Estimamos cubrir el ${num(design.coverage * 100)} % del consumo eléctrico del salón durante los meses de clase con ${design.count} paneles, un inversor de ${num(inverter.watts / 1000)} kW y un banco de ${bank.modules} baterías. La red aporta la energía restante. El periodo simple estimado es ${displayPayback(design.payback).toLowerCase()}.</p><div class="snapshot">${stats(load,design)}</div></div><div class="cover-meta"><b>${author}</b><br>Matrícula ${student} · TE1020<br>${today}</div></section>`;
  const loadTable = table(['Equipo','Cant.','W/equipo','h/día','Rama CA','kWh/día'],load.rows.map(row => [escapeHtml(row.name),num(row.quantity),num(row.watts),num(row.hours),circuitName(row.circuit),num(row.daily)]),'Inventario y consumo');
  const byDevice = load.rows.slice().sort((a,b) => b.daily - a.daily);
  const topLoads = byDevice.slice(0,5).map(row => [escapeHtml(row.name),row.daily]);
  if (byDevice.length > 5) topLoads.push(['Otros equipos',byDevice.slice(5).reduce((total,row) => total + row.daily,0)]);
  const loadSheet = reportSection('Consumo eléctrico del aula',`<p>${input.days} días por mes y ${input.months} meses lectivos al año. La demanda simultánea supone que todos los equipos pueden encenderse a la vez.</p>${list([['Demanda simultánea',`${num(load.watts / 1000)} kW`],['Consumo diario',`${num(load.daily)} kWh`],['Consumo mensual lectivo',`${num(load.monthly)} kWh`],['Consumo anual',`${num(load.yearly)} kWh`]])}<div class="print-section">${loadTable}</div><h3>Consumo diario por equipo</h3>${chart(topLoads,load.daily,'Consumo diario por equipo')}<h3>Guía de lectura</h3>${glossary}`);
  const tech = reportSection('Sistema fotovoltaico y respaldo',`${warnings(design)}<div class="print-section"><h3>Paneles y configuración</h3>${arraySummary(design)}<p>${panelSpec(panel)} por panel en condiciones estándar (STC). Meta energética de ${input.goal} %. Se estiman ${design.theoretical} módulos antes del ajuste a cadenas.</p>${pvTable(design,true)}<p class="note">El voltaje se suma en serie y la corriente en paralelo. Cada MPPT es una entrada independiente del inversor y tiene sus propios límites.</p></div><div class="print-section"><h3>${label(inverter)}</h3><p>${inverterSpec(inverter)}. ${inverter.revision || ''} Arranque a ${inverter.start} V. Máximos por MPPT de ${inverter.voc} V de circuito abierto, ${inverter.imp} A de trabajo, ${inverter.isc} A de cortocircuito y ${num(inverter.pvW / 1000)} kWp.</p><p>Ramas L1 y L2 a ${num(load.legs[0])} A y ${num(load.legs[1])} A frente a ${inverter.legA} A nominales por rama. Potencia simultánea de ${num(load.watts / 1000)} kW frente a ${num(inverter.watts / 1000)} kW nominales.</p></div><div class="print-section"><h3>Banco de baterías</h3>${bankSummary(design)}${list([['Tensión del banco / rango del inversor',`${num(battery.minV)}–${num(battery.maxV)} V / ${num(inverter.minBatteryV)}–${num(inverter.maxBatteryV)} V`],['Descarga estimada a tensión mínima',`${num(bank.demandA)} A totales / ${num(bank.demandA / bank.modules)} A por módulo`],['Carga máxima modelada',`${num(bank.chargeA)} A totales / ${num(bank.chargeA / bank.modules)} A por módulo`],['Autonomía estimada / objetivo',`${num(bank.autonomy)} h / ${num(input.backup)} h`]])}<p class="note">${chargeAssumption} Corriente recomendada de ${battery.recommendedA} A por módulo. Consultar la lista de compatibilidad CAN y confirmar versión de BMS con el proveedor.</p></div>`);
  const budget = reportSection('Presupuesto y evaluación económica',`${budgetTable(input,design)}<p class="note">Precios de referencia. ${taxNote(input)} Confirma fletes, protecciones, montaje y mano de obra. La partida de instalación es editable.</p><div class="print-section"><h3>Balance energético por mes lectivo</h3>${solarChart(load,design)}${list([['Generación potencial diaria tras rendimiento',`${num(design.potential)} kWh`],['Generación diaria limitada por potencia CA',`${num(design.acYield)} kWh`],['Energía solar aprovechada al año',`${num(design.usedMonthly * input.months)} kWh`],['Tarifa variable',`${input.rate} MXN/kWh`],['Pago mensual estimado antes / después',`${money(design.before)} / ${money(design.after)}`],['Ahorro mensual / anual',`${money(design.usedMonthly * input.rate)} / ${money(design.annualSavings)}`],['Recuperación simple',displayPayback(design.payback)]])}</div><p>La recuperación simple divide la inversión inicial entre el ahorro anual. El pago atribuible al salón mantiene ${money(input.fixed)} MXN mensuales de cargos fijos declarados.</p>`);
  const sourceRows = [[panel,panelSpec(panel)],[inverter,inverterSpec(inverter)],[battery,batterySpec()]];
  if (bank.distributors) sourceRows.push([distribution,distributionSpec]);
  const annex = reportSection('Anexos y referencias',`<h3>Supuestos del escenario</h3><p>Se modelan ${num(input.sun)} horas solares pico diarias, ${input.performance} % de rendimiento y ${input.use} % de aprovechamiento en horario lectivo. IMPLAN publica aproximadamente 5.81 kWh/m²/día de irradiación horizontal para Culiacán. Las horas solares pico del proyecto son un valor editable y no representan una medición del techo.</p><p>Temperaturas de celda de ${input.cold} a ${input.hot} °C. El modelo corrige Voc con el coeficiente de ficha, aproxima Vmp a partir del coeficiente de potencia y el de Isc y aplica 1.25 a Isc corregida. Factor de potencia de diseño de ${input.pf} %. El respaldo usa ${input.dod} % de descarga y ${input.backupEfficiency} % de eficiencia a CA.</p><div class="print-section"><h3>Alcance de la estimación</h3><p>Consumo diario = suma de cantidad × potencia × horas ÷ 1,000. Producción diaria = kWp × horas solares pico × rendimiento, limitada por potencia CA × horas solares pico. El ahorro se calcula con la menor entre la demanda y la energía aprovechable durante las clases.</p><p>La estimación no simula curvas horarias, sombras, picos de arranque, pérdidas por carga parcial, remuneración de excedentes, mantenimiento, reposiciones ni financiamiento. Para una instalación real se deben verificar placas de equipos, suministro del inmueble, protecciones, estructura, perfil de carga y disponibilidad comercial.</p></div><div class="print-section"><h3>Proveedores y documentación</h3><p>Consulta comercial del ${catalog.consulted}.</p><ul class="sources">${sourceRows.map(([item,spec]) => `<li><b>${label(item)}</b> · ${spec}. ${money(item.price)} MXN por unidad, ${item.tax.toLowerCase()}. ${link(item.store,item.supplier)} · ${link(item.spec,'Ficha técnica')}</li>`).join('')}<li>${link(inverter.manual,'Manual del inversor')} · ${link(catalog.compatibility,'Lista de compatibilidad CAN LuxpowerTek / Pytes')}</li><li>${link(catalog.solarSource,'IMPLAN Culiacán · Tabla de irradiación solar')}</li></ul></div>`);
  return cover + loadSheet + tech + budget + annex;
}

scenario.addEventListener('input', update);
scenario.addEventListener('change', update);
scenario.addEventListener('submit', event => event.preventDefault());
get('restore-case').addEventListener('click',restore);
get('add').addEventListener('click',() => {
  const row = addRow({name:'Equipo adicional',quantity:1,watts:50,hours:1,circuit:'L2'});
  update();
  row.querySelector('input').select();
});
equipment.addEventListener('click',event => {
  const remove = event.target.closest('.remove');
  if (!remove) return;
  const row = remove.closest('tr');
  const next = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  update();
  (next?.querySelector('.remove') || get('add')).focus();
});
get('report-form').addEventListener('input',event => {
  event.target.setCustomValidity(event.target.value.trim() ? '' : 'Completa este campo para generar el reporte.');
  get('report').replaceChildren();
});
get('report-form').addEventListener('submit',event => {
  event.preventDefault();
  if (!state?.design || state.design.issues.length) return;
  get('report').innerHTML = buildReport(state);
  const original = document.title;
  document.title = 'SG_Energy_Propuesta_Solar_Aula';
  try { window.print(); } finally { document.title = original; }
});
// Keep the standard browser print command in sync with the active scenario.
window.addEventListener('beforeprint', () => {
  if (state?.design && !state.design.issues.length && get('report-form').checkValidity()) {
    get('report').innerHTML = buildReport(state);
  } else {
    get('report').innerHTML = '<p>Completa los datos de la propuesta y revisa el escenario para imprimir el reporte de SG Energy.</p>';
  }
});
restore();
