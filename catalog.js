const catalog = {
  consulted: '4 de diciembre de 2026',
  solarSource: 'https://implanculiacan.mx/descargas/planes/PDUCPC_2021/01%20DOCUMENTO/___PDUCPC%202021.pdf#page=40',
  compatibility: 'https://luxpowertek.com/wp-content/uploads/2024/11/Luxpower-Compatible-Battery-List-US-20241127.pdf#page=3',
  panels: [
    {id:'longi645', brand:'LONGi', model:'LR7-72HVH-645M', watts:645, voc:53.8, vmp:44.46, imp:14.51, isc:15.21, area:2.382*1.134, price:3231.44, supplier:'Wireless Shop', tax:'IVA incluido', store:'https://wirelessshop.mx/prod.asp?id=LOLR772HVH645M', spec:'https://eu.longi.com/es/longi-solar-panels-datasheets/lr7-72hvh-640-670-anti-glare'},
    {id:'longi540', brand:'LONGi', model:'LR7-60HVHL-540M', watts:540, voc:44.88, vmp:37.11, imp:14.55, isc:15.25, area:1.990*1.134, price:3679.06, supplier:'Wireless Shop', tax:'IVA incluido', store:'https://www.wirelessshop.mx/prod.asp?id=LOLR760HVHL540M', spec:'https://eu.longi.com/es/longi-solar-panels-datasheets/lr7-60hvhl-535-560-light-design'}
  ],
  inverters: [
    {id:'sna6', revision:'La ficha de julio de 2024 indica 480 V de entrada máxima y el manual de agosto de 2026 indica 500 V. Se modelan 480 V hasta confirmar la revisión ofrecida.', brand:'LuxpowerTek', model:'SNA-US 6000', watts:6000, legA:25, mpptMin:120, mpptMax:385, start:100, voc:480, imp:17, isc:25, inputs:1, pvW:4000, chargeA:125, dischargeA:140, batteryW:6000, recommendedAh:200, minBatteryV:46.4, maxBatteryV:59, price:45682, supplier:'AllePowerSolutions', tax:'IVA por confirmar', store:'https://allepowersolutions.com/producto/inversor-bifsico-aislado-de-la-red---sna-us-6k-', spec:'https://luxpowertek.com/wp-content/uploads/2024/07/SNA-US-6K-1.pdf#page=2', manual:'https://luxpowertek.com/wp-content/uploads/2026/10/SNA-US-6K-User-Manual-2026.08.14-A5.pdf#page=49'},
    {id:'sna12', brand:'LuxpowerTek', model:'SNA US 12K', watts:12000, legA:50, mpptMin:120, mpptMax:440, start:100, voc:480, imp:35, isc:44, inputs:2, pvW:12000, chargeA:250, dischargeA:250, batteryW:12000, recommendedAh:400, minBatteryV:46.4, maxBatteryV:59, price:60606, supplier:'AllePowerSolutions', tax:'IVA por confirmar', store:'https://allepowersolutions.com/producto/inversor-bifsico-aislado-de-la-red---sna-us-12k-', spec:'https://luxpowertek.com/wp-content/uploads/2026/04/SNA-US-12-15K-Datasheet.pdf#page=2', manual:'https://luxpowertek.com/wp-content/uploads/2025/08/SNA-US-12-15K-User-Manual-2025.3.10.pdf#page=48'}
  ],
  battery: {brand:'Pytes', model:'V5 (V5BATTERY)', volts:51.2, minV:47.5, maxV:57.6, ah:100, kWh:5.12, recommendedA:75, maxA:100, maxParallel:16, price:27008.39, supplier:'Link Energy', tax:'IVA incluido', store:'https://linkenergy.mx/products/230485', spec:'https://www.pytesusa.com/public/upload/20260321/850944a98c6284e792d18c12f0c03d52.pdf#page=2'},
  distribution: {brand:'Victron Energy', model:'Lynx Power In M10', ports:4, price:3379.46, supplier:'TODOSEG', tax:'IVA incluido', store:'https://todoseg.com/productos/LYNXPOWERM10', spec:'https://www.victronenergy.com/media/pg/Lynx_Power_In/en/introduction.html'},
  // Coefficients per °C, shared by the two documented LONGi modules.
  pvTemperature: {voc:-0.002, power:-0.0026, isc:0.0005}
};
