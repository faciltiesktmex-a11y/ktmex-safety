/* KTMEX Safety · Reporte mensual de Safety en PowerPoint (v0.15.11)
   Reproduce la estructura de «Monthly Safety Report» (modelo Safety_October_2026):
   portada, agenda, KPIs por área + Safety Cross, comparativo anual, por mes, First aid, Property damage,
   status de problem solving y dos diapositivas por incidente del mes (descripción y contramedidas).
   Las gráficas son nativas de PowerPoint (editables). Fotos y «Next steps» se agregan a mano.
   Uso: KRM.construir(PptxGenJS, datos, imagenes) → objeto pptx listo para writeFile(). */
(function (root) {
  'use strict';
  const COL = { fa: 'FFFF00', nm: '00FFFF', pd: '00B0F0', lt: 'C00000', mr: 'FFC000', ok: '00FF00', titulo: '404040', texto: '1F2937', azul: '1F4E79', gris: '64748B' };
  const CLS = { 'Primer auxilio': 'fa', 'Casi accidente': 'nm', 'Daño a la propiedad': 'pd', 'Lesión': 'lt', 'Tratamiento médico': 'mr' };
  const CLS_EN = { fa: 'First aid', nm: 'Near miss', pd: 'Property Damage', lt: 'Lost time', mr: 'Medical restriction' };
  const GRAVEDAD = ['lt', 'mr', 'fa', 'pd', 'nm'];        // para el color del día en el Safety Cross
  const MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MES3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const AREA_EN = { 'Logística Interna': 'Internal logistic', 'Estampado': 'Stamping', 'Soldadura': 'Welding', 'Calidad': 'Quality', 'Blanking': 'Blanking',
    'Facilities': 'Facilities', 'Mto. Estampado': 'Mttce Stamping', 'Mto. Troqueles': 'Mttce Dies', 'Ingeniería de Producción (PE)': 'PE', 'Control de Producción': 'Production control',
    'Mantenimiento': 'Maintenance', 'Comedor': 'Cafeteria', 'Almacén general': 'General warehouse', '': 'No area' };
  const LES_EN = { 'Golpe / contusión': 'Hit', 'Corte / laceración': 'Cut', 'Quemadura': 'Burn', 'Esguince / torsión': 'Sprain', 'Atrapamiento / aplastamiento': 'Caught / crushed',
    'Cuerpo extraño': 'Foreign body', 'Caída': 'Fall', 'Otro': 'Other', '': 'Not specified' };
  const EVT_EN = { 'Choque / equipo móvil': 'Mobile equipment', 'Caída de material': 'Material fall', 'Daño a instalaciones': 'Facility damage', 'Corte / laceración': 'Cut / laceration',
    'Golpe / contusión': 'Hit / bruise', 'Quemadura / eléctrico': 'Burn / electrical', 'Atrapamiento / aplastamiento': 'Caught / crushed', 'Caída de persona': 'Person fall', 'Otros': 'Others', '': 'Not specified' };
  const PARTE_EN = { 'Cabeza y cara': 'Head & face', 'Cuello': 'Neck', 'Hombro': 'Shoulder', 'Tórax y espalda': 'Chest & back', 'Abdomen y cadera': 'Abdomen & hip',
    'Brazo y codo': 'Arm & elbow', 'Mano y dedos': 'Hand & fingers', 'Pierna y rodilla': 'Leg & knee', 'Pie y tobillo': 'Foot & ankle',
    'No especificada': 'Not specified', 'Sin parte del cuerpo': 'Not specified', '': 'Not specified' };
  const GRUPO_EN = { Verde: 'Green', Azul: 'Blue', Mixto: 'Mixed' };
  const tr = (m, v) => (m[v] !== undefined ? m[v] : (v || m[''] || ''));
  const area = v => tr(AREA_EN, v || '');
  const bi = v => String((v && (v.en || v.es)) || '').trim();
  const fmtFecha = f => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || ''); return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : (f || ''); };
  const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  const contar = (lista, f) => { const o = {}; lista.forEach(e => { const k = f(e); (Array.isArray(k) ? k : [k]).forEach(x => { o[x] = (o[x] || 0) + 1; }); }); return o; };
  const ordenar = o => Object.keys(o).sort((a, b) => o[b] - o[a] || a.localeCompare(b));
  const pct = (a, b) => (b ? Math.round((a - b) / b * 100) : null);
  const cortar = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };

  function construir(Pptx, D, IMG) {
    IMG = IMG || {};
    const anio = Number(D.anio), mes = Number(D.mes), pref = `${anio}-${String(mes).padStart(2, '0')}`, MES = MESES[mes - 1], M3 = MES3[mes - 1];
    const hoy = D.hoy || new Date().toISOString().slice(0, 10);
    const grupos = D.grupos || (e => (e.parteRE ? [e.parteRE] : []));
    const EV = (D.board.eventos || []).filter(e => /^\d{4}-\d{2}-\d{2}/.test(e.fecha)).map(e => Object.assign({}, e, { _c: CLS[e.clasificacion] || '' }));
    const anioDe = e => Number(e.fecha.slice(0, 4)), mesDe = e => Number(e.fecha.slice(5, 7));
    const delMes = EV.filter(e => e.fecha.slice(0, 7) === pref);
    const ytd = EV.filter(e => anioDe(e) === anio && mesDe(e) <= mes);
    // años del comparativo: los 3 anteriores con datos + el del reporte (como el modelo)
    const anios = [...new Set(EV.map(anioDe))].filter(a => a < anio).sort().slice(-3).concat([anio]);
    // años anteriores completos; el del reporte, hasta el mes del reporte
    const delAnio = a => EV.filter(e => anioDe(e) === a && (a < anio || mesDe(e) <= mes));
    const mismoPeriodo = a => EV.filter(e => anioDe(e) === a && mesDe(e) <= mes);
    const cuenta = (l, c) => l.filter(e => e._c === c).length;
    const plantilla = D.board.plantilla || {};
    // plantilla del cierre de cada año (o del mes del reporte); si falta, la última capturada antes
    const headcount = a => { const lim = a < anio ? `${a}-12` : pref; const ks = Object.keys(plantilla).filter(k => /^\d{4}(-\d{2})?$/.test(k) && k.slice(0, 7) <= lim).sort((x, y) => (x.length === 4 ? x + '-12' : x).localeCompare(y.length === 4 ? y + '-12' : y));
      return Number(plantilla[ks[ks.length - 1]]) || 0; };

    const pptx = new Pptx();
    pptx.layout = 'LAYOUT_WIDE'; pptx.author = 'KTMEX Safety'; pptx.company = 'KTMEX'; pptx.title = `Monthly Safety Report ${MES} ${anio}`;
    pptx.theme = { headFontFace: 'Arial', bodyFontFace: 'Calibri' };
    const fondo = IMG.fondo ? { data: IMG.fondo } : { color: 'EAF4FB' };
    const logo = IMG.ktmex ? [{ image: { x: 0.05, y: 0.06, w: 1.84, h: 0.4, data: IMG.ktmex } }] : [];
    pptx.defineSlideMaster({ title: 'KT_CONTENIDO', background: fondo, objects: logo,
      slideNumber: { x: 12.55, y: 7.05, w: 0.6, h: 0.3, fontSize: 9, color: COL.gris } });
    pptx.defineSlideMaster({ title: 'KT_SECCION', background: fondo, objects: logo });
    pptx.defineSlideMaster({ title: 'KT_PORTADA', background: fondo, objects: IMG.ktmexGrande ? [{ image: { x: 10.9, y: 0.15, w: 2.3, h: 0.75, data: IMG.ktmexGrande } }] : [] });

    const T = (s, t, sub) => {
      s.addText([{ text: t, options: { fontSize: 28, bold: true, color: COL.titulo, breakLine: !!sub } }].concat(sub ? [{ text: sub, options: { fontSize: 18, bold: true, color: COL.titulo } }] : []),
        { x: 2.2, y: 0.12, w: 8.9, h: sub ? 0.95 : 0.7, align: 'center', valign: 'middle', fontFace: 'Arial', isTextBox: true, margin: 0 });
    };
    const nota = (s, txt, x, y, w, h, o) => s.addText(txt, Object.assign({ x, y, w, h, fontFace: 'Calibri', fontSize: 14, color: COL.texto, valign: 'top', isTextBox: true, margin: 2 }, o || {}));
    const seccion = t => { const s = pptx.addSlide({ masterName: 'KT_SECCION' }); s.addText(t, { x: 0.8, y: 2.6, w: 11.7, h: 1.6, fontFace: 'Arial', fontSize: 54, bold: true, color: '000000', isTextBox: true, valign: 'middle' }); return s; };
    const ejes = { catAxisLabelFontFace: 'Calibri', valAxisLabelFontFace: 'Calibri', catAxisLabelFontSize: 11, valAxisLabelFontSize: 10, catAxisLabelColor: '334155', valAxisLabelColor: '64748B',
      valGridLine: { color: 'D9E2EC', size: 0.5 }, catGridLine: { style: 'none' }, dataLabelFontFace: 'Calibri', dataLabelFontSize: 10, dataLabelColor: '111827',
      legendFontFace: 'Calibri', legendFontSize: 11, titleFontFace: 'Calibri', titleColor: '1F2937', dataLabelFormatCode: '#,##0;-#,##0;;' };
    const sinDatos = (s, x, y, w, h, t) => s.addText(t || 'No records in this period', { x, y, w, h, align: 'center', valign: 'middle', fontFace: 'Calibri', fontSize: 16, color: COL.gris, italic: true, isTextBox: true });
    const flecha = (a, b) => (a > b ? '▲' : a < b ? '▼' : '=');

    // ─── 1. Portada ───────────────────────────────────────────────
    let s = pptx.addSlide({ masterName: 'KT_PORTADA' });
    if (IMG.safety) s.addImage({ data: IMG.safety, x: 0.55, y: 1.45, w: 2.95, h: 2.95, altText: 'Safety first' });
    s.addText([{ text: 'Monthly Safety', options: { breakLine: true } }, { text: 'Report', options: { breakLine: true } }, { text: `${MES} ${anio}`, options: { fontSize: 40 } }],
      { x: 3.9, y: 1.4, w: 6.4, h: 3.4, fontFace: 'Arial', fontSize: 54, color: '000000', align: 'center', valign: 'middle', isTextBox: true });
    const dh = new Date(hoy + 'T12:00:00');
    s.addText(`${MESES[dh.getMonth()]} ${ordinal(dh.getDate())}, ${dh.getFullYear()}`, { x: 0.1, y: 6.95, w: 4, h: 0.4, fontFace: 'Calibri', fontSize: 14, color: '000000', isTextBox: true });

    // v0.15.12: secciones elegidas por el usuario (sin lista = todas). La numeración se ajusta a lo elegido.
    const SEL = Array.isArray(D.secciones) ? new Set(D.secciones) : null, inc = k => !SEL || SEL.has(k);
    const GRUPOS = [['kpi', 'Safety KPI´s', 'Safety KPI’s', ['kpis']], ['inc', 'Safety Incidents', 'Safety incidents', ['anual', 'mensual', 'faAnio', 'faYtd', 'pdAnio', 'pdYtd']],
      ['inv', 'Incidents Investigation', 'Incidents investigation', ['ps']], ['ps', 'Problem solving status', 'Problem solving status', ['incidentes']], ['hh', 'Hiyari Hatto', 'Hiyari Hatto', ['hiyari']], ['next', 'Next Steps', 'Next steps', ['next']]];
    const num = {}; let nGrupo = 0; GRUPOS.forEach(x => { if (x[3].some(inc)) num[x[0]] = ++nGrupo; });
    const titG = k => `${num[k]}. ${GRUPOS.find(x => x[0] === k)[1]}`;
    const lbl = anios.map(String), prev = anio - 1;
    const cerrada = a => a.estatus === 'Cerrada' || Number(a.avance) >= 100;
    // ─── 2. Agenda ────────────────────────────────────────────────
    const porArea = {}; delMes.forEach(e => { const a = area(e.area); (porArea[a] = porArea[a] || []).push(e); });
    const areasMes = ordenar(Object.fromEntries(Object.entries(porArea).map(([k, v]) => [k, v.length])));
    if (inc('agenda')) {
    s = pptx.addSlide({ masterName: 'KT_PORTADA' });
    s.addText('【Agenda】', { x: 0.4, y: 0.25, w: 6, h: 0.6, fontFace: 'Arial', fontSize: 28, color: '595959', isTextBox: true });
    const ag = [{ t: 'I.   Safety Report', n: 0, b: true }].concat(GRUPOS.filter(x => num[x[0]] && x[0] !== 'next' && x[0] !== 'ps' && x[0] !== 'hh').map(x => ({ t: `${num[x[0]]}.  ${x[2]}`, n: 1 })));
    if (num.ps) ag.push({ t: `${num.ps}.  ${GRUPOS[3][2]}`, n: 1 });
    if (num.ps) areasMes.forEach((a, i) => {
      ag.push({ t: `${num.ps}.${i + 1} ${a}`, n: 2 });
      const c = contar(porArea[a], e => CLS_EN[e._c] || e.clasificacion || 'Other');
      ordenar(c).forEach(k => { const uno = porArea[a].filter(e => (CLS_EN[e._c] || e.clasificacion) === k); ag.push({ t: `${c[k]} ${k}${uno.length === 1 && uno[0].desc ? ' [' + cortar(uno[0].desc, 45) + ']' : ''}`, n: 3 }); });
    });
    if (num.hh) ag.push({ t: `${num.hh}.  Hiyari Hatto`, n: 1 });
    if (num.next) ag.push({ t: `${num.next}.  Next steps`, n: 1 });
    const fz = Math.max(10, Math.min(18, 18 - (ag.length - 16) * 0.45));
    const col2 = ag.length > 30, mitad = Math.ceil(ag.length / 2);
    [col2 ? ag.slice(0, mitad) : ag].concat(col2 ? [ag.slice(mitad)] : []).forEach((grupo, gi) => {
      s.addText(grupo.map((x, i) => ({ text: x.t, options: { bold: !!x.b, bullet: x.n === 3 ? { indent: 14 } : false, indentLevel: x.n === 3 ? 3 : x.n, breakLine: i < grupo.length - 1, paraSpaceAfter: 2 } })),
        { x: col2 ? 1.0 + gi * 6.1 : 3.2, y: 1.0, w: col2 ? 5.9 : 9.2, h: 6.2, fontFace: 'Arial', fontSize: col2 ? Math.max(10, fz) : fz, color: '404040', valign: 'top', isTextBox: true });
    });
    }

    // ─── 3. KPIs por área ─────────────────────────────────────────
    if (inc('kpis')) {
    seccion(titG('kpi'));
    s = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s, 'Safety KPI´s per Area');
    const clsMes = ['fa', 'mr', 'lt', 'nm', 'pd'].filter(c => cuenta(delMes, c));
    const areasH = areasMes.slice().reverse();
    if (delMes.length) {
      s.addChart(pptx.charts.BAR, clsMes.map(c => ({ name: CLS_EN[c], labels: areasH, values: areasH.map(a => porArea[a].filter(e => e._c === c).length) })),
        Object.assign({}, ejes, { x: 0.35, y: 0.95, w: 8.7, h: 4.0, barDir: 'bar', barGrouping: 'stacked', chartColors: clsMes.map(c => COL[c]), showTitle: true, title: `${MES.toUpperCase()} INCIDENTS ${anio}`, titleFontSize: 14,
          showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'ctr', valAxisMinVal: 0, valAxisMajorUnit: 1, plotArea: { fill: { color: 'E6F4EE' } }, chartArea: { fill: { color: 'E6F4EE' } } }));
    } else sinDatos(s, 0.35, 1.5, 8.7, 3, `No incidents in ${MES} ${anio}`);
    // días sin accidentes (sin «Lost time») hasta el cierre del mes o hoy
    const fin = new Date(anio, mes, 0), ref = new Date(Math.min(fin.getTime() + 12 * 3600e3, new Date(hoy + 'T12:00:00').getTime()));
    const ultimoLT = EV.filter(e => e._c === 'lt' && new Date(e.fecha + 'T12:00:00') <= ref).map(e => e.fecha).sort().pop();
    const diasSin = ultimoLT ? Math.floor((ref - new Date(ultimoLT + 'T12:00:00')) / 864e5) : null;
    s.addTable([[{ text: 'Days Without Accidents', options: { bold: true } }, { text: diasSin == null ? '—' : String(diasSin), options: { bold: true, align: 'center' } }]],
      { x: 9.35, y: 1.0, w: 3.6, colW: [2.75, 0.85], rowH: 0.34, fill: { color: COL.ok }, fontFace: 'Calibri', fontSize: 13, color: '000000', border: { type: 'solid', pt: 0.5, color: 'FFFFFF' } });
    // Safety Cross: día con su clasificación más grave
    const porDia = {}; delMes.forEach(e => { const d = Number(e.fecha.slice(8, 10)); if (!porDia[d] || GRAVEDAD.indexOf(e._c) < GRAVEDAD.indexOf(porDia[d])) porDia[d] = e._c; });
    const diasMes = fin.getDate(), hoyD = new Date(hoy + 'T12:00:00');
    const colorDia = d => { const dt = new Date(anio, mes - 1, d, 12); if (dt > hoyD) return 'FFFFFF'; const c = porDia[d]; return c ? (c === 'nm' ? 'CCFFFF' : COL[c]) : COL.ok; };
    const celda = d => ({ text: String(d), options: { fill: { color: colorDia(d) }, align: 'center', border: { type: 'solid', pt: 0.75, color: '000000' } } });
    const vacia = () => ({ text: '', options: { border: { type: 'none' } } });
    const cruz = [];
    for (let r = 0; r < 3; r++) cruz.push([vacia(), vacia(), celda(r * 2 + 1), celda(r * 2 + 2), vacia(), vacia()]);
    for (let r = 0; r < 3; r++) cruz.push([0, 1, 2, 3, 4, 5].map(c => celda(7 + r * 6 + c)));
    const peor = ds => { const cs = ds.map(d => porDia[d]).filter(Boolean).sort((x, y) => GRAVEDAD.indexOf(x) - GRAVEDAD.indexOf(y)); return cs[0]; };
    for (let r = 0; r < 3; r++) {
      const a = 25 + r * 2, b = a + 1;
      let cb = b <= diasMes ? celda(b) : vacia();
      if (r === 2 && diasMes === 31) { const c = peor([30, 31]), futuro = new Date(anio, mes - 1, 30, 12) > hoyD;
        cb = { text: '30/31', options: { fill: { color: futuro ? 'FFFFFF' : c ? (c === 'nm' ? 'CCFFFF' : COL[c]) : COL.ok }, align: 'center', fontSize: 7, border: { type: 'solid', pt: 0.75, color: '000000' } } }; }
      cruz.push([vacia(), vacia(), a <= diasMes ? celda(a) : vacia(), cb, vacia(), vacia()]);
    }
    s.addText(`Safety Cross of ${MES}`, { x: 9.55, y: 1.45, w: 2.6, h: 0.45, align: 'center', fontFace: 'Calibri', fontSize: 12, bold: true, color: '000000', isTextBox: true });
    s.addTable(cruz, { x: 9.85, y: 1.95, w: 2.04, colW: [0.34, 0.34, 0.34, 0.34, 0.34, 0.34], rowH: 0.27, fontFace: 'Calibri', fontSize: 10, color: '000000', margin: 0, valign: 'middle' });
    // totales del mes
    const tot = [['Near Miss', 'nm', 'CCFFFF'], ['Property Damage', 'pd', COL.pd], ['First Aid', 'fa', COL.fa], ['Medical restriction', 'mr', COL.mr], ['Lost Time', 'lt', 'FF6B6B']];
    s.addTable([[{ text: 'Total Incidents Occurred', options: { colspan: 2, fill: { color: '000000' }, color: 'FFFFFF', bold: true, align: 'center' } }]]
      .concat(tot.map(([t, c, f]) => [{ text: t, options: { fill: { color: f } } }, { text: String(cuenta(delMes, c)), options: { fill: { color: f }, align: 'center', bold: true } }]))
      .concat([[{ text: 'Total', options: { fill: { color: '000000' }, color: 'FFFFFF', bold: true } }, { text: String(delMes.length), options: { fill: { color: '000000' }, color: 'FFFFFF', bold: true, align: 'center' } }]]),
      { x: 4.6, y: 5.1, w: 3.6, colW: [2.8, 0.8], rowH: 0.29, fontFace: 'Calibri', fontSize: 12, color: '000000', border: { type: 'solid', pt: 0.5, color: 'FFFFFF' } });
    const ley = [['No Incident', COL.ok], ['Near Miss', 'CCFFFF'], ['Property Damage', COL.pd], ['First Aid', COL.fa], ['Medical restriction', COL.mr], ['Lost Time Incident', 'FF0000']];
    ley.forEach(([t, c], i) => { s.addText(t, { x: 9.5, y: 5.05 + i * 0.3, w: 1.9, h: 0.28, fontFace: 'Calibri', fontSize: 11, bold: true, color: '000000', isTextBox: true, margin: 0 });
      s.addShape(pptx.shapes.RECTANGLE, { x: 11.55, y: 5.1 + i * 0.3, w: 0.18, h: 0.18, fill: { color: c }, line: { color: '000000', width: 0.5 } }); });
    }

    // ─── 4. Comparativo anual ─────────────────────────────────────
    if (num.inc) seccion(titG('inc'));
    if (inc('anual')) {
    s = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s, 'Safety Incidents', anios.join(' vs '));
    const serAnual = ['fa', 'mr', 'lt', 'pd'].filter(c => anios.some(a => cuenta(delAnio(a), c)) || c !== 'mr');
    const totAnio = a => serAnual.reduce((x, c) => x + cuenta(delAnio(a), c), 0);
    const por100 = a => { const h = headcount(a); return h ? Math.round(totAnio(a) / h * 1000) / 10 : 0; };
    
    s.addChart([
      { type: pptx.charts.BAR, data: serAnual.map(c => ({ name: CLS_EN[c], labels: lbl, values: anios.map(a => cuenta(delAnio(a), c)) })), options: { barGrouping: 'stacked', chartColors: serAnual.map(c => COL[c]) } },
      { type: pptx.charts.LINE, data: [{ name: 'Incidents per 100 employees', labels: lbl, values: anios.map(por100) }], options: { chartColors: ['FF0000'], secondaryValAxis: true, secondaryCatAxis: true, lineSize: 2, lineDataSymbolSize: 7 } }
    ], Object.assign({}, ejes, { x: 0.35, y: 1.15, w: 8.6, h: 5.9, showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'ctr',
      valAxes: [{ showValAxisTitle: true, valAxisTitle: 'Incidents', valAxisMinVal: 0 }, { showValAxisTitle: true, valAxisTitle: 'Per 100 employees', valAxisMinVal: 0, valGridLine: { style: 'none' } }],
      catAxes: [{ catAxisTitle: 'Year' }, { catAxisHidden: true }] }));
    s.addTable([[{ text: 'Year', options: { bold: true } }, { text: 'Total', options: { bold: true } }, { text: 'Headcount', options: { bold: true } }, { text: 'Per 100', options: { bold: true } }]]
      .concat(anios.map(a => [String(a) + (a === anio ? ` (Jan~${M3})` : ''), String(totAnio(a)), headcount(a) ? String(headcount(a)) : '—', headcount(a) ? String(por100(a)) : '—'])),
      { x: 9.2, y: 1.25, w: 3.85, colW: [1.35, 0.7, 1.0, 0.8], rowH: 0.3, fontFace: 'Calibri', fontSize: 11, color: '111827', fill: { color: 'FFFFFF' }, border: { type: 'solid', pt: 0.5, color: 'A6B4C8' }, align: 'center' });
    const P = mismoPeriodo(prev), A = mismoPeriodo(anio);
    const ins = [['Incidents (no near miss)', l => serAnual.reduce((x, c) => x + cuenta(l, c), 0)], ['First aid', l => cuenta(l, 'fa')], ['Property damage', l => cuenta(l, 'pd')], ['Lost time', l => cuenta(l, 'lt')]]
      .map(([t, f]) => { const a = f(A), b = f(P), p = pct(a, b); return { text: `${flecha(a, b)} ${t}: ${a} vs ${b}${p == null ? '' : ` (${p > 0 ? '+' : ''}${p} %)`}`, options: { color: a > b ? 'C00000' : a < b ? '15803D' : '334155', bullet: false, breakLine: true } }; });
    s.addText([{ text: `${anio} vs ${prev} · Jan ~ ${M3}`, options: { bold: true, breakLine: true, color: '1F2937' } }].concat(ins),
      { x: 9.2, y: 1.25 + 0.3 * (anios.length + 1) + 0.35, w: 3.85, h: 2.6, fontFace: 'Calibri', fontSize: 13, valign: 'top', isTextBox: true, paraSpaceAfter: 4 });
    }

    // ─── 5. Por mes (año anterior vs año del reporte) ─────────────
    if (inc('mensual')) {
    s = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s, 'Safety Incidents', '[Per months]');
    const serMes = ['fa', 'mr', 'lt', 'pd'].filter(c => c !== 'mr' && c !== 'lt' || [prev, anio].some(a => cuenta(mismoPeriodo(a), c)));
    const etq = [], vals = serMes.map(() => []);
    for (let m = 1; m <= mes; m++) [prev, anio].forEach(a => { etq.push(`${MES3[m - 1]} ${String(a).slice(2)}`); const l = EV.filter(e => anioDe(e) === a && mesDe(e) === m); serMes.forEach((c, i) => vals[i].push(cuenta(l, c))); });
    s.addChart(pptx.charts.BAR, serMes.map((c, i) => ({ name: CLS_EN[c], labels: etq, values: vals[i] })),
      Object.assign({}, ejes, { x: 0.25, y: 1.15, w: 9.1, h: 6.0, barDir: 'col', barGrouping: 'stacked', chartColors: serMes.map(c => COL[c]), barGapWidthPct: 40,
        showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'ctr', catAxisLabelFontSize: 9, catAxisLabelRotate: -90, valAxisMinVal: 0 }));
    const mA = delMes, mP = EV.filter(e => anioDe(e) === prev && mesDe(e) === mes);
    const lineas = ['fa', 'pd', 'lt', 'mr', 'nm'].map(c => {
      const a = cuenta(mA, c), b = cuenta(mP, c); if (!a && !b) return null;
      const ar = contar(mA.filter(e => e._c === c), e => area(e.area));
      const det = ordenar(ar).map(k => `${ar[k]} ${k}`).join(', ');
      const verbo = a > b ? 'Increase' : a < b ? 'Decrease' : 'Same';
      return [{ text: (a > b ? '✖ ' : a < b ? '✔ ' : '• '), options: { color: a > b ? 'E11D48' : a < b ? '16A34A' : '64748B', bold: true } },
        { text: `${verbo} on ${CLS_EN[c]}: ${a} in ${M3} ${anio} vs ${b} in ${M3} ${prev}`, options: { color: '1F2937', breakLine: !det } }].concat(det ? [{ text: ` [${det}]`, options: { color: '475569', fontSize: 11, breakLine: true } }] : []);
    }).filter(Boolean);
    if (lineas.length) s.addText([].concat(...lineas), { x: 9.5, y: 1.3, w: 3.6, h: 5.6, fontFace: 'Calibri', fontSize: 13, valign: 'top', isTextBox: true, paraSpaceAfter: 8 });
    else sinDatos(s, 9.5, 2, 3.6, 1.5, `No incidents in ${MES}`);
    }

    // ─── 6–9. First aid y Property damage ─────────────────────────
    const porAnioYTop = (c, titulo, campo, mapa, n) => {
      const sl = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(sl, titulo, '[Per year]');
      sl.addChart(pptx.charts.BAR, [{ name: CLS_EN[c], labels: lbl, values: anios.map(a => cuenta(delAnio(a), c)) }],
        Object.assign({}, ejes, { x: 0.4, y: 1.5, w: 6.4, h: 5.4, barDir: 'col', chartColors: [COL[c]], showLegend: false, showValue: true, dataLabelPosition: 'ctr', dataLabelFontSize: 14, dataLabelFontBold: true, valAxisHidden: true, valGridLine: { style: 'none' }, barGapWidthPct: 70 }));
      const todos = EV.filter(e => e._c === c && anios.includes(anioDe(e)) && (anioDe(e) < anio || mesDe(e) <= mes));
      const rank = contar(todos.filter(e => anioDe(e) === anio), e => e[campo] || ''), rankT = contar(todos, e => e[campo] || '');
      const top = Object.keys(rankT).filter(k => k).sort((a, b) => (rank[b] || 0) - (rank[a] || 0) || rankT[b] - rankT[a]).slice(0, n);
      sl.addText([{ text: `Top ${n}`, options: { breakLine: true } }, { text: 'Category of Event' }], { x: 7.3, y: 1.3, w: 5.7, h: 0.75, align: 'center', fontFace: 'Calibri', fontSize: 16, color: '000000', isTextBox: true });
      const sube = [];
      if (top.length) {
        sl.addTable([[{ text: '', options: { fill: { color: 'E7E6E6' } } }].concat(anios.map(a => ({ text: String(a), options: { bold: true, fill: { color: 'E7E6E6' } } })))]
          .concat(top.map(k => [{ text: tr(mapa, k), options: { bold: true, fill: { color: 'E7E6E6' } } }].concat(anios.map((a, i) => {
            const v = todos.filter(e => anioDe(e) === a && e[campo] === k).length, vp = i ? todos.filter(e => anioDe(e) === anios[i - 1] && e[campo] === k).length : 0;
            const up = a === anio && i > 0 && v > vp; if (up) sube.push(tr(mapa, k));
            return { text: (up ? '▲ ' : '') + (v || ''), options: { color: up ? 'C00000' : '000000', bold: up, fill: { color: 'FFFFFF' } } };
          })))), { x: 7.3, y: 2.15, w: 5.7, colW: [1.7].concat(anios.map(() => 4.0 / anios.length)), rowH: 0.42, fontFace: 'Calibri', fontSize: 14, align: 'center', valign: 'middle', border: { type: 'solid', pt: 0.75, color: '000000' } });
      } else sinDatos(sl, 7.3, 2.2, 5.7, 1, 'No category recorded');
      if (sube.length) nota(sl, [{ text: '▲ ', options: { color: 'C00000' } }, { text: `${sube.join(', ')} increase regarding last year ${prev}`, options: { underline: true } }], 7.3, 2.25 + 0.42 * (top.length + 1) + 0.3, 5.7, 0.8);
    };
    const yTDArea = (c, titulo, pies) => {
      const sl = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(sl, `${titulo} Jan ~ ${M3}`, pies.length > 1 ? '[Category ~ Part of body affected]' : '[Per area ~ category]');
      const l = ytd.filter(e => e._c === c);
      if (!l.length) { sinDatos(sl, 0.5, 2, 12.3, 3, `No ${CLS_EN[c].toLowerCase()} records Jan ~ ${M3} ${anio}`); return; }
      const ar = contar(l, e => area(e.area)), ks = ordenar(ar);
      sl.addChart(pptx.charts.BAR, [{ name: CLS_EN[c], labels: ks, values: ks.map(k => ar[k]) }],
        Object.assign({}, ejes, { x: 0.3, y: 1.35, w: 5.0, h: 5.7, barDir: 'col', chartColors: [COL[c]], showLegend: false, showValue: true, dataLabelPosition: 'outEnd', valAxisHidden: true, valGridLine: { style: 'none' }, catAxisLabelFontSize: 10 }));
      const ancho = pies.length > 1 ? 3.85 : 7.6;
      pies.forEach(([tit, f], i) => {
        const cc = contar(l, f), kk = ordenar(cc);
        sl.addChart(pptx.charts.PIE, [{ name: tit, labels: kk, values: kk.map(k => cc[k]) }],
          Object.assign({}, ejes, { x: 5.4 + i * ancho, y: 1.35, w: ancho, h: 5.7, showTitle: true, title: tit, titleFontSize: 14, showLegend: kk.length > 4, legendPos: 'r', showLabel: kk.length <= 4, showValue: true, showPercent: false,
            dataLabelPosition: 'bestFit', dataLabelColor: '111827', dataLabelFontSize: 11, chartColors: ['5B9BD5', '70AD47', 'ED7D31', 'A5A5A5', 'FFC000', '4472C4', 'C55A11', '7030A0', '264478', '9E480E'] }));
      });
    };
    if (inc('faAnio')) porAnioYTop('fa', 'Overall First Aid', 'tipoLesion', LES_EN, 3);
    if (inc('faYtd')) yTDArea('fa', 'First Aid', [['Category', e => tr(LES_EN, e.tipoLesion || '')], ['Part of body affected', e => { const g = grupos(e); return g.length ? g.map(x => tr(PARTE_EN, x)) : ['Not specified']; }]]);
    if (inc('pdAnio')) porAnioYTop('pd', 'Overall Property Damage', 'tipoEvento', EVT_EN, 5);
    if (inc('pdYtd')) yTDArea('pd', 'Property Damage', [['Category', e => tr(EVT_EN, e.tipoEvento || '')]]);

    // ─── 10. Status de problem solving ────────────────────────────
    if (inc('ps')) {
    seccion(titG('inv'));
    s = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s, `Status Problem Solving Jan ~ ${M3} ${anio}`);
    const EST = ['Root cause and CMS investigation', 'Due date extended', 'CMS on going'], ESTC = ['7030A0', 'FFC000', '00B0F0'];
    
    const abiertos = (D.det.problemSolving || []).filter(e => e.estatus !== 'Cerrado' && (!(e.acciones || []).length || e.acciones.some(a => !cerrada(a)))).map(e => {
      const ab = (e.acciones || []).filter(a => !cerrada(a));
      const st = ab.some(a => a.extendida) ? 1 : ab.some(a => Number(a.avance) > 0 || a.cms === '2') ? 2 : 0;
      return { area: area(e.area), st };
    });
    if (abiertos.length) {
      const pa = contar(abiertos, x => x.area), ka = ordenar(pa);
      s.addChart(pptx.charts.BAR, [{ name: 'Open items', labels: ka, values: ka.map(k => pa[k]) }],
        Object.assign({}, ejes, { x: 0.3, y: 1.3, w: 5.2, h: 4.2, barDir: 'col', chartColors: ['5FD3B0'], showTitle: true, title: 'Problem Solving Open items', titleFontSize: 14, showLegend: false, showValue: true, dataLabelPosition: 'outEnd', valAxisHidden: true, valGridLine: { style: 'none' } }));
      s.addChart(pptx.charts.BAR, EST.map((t, i) => ({ name: t, labels: ['Status'], values: [abiertos.filter(x => x.st === i).length] })),
        Object.assign({}, ejes, { x: 5.8, y: 1.0, w: 7.2, h: 2.9, barDir: 'col', chartColors: ESTC, showTitle: true, title: 'GENERAL STATUS PROBLEM SOLVING', titleFontSize: 13, showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'outEnd', valAxisHidden: true, valGridLine: { style: 'none' }, catAxisHidden: true, barGapWidthPct: 60 }));
      const estUsados = EST.map((t, i) => i).filter(i => abiertos.some(x => x.st === i));
      s.addChart(pptx.charts.BAR, estUsados.map(i => ({ name: EST[i], labels: ka, values: ka.map(k => abiertos.filter(x => x.area === k && x.st === i).length) })),
        Object.assign({}, ejes, { x: 5.8, y: 4.05, w: 7.2, h: 3.1, barDir: 'col', barGrouping: 'stacked', chartColors: estUsados.map(i => ESTC[i]), showTitle: true, title: 'Area PS Status', titleFontSize: 13, showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'ctr', valAxisHidden: true, valGridLine: { style: 'none' } }));
      nota(s, `${abiertos.length} open problem solving items of ${(D.det.problemSolving || []).length} incidents registered Jan ~ ${M3} ${anio}.`, 0.4, 5.75, 5.0, 0.9, { fontSize: 12, color: '475569' });
    } else sinDatos(s, 0.5, 2.2, 12.3, 2, `All problem solving items Jan ~ ${M3} ${anio} are closed`);
    }

    // ─── 11. Problem solving por área e incidente ─────────────────
    if (inc('incidentes')) {
    seccion(titG('ps'));
    const det = D.det.eventos || [];
    areasMes.forEach((a, ai) => {
      seccion(`${num.ps}.${ai + 1} ${a}`);
      det.filter(e => area(e.area) === a).sort((x, y) => (x.fecha + x.hora).localeCompare(y.fecha + y.hora)).forEach(e => {
        const c = CLS[e.clasificacion] || '', que = bi(e.queOcurrio), titulo = cortar(que || `${CLS_EN[c] || e.clasificacion} ${e.folio}`, 70);
        const sl = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(sl, titulo);
        sl.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.0, w: 6.3, h: 0.42, fill: { color: COL.azul }, rectRadius: 0.06, line: { color: COL.azul } });
        sl.addText('Problem description', { x: 0.4, y: 1.0, w: 6.3, h: 0.42, fontFace: 'Calibri', fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
        const campos = [['FOLIO', e.folio], ['DATE', `${fmtFecha(e.fecha)}${e.hora ? '  ·  ' + e.hora : ''}`], ['SHIFT', [e.turnoNum ? (e.turnoNum === '1' ? '1st shift' : '2nd shift') : '', tr(GRUPO_EN, e.turno)].filter(Boolean).join(' · ')],
          ['AREA', area(e.area)], ['PROCESS', [e.linea, e.actividad].filter(Boolean).join(' · ')], ['LOCATION', bi(e.ubicacion)],
          ['TYPE OF INJURY', [CLS_EN[c] || e.clasificacion, e.tipoLesion ? tr(LES_EN, e.tipoLesion) : ''].filter(Boolean).join(' · ')], ['INCIDENT TYPE', e.tipoEvento ? tr(EVT_EN, e.tipoEvento) : ''],
          ['WHAT HAPPENED', que], ['HOW', bi(e.comoOcurrio)]].filter(x => String(x[1] || '').trim());
        const largo = campos.reduce((n, x) => n + String(x[1]).length, 0);
        sl.addText(campos.map((x, i) => [{ text: x[0] + ': ', options: { bold: true, color: '1F2937' } }, { text: cortar(x[1], 520), options: { color: '1F2937', breakLine: i < campos.length - 1 } }]).flat(),
          { x: 0.4, y: 1.55, w: 6.3, h: 5.6, fontFace: 'Calibri', fontSize: largo > 900 ? 11 : largo > 550 ? 12 : 14, valign: 'top', isTextBox: true, paraSpaceAfter: 6 });
        sl.addShape(pptx.shapes.RECTANGLE, { x: 7.0, y: 1.0, w: 6.0, h: 6.1, fill: { color: 'FFFFFF', transparency: 35 }, line: { color: '94A3B8', width: 1, dashType: 'dash' } });
        sl.addText('Photos / evidence', { x: 7.0, y: 3.7, w: 6.0, h: 0.5, align: 'center', fontFace: 'Calibri', fontSize: 14, color: '94A3B8', italic: true, isTextBox: true });
        // contramedidas
        const s2 = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s2, titulo);
        s2.addText('COUNTERMEASURES', { x: 0.4, y: 0.95, w: 6, h: 0.45, fontFace: 'Calibri', fontSize: 18, bold: true, color: COL.azul, isTextBox: true, margin: 0 });
        const acc = e.acciones || [];
        if (!acc.length) { sinDatos(s2, 0.5, 2.2, 12.3, 1.5, 'No countermeasures registered yet'); return; }
        const estado = a => cerrada(a) ? ['CLOSED', 'C6EFCE', '006100'] : Number(a.avance) > 0 ? ['IN PROCESS', 'FFEB9C', '9C5700'] : ['OPEN', 'FFC7CE', '9C0006'];
        const hdr = ['#', 'Countermeasure', 'PIC', 'Due date', 'Progress', 'Status'].map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: COL.azul } } }));
        const filas = acc.map((a, i) => { const [t, f, cl] = estado(a);
          return [String(i + 1), cortar(bi(a.accion), 600), a.responsable || '', fmtFecha(a.extendida || a.compromiso) + (a.extendida ? `\n(ext.; orig. ${fmtFecha(a.compromiso)})` : ''), `${Number(a.avance) || 0} %`,
            { text: t, options: { bold: true, color: cl, fill: { color: f } } }]; });
        s2.addTable([hdr].concat(filas), { x: 0.4, y: 1.5, w: 12.55, colW: [0.4, 7.15, 1.7, 1.4, 0.9, 1.0], fontFace: 'Calibri', fontSize: 12, color: '111827', fill: { color: 'FFFFFF' },
          border: { type: 'solid', pt: 0.5, color: 'A6B4C8' }, valign: 'middle', autoPage: true, autoPageRepeatHeader: true, autoPageSlideStartY: 1.0, margin: [0.12, 0.08, 0.12, 0.08] });
      });
    });
    }

    // ─── 12. Next steps y cierre ──────────────────────────────────
    // v0.15.13: Hiyari Hatto (propuestas de los empleados), sin nombres
    if (inc('hiyari')) {
      seccion(titG('hh'));
      const HHL = (D.det.hiyari || []), hm = HHL.filter(h => h.fecha.slice(0, 7) === pref);
      const TIPO_EN = { 'Acto inseguro': 'Unsafe act', 'Condición insegura': 'Unsafe condition', 'Mejora': 'Improvement' };
      const EST_EN = { 'Nuevo': 'New', 'En revisión': 'In review', 'Contramedida': 'Countermeasure', 'Cerrado': 'Closed', 'No procede': 'Not applicable' };
      const abiertoH = h => h.estatus !== 'Cerrado' && h.estatus !== 'No procede';
      s = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s, `Hiyari Hatto Jan ~ ${M3} ${anio}`, `${HHL.length} proposals · ${hm.length} in ${MES}`);
      if (!HHL.length) sinDatos(s, 0.5, 2.2, 12.3, 2, `No Hiyari Hatto proposals Jan ~ ${M3} ${anio}`);
      else {
        const ms = []; for (let m = 1; m <= mes; m++) ms.push(MES3[m - 1]);
        const delM = m => HHL.filter(h => Number(h.fecha.slice(5, 7)) === m);
        s.addChart(pptx.charts.BAR, [{ name: 'Open', labels: ms, values: ms.map((_, i) => delM(i + 1).filter(abiertoH).length) }, { name: 'Closed / N.A.', labels: ms, values: ms.map((_, i) => delM(i + 1).filter(h => !abiertoH(h)).length) }],
          Object.assign({}, ejes, { x: 0.3, y: 1.2, w: 6.3, h: 3.1, barDir: 'col', barGrouping: 'stacked', chartColors: ['F59E0B', '16A34A'], showTitle: true, title: 'Proposals per month', titleFontSize: 13, showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'ctr', valAxisMinVal: 0 }));
        const pd = contar(HHL, h => h.departamento || 'No department'), kd = ordenar(pd).slice(0, 8);
        s.addChart(pptx.charts.BAR, [{ name: 'Proposals', labels: kd.slice().reverse(), values: kd.slice().reverse().map(k => pd[k]) }],
          Object.assign({}, ejes, { x: 6.8, y: 1.2, w: 6.2, h: 3.1, barDir: 'bar', chartColors: ['2463EB'], showTitle: true, title: `By department (Jan ~ ${M3})`, titleFontSize: 13, showLegend: false, showValue: true, dataLabelPosition: 'outEnd', valAxisHidden: true, valGridLine: { style: 'none' }, catAxisLabelFontSize: 9 }));
        const filas = hm.slice(0, 6);
        if (filas.length) {
          const hdr = ['Folio', 'Department', 'Type', 'Observation', 'Class', 'Status'].map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: COL.azul } } }));
          s.addTable([hdr].concat(filas.map(h => [h.folio, h.departamento || '—', tr(TIPO_EN, h.tipoObs), cortar(h.observacion, 110), h.clasificacion || '—', tr(EST_EN, h.estatus)])),
            { x: 0.4, y: 4.5, w: 12.55, colW: [1.35, 1.9, 1.45, 5.65, 0.7, 1.5], fontFace: 'Calibri', fontSize: 10, color: '111827', fill: { color: 'FFFFFF' }, border: { type: 'solid', pt: 0.5, color: 'A6B4C8' }, valign: 'middle', rowH: 0.3 });
          if (hm.length > filas.length) nota(s, `+ ${hm.length - filas.length} more in ${MES}. Full list in KTMEX Safety › Hiyari Hatto.`, 0.4, 7.0, 9, 0.3, { fontSize: 10, color: '64748B' });
        } else nota(s, `No proposals received in ${MES}.`, 0.4, 4.6, 9, 0.4, { fontSize: 13, color: '64748B', italic: true });
        const ab = HHL.filter(abiertoH).length; nota(s, [{ text: `Open: ${ab}   ·   Closed / N.A.: ${HHL.length - ab}`, options: { bold: true } }], 9.0, 4.15, 4, 0.3, { fontSize: 11, color: '334155', align: 'right' });
      }
    }
    if (inc('next')) {
    seccion(titG('next'));
    s = pptx.addSlide({ masterName: 'KT_CONTENIDO' }); T(s, 'Next steps');
    }
    if (inc('cierre')) {
    s = pptx.addSlide({ masterName: 'KT_PORTADA' });
    if (IMG.safety) s.addImage({ data: IMG.safety, x: 0.7, y: 2.0, w: 2.6, h: 2.6, altText: 'Safety first' });
    s.addText([{ text: 'Thank you.', options: { fontSize: 54, breakLine: true } }, { text: '¡Muchas Gracias!', options: { fontSize: 32, breakLine: true } }, { text: '引き続きご支援よろしくお願いいたします', options: { fontSize: 22 } }],
      { x: 3.8, y: 1.6, w: 8.6, h: 4.2, fontFace: 'Arial', color: '000000', align: 'center', valign: 'middle', isTextBox: true, paraSpaceAfter: 10 });
    }
    return pptx;
  }

  const SECCIONES = [['agenda', 'Agenda'], ['kpis', 'Safety KPI´s per Area (KPIs, Safety Cross y totales)'], ['anual', 'Comparativo anual (años y por cada 100 empleados)'], ['mensual', 'Incidentes por mes (año anterior vs actual)'],
    ['faAnio', 'Overall First Aid (por año y top 3)'], ['faYtd', 'First Aid Ene–mes (área, categoría y parte del cuerpo)'], ['pdAnio', 'Overall Property Damage (por año y top 5)'], ['pdYtd', 'Property Damage Ene–mes (área y categoría)'],
    ['ps', 'Status Problem Solving'], ['incidentes', 'Diapositivas por incidente (descripción y contramedidas)'], ['hiyari', 'Hiyari Hatto (propuestas del año y del mes)'], ['next', 'Next steps'], ['cierre', 'Thank you (cierre)']];
  root.KRM = { construir, VERSION: '0.15.13', MESES, SECCIONES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.KRM;
})(typeof window !== 'undefined' ? window : globalThis);
