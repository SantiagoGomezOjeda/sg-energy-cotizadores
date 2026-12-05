const engineering = (() => {
  const demo = [
    {name:'Laptop conectada', quantity:15, watts:65, hours:10, circuit:'L1'},
    {name:'Aire acondicionado de 3 toneladas', quantity:1, watts:3000, hours:10, circuit:'240'},
    {name:'Tira LED', quantity:7, watts:18, hours:10, circuit:'L2'},
    {name:'Proyector', quantity:1, watts:250, hours:10, circuit:'L2'}
  ];
  const pct = n => n / 100;
  const sum = items => items.reduce((total, value) => total + value, 0);

  function consumption(input) {
    const rows = input.equipment.map(row => ({...row, totalW:row.quantity * row.watts, daily:row.quantity * row.watts * row.hours / 1000}));
    const daily = sum(rows.map(row => row.daily));
    const watts = sum(rows.map(row => row.totalW));
    const current = circuit => sum(rows.filter(row => row.circuit === circuit).map(row => row.totalW)) / ((circuit === '240' ? 240 : 120) * pct(input.pf));
    const legs = ['L1', 'L2'].map(leg => current(leg) + current('240'));
    const monthly = daily * input.days;
    return {rows, daily, watts, legs, monthly, yearly:monthly * input.months};
  }

  function tracker(panel, inverter, input, series, strings) {
    const temp = catalog.pvTemperature;
    const voc = series * panel.voc;
    const vmp = series * panel.vmp;
    const isc = strings * panel.isc;
    const vocCold = voc * (1 + temp.voc * (input.cold - 25));
    const vocHot = voc * (1 + temp.voc * (input.hot - 25));
    // Approximate Vmp temperature slope from Pmp = Vmp × Imp, using βIsc as a proxy for βImp.
    const vmpAt = cell => vmp * (1 + (temp.power - temp.isc) * (cell - 25));
    const vmpHot = vmpAt(input.hot);
    const vmpCold = vmpAt(input.cold);
    const imp = strings * panel.imp;
    const impHot = imp * (1 + temp.isc * Math.max(0, input.hot - 25));
    const iscDesign = isc * (1 + temp.isc * Math.max(0, input.hot - 25)) * 1.25;
    const watts = series * strings * panel.watts;
    const issues = [];
    if (!strings) return {series:0, strings:0, watts:0, issues};
    if (strings > inverter.inputs) issues.push('Demasiadas cadenas en paralelo para esta entrada.');
    if (vocCold >= inverter.voc) issues.push('La tensión de circuito abierto en frío alcanza o supera el máximo del inversor.');
    if (vocHot < inverter.start) issues.push('La tensión de circuito abierto en caliente queda bajo el umbral de arranque.');
    if (vmpHot < inverter.mpptMin || vmpCold > inverter.mpptMax) issues.push('La tensión de trabajo sale del rango MPPT con la temperatura.');
    if (impHot > inverter.imp) issues.push('La corriente de trabajo estimada supera el límite del MPPT.');
    if (iscDesign > inverter.isc) issues.push('La corriente de cortocircuito de diseño supera el límite del MPPT.');
    if (watts > inverter.pvW) issues.push('La potencia fotovoltaica supera el límite de esta entrada.');
    return {series, strings, watts, voc, vmp, isc, imp, vocCold, vocHot, vmpHot, vmpCold, impHot, iscDesign, issues};
  }

  function storage(input, load, inverter) {
    const battery = catalog.battery;
    const efficiency = pct(input.backupEfficiency);
    const usablePerModule = battery.kWh * pct(input.dod) * efficiency;
    const demandA = load.watts / (battery.minV * efficiency);
    const targetKWh = load.watts / 1000 * input.backup;
    const minimum = Math.max(1, Math.ceil(targetKWh / usablePerModule), Math.ceil(demandA / battery.recommendedA), Math.floor(inverter.recommendedAh / battery.ah) + 1);
    const modules = input.batteries || minimum;
    const usable = usablePerModule * modules;
    const chargeA = Math.min(inverter.chargeA, modules * battery.recommendedA, inverter.batteryW / battery.maxV);
    const nominal = modules * battery.kWh;
    const autonomy = usable / (load.watts / 1000);
    const issues = [];
    if (battery.minV < inverter.minBatteryV || battery.maxV > inverter.maxBatteryV) issues.push('El rango de tensión del banco sale de los límites para litio del inversor.');
    if (modules > battery.maxParallel) issues.push('El banco excede el límite de módulos de un grupo Pytes.');
    if (demandA > Math.min(inverter.dischargeA, battery.maxA * modules) || load.watts / efficiency > inverter.batteryW) issues.push('La potencia o corriente de descarga requerida supera el límite del inversor o el banco.');
    const advisory = [];
    if (modules * battery.ah <= inverter.recommendedAh) advisory.push(`El manual recomienda más de ${inverter.recommendedAh} Ah por inversor.`);
    if (demandA > battery.recommendedA * modules) advisory.push('La descarga estimada supera la corriente recomendada del banco.');
    if (autonomy + 1e-9 < input.backup) advisory.push('El banco seleccionado queda por debajo de las horas de respaldo solicitadas.');
    const distributors = modules > 3 ? Math.ceil((modules + 1) / catalog.distribution.ports) : 0;
    return {modules, distributors, minimum, nominal, usable, autonomy, demandA, chargeA, issues, advisory};
  }

  function evaluate(input, load, panel, inverter, trackers, bank) {
    const count = sum(trackers.map(pv => pv.series * pv.strings));
    const watts = count * panel.watts;
    const dcKwh = watts / 1000 * input.sun;
    const potential = dcKwh * pct(input.performance);
    const acYield = Math.min(potential, inverter.watts / 1000 * input.sun);
    const used = Math.min(load.daily, acYield * pct(input.use));
    const issues = trackers.flatMap((pv, index) => pv.issues.map(issue => `MPPT ${index + 1}. ${issue}`)).concat(bank.issues);
    if (!count) issues.push('Se necesita al menos una cadena de paneles.');
    if (load.watts > inverter.watts || Math.max(...load.legs) > inverter.legA) issues.push('La demanda simultánea o la corriente de una rama CA supera la capacidad del inversor.');
    const inverterTax = input.taxStatus === 'add' ? Math.round(inverter.price * 0.16 * 100) / 100 : 0;
    const total = count * panel.price + inverter.price + inverterTax + bank.modules * catalog.battery.price +
      bank.distributors * catalog.distribution.price + input.extras;
    const usedMonthly = used * input.days;
    const annualSavings = usedMonthly * input.months * input.rate;
    const coverage = used / load.daily;
    return {panel, inverter, trackers, bank, count, watts, issues, total, inverterTax, potential, acYield, usedMonthly, annualSavings, coverage,
      meetsTarget:coverage + 1e-9 >= pct(input.goal),
      theoretical:Math.ceil(load.daily * pct(input.goal) / (panel.watts / 1000 * input.sun * pct(input.performance) * pct(input.use))),
      residual:Math.max(0,load.monthly - usedMonthly),
      before:load.monthly * input.rate + input.fixed,
      after:Math.max(0,load.monthly - usedMonthly) * input.rate + input.fixed,
      payback:annualSavings > 0 ? total / annualSavings : null};
  }

  function automatic(input, load, panel, inverter, bank) {
    const options = [tracker(panel, inverter, input, 0, 0)];
    for (let strings = 1; strings <= inverter.inputs; strings++) {
      for (let series = 1; series <= 20; series++) {
        const candidate = tracker(panel, inverter, input, series, strings);
        if (!candidate.issues.length) options.push(candidate);
      }
    }
    const candidates = [];
    for (const first of options) {
      for (const second of options) {
        if (first.watts < second.watts || first.watts === 0) continue;
        candidates.push(evaluate(input, load, panel, inverter, [first, second], bank));
      }
    }
    return candidates;
  }

  function calculate(input) {
    const load = consumption(input);
    const panels = catalog.panels.filter(panel => input.panel === 'auto' || input.panel === panel.id);
    const inverters = catalog.inverters.filter(inverter => input.inverter === 'auto' || input.inverter === inverter.id);
    const candidates = panels.flatMap(panel => inverters.flatMap(inverter => {
      const bank = storage(input, load, inverter);
      return input.manual
        ? [evaluate(input, load, panel, inverter, input.strings.map(([series, strings]) => tracker(panel, inverter, input, series, strings)), bank)]
        : automatic(input, load, panel, inverter, bank);
    }));
    const ranked = candidates.sort((a,b) => a.issues.length - b.issues.length ||
      Number(b.meetsTarget) - Number(a.meetsTarget) ||
      (a.meetsTarget ? a.total - b.total : b.coverage - a.coverage || a.total - b.total) ||
      Math.abs(a.trackers[0].watts - a.trackers[1].watts) - Math.abs(b.trackers[0].watts - b.trackers[1].watts));
    return {load, design:ranked[0] ?? null};
  }

  return {calculate, demo};
})();
