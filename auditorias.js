/* KTMEX Safety · Auditorías de equipo móvil (v0.16.0)
   Captura por pasos (con usuario), registros, dashboard con tabla dinámica y, para el encargado de auditorías:
   preguntas por equipo (con importación/plantilla de Excel), operadores autorizados con vigencia de licencia y DC-3,
   TL / GL y usuarios auditores. Usa los utilitarios globales de index.html ($, esc, L, api, llamar, tok, toast, modal…). */
(function () {
  'use strict';
  const AUD = window.AUD = { b: null, tab: '', lista: null, w: null, f: { tipo: '', res: '', anio: '', aud: '', q: '' }, d: { anio: '', tipo: '' }, piv: { filas: 'tipo', cols: 'resultado', val: 'n' }, charts: [], ops: { tipo: '', q: '', est: '' } };
  const usuario = () => (window.SESSION && SESSION.user && SESSION.user.username) || 'anon';
  const guardarLS = (k, v) => { try { localStorage.setItem(k + '-' + usuario(), JSON.stringify(v)); return true; } catch (e) { return false; } };
  const leerLS = (k, def) => { try { const x = JSON.parse(localStorage.getItem(k + '-' + usuario()) || 'null'); return x == null ? def : x; } catch (e) { return def; } };
  const EST_OP = { vigente: ['au-ok', 'Vigente', 'Valid'], 'por vencer': ['au-warn', 'Por vencer', 'Expiring'], vencida: ['au-bad', 'Vencida', 'Expired'], 'sin dato': ['au-mute', 'Sin vigencia', 'No dates'] };
  const pctColor = p => p >= 90 ? '#15803D' : p >= 80 ? '#B7791F' : '#C93636';
  const fmtF = f => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (f || '—'); };
  const tipoDe = clave => ((AUD.b && AUD.b.tipos) || []).find(t => t.clave === clave);
  const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ── Estilos del módulo ──
  const CSS = `
  .au-hero{display:flex;gap:16px;align-items:center;justify-content:space-between;background:linear-gradient(120deg,#0B1730,#13233F 60%,#1B3A66);color:#fff;border-radius:18px;padding:20px 22px;margin-bottom:16px;box-shadow:var(--shadow-md)}
  .au-hero h2{margin:0;font-size:1.35rem;letter-spacing:-.01em}.au-hero p{margin:4px 0 0;color:#B8C4D8;font-size:.86rem}
  .au-hero .au-hstats{display:flex;gap:18px;flex-wrap:wrap}.au-hero .au-hstats div{text-align:right}.au-hero .au-hstats b{display:block;font-size:1.35rem}.au-hero .au-hstats span{font-size:.72rem;color:#B8C4D8;text-transform:uppercase;letter-spacing:.06em}
  .au-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px;border-bottom:1px solid var(--border);padding-bottom:0}
  .au-tabs button{border:0;background:none;padding:10px 14px;font:600 .88rem inherit;color:var(--muted);cursor:pointer;border-bottom:2.5px solid transparent;margin-bottom:-1px;display:flex;gap:8px;align-items:center}
  .au-tabs button.on{color:var(--navy);border-bottom-color:var(--blue)}.au-tabs button .au-pill{background:#FEF3C7;color:#92400E;border-radius:999px;padding:1px 8px;font-size:.72rem}
  .au-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow-sm);padding:18px}
  .au-card h3{margin:0 0 4px;font-size:1rem}.au-sub{color:var(--muted);font-size:.82rem;margin:0 0 12px}
  .au-steps{display:flex;gap:0;margin:0 0 18px;counter-reset:s}
  .au-steps div{flex:1;position:relative;text-align:center;font-size:.76rem;color:var(--muted);font-weight:600;padding-top:36px;cursor:default}
  .au-steps div::before{counter-increment:s;content:counter(s);position:absolute;top:0;left:50%;transform:translateX(-50%);width:28px;height:28px;border-radius:50%;background:#fff;border:2px solid var(--border);display:grid;place-items:center;font-weight:700;color:var(--muted);z-index:1}
  .au-steps div::after{content:'';position:absolute;top:14px;left:-50%;width:100%;height:2px;background:var(--border)}
  .au-steps div:first-child::after{display:none}
  .au-steps div.done::before{content:'✓';background:var(--safety);border-color:var(--safety);color:#fff}.au-steps div.done::after,.au-steps div.on::after{background:var(--safety)}
  .au-steps div.on{color:var(--navy)}.au-steps div.on::before{border-color:var(--blue);color:var(--blue);box-shadow:0 0 0 4px var(--blue-soft)}
  .au-eq{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin-bottom:6px}
  .au-eq button{display:flex;gap:12px;align-items:center;text-align:left;background:#fff;border:1.5px solid var(--border);border-radius:14px;padding:14px;cursor:pointer;font:inherit;color:inherit;transition:border-color .15s,box-shadow .15s}
  .au-eq button:hover{border-color:#9DB6E8}.au-eq button.on{border-color:var(--blue);box-shadow:0 0 0 3px var(--blue-soft)}
  .au-eq .au-ico{width:44px;height:44px;border-radius:12px;background:var(--blue-soft);display:grid;place-items:center;font-size:1.45rem;flex:0 0 44px}
  .au-eq b{display:block;font-size:.95rem}.au-eq small{color:var(--muted);font-size:.76rem}
  .au-seg{display:inline-flex;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:3px;gap:3px;flex-wrap:wrap}
  .au-seg button{border:0;background:none;border-radius:9px;padding:8px 14px;font:600 .86rem inherit;color:var(--muted);cursor:pointer;min-width:56px}
  .au-seg button.on{background:var(--navy);color:#fff;box-shadow:0 2px 6px rgba(11,23,48,.25)}
  .au-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:6px}
  .au-lbl{display:block;font-size:.76rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:0 0 6px}
  .au-bar{position:sticky;top:0;z-index:5;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:rgba(243,246,250,.94);backdrop-filter:blur(6px);padding:10px 0 12px;margin-bottom:6px}
  .au-prog{flex:1;min-width:180px}.au-prog div{height:8px;background:#E2E8F0;border-radius:8px;overflow:hidden}.au-prog i{display:block;height:100%;background:var(--blue);border-radius:8px;transition:width .3s}
  .au-prog span{font-size:.78rem;color:var(--muted);font-weight:600}
  .au-chip{display:inline-flex;gap:6px;align-items:center;border-radius:999px;padding:5px 12px;font-weight:700;font-size:.82rem;background:#fff;border:1px solid var(--border)}
  .au-q{display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:start;background:#fff;border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:8px;transition:border-color .15s}
  .au-q.si{border-color:#86EFAC;background:#FBFEFC}.au-q.no{border-color:#FCA5A5;background:#FFFBFB}.au-q.na{border-color:#CBD5E1;background:#FAFBFC}
  .au-q .au-n{width:30px;height:30px;border-radius:9px;background:var(--surface-2);border:1px solid var(--border);display:grid;place-items:center;font-weight:700;font-size:.8rem;color:var(--muted)}
  .au-q p{margin:3px 0 0;font-size:.92rem;line-height:1.45}
  .au-crit{display:inline-block;margin-left:6px;background:#FEE2E2;color:#991B1B;border-radius:6px;padding:1px 7px;font-size:.68rem;font-weight:800;letter-spacing:.04em;vertical-align:1px}
  .au-yn{display:flex;gap:6px}.au-yn button{border:1.5px solid var(--border);background:#fff;border-radius:10px;padding:8px 0;width:58px;font:800 .8rem inherit;color:var(--muted);cursor:pointer}
  .au-yn button.s.on{background:#15803D;border-color:#15803D;color:#fff}.au-yn button.n.on{background:#C93636;border-color:#C93636;color:#fff}.au-yn button.x.on{background:#64748B;border-color:#64748B;color:#fff}
  .au-nota{grid-column:2/4;display:grid;gap:8px;margin-top:2px}
  .au-nota textarea{min-height:60px}
  .au-fotos{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.au-fotos img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid var(--border)}
  .au-ops{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;max-height:360px;overflow:auto;padding:2px}
  .au-op{display:flex;gap:10px;align-items:center;text-align:left;background:#fff;border:1.5px solid var(--border);border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit;color:inherit}
  .au-op.on{border-color:var(--blue);box-shadow:0 0 0 3px var(--blue-soft)}.au-op .au-av{width:36px;height:36px;border-radius:50%;background:var(--navy);color:#fff;display:grid;place-items:center;font-size:.75rem;font-weight:700;flex:0 0 36px}
  .au-op b{display:block;font-size:.86rem}.au-op small{color:var(--muted);font-size:.74rem}
  .au-badge{display:inline-block;border-radius:999px;padding:2px 9px;font-size:.7rem;font-weight:700;white-space:nowrap}
  .au-ok{background:#DCFCE7;color:#166534}.au-warn{background:#FEF3C7;color:#92400E}.au-bad{background:#FEE2E2;color:#991B1B}.au-mute{background:#F1F5F9;color:#475569}.au-info{background:#DBEAFE;color:#1E40AF}
  .au-alert{display:flex;gap:10px;align-items:flex-start;border-radius:12px;padding:12px 14px;font-size:.86rem;margin:10px 0}
  .au-alert.bad{background:#FEF2F2;border:1px solid #FECACA;color:#7F1D1D}.au-alert.warn{background:#FFFBEB;border:1px solid #FDE68A;color:#78350F}.au-alert.info{background:#EFF6FF;border:1px solid #BFDBFE;color:#1E3A8A}
  .au-res{display:grid;grid-template-columns:auto 1fr;gap:22px;align-items:center}
  .au-ring{--p:0;--c:#15803D;width:150px;height:150px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),#E2E8F0 0);display:grid;place-items:center}
  .au-ring div{width:118px;height:118px;border-radius:50%;background:#fff;display:grid;place-items:center;text-align:center}.au-ring b{font-size:1.9rem;line-height:1}.au-ring small{display:block;color:var(--muted);font-size:.72rem;margin-top:4px}
  .au-verd{display:inline-flex;align-items:center;gap:8px;border-radius:12px;padding:8px 16px;font-weight:800;letter-spacing:.06em;font-size:.95rem}
  .au-verd.ok{background:#DCFCE7;color:#166534}.au-verd.bad{background:#FEE2E2;color:#991B1B}
  .au-mini{display:flex;gap:18px;margin-top:12px;flex-wrap:wrap}.au-mini div b{display:block;font-size:1.15rem}.au-mini div span{font-size:.74rem;color:var(--muted)}
  .au-firmas{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
  .au-pad{border:1.5px dashed #94A3B8;border-radius:12px;background:#fff;position:relative;touch-action:none;overflow:hidden}
  .au-pad canvas{display:block;touch-action:none;cursor:crosshair}
  .au-pad span{position:absolute;left:12px;bottom:10px;right:12px;border-top:1px solid #CBD5E1;padding-top:3px;font-size:.7rem;color:#94A3B8;pointer-events:none}
  .au-pad.firmado{border-style:solid;border-color:#86EFAC}
  .au-dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px 18px;margin:0}
  .au-dl div{border-bottom:1px solid #EEF2F7;padding-bottom:8px}.au-dl dt{font-size:.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;font-weight:700}.au-dl dd{margin:2px 0 0;font-weight:600}
  .au-nav{display:flex;justify-content:space-between;gap:10px;margin-top:18px;flex-wrap:wrap}
  .au-tbl{width:100%;border-collapse:collapse;font-size:.86rem}.au-tbl th{text-align:left;font-size:.72rem;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);padding:10px;border-bottom:1px solid var(--border);background:var(--surface-2);position:sticky;top:0}
  .au-tbl td{padding:10px;border-bottom:1px solid #EEF2F7;vertical-align:middle}.au-tbl tr.go{cursor:pointer}.au-tbl tr.go:hover td{background:#F8FAFF}
  .au-pbar{display:flex;align-items:center;gap:8px}.au-pbar i{flex:1;height:6px;border-radius:6px;background:#E2E8F0;overflow:hidden;min-width:60px}.au-pbar i b{display:block;height:100%}
  .au-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
  .au-kpis div{background:#fff;border:1px solid var(--border);border-radius:14px;padding:14px}.au-kpis b{display:block;font-size:1.55rem;font-weight:800}.au-kpis span{color:var(--muted);font-size:.78rem}
  .au-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:12px}
  .au-qed{display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:start;padding:10px 0;border-bottom:1px solid #EEF2F7}
  .au-qed textarea{min-height:44px;resize:vertical}
  .au-tog{display:inline-flex;gap:6px;align-items:center;font-size:.78rem;font-weight:600;color:var(--muted);cursor:pointer;white-space:nowrap}
  .au-ibtn{border:1px solid var(--border);background:#fff;border-radius:8px;width:30px;height:30px;cursor:pointer;color:var(--muted)}.au-ibtn:hover{color:var(--navy);border-color:#9DB6E8}
  .au-split{display:grid;grid-template-columns:260px 1fr;gap:14px}
  .au-list button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:1px solid transparent;background:none;border-radius:12px;padding:10px;cursor:pointer;font:inherit;color:inherit}
  .au-list button.on{background:var(--blue-soft);border-color:#BFDBFE}.au-list button:hover:not(.on){background:var(--surface-2)}
  .au-pend{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
  .au-empty{text-align:center;color:var(--muted);padding:30px 10px}
  .au-pasotxt{display:none;text-align:center;font-weight:700;color:var(--navy);margin:-8px 0 14px;font-size:.9rem}.au-pasotxt span{color:var(--muted);font-weight:600}
  .au-guardar{position:sticky;bottom:0;background:linear-gradient(to top,#fff 75%,rgba(255,255,255,0));padding:14px 0 6px;margin-bottom:-6px}
  .au-split>.au-list{position:sticky;top:12px;align-self:start;max-height:calc(100vh - 40px);overflow:auto}
  @media(max-width:1000px){.au-bar{top:56px}.au-split>.au-list{position:static;max-height:none}}
  @media(max-width:820px){.au-split{grid-template-columns:1fr}.au-res{grid-template-columns:1fr;justify-items:center;text-align:center}.au-hero{flex-direction:column;align-items:flex-start}.au-hero .au-hstats div{text-align:left}.au-grid2{grid-template-columns:1fr}}
  @media(max-width:560px){.au-q{grid-template-columns:30px 1fr}.au-q .au-yn{grid-column:1/3}.au-nota{grid-column:1/3}.au-steps div{font-size:0;padding-top:30px}.au-pasotxt{display:block}.au-yn button{flex:1}}
  `;
  function css() { if (document.getElementById('au-css')) return; const s = document.createElement('style'); s.id = 'au-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ── Carga y pestañas ──
  AUD.abrir = async function () {
    css(); const b = $('auditorias-body'); if (!b) return;
    if (!AUD.b) b.innerHTML = `<div class="au-empty">${esc(L('Cargando auditorías…', 'Loading audits…'))}</div>`;
    let boot, lista;
    try { [boot, lista] = await Promise.all([api({ action: 'audBoot', token: tok() }), api({ action: 'audListar', token: tok() })]); }
    catch (e) { if (AUD.b) { pintar(); toast(L('Sin conexión: puedes capturar y la auditoría se enviará después.', 'Offline: you can capture and the audit will be sent later.'), 'err'); return; } b.innerHTML = `<div class="au-empty">${esc(e.message)}</div>`; return; }
    if (!boot || !boot.success) { b.innerHTML = `<div class="au-empty">${esc((boot && boot.error) || L('No se pudo cargar.', 'Could not load.'))}</div>`; return; }
    AUD.b = boot; AUD.lista = (lista && lista.success) ? lista.auditorias : [];
    if (!AUD.tab) AUD.tab = boot.puedeAuditar ? 'nueva' : 'dashboard';
    if (!AUD.w) AUD.w = leerLS('aud-borrador', null) || nuevoW();
    pintar(); enviarPendientes(true);
  };
  function tabs() {
    const b = AUD.b, t = [];
    if (b.puedeAuditar) t.push(['nueva', L('Nueva auditoría', 'New audit'), 'fa-clipboard-check']);
    t.push(['registros', b.veTodo ? L('Auditorías', 'Audits') : L('Mis auditorías', 'My audits'), 'fa-list-check']);
    if (b.veTodo) t.push(['dashboard', L('Dashboard', 'Dashboard'), 'fa-chart-column']);
    if (b.puedeAdmin) { t.push(['equipos', L('Preguntas por equipo', 'Questions by equipment'), 'fa-list-ol']); t.push(['operadores', L('Operadores autorizados', 'Authorized operators'), 'fa-id-card']); t.push(['auditores', L('Auditores', 'Auditors'), 'fa-user-shield']); }
    return t;
  }
  AUD.ir = t => { AUD.tab = t; pintar(); };
  function pintar() {
    const b = $('auditorias-body'); if (!b) return;
    AUD.charts.forEach(c => { try { c.destroy(); } catch (e) {} }); AUD.charts = [];
    const l = AUD.lista || [], mes = hoy().slice(0, 7), delMes = l.filter(a => String(a.fecha).startsWith(mes));
    const prom = delMes.length ? Math.round(delMes.reduce((x, a) => x + a.porcentaje, 0) / delMes.length) : null;
    const venc = AUD.b.puedeAdmin ? AUD.b.operadores.filter(o => o.activo && o.estado === 'vencida').length : 0;
    const pend = leerLS('aud-pend', []).length;
    b.innerHTML = `<div class="au-hero"><div><h2>${esc(L('Auditorías de equipo móvil', 'Mobile equipment audits'))}</h2><p>${esc(L('Grúa viajera, Die Car, montacargas, tugger y los equipos que agregue Safety.', 'Overhead crane, die car, forklift, tugger and any equipment Safety adds.'))}</p></div>
      <div class="au-hstats"><div><b>${delMes.length}</b><span>${esc(L('Este mes', 'This month'))}</span></div><div><b style="color:${prom == null ? '#fff' : prom >= 80 ? '#86EFAC' : '#FCA5A5'}">${prom == null ? '—' : prom + ' %'}</b><span>${esc(L('Cumplimiento', 'Compliance'))}</span></div>
      ${AUD.b.puedeAdmin ? `<div><b style="color:${venc ? '#FCA5A5' : '#fff'}">${venc}</b><span>${esc(L('Licencias vencidas', 'Expired licenses'))}</span></div>` : ''}</div></div>
      ${pend ? `<div class="au-alert warn au-pend"><span><i class="fas fa-cloud-arrow-up"></i> <b>${pend}</b> ${esc(L('auditoría(s) guardada(s) en este equipo, pendientes de enviar.', 'audit(s) saved on this device, waiting to be sent.'))}</span><button class="btn-p btn-sm" type="button" onclick="AUD.enviarPendientes()">${esc(L('Enviar ahora', 'Send now'))}</button></div>` : ''}
      <div class="au-tabs" role="tablist">${tabs().map(([id, t, ico]) => `<button type="button" role="tab" class="${AUD.tab === id ? 'on' : ''}" aria-selected="${AUD.tab === id}" onclick="AUD.ir('${id}')"><i class="fas ${ico}"></i>${esc(t)}${id === 'operadores' && venc ? `<span class="au-pill">${venc}</span>` : ''}</button>`).join('')}</div>
      <div id="au-cuerpo"></div>`;
    ({ nueva: pintarWizard, registros: pintarRegistros, dashboard: pintarDash, equipos: pintarEquipos, operadores: pintarOperadores, auditores: pintarAuditores }[AUD.tab] || pintarRegistros)();
  }

  // ═══════════ Captura por pasos ═══════════
  function nuevoW() { return { paso: 1, tipo: '', fecha: hoy(), turno: '', puesto: '', resp: {}, operadorNum: '', confirmaVencida: false, tlgl: '', tlglOtro: '', comentarios: '', firmaTM: '', firmaTLGL: '', nombreTM: '', nombreTLGL: '', clienteId: uid() }; }
  function borrador() { const w = Object.assign({}, AUD.w, { resp: {} }); Object.keys(AUD.w.resp).forEach(k => { const r = AUD.w.resp[k]; w.resp[k] = { r: r.r, c: r.c }; }); guardarLS('aud-borrador', w); }
  const W = () => AUD.w;
  const PASOS = () => [L('Equipo y datos', 'Equipment & data'), L('Checklist', 'Checklist'), L('Operador', 'Operator'), L('Resultado y firmas', 'Result & signatures'), L('Enviar', 'Submit')];
  function calc(w) {
    const t = tipoDe(w.tipo); if (!t) return { si: 0, no: 0, na: 0, tot: 0, resp: 0, pct: 0, crit: 0, umbral: 80, ok: false };
    let si = 0, no = 0, na = 0, crit = 0; t.preguntas.forEach(q => { const r = (w.resp[q.id] || {}).r; if (r === 'si') si++; else if (r === 'no') { no++; if (q.critica) crit++; } else if (r === 'na') na++; });
    const pct = si + no ? Math.round(si / (si + no) * 1000) / 10 : 0;
    return { si, no, na, tot: t.preguntas.length, resp: si + no + na, pct, crit, umbral: t.umbral, ok: si + no > 0 && pct >= t.umbral && !crit };
  }
  function pintarWizard() {
    const w = W(), c = $('au-cuerpo');
    if (w.exito) { c.innerHTML = exitoHTML(w.exito); return; }
    c.innerHTML = `<div class="au-steps">${PASOS().map((p, i) => `<div class="${i + 1 < w.paso ? 'done' : i + 1 === w.paso ? 'on' : ''}">${esc(p)}</div>`).join('')}</div><div class="au-pasotxt"><span>${esc(L('Paso', 'Step'))} ${w.paso} ${esc(L('de', 'of'))} 5 ·</span> ${esc(PASOS()[w.paso - 1])}</div><div id="au-paso"></div>`;
    [paso1, paso2, paso3, paso4, paso5][w.paso - 1]();
  }
  AUD.paso = function (n) {
    const w = W();
    if (n > w.paso) { const e = validar(w.paso); if (e) { toast(e, 'err'); return; } }
    w.paso = n; borrador(); pintarWizard(); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  function validar(p) {
    const w = W(), t = tipoDe(w.tipo);
    if (p === 1) { if (!t) return L('Elige el equipo a auditar.', 'Choose the equipment.'); if (!w.fecha) return L('Captura la fecha.', 'Enter the date.'); if (!w.turno) return L('Elige el turno.', 'Choose the shift.'); if (!w.puesto) return L('Elige tu puesto.', 'Choose your position.'); }
    if (p === 2) { const k = calc(w); if (k.resp < k.tot) { const q = t.preguntas.find(q => !(w.resp[q.id] || {}).r); const el = q && document.querySelector(`[data-q="${q.id}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return L(`Faltan ${k.tot - k.resp} punto(s) por responder.`, `${k.tot - k.resp} item(s) left to answer.`); } }
    if (p === 3) { const op = opSel(); if (!op) return L('Elige al operador auditado.', 'Choose the audited operator.'); if (op.estado === 'vencida' && !w.confirmaVencida) return L('Confirma que el operador tiene la licencia o DC-3 vencida.', 'Confirm the operator has an expired license or DC-3.'); if (!tlglValor()) return L('Elige el TL / GL.', 'Choose the TL / GL.'); }
    if (p === 4) { if (!w.firmaTM || !w.firmaTLGL) return L('Faltan firmas: firman el TM (operador) y el TL / GL.', 'Missing signatures: the TM (operator) and the TL / GL sign.'); if (!String(w.nombreTM).trim() || !String(w.nombreTLGL).trim()) return L('Escribe el nombre de quien firma.', 'Enter the signer name.'); }
    return '';
  }
  const nav = (atras, sig, txt) => `<div class="au-nav">${atras ? `<button class="btn-g" type="button" onclick="AUD.paso(${atras})"><i class="fas fa-arrow-left" style="margin-right:6px"></i>${esc(L('Atrás', 'Back'))}</button>` : `<button class="btn-g" type="button" onclick="AUD.descartar()"><i class="fas fa-rotate-left" style="margin-right:6px"></i>${esc(L('Empezar de nuevo', 'Start over'))}</button>`}${sig ? `<button class="btn-p" type="button" onclick="AUD.paso(${sig})">${esc(txt || L('Siguiente', 'Next'))}<i class="fas fa-arrow-right" style="margin-left:8px"></i></button>` : ''}</div>`;
  AUD.descartar = () => { if (Object.keys(W().resp).length && !confirm(L('¿Descartar la auditoría en captura?', 'Discard the audit in progress?'))) return; AUD.w = nuevoW(); borrador(); pintarWizard(); };
  AUD.set = (k, v) => { W()[k] = v; borrador(); };
  function paso1() {
    const w = W(), tipos = AUD.b.tipos.filter(t => t.activo !== false);
    const seg = (k, ops) => `<div class="au-seg" role="radiogroup">${ops.map(o => `<button type="button" role="radio" aria-checked="${w[k] === o}" class="${w[k] === o ? 'on' : ''}" onclick="AUD.set('${k}','${esc(o)}');this.parentNode.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b===this);b.setAttribute('aria-checked',b===this)})">${esc(o)}</button>`).join('')}</div>`;
    $('au-paso').innerHTML = `<div class="au-card"><h3>${esc(L('¿Qué equipo vas a auditar?', 'Which equipment are you auditing?'))}</h3><p class="au-sub">${esc(L('El checklist cambia según el equipo.', 'The checklist depends on the equipment.'))}</p>
      <div class="au-eq">${tipos.map(t => `<button type="button" class="${w.tipo === t.clave ? 'on' : ''}" onclick="AUD.tipo('${t.clave}')"><span class="au-ico">${esc(t.icono || '🛠️')}</span><span><b>${esc(t.nombre)}</b><small>${t.preguntas.length} ${esc(L('puntos', 'items'))} · ${esc(L('mínimo', 'min.'))} ${t.umbral} %${t.preguntas.some(q => q.critica) ? ' · ' + t.preguntas.filter(q => q.critica).length + ' ' + L('críticos', 'critical') : ''}</small></span></button>`).join('')}</div></div>
      <div class="au-card" style="margin-top:12px"><h3>${esc(L('Datos generales', 'General data'))}</h3><p class="au-sub">${esc(L('Auditor', 'Auditor'))}: <b>${esc((SESSION.user && SESSION.user.nombre) || usuario())}</b></p>
      <div class="au-row"><div><label class="au-lbl" for="au-fecha">${esc(L('Fecha', 'Date'))}</label><input class="inp" type="date" id="au-fecha" value="${esc(w.fecha)}" max="${hoy()}" onchange="AUD.set('fecha',this.value)"></div>
        <div><span class="au-lbl">${esc(L('Turno', 'Shift'))}</span>${seg('turno', ['Azul', 'Verde'])}</div></div>
      <div style="margin-top:14px"><span class="au-lbl">${esc(L('Tu puesto', 'Your position'))}</span>${seg('puesto', AUD.b.puestos)}</div></div>${nav(0, 2)}`;
  }
  AUD.tipo = clave => { const w = W(); if (w.tipo && w.tipo !== clave && Object.keys(w.resp).length && !confirm(L('Cambiar de equipo borra las respuestas del checklist. ¿Continuar?', 'Changing equipment clears the checklist answers. Continue?'))) return; if (w.tipo !== clave) { w.resp = {}; w.operadorNum = ''; w.confirmaVencida = false; w.tlgl = ''; } w.tipo = clave; borrador(); paso1(); };
  function paso2() {
    const w = W(), t = tipoDe(w.tipo);
    $('au-paso').innerHTML = `<div class="au-bar"><div class="au-prog"><span id="au-pt"></span><div><i id="au-pi"></i></div></div><span class="au-chip" id="au-score"></span>
      <label class="au-tog"><input type="checkbox" id="au-solopend" onchange="AUD.filtroPend(this.checked)"> ${esc(L('Solo pendientes', 'Only pending'))}</label></div>
      <div id="au-qs">${t.preguntas.map((q, i) => qHTML(q, i)).join('')}</div>${nav(1, 3)}`;
    actualizarBarra();
  }
  function qHTML(q, i) {
    const r = W().resp[q.id] || {}, b = (v, cls, txt) => `<button type="button" class="${cls} ${r.r === v ? 'on' : ''}" aria-pressed="${r.r === v}" onclick="AUD.resp('${q.id}','${v}')">${txt}</button>`;
    return `<div class="au-q ${r.r || ''}" data-q="${q.id}"><span class="au-n">${i + 1}</span><p>${esc(q.t)}${q.critica ? `<span class="au-crit">${esc(L('CRÍTICO', 'CRITICAL'))}</span>` : ''}</p>
      <div class="au-yn">${b('si', 's', L('SÍ', 'YES'))}${b('no', 'n', 'NO')}${q.na !== false ? b('na', 'x', 'N/A') : ''}</div>
      ${r.r === 'no' ? `<div class="au-nota"><textarea class="inp" placeholder="${esc(L('¿Qué se observó? (opcional)', 'What was observed? (optional)'))}" oninput="AUD.nota('${q.id}',this.value)">${esc(r.c || '')}</textarea>
        <div class="au-fotos">${r.foto ? `<img src="${r.foto}" alt="${esc(L('Foto', 'Photo'))}"><button class="btn-g btn-sm" type="button" onclick="AUD.quitarFoto('${q.id}')">${esc(L('Quitar foto', 'Remove photo'))}</button>` : `<label class="btn-g btn-sm" style="cursor:pointer"><i class="fas fa-camera" style="margin-right:6px"></i>${esc(L('Agregar foto', 'Add photo'))}<input type="file" accept="image/*" capture="environment" style="display:none" onchange="AUD.foto('${q.id}',this)"></label>`}</div></div>` : ''}</div>`;
  }
  AUD.resp = (id, v) => {
    const w = W(), t = tipoDe(w.tipo), i = t.preguntas.findIndex(q => q.id === id); w.resp[id] = Object.assign({}, w.resp[id], { r: v }); if (v !== 'no') { delete w.resp[id].c; delete w.resp[id].foto; }
    const el = document.querySelector(`[data-q="${id}"]`); if (el) el.outerHTML = qHTML(t.preguntas[i], i);
    borrador(); actualizarBarra();
    if (document.getElementById('au-solopend') && $('au-solopend').checked && v !== 'no') { const n = document.querySelector(`[data-q="${id}"]`); if (n) n.style.display = 'none'; }
  };
  AUD.nota = (id, v) => { (W().resp[id] = W().resp[id] || {}).c = v; borrador(); };
  AUD.foto = async (id, inp) => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const fotos = Object.values(W().resp).filter(r => r.foto).length; if (fotos >= 8) { toast(L('Máximo 8 fotos por auditoría.', 'Up to 8 photos per audit.'), 'err'); return; }
    try { W().resp[id].foto = await reducirImagen(await leerArchivo(f), 1280, .72); AUD.resp(id, 'no'); } catch (e) { toast(L('No se pudo leer la imagen.', 'Could not read the image.'), 'err'); }
  };
  AUD.quitarFoto = id => { delete W().resp[id].foto; AUD.resp(id, 'no'); };
  AUD.filtroPend = on => { document.querySelectorAll('#au-qs .au-q').forEach(n => { n.style.display = on && (n.classList.contains('si') || n.classList.contains('na')) ? 'none' : ''; }); };
  function actualizarBarra() {
    const k = calc(W()); if (!$('au-pt')) return;
    $('au-pt').textContent = `${k.resp} / ${k.tot} ${L('respondidas', 'answered')}`; $('au-pi').style.width = (k.tot ? k.resp / k.tot * 100 : 0) + '%';
    $('au-score').innerHTML = k.si + k.no ? `<span style="color:${k.crit ? '#C93636' : pctColor(k.pct)}">${k.pct} %</span><span style="color:var(--muted);font-weight:600">${k.crit ? esc(L('· crítico fallado', '· critical failed')) : esc(L('cumplimiento', 'compliance'))}</span>` : esc(L('Sin respuestas', 'No answers'));
  }
  const opsTipo = () => AUD.b.operadores.filter(o => o.tipo === W().tipo && o.activo);
  const opSel = () => opsTipo().find(o => o.numeroEmpleado === W().operadorNum);
  const iniciales = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('');
  const respTipo = () => AUD.b.responsables.filter(r => r.activo !== false && (r.tipo === W().tipo || r.tipo === '*'));
  const tlglTexto = r => [r.area, r.puesto, r.nombre].filter(Boolean).join(' – ');
  const tlglValor = () => W().tlgl === '__otro' ? String(W().tlglOtro || '').trim() : W().tlgl;
  function paso3() {
    const w = W(), ops = opsTipo(), op = opSel();
    $('au-paso').innerHTML = `<div class="au-card"><h3>${esc(L('Operador auditado', 'Audited operator'))}</h3><p class="au-sub">${esc(L('Solo aparecen los operadores autorizados por Safety para', 'Only operators authorized by Safety for'))} <b>${esc(tipoDe(w.tipo).nombre)}</b>.</p>
      ${ops.length > 6 ? `<input class="inp" style="max-width:320px;margin-bottom:10px" placeholder="${esc(L('Buscar por nombre o número', 'Search by name or number'))}" oninput="AUD.buscarOp(this.value)">` : ''}
      ${ops.length ? `<div class="au-ops" id="au-ops">${ops.map(o => { const e = EST_OP[o.estado] || EST_OP['sin dato'];
        return `<button type="button" class="au-op ${w.operadorNum === o.numeroEmpleado ? 'on' : ''}" data-busca="${esc(normNomTxt(o.nombre + ' ' + o.numeroEmpleado))}" onclick="AUD.op('${esc(o.numeroEmpleado)}')"><span class="au-av">${esc(iniciales(o.nombre))}</span><span style="flex:1;min-width:0"><b>${esc(o.nombre)}</b><small>${esc(o.numeroEmpleado)}${o.vence ? ' · ' + esc(L('vence', 'expires')) + ' ' + fmtF(o.vence) : ''}</small></span><span class="au-badge ${e[0]}">${esc(L(e[1], e[2]))}</span></button>`; }).join('')}</div>`
        : `<div class="au-alert warn"><i class="fas fa-triangle-exclamation"></i><span>${esc(L('No hay operadores autorizados para este equipo. Pide al encargado de auditorías que los registre.', 'No authorized operators for this equipment. Ask the audit lead to register them.'))}</span></div>`}
      <div id="au-opalerta">${alertaOp(op)}</div></div>
      <div class="au-card" style="margin-top:12px"><h3>TL / GL</h3><p class="au-sub">${esc(L('Quien firma confirmando el desempeño del operador.', 'Who signs confirming the operator performance.'))}</p>
      <div class="au-row"><div><select class="inp" id="au-tlgl" onchange="AUD.set('tlgl',this.value);$('au-tlglo').style.display=this.value==='__otro'?'':'none'"><option value="">${esc(L('Elige TL / GL', 'Choose TL / GL'))}</option>
        ${respTipo().map(r => `<option value="${esc(tlglTexto(r))}" ${w.tlgl === tlglTexto(r) ? 'selected' : ''}>${esc(tlglTexto(r))}</option>`).join('')}<option value="__otro" ${w.tlgl === '__otro' ? 'selected' : ''}>${esc(L('Otro (escribir)', 'Other (type)'))}</option></select></div>
        <div id="au-tlglo" style="${w.tlgl === '__otro' ? '' : 'display:none'}"><input class="inp" placeholder="${esc(L('Área – puesto – nombre', 'Area – position – name'))}" value="${esc(w.tlglOtro || '')}" oninput="AUD.set('tlglOtro',this.value)"></div></div></div>
      <div class="au-card" style="margin-top:12px"><h3>${esc(L('Observaciones', 'Observations'))}</h3><textarea class="inp" style="min-height:90px" placeholder="${esc(L('Observaciones generales de la auditoría (opcional)', 'General audit observations (optional)'))}" oninput="AUD.set('comentarios',this.value)">${esc(w.comentarios || '')}</textarea></div>${nav(2, 4)}`;
  }
  function alertaOp(op) {
    if (!op) return '';
    if (op.estado === 'vencida') return `<div class="au-alert bad"><i class="fas fa-circle-exclamation"></i><div><b>${esc(L('Licencia o DC-3 vencida', 'License or DC-3 expired'))}</b> ${esc(L('desde el', 'since'))} ${fmtF(op.vence)}. ${esc(L('El operador no debería operar el equipo. Si la auditoría continúa, quedará registrado.', 'The operator should not run the equipment. If the audit continues, it will be recorded.'))}
      <label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-weight:600"><input type="checkbox" ${W().confirmaVencida ? 'checked' : ''} onchange="AUD.set('confirmaVencida',this.checked)">${esc(L('Entendido, registrar la auditoría con la vigencia vencida', 'Understood, record the audit with the expired license'))}</label></div></div>`;
    if (op.estado === 'por vencer') return `<div class="au-alert warn"><i class="fas fa-clock"></i><span>${esc(L('La licencia o DC-3 vence el', 'License or DC-3 expires on'))} <b>${fmtF(op.vence)}</b>. ${esc(L('Avisa al operador y a su TL / GL.', 'Let the operator and TL / GL know.'))}</span></div>`;
    if (op.estado === 'sin dato') return `<div class="au-alert info"><i class="fas fa-circle-info"></i><span>${esc(L('Safety no ha capturado la vigencia de la licencia ni del DC-3 de este operador.', 'Safety has not recorded this operator’s license or DC-3 dates.'))}</span></div>`;
    return '';
  }
  AUD.op = num => { const w = W(); w.operadorNum = num; w.confirmaVencida = false; const op = opSel(); if (op && !w.nombreTM) w.nombreTM = op.nombre; if (op && w.nombreTM && opsTipo().some(o => o.nombre === w.nombreTM)) w.nombreTM = op.nombre;
    document.querySelectorAll('#au-ops .au-op').forEach(b => b.classList.toggle('on', b.getAttribute('onclick').includes(`'${num}'`))); $('au-opalerta').innerHTML = alertaOp(op); borrador(); };
  AUD.buscarOp = q => { q = normNomTxt(q); document.querySelectorAll('#au-ops .au-op').forEach(b => { b.style.display = !q || b.dataset.busca.includes(q) ? '' : 'none'; }); };
  function paso4() {
    const w = W(), k = calc(w), t = tipoDe(w.tipo), fallas = t.preguntas.map((q, i) => ({ q, i, r: w.resp[q.id] || {} })).filter(x => x.r.r === 'no');
    $('au-paso').innerHTML = `<div class="au-card"><div class="au-res"><div class="au-ring" style="--p:${k.pct};--c:${k.crit ? '#C93636' : pctColor(k.pct)}"><div><span><b>${k.pct}%</b><small>${k.si} / ${k.si + k.no} ${esc(L('puntos', 'items'))}</small></span></div></div>
      <div><div class="au-verd ${k.ok ? 'ok' : 'bad'}"><i class="fas ${k.ok ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>${k.ok ? esc(L('CUMPLE', 'PASS')) : esc(L('NO CUMPLE', 'FAIL'))}</div>
      <p class="au-sub" style="margin-top:8px">${esc(L('Mínimo para cumplir', 'Minimum to pass'))}: <b>${k.umbral} %</b>${k.crit ? ` · <b style="color:#C93636">${k.crit} ${esc(L('punto(s) crítico(s) en NO: no cumple aunque el porcentaje sea alto', 'critical item(s) answered NO: fails regardless of the percentage'))}</b>` : ''}</p>
      <div class="au-mini"><div><b style="color:#15803D">${k.si}</b><span>${esc(L('Sí', 'Yes'))}</span></div><div><b style="color:#C93636">${k.no}</b><span>No</span></div><div><b style="color:#64748B">${k.na}</b><span>N/A</span></div></div></div></div>
      ${fallas.length ? `<div style="margin-top:14px"><span class="au-lbl">${esc(L('Puntos en NO', 'Items answered NO'))}</span>${fallas.map(x => `<div style="padding:6px 0;border-bottom:1px solid #EEF2F7;font-size:.86rem"><b>${x.i + 1}.</b> ${esc(x.q.t)}${x.q.critica ? `<span class="au-crit">${esc(L('CRÍTICO', 'CRITICAL'))}</span>` : ''}${x.r.c ? `<div style="color:var(--muted)">${esc(x.r.c)}</div>` : ''}</div>`).join('')}</div>` : ''}</div>
      <div class="au-card" style="margin-top:12px"><h3>${esc(L('Firmas', 'Signatures'))}</h3><p class="au-sub">${esc(L('El TM firma de enterado del resultado; el TL / GL confirma el desempeño del operador. Firma con el dedo o el mouse.', 'The TM signs acknowledging the result; the TL / GL confirms the operator performance. Sign with your finger or mouse.'))}</p>
      <div class="au-firmas">${padHTML('TM', L('Firma del TM (operador)', 'TM signature (operator)'), 'nombreTM')}${padHTML('TLGL', L('Firma del TL / GL', 'TL / GL signature'), 'nombreTLGL')}</div></div>${nav(3, 5, L('Revisar y enviar', 'Review and submit'))}`;
    if (!w.nombreTLGL && tlglValor()) { w.nombreTLGL = tlglValor().split(/\s+[–-]\s+/).pop(); $('au-n-nombreTLGL').value = w.nombreTLGL; }
    pad('TM'); pad('TLGL');
  }
  const padHTML = (k, t, campo) => `<div><span class="au-lbl">${esc(t)}</span><div class="au-pad ${W()['firma' + k] ? 'firmado' : ''}" id="au-box-${k}"><canvas id="au-pad-${k}" aria-label="${esc(t)}"></canvas><span>${esc(L('Firma', 'Signature'))}</span></div>
    <div style="display:flex;gap:8px;margin-top:8px"><input class="inp" id="au-n-${campo}" placeholder="${esc(L('Nombre de quien firma', 'Signer name'))}" value="${esc(W()[campo] || '')}" oninput="AUD.set('${campo}',this.value)"><button class="btn-g btn-sm" type="button" onclick="AUD.borrarFirma('${k}')">${esc(L('Borrar', 'Clear'))}</button></div></div>`;
  // Firma nítida (respeta la densidad de la pantalla) y que no se borra al ir y venir entre pasos
  function pad(k) {
    const c = $('au-pad-' + k), box = $('au-box-' + k); if (!c) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1), w = box.clientWidth, h = 170;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0B1730';
    const prev = W()['firma' + k]; if (prev) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, w, h); im.src = prev; }
    let dib = false, lx = 0, ly = 0, trazo = false;
    const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); dib = true; [lx, ly] = pos(e); ctx.beginPath(); ctx.arc(lx, ly, 1.1, 0, Math.PI * 2); ctx.fillStyle = '#0B1730'; ctx.fill(); trazo = true; };
    c.onpointermove = e => { if (!dib) return; e.preventDefault(); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke(); lx = x; ly = y; };
    c.onpointerup = c.onpointercancel = () => { if (!dib) return; dib = false; if (trazo) { W()['firma' + k] = c.toDataURL('image/png'); box.classList.add('firmado'); borrador(); } };
  }
  AUD.borrarFirma = k => { W()['firma' + k] = ''; borrador(); const c = $('au-pad-' + k); c.getContext('2d').clearRect(0, 0, c.width, c.height); $('au-box-' + k).classList.remove('firmado'); };
  function paso5() {
    const w = W(), k = calc(w), t = tipoDe(w.tipo), op = opSel();
    const dl = [[L('Equipo', 'Equipment'), `${t.icono || ''} ${t.nombre}`], [L('Fecha', 'Date'), fmtF(w.fecha)], [L('Turno', 'Shift'), w.turno], [L('Auditor', 'Auditor'), `${(SESSION.user && SESSION.user.nombre) || usuario()} · ${w.puesto}`],
      [L('Operador', 'Operator'), op ? `${op.numeroEmpleado} · ${op.nombre}` : '—'], [L('Licencia / DC-3', 'License / DC-3'), op ? `${L((EST_OP[op.estado] || [])[1] || '', (EST_OP[op.estado] || [])[2] || '')}${op.vence ? ' · ' + fmtF(op.vence) : ''}` : '—'], ['TL / GL', tlglValor()],
      [L('Resultado', 'Result'), `${k.pct} % · ${k.ok ? L('CUMPLE', 'PASS') : L('NO CUMPLE', 'FAIL')}`], [L('Firmas', 'Signatures'), `${w.nombreTM} · ${w.nombreTLGL}`]];
    $('au-paso').innerHTML = `<div class="au-card"><h3>${esc(L('Revisa antes de enviar', 'Review before submitting'))}</h3><p class="au-sub">${esc(L('Al enviar se asigna un folio y ya no se puede modificar.', 'A folio is assigned on submit and it can no longer be changed.'))}</p>
      <dl class="au-dl">${dl.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
      ${w.comentarios ? `<p style="margin:14px 0 0;font-size:.88rem"><b>${esc(L('Observaciones', 'Observations'))}:</b> ${esc(w.comentarios)}</p>` : ''}
      <div class="au-nav"><button class="btn-g" type="button" onclick="AUD.paso(4)"><i class="fas fa-arrow-left" style="margin-right:6px"></i>${esc(L('Atrás', 'Back'))}</button>
      <button class="btn-p" type="button" id="au-enviar" onclick="AUD.enviar()" style="background:var(--safety);border-color:var(--safety)"><i class="fas fa-paper-plane" style="margin-right:8px"></i>${esc(L('Enviar auditoría', 'Submit audit'))}</button></div></div>`;
  }
  function payload() {
    const w = W(), t = tipoDe(w.tipo);
    return { clienteId: w.clienteId, tipo: w.tipo, fecha: w.fecha, turno: w.turno, puestoAuditor: w.puesto, operadorNum: w.operadorNum, confirmaVencida: !!w.confirmaVencida, tlgl: tlglValor(), comentarios: w.comentarios || '',
      respuestas: t.preguntas.map(q => { const r = w.resp[q.id] || {}; return { id: q.id, t: q.t, critica: !!q.critica, r: r.r, c: r.c || '', foto: r.foto || '' }; }),
      firmaTM: w.firmaTM, nombreTM: w.nombreTM, firmaTLGL: w.firmaTLGL, nombreTLGL: w.nombreTLGL, _tipoNombre: t.nombre };
  }
  async function enviarUna(p) {
    const q = Object.assign({}, p); delete q._tipoNombre;
    let r; try { r = await api({ action: 'audGuardar', token: tok(), auditoria: q }); } catch (e) { r = null; }
    return r;
  }
  AUD.enviar = async function () {
    const b = $('au-enviar'); b.disabled = true; b.innerHTML = `<i class="fas fa-spinner fa-spin" style="margin-right:8px"></i>${esc(L('Enviando…', 'Sending…'))}`;
    const p = payload(), r = await enviarUna(p);
    if (r && r.success) { W().exito = { folio: r.folio, resultado: r.resultado, porcentaje: r.porcentaje, criticasNo: r.criticasNo }; borrador(); await recargarLista(); pintarWizard(); toast(L('Auditoría enviada.', 'Audit submitted.')); return; }
    if (r && !r.success) { toast(r.error || L('No se pudo enviar.', 'Could not submit.'), 'err'); b.disabled = false; b.innerHTML = `<i class="fas fa-paper-plane" style="margin-right:8px"></i>${esc(L('Enviar auditoría', 'Submit audit'))}`; return; }
    // Sin conexión: se guarda en el equipo y se envía después
    const pend = leerLS('aud-pend', []); pend.push(p);
    if (!guardarLS('aud-pend', pend)) { toast(L('No hay conexión y el equipo no tiene espacio para guardarla. Quita fotos e intenta de nuevo.', 'No connection and no space on the device to keep it. Remove photos and try again.'), 'err'); b.disabled = false; return; }
    W().exito = { pendiente: true }; borrador(); pintar();
  };
  async function enviarPendientes(silencio) {
    const pend = leerLS('aud-pend', []); if (!pend.length) return;
    const quedan = []; let ok = 0;
    for (const p of pend) { const r = await enviarUna(p); if (r && r.success) ok++; else quedan.push(p); }
    guardarLS('aud-pend', quedan);
    if (ok) { await recargarLista(); toast(L(`Se enviaron ${ok} auditoría(s) pendiente(s).`, `${ok} pending audit(s) sent.`)); pintar(); }
    else if (!silencio) toast(L('Todavía no hay conexión con el servidor.', 'Still no connection to the server.'), 'err');
  }
  AUD.enviarPendientes = () => enviarPendientes(false);
  window.addEventListener('online', () => { if (window.SESSION) enviarPendientes(true); });
  async function recargarLista() { try { const l = await api({ action: 'audListar', token: tok() }); if (l && l.success) AUD.lista = l.auditorias; } catch (e) {} }
  function exitoHTML(x) {
    if (x.pendiente) return `<div class="au-card" style="text-align:center;padding:34px 18px"><div style="font-size:2.6rem">📶</div><h3 style="margin-top:8px">${esc(L('Guardada en este equipo', 'Saved on this device'))}</h3><p class="au-sub">${esc(L('No hubo conexión con el servidor. Se enviará sola cuando vuelva la conexión, o con «Enviar ahora».', 'There was no connection to the server. It will be sent automatically when the connection returns, or with «Send now».'))}</p><button class="btn-p" type="button" onclick="AUD.otra()">${esc(L('Nueva auditoría', 'New audit'))}</button></div>`;
    return `<div class="au-card" style="text-align:center;padding:34px 18px"><div class="au-verd ${x.resultado === 'CUMPLE' ? 'ok' : 'bad'}" style="font-size:1.05rem"><i class="fas ${x.resultado === 'CUMPLE' ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>${esc(x.resultado === 'CUMPLE' ? L('CUMPLE', 'PASS') : L('NO CUMPLE', 'FAIL'))} · ${x.porcentaje} %</div>
      <h3 style="margin:14px 0 4px">${esc(L('Auditoría enviada', 'Audit submitted'))}</h3><p class="au-sub">${esc(L('Folio', 'Folio'))} <b style="color:var(--navy);font-size:1.05rem">${esc(x.folio)}</b></p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px"><button class="btn-p" type="button" onclick="AUD.otra()">${esc(L('Nueva auditoría', 'New audit'))}</button><button class="btn-g" type="button" onclick="AUD.verFolio('${esc(x.folio)}')">${esc(L('Ver auditoría', 'View audit'))}</button></div></div>`;
  }
  AUD.otra = () => { const w = W(), base = nuevoW(); base.turno = w.turno; base.puesto = w.puesto; base.fecha = w.fecha || hoy(); AUD.w = base; borrador(); pintar(); };
  AUD.verFolio = folio => { const a = (AUD.lista || []).find(x => x.folio === folio); if (a) AUD.detalle(a.id); };

  // ═══════════ Registros ═══════════
  function filtrados() {
    const f = AUD.f, q = normNomTxt(f.q);
    return (AUD.lista || []).filter(a => (!f.tipo || a.tipo === f.tipo) && (!f.res || a.resultado === f.res) && (!f.anio || String(a.fecha).startsWith(f.anio)) && (!f.aud || a.auditor === f.aud)
      && (!q || normNomTxt([a.folio, a.operadorNombre, a.operadorNum, a.auditorNombre, a.tlgl, a.tipoNombre].join(' ')).includes(q)));
  }
  const anios = () => [...new Set((AUD.lista || []).map(a => String(a.fecha).slice(0, 4)))].filter(Boolean).sort().reverse();
  const opt = (v, t, s) => `<option value="${esc(v)}" ${v === s ? 'selected' : ''}>${esc(t)}</option>`;
  function pintarRegistros() {
    const l = filtrados(), f = AUD.f, auds = [...new Map((AUD.lista || []).map(a => [a.auditor, a.auditorNombre])).entries()];
    $('au-cuerpo').innerHTML = `<div class="au-card"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
      <select class="inp" style="width:auto" onchange="AUD.f.tipo=this.value;AUD.rReg()">${opt('', L('Todos los equipos', 'All equipment'), f.tipo)}${AUD.b.tipos.map(t => opt(t.clave, t.nombre, f.tipo)).join('')}</select>
      <select class="inp" style="width:auto" onchange="AUD.f.res=this.value;AUD.rReg()">${opt('', L('Todo resultado', 'Any result'), f.res)}${opt('CUMPLE', L('Cumple', 'Pass'), f.res)}${opt('NO CUMPLE', L('No cumple', 'Fail'), f.res)}</select>
      <select class="inp" style="width:auto" onchange="AUD.f.anio=this.value;AUD.rReg()">${opt('', L('Todos los años', 'All years'), f.anio)}${anios().map(a => opt(a, a, f.anio)).join('')}</select>
      ${AUD.b.veTodo ? `<select class="inp" style="width:auto" onchange="AUD.f.aud=this.value;AUD.rReg()">${opt('', L('Todos los auditores', 'All auditors'), f.aud)}${auds.map(([u, n]) => opt(u, n, f.aud)).join('')}</select>` : ''}
      <input class="inp" id="au-q" style="max-width:260px" placeholder="${esc(L('Buscar folio, operador, TL/GL', 'Search folio, operator, TL/GL'))}" value="${esc(f.q)}" oninput="AUD.f.q=this.value;AUD.rReg(true)">
      <span style="flex:1"></span><span class="help" style="margin:0">${l.length} ${esc(L('auditorías', 'audits'))}</span>
      <button class="btn-g btn-sm" type="button" onclick="AUD.exportar()"><i class="fas fa-file-csv" style="margin-right:6px"></i>${esc(L('Exportar', 'Export'))}</button></div>
      ${l.length ? `<div style="overflow:auto;max-height:65vh"><table class="au-tbl"><thead><tr><th>${esc(L('Folio', 'Folio'))}</th><th>${esc(L('Equipo', 'Equipment'))}</th><th>${esc(L('Operador', 'Operator'))}</th><th>${esc(L('Auditor', 'Auditor'))}</th><th style="min-width:150px">${esc(L('Cumplimiento', 'Compliance'))}</th><th>${esc(L('Resultado', 'Result'))}</th></tr></thead><tbody>
        ${l.slice(0, 400).map(a => { const t = tipoDe(a.tipo) || {}; return `<tr class="go" onclick="AUD.detalle('${esc(a.id)}')"><td><b>${esc(a.folio)}</b><div class="help" style="margin:0">${fmtF(a.fecha)} · ${esc(a.turno)}</div></td><td>${esc(t.icono || '')} ${esc(a.tipoNombre)}</td>
          <td>${esc(a.operadorNombre)}<div class="help" style="margin:0">${esc(a.operadorNum)}${a.licenciaEstado === 'vencida' ? ` · <span class="au-badge au-bad">${esc(L('Lic. vencida', 'Exp. license'))}</span>` : ''}</div></td><td>${esc(a.auditorNombre)}<div class="help" style="margin:0">${esc(a.puestoAuditor)}</div></td>
          <td><div class="au-pbar"><i><b style="width:${a.porcentaje}%;background:${pctColor(a.porcentaje)}"></b></i><span style="font-weight:700">${a.porcentaje}%</span></div></td>
          <td><span class="au-badge ${a.resultado === 'CUMPLE' ? 'au-ok' : 'au-bad'}">${esc(a.resultado === 'CUMPLE' ? L('Cumple', 'Pass') : L('No cumple', 'Fail'))}</span>${a.criticasNo ? `<div class="help" style="margin:2px 0 0;color:#C93636">${a.criticasNo} ${esc(L('crítico(s)', 'critical'))}</div>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`
        : `<div class="au-empty"><div style="font-size:2rem">📋</div>${esc(L('Sin auditorías con estos filtros.', 'No audits with these filters.'))}</div>`}</div>`;
  }
  AUD.rReg = foco => { pintarRegistros(); if (foco) { const x = $('au-q'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); } };
  AUD.exportar = () => {
    const l = filtrados(), filas = [['Folio', 'Fecha', 'Turno', 'Equipo', 'Auditor', 'Puesto auditor', 'No. operador', 'Operador', 'Departamento', 'Licencia/DC-3', 'Vence', 'TL/GL', 'Si', 'No', 'N/A', '% cumplimiento', 'Criticos en NO', 'Minimo', 'Resultado', 'Firma TM', 'Firma TL/GL', 'Observaciones', 'Puntos en NO']];
    l.forEach(a => filas.push([a.folio, a.fecha, a.turno, a.tipoNombre, a.auditorNombre, a.puestoAuditor, a.operadorNum, a.operadorNombre, a.operadorDepto, a.licenciaEstado, a.licenciaVence, a.tlgl, a.si, a.no, a.na, a.porcentaje, a.criticasNo, a.umbral, a.resultado, a.nombreTM, a.nombreTLGL, a.comentarios,
      (a.respuestas || []).filter(r => r.r === 'no').map(r => r.t + (r.c ? ' (' + r.c + ')' : '')).join(' | ')]));
    descargarCSV('Auditorias_' + hoy() + '.csv', filas);
  };
  const archivo = async id => { if (!id) return ''; const r = await api({ action: 'archivoObtener', token: tok(), id }); return r && r.success ? r.dataUrl : ''; };
  AUD.detalle = function (id) {
    const a = (AUD.lista || []).find(x => x.id === id); if (!a) return; const t = tipoDe(a.tipo) || {};
    const dl = [[L('Fecha', 'Date'), `${fmtF(a.fecha)} · ${L('Turno', 'Shift')} ${a.turno}`], [L('Auditor', 'Auditor'), `${a.auditorNombre} · ${a.puestoAuditor}`], [L('Operador', 'Operator'), `${a.operadorNum} · ${a.operadorNombre}`],
      [L('Licencia / DC-3 al auditar', 'License / DC-3 when audited'), `${a.licenciaEstado}${a.licenciaVence ? ' · ' + fmtF(a.licenciaVence) : ''}`], ['TL / GL', a.tlgl], [L('Mínimo para cumplir', 'Minimum to pass'), a.umbral + ' %']];
    modal(1, `${a.folio} · ${t.icono || ''} ${a.tipoNombre}`, `<div class="au-res" style="margin-bottom:14px"><div class="au-ring" style="--p:${a.porcentaje};--c:${a.criticasNo ? '#C93636' : pctColor(a.porcentaje)};width:120px;height:120px"><div style="width:94px;height:94px"><span><b style="font-size:1.5rem">${a.porcentaje}%</b><small>${a.si}/${a.si + a.no}</small></span></div></div>
        <div><div class="au-verd ${a.resultado === 'CUMPLE' ? 'ok' : 'bad'}">${esc(a.resultado)}</div><div class="au-mini"><div><b style="color:#15803D">${a.si}</b><span>${esc(L('Sí', 'Yes'))}</span></div><div><b style="color:#C93636">${a.no}</b><span>No</span></div><div><b>${a.na}</b><span>N/A</span></div>${a.criticasNo ? `<div><b style="color:#C93636">${a.criticasNo}</b><span>${esc(L('Críticos en NO', 'Critical NO'))}</span></div>` : ''}</div></div></div>
      <dl class="au-dl">${dl.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
      ${a.comentarios ? `<p style="font-size:.88rem"><b>${esc(L('Observaciones', 'Observations'))}:</b> ${esc(a.comentarios)}</p>` : ''}
      <div style="margin-top:12px;max-height:38vh;overflow:auto;border:1px solid var(--border);border-radius:12px"><table class="au-tbl"><thead><tr><th>#</th><th>${esc(L('Punto', 'Item'))}</th><th>${esc(L('Respuesta', 'Answer'))}</th></tr></thead><tbody>
        ${(a.respuestas || []).map((r, i) => `<tr style="${r.r === 'no' ? 'background:#FFF7F7' : ''}"><td>${i + 1}</td><td>${esc(r.t)}${r.critica ? `<span class="au-crit">${esc(L('CRÍTICO', 'CRITICAL'))}</span>` : ''}${r.c ? `<div class="help" style="margin:2px 0 0;color:#7F1D1D">${esc(r.c)}</div>` : ''}${r.foto ? `<div data-foto="${esc(r.foto)}" style="margin-top:4px"></div>` : ''}</td>
          <td><span class="au-badge ${r.r === 'si' ? 'au-ok' : r.r === 'no' ? 'au-bad' : 'au-mute'}">${r.r === 'si' ? esc(L('SÍ', 'YES')) : r.r === 'no' ? 'NO' : 'N/A'}</span></td></tr>`).join('')}</tbody></table></div>
      <div class="au-firmas" style="margin-top:14px"><div><span class="au-lbl">${esc(L('Firma TM', 'TM signature'))}</span><div class="au-pad firmado" style="height:120px;display:grid;place-items:center" id="au-df-tm"></div><div class="help">${esc(a.nombreTM)}</div></div>
        <div><span class="au-lbl">${esc(L('Firma TL / GL', 'TL / GL signature'))}</span><div class="au-pad firmado" style="height:120px;display:grid;place-items:center" id="au-df-tlgl"></div><div class="help">${esc(a.nombreTLGL)}</div></div></div>`,
      `<button class="btn-g" onclick="closeModal('m-gen')">${esc(L('Cerrar', 'Close'))}</button><button class="btn-p" onclick="AUD.imprimir('${esc(a.id)}')"><i class="fas fa-print" style="margin-right:6px"></i>${esc(L('Imprimir', 'Print'))}</button>`);
    archivo(a.firmaTM).then(u => { const x = $('au-df-tm'); if (x && u) x.innerHTML = `<img src="${u}" alt="${esc(L('Firma TM', 'TM signature'))}" style="max-height:110px;max-width:100%">`; });
    archivo(a.firmaTLGL).then(u => { const x = $('au-df-tlgl'); if (x && u) x.innerHTML = `<img src="${u}" alt="${esc(L('Firma TL / GL', 'TL / GL signature'))}" style="max-height:110px;max-width:100%">`; });
    document.querySelectorAll('[data-foto]').forEach(d => archivo(d.dataset.foto).then(u => { if (u) d.innerHTML = `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${esc(L('Foto', 'Photo'))}" style="width:90px;height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--border)"></a>`; }));
  };
  AUD.imprimir = async function (id) {
    const a = (AUD.lista || []).find(x => x.id === id); if (!a) return;
    const w = window.open('', '_blank'); if (!w) { toast(L('Permite las ventanas emergentes para imprimir.', 'Allow pop-ups to print.'), 'err'); return; }
    w.document.write('<p style="font-family:Arial">Preparando…</p>');
    const [fTM, fGL] = await Promise.all([archivo(a.firmaTM), archivo(a.firmaTLGL)]);
    const ok = a.resultado === 'CUMPLE';
    w.document.open(); w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(a.folio)}</title><style>@page{size:letter;margin:12mm}body{font-family:Arial,sans-serif;color:#111;font-size:11px;margin:0}
      .h{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0B1730;padding-bottom:8px;margin-bottom:10px}.h img{height:34px}.h h1{font-size:17px;margin:0}.h small{color:#555}
      .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 14px;margin-bottom:10px}.g div{border-bottom:1px solid #ddd;padding:3px 0}.g b{display:block;font-size:9px;color:#555;text-transform:uppercase}
      .r{display:inline-block;padding:4px 12px;border-radius:6px;font-weight:700;background:${ok ? '#DCFCE7' : '#FEE2E2'};color:${ok ? '#166534' : '#991B1B'}}
      table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{background:#0B1730;color:#fff;font-size:10px}td.c{text-align:center;font-weight:700;width:38px}tr.no td{background:#FFF1F1}
      .f{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:16px}.f div{text-align:center}.f img{height:70px}.f p{border-top:1px solid #111;margin:2px 30px 0;padding-top:3px}</style></head><body>
      <div class="h"><img src="reporte-ktmex.png" alt="KTMEX"><div style="text-align:center"><h1>Auditoría de ${esc(a.tipoNombre)}</h1><small>KTMEX Safety · ${esc(a.folio)}</small></div><div class="r">${esc(a.resultado)} · ${a.porcentaje}%</div></div>
      <div class="g"><div><b>Fecha</b>${fmtF(a.fecha)}</div><div><b>Turno</b>${esc(a.turno)}</div><div><b>Auditor</b>${esc(a.auditorNombre)} (${esc(a.puestoAuditor)})</div>
        <div><b>Operador</b>${esc(a.operadorNum)} · ${esc(a.operadorNombre)}</div><div><b>Licencia / DC-3</b>${esc(a.licenciaEstado)}${a.licenciaVence ? ' · ' + fmtF(a.licenciaVence) : ''}</div><div><b>TL / GL</b>${esc(a.tlgl)}</div>
        <div><b>Sí / No / N/A</b>${a.si} / ${a.no} / ${a.na}</div><div><b>Mínimo para cumplir</b>${a.umbral}%</div><div><b>Críticos en NO</b>${a.criticasNo}</div></div>
      <table><thead><tr><th style="width:24px">#</th><th>Punto</th><th>Resp.</th></tr></thead><tbody>${(a.respuestas || []).map((r, i) => `<tr class="${r.r === 'no' ? 'no' : ''}"><td>${i + 1}</td><td>${esc(r.t)}${r.critica ? ' <b>[CRÍTICO]</b>' : ''}${r.c ? `<br><i>${esc(r.c)}</i>` : ''}</td><td class="c">${r.r === 'si' ? 'SÍ' : r.r === 'no' ? 'NO' : 'N/A'}</td></tr>`).join('')}</tbody></table>
      ${a.comentarios ? `<p><b>Observaciones:</b> ${esc(a.comentarios)}</p>` : ''}
      <div class="f"><div>${fTM ? `<img src="${fTM}" alt="Firma TM">` : ''}<p>TM (operador): ${esc(a.nombreTM)}</p></div><div>${fGL ? `<img src="${fGL}" alt="Firma TL/GL">` : ''}<p>TL / GL: ${esc(a.nombreTLGL)}</p></div></div>
      <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`); w.document.close();
  };

  // ═══════════ Dashboard ═══════════
  let _DIM = null;
  const DIM_ = () => _DIM || (_DIM = { tipo: [L('Equipo', 'Equipment'), a => a.tipoNombre], mes: [L('Mes', 'Month'), a => String(a.fecha).slice(0, 7)], anio: [L('Año', 'Year'), a => String(a.fecha).slice(0, 4)], turno: [L('Turno', 'Shift'), a => a.turno],
    resultado: [L('Resultado', 'Result'), a => a.resultado], auditor: [L('Auditor', 'Auditor'), a => a.auditorNombre], puesto: [L('Puesto del auditor', 'Auditor position'), a => a.puestoAuditor],
    operador: [L('Operador', 'Operator'), a => a.operadorNombre], depto: [L('Departamento del operador', 'Operator department'), a => a.operadorDepto || '—'], tlgl: ['TL / GL', a => a.tlgl || '—'], licencia: [L('Licencia / DC-3', 'License / DC-3'), a => a.licenciaEstado || '—'] });
  const dashLista = () => (AUD.lista || []).filter(a => (!AUD.d.anio || String(a.fecha).startsWith(AUD.d.anio)) && (!AUD.d.tipo || a.tipo === AUD.d.tipo));
  function pintarDash() {
    const l = dashLista(), n = l.length, prom = n ? Math.round(l.reduce((x, a) => x + a.porcentaje, 0) / n * 10) / 10 : 0, ok = l.filter(a => a.resultado === 'CUMPLE').length;
    const crit = l.reduce((x, a) => x + a.criticasNo, 0), opsN = new Set(l.map(a => a.operadorNum)).size, ops = AUD.b.operadores.filter(o => o.activo);
    const kp = (v, t, c) => `<div><b style="color:${c || 'inherit'}">${v}</b><span>${esc(t)}</span></div>`;
    $('au-cuerpo').innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <select class="inp" style="width:auto" onchange="AUD.d.anio=this.value;pintarAU()">${opt('', L('Todos los años', 'All years'), AUD.d.anio)}${anios().map(a => opt(a, a, AUD.d.anio)).join('')}</select>
        <select class="inp" style="width:auto" onchange="AUD.d.tipo=this.value;pintarAU()">${opt('', L('Todos los equipos', 'All equipment'), AUD.d.tipo)}${AUD.b.tipos.map(t => opt(t.clave, t.nombre, AUD.d.tipo)).join('')}</select></div>
      <div class="au-kpis">${kp(n, L('Auditorías', 'Audits'))}${kp(n ? prom + ' %' : '—', L('Cumplimiento promedio', 'Average compliance'), n ? pctColor(prom) : '')}${kp(n ? Math.round(ok / n * 100) + ' %' : '—', L('Auditorías que cumplen', 'Audits that pass'))}
        ${kp(crit, L('Puntos críticos en NO', 'Critical items answered NO'), crit ? '#C93636' : '')}${kp(opsN, L('Operadores auditados', 'Operators audited'))}
        ${kp(ops.filter(o => o.estado === 'vencida').length, L('Licencias / DC-3 vencidas', 'Expired licenses / DC-3'), ops.some(o => o.estado === 'vencida') ? '#C93636' : '')}${kp(ops.filter(o => o.estado === 'por vencer').length, L('Por vencer (30 días)', 'Expiring (30 days)'), '#B7791F')}</div>
      ${n ? `<div class="au-grid2">${[['eq', L('Cumplimiento promedio por equipo', 'Average compliance by equipment')], ['mes', L('Tendencia mensual', 'Monthly trend')], ['pareto', L('Puntos que más fallan', 'Most failed items')], ['turno', L('Resultado por turno', 'Result by shift')]]
        .map(([k, t]) => `<div class="au-card" data-kg="au-${k}"><h3 style="font-size:.98rem;margin-bottom:8px">${esc(t)}</h3><div style="height:${k === 'pareto' ? 320 : 260}px"><canvas id="au-ch-${k}"></canvas></div></div>`).join('')}</div>
      <div class="au-card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:end"><div><h3>${esc(L('Tabla dinámica', 'Pivot table'))}</h3><p class="au-sub" style="margin:0">${esc(L('Elige filas y columnas; usa los filtros de arriba.', 'Choose rows and columns; it uses the filters above.'))}</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${['filas', 'cols'].map(k => `<div><span class="au-lbl">${esc(k === 'filas' ? L('Filas', 'Rows') : L('Columnas', 'Columns'))}</span><select class="inp" style="width:auto" onchange="AUD.piv.${k}=this.value;AUD.pPiv()">${k === 'cols' ? opt('', L('(ninguna)', '(none)'), AUD.piv.cols) : ''}${Object.keys(DIM_()).map(d => opt(d, DIM_()[d][0], AUD.piv[k])).join('')}</select></div>`).join('')}
        <div><span class="au-lbl">${esc(L('Mostrar', 'Show'))}</span><select class="inp" style="width:auto" onchange="AUD.piv.val=this.value;AUD.pPiv()">${opt('n', L('Cantidad de auditorías', 'Number of audits'), AUD.piv.val)}${opt('pct', L('% cumplimiento promedio', 'Average compliance %'), AUD.piv.val)}${opt('ok', L('% que cumplen', '% that pass'), AUD.piv.val)}</select></div>
        <button class="btn-g btn-sm" type="button" onclick="AUD.expPiv()"><i class="fas fa-file-csv" style="margin-right:6px"></i>${esc(L('Exportar', 'Export'))}</button></div></div><div id="au-piv" style="overflow:auto;margin-top:12px"></div></div>`
      : `<div class="au-card au-empty"><div style="font-size:2rem">📊</div>${esc(L('Todavía no hay auditorías con estos filtros.', 'No audits with these filters yet.'))}</div>`}`;
    if (!n || !window.KCS) return;
    const dib = (k, labels, series, tipo, det) => { const c = $('au-ch-' + k); if (!c) return; const r = KCS.construir(c, { labels, series, en: LANG === 'en', detalle: det }, KCS.estilo({}, { type: tipo, height: k === 'pareto' ? 320 : 260 })); AUD.charts.push(r.chart); };
    const porTipo = {}; l.forEach(a => { (porTipo[a.tipoNombre] = porTipo[a.tipoNombre] || []).push(a); });
    const kt = Object.keys(porTipo); dib('eq', kt, [{ k: 'p', name: L('% cumplimiento', '% compliance'), data: kt.map(k => Math.round(porTipo[k].reduce((x, a) => x + a.porcentaje, 0) / porTipo[k].length * 10) / 10), color: '#2463EB' }], 'bar',
      i => [L('Auditorías: ', 'Audits: ') + porTipo[kt[i]].length, L('Cumplen: ', 'Pass: ') + porTipo[kt[i]].filter(a => a.resultado === 'CUMPLE').length]);
    const meses = [...new Set(l.map(a => String(a.fecha).slice(0, 7)))].sort();
    dib('mes', meses, [{ k: 'ok', name: L('Cumple', 'Pass'), data: meses.map(m => l.filter(a => a.fecha.startsWith(m) && a.resultado === 'CUMPLE').length), color: '#16A34A' }, { k: 'no', name: L('No cumple', 'Fail'), data: meses.map(m => l.filter(a => a.fecha.startsWith(m) && a.resultado !== 'CUMPLE').length), color: '#DC2626' }], 'stacked',
      i => { const m = l.filter(a => a.fecha.startsWith(meses[i])); return [L('Cumplimiento promedio: ', 'Average compliance: ') + Math.round(m.reduce((x, a) => x + a.porcentaje, 0) / m.length) + ' %']; });
    const fal = {}; l.forEach(a => (a.respuestas || []).forEach(r => { if (r.r === 'no') { const k = a.tipoNombre + ' · ' + r.t; fal[k] = fal[k] || { n: 0, crit: r.critica, tipo: a.tipoNombre, t: r.t }; fal[k].n++; } }));
    const kf = Object.keys(fal).sort((a, b) => fal[b].n - fal[a].n).slice(0, 10);
    const dos = t => { t = String(t).replace(/^¿/, '').replace(/\?$/, ''); if (t.length <= 34) return t; const p = t.lastIndexOf(' ', 34); const a = t.slice(0, p > 12 ? p : 34), b = t.slice(a.length).trim(); return [a, b.length > 34 ? b.slice(0, 33) + '…' : b]; };
    if (kf.length) dib('pareto', kf.map(k => dos(fal[k].t)), [{ k: 'n', name: L('Veces en NO', 'Times NO'), data: kf.map(k => fal[k].n), color: '#C93636' }], 'hbar', i => [fal[kf[i]].tipo, fal[kf[i]].t].concat(fal[kf[i]].crit ? [L('Punto crítico', 'Critical item')] : []));
    else $('au-ch-pareto').parentNode.innerHTML = `<div class="au-empty">${esc(L('Ningún punto en NO. 🎉', 'No items answered NO. 🎉'))}</div>`;
    const tur = ['Azul', 'Verde']; dib('turno', tur, [{ k: 'ok', name: L('Cumple', 'Pass'), data: tur.map(t => l.filter(a => a.turno === t && a.resultado === 'CUMPLE').length), color: '#16A34A' }, { k: 'no', name: L('No cumple', 'Fail'), data: tur.map(t => l.filter(a => a.turno === t && a.resultado !== 'CUMPLE').length), color: '#DC2626' }], 'stacked');
    AUD.pPiv();
  }
  window.pintarAU = pintarDash;
  function calcPiv() {
    const l = dashLista(), F = AUD.piv.filas, C = AUD.piv.cols, M = {}, tf = {}, tc = {}, add = (o, k, a) => { o[k] = o[k] || []; o[k].push(a); };
    l.forEach(a => { const f = DIM_()[F][1](a), c = C ? DIM_()[C][1](a) : 'Total'; M[f] = M[f] || {}; add(M[f], c, a); add(tf, f, a); add(tc, c, a); });
    const ord = (d, ks, o) => (d === 'mes' || d === 'anio') ? ks.sort() : ks.sort((x, y) => o[y].length - o[x].length || x.localeCompare(y));
    return { l, filas: ord(F, Object.keys(tf), tf), cols: C ? ord(C, Object.keys(tc), tc) : ['Total'], M, tf, tc };
  }
  const valPiv = arr => { if (!arr || !arr.length) return null; const v = AUD.piv.val; return v === 'n' ? arr.length : v === 'pct' ? Math.round(arr.reduce((x, a) => x + a.porcentaje, 0) / arr.length * 10) / 10 : Math.round(arr.filter(a => a.resultado === 'CUMPLE').length / arr.length * 1000) / 10; };
  AUD.pPiv = function () {
    const box = $('au-piv'); if (!box) return; const P = calcPiv(), v = AUD.piv.val, conC = !!AUD.piv.cols, suf = v === 'n' ? '' : ' %';
    const max = Math.max(1, ...P.filas.map(f => Math.max(...P.cols.map(c => valPiv((P.M[f] || {})[c]) || 0))));
    const celda = (x, fuerte) => x == null ? '<td></td>' : `<td style="text-align:center;font-weight:${fuerte ? 800 : 600};background:${fuerte ? '#F1F5F9' : v === 'n' ? `rgba(36,99,235,${0.08 + 0.5 * x / max})` : `color-mix(in srgb, ${pctColor(x)} ${Math.round(10 + x / 4)}%, white)`};color:${!fuerte && v === 'n' && x / max > .65 ? '#fff' : 'inherit'}">${x}${suf}</td>`;
    box.innerHTML = `<table class="au-tbl"><thead><tr><th>${esc(DIM_()[AUD.piv.filas][0])}${conC ? ' \\ ' + esc(DIM_()[AUD.piv.cols][0]) : ''}</th>${conC ? P.cols.map(c => `<th style="text-align:center">${esc(c)}</th>`).join('') : ''}<th style="text-align:center">Total</th></tr></thead>
      <tbody>${P.filas.map(f => `<tr><td><b>${esc(f)}</b></td>${conC ? P.cols.map(c => celda(valPiv((P.M[f] || {})[c]))).join('') : ''}${celda(valPiv(P.tf[f]), true)}</tr>`).join('')}</tbody>
      <tfoot><tr><td><b>Total</b></td>${conC ? P.cols.map(c => celda(valPiv(P.tc[c]), true)).join('') : ''}${celda(valPiv(P.l), true)}</tr></tfoot></table>`;
  };
  AUD.expPiv = () => { const P = calcPiv(), conC = !!AUD.piv.cols; descargarCSV('Auditorias_tabla_dinamica_' + hoy() + '.csv', [[DIM_()[AUD.piv.filas][0]].concat(conC ? P.cols : [], ['Total'])].concat(P.filas.map(f => [f].concat(conC ? P.cols.map(c => valPiv((P.M[f] || {})[c]) ?? '') : [], [valPiv(P.tf[f])]))).concat([['Total'].concat(conC ? P.cols.map(c => valPiv(P.tc[c])) : [], [valPiv(P.l)])])); };

  // ═══════════ Preguntas por equipo (encargado) ═══════════
  let ED = null;
  function pintarEquipos() {
    const tipos = AUD.b.tipos; if (!ED || (ED.id && !tipos.some(t => t.id === ED.id))) ED = tipos[0] ? JSON.parse(JSON.stringify(tipos[0])) : nuevoTipo();
    $('au-cuerpo').innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-bottom:12px">
        <button class="btn-g btn-sm" type="button" onclick="AUD.plantilla()"><i class="fas fa-file-arrow-down" style="margin-right:6px"></i>${esc(L('Descargar plantilla de Excel', 'Download Excel template'))}</button>
        <label class="btn-g btn-sm" style="cursor:pointer"><i class="fas fa-file-import" style="margin-right:6px"></i>${esc(L('Importar desde Excel', 'Import from Excel'))}<input type="file" accept=".xlsx,.xls,.csv" style="display:none" onchange="AUD.importar(this)"></label>
        <button class="btn-p btn-sm" type="button" onclick="AUD.nuevoEq()"><i class="fas fa-plus" style="margin-right:6px"></i>${esc(L('Nuevo equipo', 'New equipment'))}</button></div>
      <div class="au-split"><div class="au-card au-list" style="padding:8px">${tipos.map(t => `<button type="button" class="${ED.id === t.id ? 'on' : ''}" onclick="AUD.editarEq('${esc(t.id)}')"><span class="au-ico" style="width:36px;height:36px;border-radius:10px;background:var(--blue-soft);display:grid;place-items:center;font-size:1.2rem">${esc(t.icono)}</span><span style="flex:1"><b style="display:block;font-size:.9rem">${esc(t.nombre)}</b><small class="help" style="margin:0">${t.preguntas.length} ${esc(L('preguntas', 'questions'))}${t.activo ? '' : ' · ' + esc(L('inactivo', 'inactive'))}</small></span></button>`).join('')}
        ${ED.id ? '' : `<button type="button" class="on"><span class="au-ico" style="width:36px;height:36px;border-radius:10px;background:var(--blue-soft);display:grid;place-items:center">${esc(ED.icono)}</span><b style="font-size:.9rem">${esc(ED.nombre || L('Equipo nuevo', 'New equipment'))}</b></button>`}</div>
      <div class="au-card" id="au-ed"></div></div>`;
    pintarEditor();
  }
  const ICONOS = ['🏗️', '🚛', '🏋️', '🚜', '🛻', '🦺', '⚙️', '🔧', '🪜', '🛠️', '🔥', '⚡', '🧯', '🚧'];
  function nuevoTipo() { return { id: '', nombre: '', icono: '🛠️', umbral: 80, activo: true, preguntas: [{ id: '', t: '', critica: false, na: true }] }; }
  function pintarEditor() {
    const e = ED;
    $('au-ed').innerHTML = `<div class="au-row" style="grid-template-columns:2fr 1fr 1fr;align-items:end"><div><span class="au-lbl">${esc(L('Equipo', 'Equipment'))}</span><input class="inp" value="${esc(e.nombre)}" oninput="AUD.ed('nombre',this.value)" placeholder="${esc(L('Ej. Plataforma elevadora', 'E.g. Aerial lift'))}"></div>
      <div><span class="au-lbl">${esc(L('Mínimo para cumplir', 'Minimum to pass'))}</span><div style="display:flex;align-items:center;gap:6px"><input class="inp" type="number" min="1" max="100" value="${e.umbral}" oninput="AUD.ed('umbral',Number(this.value))"><b>%</b></div></div>
      <div><label class="au-tog" style="font-size:.86rem;padding-bottom:10px"><input type="checkbox" ${e.activo ? 'checked' : ''} onchange="AUD.ed('activo',this.checked)"> ${esc(L('Activo (se puede auditar)', 'Active (can be audited)'))}</label></div></div>
      <div style="margin:12px 0"><span class="au-lbl">${esc(L('Ícono', 'Icon'))}</span><div style="display:flex;gap:6px;flex-wrap:wrap">${ICONOS.map(i => `<button type="button" class="au-ibtn" style="width:38px;height:38px;font-size:1.15rem;${e.icono === i ? 'border-color:var(--blue);background:var(--blue-soft)' : ''}" onclick="AUD.ed('icono','${i}');AUD.repEd()">${i}</button>`).join('')}</div></div>
      <div class="au-alert info" style="margin:6px 0 4px"><i class="fas fa-circle-info"></i><span>${esc(L('Una pregunta crítica respondida NO hace que la auditoría no cumpla, sin importar el porcentaje. Los cambios aplican a las auditorías nuevas; las ya enviadas conservan sus preguntas.', 'A critical question answered NO fails the audit regardless of the percentage. Changes apply to new audits; submitted audits keep their questions.'))}</span></div>
      <div id="au-qed">${e.preguntas.map((q, i) => `<div class="au-qed"><span class="au-n" style="width:30px;height:30px;border-radius:9px;background:var(--surface-2);border:1px solid var(--border);display:grid;place-items:center;font-weight:700;font-size:.8rem;color:var(--muted)">${i + 1}</span>
        <div><textarea class="inp" rows="2" oninput="AUD.edQ(${i},'t',this.value)" placeholder="${esc(L('Escribe la pregunta', 'Type the question'))}">${esc(q.t)}</textarea>
        <div style="display:flex;gap:14px;margin-top:6px"><label class="au-tog"><input type="checkbox" ${q.critica ? 'checked' : ''} onchange="AUD.edQ(${i},'critica',this.checked)"> ${esc(L('Crítica', 'Critical'))}</label><label class="au-tog"><input type="checkbox" ${q.na !== false ? 'checked' : ''} onchange="AUD.edQ(${i},'na',this.checked)"> ${esc(L('Permite N/A', 'Allows N/A'))}</label></div></div>
        <div style="display:flex;gap:4px"><button type="button" class="au-ibtn" title="${esc(L('Subir', 'Move up'))}" aria-label="${esc(L('Subir', 'Move up'))}" onclick="AUD.mover(${i},-1)">↑</button><button type="button" class="au-ibtn" title="${esc(L('Bajar', 'Move down'))}" aria-label="${esc(L('Bajar', 'Move down'))}" onclick="AUD.mover(${i},1)">↓</button><button type="button" class="au-ibtn" title="${esc(L('Eliminar', 'Delete'))}" aria-label="${esc(L('Eliminar', 'Delete'))}" onclick="AUD.quitarQ(${i})">✕</button></div></div>`).join('')}</div>
      <div class="au-nav au-guardar"><button class="btn-g" type="button" onclick="AUD.agregarQ()"><i class="fas fa-plus" style="margin-right:6px"></i>${esc(L('Agregar pregunta', 'Add question'))}</button>
        <span style="display:flex;gap:8px"><span class="help" style="align-self:center;margin:0">${e.preguntas.length} ${esc(L('preguntas', 'questions'))} · ${e.preguntas.filter(q => q.critica).length} ${esc(L('críticas', 'critical'))}</span><button class="btn-p" type="button" onclick="AUD.guardarEq()"><i class="fas fa-floppy-disk" style="margin-right:6px"></i>${esc(L('Guardar cambios', 'Save changes'))}</button></span></div>`;
  }
  AUD.repEd = pintarEditor;
  AUD.ed = (k, v) => { ED[k] = v; };
  AUD.edQ = (i, k, v) => { ED.preguntas[i][k] = v; };
  AUD.mover = (i, d) => { const j = i + d, p = ED.preguntas; if (j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; pintarEditor(); };
  AUD.quitarQ = i => { ED.preguntas.splice(i, 1); pintarEditor(); };
  AUD.agregarQ = () => { ED.preguntas.push({ id: '', t: '', critica: false, na: true }); pintarEditor(); const t = document.querySelectorAll('#au-qed textarea'); t[t.length - 1].focus(); };
  AUD.editarEq = id => { const t = AUD.b.tipos.find(x => x.id === id); ED = JSON.parse(JSON.stringify(t)); pintarEquipos(); };
  AUD.nuevoEq = () => { ED = nuevoTipo(); pintarEquipos(); };
  async function recargarBoot() { const b = await api({ action: 'audBoot', token: tok() }); if (b && b.success) AUD.b = b; }
  AUD.guardarEq = async () => {
    const preg = ED.preguntas.filter(q => String(q.t).trim());
    if (!String(ED.nombre).trim()) { toast(L('Escribe el nombre del equipo.', 'Enter the equipment name.'), 'err'); return; }
    if (!preg.length) { toast(L('Agrega al menos una pregunta.', 'Add at least one question.'), 'err'); return; }
    const r = await llamar({ action: 'audTipoGuardar', token: tok(), tipo: Object.assign({}, ED, { preguntas: preg }) }, L('Preguntas guardadas.', 'Questions saved.'));
    if (r && r.success) { await recargarBoot(); ED = JSON.parse(JSON.stringify(AUD.b.tipos.find(t => t.id === r.id) || ED)); pintarEquipos(); }
  };
  // Plantilla e importación de Excel: columnas Equipo · Pregunta · Crítica (Sí/No) · Permite N/A (Sí/No)
  AUD.plantilla = async () => {
    try { await cargarSheetJS(); } catch (e) { toast(L('No se pudo cargar el lector de Excel.', 'Could not load the Excel reader.'), 'err'); return; }
    const filas = [['Equipo', 'Pregunta', 'Crítica (Sí/No)', 'Permite N/A (Sí/No)']];
    AUD.b.tipos.forEach(t => t.preguntas.forEach(q => filas.push([t.nombre, q.t, q.critica ? 'Sí' : 'No', q.na !== false ? 'Sí' : 'No'])));
    const ws = XLSX.utils.aoa_to_sheet(filas); ws['!cols'] = [{ wch: 18 }, { wch: 90 }, { wch: 14 }, { wch: 18 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Preguntas'); XLSX.writeFile(wb, 'Plantilla_preguntas_auditorias.xlsx');
  };
  const siNo = v => /^(s[ií]|si|yes|y|x|1|true|verdadero)$/i.test(String(v).trim());
  AUD.importar = async inp => {
    const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
    let filas;
    try { await cargarSheetJS(); const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' }); filas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }).map(r => r.map(c => String(c).trim())); }
    catch (e) { toast(L('No se pudo leer el archivo de Excel.', 'Could not read the Excel file.'), 'err'); return; }
    const h = filas.findIndex(r => r.some(c => /equipo/i.test(c)) && r.some(c => /pregunta/i.test(c)));
    let ci = { e: 0, p: 1, c: 2, n: 3 };
    if (h >= 0) { const r = filas[h]; ci = { e: r.findIndex(c => /equipo/i.test(c)), p: r.findIndex(c => /pregunta/i.test(c)), c: r.findIndex(c => /cr[ií]tic/i.test(c)), n: r.findIndex(c => /n\/?a|aplica/i.test(c)) }; filas = filas.slice(h + 1); }
    const grupos = new Map();
    filas.forEach(r => { const e = r[ci.e], p = r[ci.p]; if (!e || !p || p.length < 3) return; if (!grupos.has(e)) grupos.set(e, []); grupos.get(e).push({ t: p, critica: ci.c >= 0 && siNo(r[ci.c]), na: ci.n < 0 || r[ci.n] === '' || siNo(r[ci.n]) }); });
    if (!grupos.size) { toast(L('El archivo no tiene filas con Equipo y Pregunta.', 'The file has no rows with Equipment and Question.'), 'err'); return; }
    const tipos = [...grupos.entries()].map(([nombre, preguntas]) => ({ nombre, preguntas }));
    const existe = n => AUD.b.tipos.some(t => t.nombre.trim().toLowerCase() === n.trim().toLowerCase());
    AUD._imp = tipos;
    modal(1, L('Importar preguntas desde Excel', 'Import questions from Excel'), `<p class="au-sub">${esc(L('Se reemplazan las preguntas de los equipos que vienen en el archivo; los equipos nuevos se crean. Los demás equipos no cambian. Las auditorías ya enviadas no se modifican.', 'Questions of the equipment in the file are replaced; new equipment is created. Other equipment does not change. Submitted audits are not modified.'))}</p>
      <table class="au-tbl"><thead><tr><th>${esc(L('Equipo', 'Equipment'))}</th><th>${esc(L('Preguntas', 'Questions'))}</th><th>${esc(L('Críticas', 'Critical'))}</th><th>${esc(L('Acción', 'Action'))}</th></tr></thead><tbody>
      ${tipos.map(t => `<tr><td><b>${esc(t.nombre)}</b></td><td>${t.preguntas.length}</td><td>${t.preguntas.filter(q => q.critica).length}</td><td><span class="au-badge ${existe(t.nombre) ? 'au-warn' : 'au-info'}">${esc(existe(t.nombre) ? L('Reemplaza', 'Replaces') : L('Nuevo equipo', 'New equipment'))}</span></td></tr>`).join('')}</tbody></table>`,
      `<button class="btn-g" onclick="closeModal('m-gen')">${esc(L('Cancelar', 'Cancel'))}</button><button class="btn-p" onclick="AUD.confirmarImp()">${esc(L('Importar', 'Import'))}</button>`);
  };
  AUD.confirmarImp = async () => {
    const r = await llamar({ action: 'audPreguntasImportar', token: tok(), tipos: AUD._imp }, L('Preguntas importadas.', 'Questions imported.'));
    if (r && r.success) { closeModal('m-gen'); await recargarBoot(); ED = null; pintarEquipos(); }
  };

  // ═══════════ Operadores autorizados y TL / GL (encargado) ═══════════
  function pintarOperadores() {
    const o = AUD.ops, q = normNomTxt(o.q), todos = AUD.b.operadores;
    const l = todos.filter(x => (!o.tipo || x.tipo === o.tipo) && (!o.est || (o.est === 'baja' ? !x.activo : x.activo && x.estado === o.est)) && (o.est === 'baja' || x.activo) && (!q || normNomTxt(x.nombre + ' ' + x.numeroEmpleado + ' ' + x.departamento).includes(q)))
      .sort((a, b) => ({ vencida: 0, 'por vencer': 1, 'sin dato': 2, vigente: 3 }[a.estado] - { vencida: 0, 'por vencer': 1, 'sin dato': 2, vigente: 3 }[b.estado]) || a.nombre.localeCompare(b.nombre));
    const cnt = e => todos.filter(x => x.activo && x.estado === e).length;
    const chip = (e, t, cls) => `<button type="button" class="au-badge ${cls}" style="border:0;cursor:pointer;padding:6px 12px;font-size:.78rem;${o.est === e ? 'outline:2px solid var(--navy)' : ''}" onclick="AUD.ops.est=AUD.ops.est==='${e}'?'':'${e}';AUD.rOps()">${esc(t)}: ${cnt(e)}</button>`;
    $('au-cuerpo').innerHTML = `<div class="au-card"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
        ${chip('vencida', L('Vencidas', 'Expired'), 'au-bad')}${chip('por vencer', L('Por vencer (30 días)', 'Expiring (30 days)'), 'au-warn')}${chip('sin dato', L('Sin vigencia', 'No dates'), 'au-mute')}${chip('vigente', L('Vigentes', 'Valid'), 'au-ok')}
        <span style="flex:1"></span><button class="btn-p btn-sm" type="button" onclick="AUD.editarOp('')"><i class="fas fa-user-plus" style="margin-right:6px"></i>${esc(L('Autorizar operador', 'Authorize operator'))}</button></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><select class="inp" style="width:auto" onchange="AUD.ops.tipo=this.value;AUD.rOps()">${opt('', L('Todos los equipos', 'All equipment'), o.tipo)}${AUD.b.tipos.map(t => opt(t.clave, t.nombre, o.tipo)).join('')}</select>
        <input class="inp" id="au-oq" style="max-width:280px" placeholder="${esc(L('Buscar nombre, número o departamento', 'Search name, number or department'))}" value="${esc(o.q)}" oninput="AUD.ops.q=this.value;AUD.rOps(true)">
        <label class="au-tog"><input type="checkbox" ${o.est === 'baja' ? 'checked' : ''} onchange="AUD.ops.est=this.checked?'baja':'';AUD.rOps()"> ${esc(L('Ver dados de baja', 'Show removed'))}</label></div>
      ${l.length ? `<div style="overflow:auto;max-height:55vh"><table class="au-tbl"><thead><tr><th>${esc(L('Operador', 'Operator'))}</th><th>${esc(L('Equipo', 'Equipment'))}</th><th>${esc(L('Licencia vence', 'License expires'))}</th><th>${esc(L('DC-3 vence', 'DC-3 expires'))}</th><th>${esc(L('Estado', 'Status'))}</th><th></th></tr></thead><tbody>
        ${l.map(x => { const e = EST_OP[x.estado] || EST_OP['sin dato'], t = tipoDe(x.tipo) || {}; return `<tr><td><b>${esc(x.nombre)}</b><div class="help" style="margin:0">${esc(x.numeroEmpleado)}${x.departamento ? ' · ' + esc(x.departamento) : ''}${x.notas ? ' · ' + esc(x.notas) : ''}</div></td><td>${esc(t.icono || '')} ${esc(t.nombre || x.tipo)}</td>
          <td>${fmtF(x.licenciaVence)}</td><td>${fmtF(x.dc3Vence)}</td><td>${x.activo ? `<span class="au-badge ${e[0]}">${esc(L(e[1], e[2]))}</span>` : `<span class="au-badge au-mute">${esc(L('Baja', 'Removed'))}</span>`}</td>
          <td><button class="btn-g btn-sm" type="button" onclick="AUD.editarOp('${esc(x.id)}')">${esc(L('Editar', 'Edit'))}</button></td></tr>`; }).join('')}</tbody></table></div>`
        : `<div class="au-empty">${esc(L('Sin operadores con estos filtros.', 'No operators with these filters.'))}</div>`}</div>
      <div class="au-card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h3>TL / GL</h3><p class="au-sub" style="margin:0">${esc(L('Personas que firman las auditorías de cada equipo («Todos» aparece en cualquier equipo).', 'People who sign audits for each equipment («All» shows for any equipment).'))}</p></div>
        <button class="btn-g btn-sm" type="button" onclick="AUD.editarResp('')"><i class="fas fa-plus" style="margin-right:6px"></i>${esc(L('Agregar TL / GL', 'Add TL / GL'))}</button></div>
      <div style="overflow:auto;max-height:40vh;margin-top:10px"><table class="au-tbl"><thead><tr><th>${esc(L('Nombre', 'Name'))}</th><th>${esc(L('Puesto', 'Position'))}</th><th>${esc(L('Área', 'Area'))}</th><th>${esc(L('Equipo', 'Equipment'))}</th><th></th></tr></thead><tbody>
        ${AUD.b.responsables.filter(r => !o.tipo || r.tipo === o.tipo || r.tipo === '*').map(r => `<tr style="${r.activo ? '' : 'opacity:.55'}"><td><b>${esc(r.nombre)}</b></td><td>${esc(r.puesto || '—')}</td><td>${esc(r.area || '—')}</td><td>${r.tipo === '*' ? esc(L('Todos', 'All')) : esc((tipoDe(r.tipo) || {}).nombre || r.tipo)}</td>
          <td><button class="btn-g btn-sm" type="button" onclick="AUD.editarResp('${esc(r.id)}')">${esc(L('Editar', 'Edit'))}</button></td></tr>`).join('')}</tbody></table></div></div>`;
  }
  AUD.rOps = foco => { pintarOperadores(); if (foco) { const x = $('au-oq'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); } };
  AUD.editarOp = id => {
    const x = id ? AUD.b.operadores.find(o => o.id === id) : { tipo: AUD.ops.tipo || (AUD.b.tipos[0] || {}).clave, numeroEmpleado: '', nombre: '', licenciaVence: '', dc3Vence: '', notas: '', activo: true };
    modal(1, id ? L('Editar operador autorizado', 'Edit authorized operator') : L('Autorizar operador', 'Authorize operator'), `<div class="au-row">
      <div><span class="au-lbl">${esc(L('Equipo', 'Equipment'))}</span><select class="inp" id="ao-tipo">${AUD.b.tipos.map(t => opt(t.clave, t.icono + ' ' + t.nombre, x.tipo)).join('')}</select></div>
      <div><span class="au-lbl">${esc(L('Número de empleado', 'Employee number'))}</span><input class="inp" id="ao-num" inputmode="numeric" value="${esc(x.numeroEmpleado)}" oninput="AUD.buscarPersona(this.value)" ${id ? 'readonly style="background:var(--surface-2)"' : ''}></div></div>
      <div id="ao-per" class="au-alert info" style="${x.nombre ? '' : 'display:none'}"><i class="fas fa-user"></i><span>${esc(x.nombre)}${x.departamento ? ' · ' + esc(x.departamento) : ''}</span></div>
      <div id="ao-nomw" style="display:none;margin-top:8px"><span class="au-lbl">${esc(L('Nombre (no está en la lista de personal)', 'Name (not in the personnel list)'))}</span><input class="inp" id="ao-nom"></div>
      <div class="au-row" style="margin-top:12px"><div><span class="au-lbl">${esc(L('Licencia vence', 'License expires'))}</span><input class="inp" type="date" id="ao-lic" value="${esc(x.licenciaVence)}"></div><div><span class="au-lbl">${esc(L('DC-3 vence', 'DC-3 expires'))}</span><input class="inp" type="date" id="ao-dc3" value="${esc(x.dc3Vence)}"></div></div>
      <div style="margin-top:12px"><span class="au-lbl">${esc(L('Notas', 'Notes'))}</span><input class="inp" id="ao-notas" value="${esc(x.notas || '')}"></div>
      ${id ? `<label class="au-tog" style="margin-top:12px;font-size:.86rem"><input type="checkbox" id="ao-act" ${x.activo ? 'checked' : ''}> ${esc(L('Autorizado (desmarca para dar de baja)', 'Authorized (uncheck to remove)'))}</label>` : ''}`,
      `<button class="btn-g" onclick="closeModal('m-gen')">${esc(L('Cancelar', 'Cancel'))}</button><button class="btn-p" onclick="AUD.guardarOp('${esc(id || '')}')">${esc(L('Guardar', 'Save'))}</button>`);
  };
  let tBus = null;
  AUD.buscarPersona = v => { clearTimeout(tBus); tBus = setTimeout(async () => { if (!String(v).trim()) return; const r = await api({ action: 'audPersona', token: tok(), numeroEmpleado: v }); const p = r && r.persona, box = $('ao-per'); if (!box) return;
    box.style.display = ''; if (p) { box.className = 'au-alert info'; box.innerHTML = `<i class="fas fa-user"></i><span><b>${esc(p.nombre)}</b>${p.departamento ? ' · ' + esc(p.departamento) : ''}</span>`; $('ao-nomw').style.display = 'none'; }
    else { box.className = 'au-alert warn'; box.innerHTML = `<i class="fas fa-triangle-exclamation"></i><span>${esc(L('El número no está en la lista de personal. Escribe el nombre.', 'The number is not in the personnel list. Type the name.'))}</span>`; $('ao-nomw').style.display = ''; } }, 350); };
  AUD.guardarOp = async id => {
    const r = await llamar({ action: 'audOperadorGuardar', token: tok(), operador: { id, tipo: val('ao-tipo'), numeroEmpleado: val('ao-num'), nombre: ($('ao-nom') || {}).value || '', licenciaVence: val('ao-lic'), dc3Vence: val('ao-dc3'), notas: val('ao-notas'), activo: $('ao-act') ? $('ao-act').checked : true } }, L('Operador guardado.', 'Operator saved.'));
    if (r && r.success) { closeModal('m-gen'); await recargarBoot(); pintar(); }
  };
  AUD.editarResp = id => {
    const r = id ? AUD.b.responsables.find(x => x.id === id) : { tipo: AUD.ops.tipo || '*', nombre: '', puesto: 'TL', area: '', activo: true };
    modal(1, id ? L('Editar TL / GL', 'Edit TL / GL') : L('Agregar TL / GL', 'Add TL / GL'), `<div class="au-row"><div><span class="au-lbl">${esc(L('Nombre', 'Name'))}</span><input class="inp" id="ar-nom" value="${esc(r.nombre)}"></div>
      <div><span class="au-lbl">${esc(L('Puesto', 'Position'))}</span><input class="inp" id="ar-pue" value="${esc(r.puesto || '')}" list="ar-pl"><datalist id="ar-pl"><option value="TL"><option value="GL"><option value="ST"><option value="DM"></datalist></div></div>
      <div class="au-row" style="margin-top:12px"><div><span class="au-lbl">${esc(L('Área', 'Area'))}</span><input class="inp" id="ar-area" value="${esc(r.area || '')}"></div>
      <div><span class="au-lbl">${esc(L('Equipo', 'Equipment'))}</span><select class="inp" id="ar-tipo">${opt('*', L('Todos los equipos', 'All equipment'), r.tipo)}${AUD.b.tipos.map(t => opt(t.clave, t.nombre, r.tipo)).join('')}</select></div></div>
      ${id ? `<label class="au-tog" style="margin-top:12px;font-size:.86rem"><input type="checkbox" id="ar-act" ${r.activo ? 'checked' : ''}> ${esc(L('Activo', 'Active'))}</label>` : ''}`,
      `<button class="btn-g" onclick="closeModal('m-gen')">${esc(L('Cancelar', 'Cancel'))}</button><button class="btn-p" onclick="AUD.guardarResp('${esc(id || '')}')">${esc(L('Guardar', 'Save'))}</button>`);
  };
  AUD.guardarResp = async id => {
    const r = await llamar({ action: 'audResponsableGuardar', token: tok(), responsable: { id, nombre: val('ar-nom'), puesto: val('ar-pue'), area: val('ar-area'), tipo: val('ar-tipo'), activo: $('ar-act') ? $('ar-act').checked : true } }, L('TL / GL guardado.', 'TL / GL saved.'));
    if (r && r.success) { closeModal('m-gen'); await recargarBoot(); pintar(); }
  };

  // ═══════════ Auditores (encargado) ═══════════
  async function pintarAuditores() {
    $('au-cuerpo').innerHTML = `<div class="au-card au-empty">${esc(L('Cargando…', 'Loading…'))}</div>`;
    const r = await api({ action: 'audUsuarios', token: tok() }); if (AUD.tab !== 'auditores') return;
    const us = (r && r.success) ? r.usuarios : [], cuenta = u => (AUD.lista || []).filter(a => a.auditor === u).length;
    $('au-cuerpo').innerHTML = `<div class="au-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><div><h3>${esc(L('Auditores', 'Auditors'))}</h3><p class="au-sub" style="margin:0">${esc(L('Usuarios que solo ven y capturan auditorías. Al crearlos se genera una contraseña temporal que deben cambiar al entrar.', 'Users who only see and capture audits. A temporary password is generated; they must change it on first sign-in.'))}</p></div>
      <button class="btn-p btn-sm" type="button" onclick="AUD.nuevoAud()"><i class="fas fa-user-plus" style="margin-right:6px"></i>${esc(L('Nuevo auditor', 'New auditor'))}</button></div>
      ${us.length ? `<table class="au-tbl"><thead><tr><th>${esc(L('Nombre', 'Name'))}</th><th>${esc(L('Usuario', 'Username'))}</th><th>${esc(L('Auditorías', 'Audits'))}</th><th>${esc(L('Estado', 'Status'))}</th><th></th></tr></thead><tbody>
        ${us.map(u => `<tr style="${u.activo ? '' : 'opacity:.6'}"><td><b>${esc(u.nombre)}</b>${u.departamento ? `<div class="help" style="margin:0">${esc(u.departamento)}</div>` : ''}</td><td>${esc(u.username)}</td><td>${cuenta(u.username)}</td>
          <td><span class="au-badge ${u.activo ? 'au-ok' : 'au-mute'}">${esc(u.activo ? L('Activo', 'Active') : L('Inactivo', 'Inactive'))}</span></td>
          <td style="white-space:nowrap">${u.editable ? `<button class="btn-g btn-sm" type="button" onclick="AUD.reiniciarAud('${esc(u.username)}')">${esc(L('Nueva contraseña', 'New password'))}</button> <button class="btn-g btn-sm" type="button" onclick="AUD.activarAud('${esc(u.username)}',${!u.activo})">${esc(u.activo ? L('Desactivar', 'Deactivate') : L('Activar', 'Activate'))}</button>`
            : `<span class="help" style="margin:0">${esc(L('Lo administra el administrador del sistema', 'Managed by the system administrator'))}</span>`}</td></tr>`).join('')}</tbody></table>`
        : `<div class="au-empty">${esc(L('Todavía no hay auditores.', 'No auditors yet.'))}</div>`}</div>`;
  }
  AUD.nuevoAud = () => modal(1, L('Nuevo auditor', 'New auditor'), `<div class="au-row"><div><span class="au-lbl">${esc(L('Nombre completo', 'Full name'))}</span><input class="inp" id="aa-nom"></div><div><span class="au-lbl">${esc(L('Usuario', 'Username'))}</span><input class="inp" id="aa-usr" placeholder="nombre.apellido" autocapitalize="off"></div></div>
    <div style="margin-top:12px"><span class="au-lbl">${esc(L('Departamento (opcional)', 'Department (optional)'))}</span><input class="inp" id="aa-dep"></div>`,
    `<button class="btn-g" onclick="closeModal('m-gen')">${esc(L('Cancelar', 'Cancel'))}</button><button class="btn-p" onclick="AUD.crearAud()">${esc(L('Crear auditor', 'Create auditor'))}</button>`);
  function mostrarClave(u, p) {
    modal(1, L('Contraseña temporal', 'Temporary password'), `<p class="au-sub">${esc(L('Entrégala al auditor. No se vuelve a mostrar; al entrar el sistema le pedirá cambiarla.', 'Give it to the auditor. It will not be shown again; the system asks to change it on sign-in.'))}</p>
      <dl class="au-dl"><div><dt>${esc(L('Usuario', 'Username'))}</dt><dd>${esc(u)}</dd></div><div><dt>${esc(L('Contraseña temporal', 'Temporary password'))}</dt><dd style="font-family:monospace;font-size:1.15rem">${esc(p)}</dd></div></dl>`,
      `<button class="btn-g" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(u)} / ${esc(p)}').then(()=>toast(L('Copiado.','Copied.')))">${esc(L('Copiar', 'Copy'))}</button><button class="btn-p" onclick="closeModal('m-gen');AUD.ir('auditores')">${esc(L('Listo', 'Done'))}</button>`);
  }
  AUD.crearAud = async () => { const r = await llamar({ action: 'audUsuarioCrear', token: tok(), nombre: val('aa-nom'), username: val('aa-usr'), departamento: val('aa-dep') }); if (r && r.success) mostrarClave(r.username, r.passwordTemporal); };
  AUD.reiniciarAud = async u => { if (!confirm(L(`¿Generar una nueva contraseña temporal para ${u}?`, `Generate a new temporary password for ${u}?`))) return; const r = await llamar({ action: 'audUsuarioReiniciar', token: tok(), username: u }); if (r && r.success) mostrarClave(r.username, r.passwordTemporal); };
  AUD.activarAud = async (u, act) => { const r = await llamar({ action: 'audUsuarioActivar', token: tok(), username: u, activo: act }, act ? L('Auditor activado.', 'Auditor activated.') : L('Auditor desactivado.', 'Auditor deactivated.')); if (r && r.success) pintarAuditores(); };
})();
