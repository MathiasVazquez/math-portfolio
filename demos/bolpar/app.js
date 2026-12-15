/* Demo fiel de "Bolpar OT" (Quasar 2 + Vue 3 + Pinia, backend Django). Traducción a JS sin dependencias.
   Fuentes (frontend v0.2.1, src/):
     pages/LoginPage.vue, pages/OrderListPage.vue (módulos orders|employees|otStatus|completedOrders|history),
     pages/OrderDetailsPage.vue, components/OrderDetailsHeader.vue, PlanificationTable.vue, RealTable.vue,
     ProductionTimeline.vue, ProductionPauseTimer.vue, OverpassReasonSelector.vue, EmployeeSelector.vue,
     OrderHistoryDialog.vue, queries/orders.query.ts, utils/machine-options.ts, utils/money.utils.ts.
   Máquina de estados (machines.model.ts): STARTED -> PRODUCCION <-> PAUSED -> FINISHED.
   Toda la "API" se reemplaza por operaciones sobre store.data (localStorage). Sin red. */
(function () {
  const { esc } = DemoShell;
  const app = document.getElementById('app');

  /* ---------- Iconos (Material Icons como SVG inline; sin fuentes externas) ---------- */
  const P = {
    hexagon: 'M17.2 3H6.8l-5.2 9 5.2 9h10.4l5.2-9z',
    list_alt: 'M19 5v14H5V5h14m1.1-2H3.9c-.5 0-.9.4-.9.9v16.2c0 .4.4.9.9.9h16.2c.4 0 .9-.5.9-.9V3.9c0-.5-.5-.9-.9-.9zM11 7h6v2h-6V7zm0 4h6v2h-6v-2zm0 4h6v2h-6zM7 7h2v2H7zm0 4h2v2H7zm0 4h2v2H7z',
    groups: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    account_tree: 'M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3z',
    task_alt: 'M22 5.18L10.59 16.6l-4.24-4.24 1.41-1.41 2.83 2.83 10-10L22 5.18zm-2.21 5.04c.13.57.21 1.17.21 1.78 0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8c1.58 0 3.04.46 4.28 1.25l1.44-1.44C16.1 2.67 14.13 2 12 2 6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10c0-1.19-.22-2.33-.6-3.39l-1.61 1.61z',
    history: 'M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
    arrow_back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    expand_more: 'M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z',
    expand_less: 'M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z',
    search: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
    play_arrow: 'M8 5v14l11-7z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42C16.07 4.74 14.12 4 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
    download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    inventory_2: 'M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2zm-5 12H9v-2h6v2zm5-7H4V4h16v3z',
    business: 'M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z',
    factory: 'M22 22H2V10l7-3v2l5-2v3h3l1-8h3l1 8v12zM12 9.95l-5 2V10l-3 1.32V20h16v-8h-8V9.95zM11 18h2v-4h-2v4zm-4 0h2v-4H7v4zm10-4h-2v4h2v-4z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
    pause_circle: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z',
    play_circle: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z',
    arrow_right: 'M10 17l5-5-5-5v10z',
    swap_horiz: 'M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z',
    flag: 'M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z',
    warning: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
    description: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
    assignment: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z',
    refresh: 'M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z'
  };
  const ic = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${P[n] || P.hexagon}"/></svg>`;

  /* ---------- Catálogos (verificados en el código original) ---------- */
  // OrderDetailsHeader.vue l.596-608 (los errores ortográficos son del original)
  const PAUSE_REASONS = ['Set Up (Del Proceso)', 'Ajuste Operacional (Del Proceso)', 'Paradas por Mantenimeinto preventivo (Del Proceso)', 'Espera de Aprobacion de Impresión (Del Proceso)', 'Cambio de turnos (Del Proceso)', 'Paradas por Mantenimeinto Correctivo', 'Corte de energia electrica', 'Falta de Personal', 'Llegadas Tardias del Personal', 'Falta de Insumos o Materias Primas por defectos', 'Parada por Reunion', 'Parada por Accidente', 'Otro (Ingresar el motivo)'];
  // OverpassReasonSelector.vue
  const OVERPASS_CATS = [
    ['Justificaciones de Bobinas de Papel', ['Ajuste de máquina complejo que aumenta la merma', 'Bobinas defectuosas o deformadas (lomo, humedad,arrugas)', 'Roturas de papel durante el proceso', 'Pérdidas por empalmes continuos', 'Errores de operación (cortes mal hechos, arranques y paradas constantes)']],
    ['Justificaciones de Bobinas de tintas', ['Mal ajuste de viscosidad o mezcla, generando sobreconsumo', 'Fugas o derrames en máquinas, bombas o tinteros', 'Corregir tonalidades durante la corrida, requiriendo mayor carga']],
    ['Justificaciones de Bobinas de adhesivos', ['Limpieza y purga de líneas, perdiendo adhesivo en el proceso', 'Desperdicio por obstrucciones o fallas en dosificadores', 'Absorción mayor del adhesivo por cambio en el papel o sustrato']]
  ];
  // utils/machine-options.ts:22-237 — campos por tipo de máquina (mid = representsMidiumProductValue)
  const pair = (l) => [l + ' (Kg)', l + ' (Unidades)'];
  const F = (labels, midLabel) => labels.map((label, i) => ({ key: 'f' + i, label, mid: label === midLabel }));
  const MACHINE_FIELDS = {
    IMPRESORA: F(['Desperdicio de Desponche (Kg)', 'Desperdicio de Registro (Kg)', 'Peso Total Impreso (Kg)', 'Metros Totales Impresos (Mts)'], 'Peso Total Impreso (Kg)'),
    TUBERA: F([...pair('Desperdicio de desponche'), ...pair('Tubos por registro en cambio'), ...pair('Tubos durante la producción'), ...pair('Tubos por mala impresión'), ...pair('Desperdicio de canutos'), 'Tubos a Reparar (Unid)', 'Cantidad Final de Tubos'], 'Cantidad Final de Tubos'),
    FONDERA: F([...pair('Desperdicio de desponche'), ...pair('Bolsas/Tubos por ajuste en cambio'), ...pair('Bolsas/Tubos durante la producción'), ...pair('Bolsas/Tubos por mala impresión'), ...pair('Desperdicio de canutos'), 'Bolsas a Reparar (Unid)', 'Cantidad Final de Bolsas'], 'Cantidad Final de Bolsas'),
    REPARADAS: F([...pair('Recuperado'), ...pair('No recuperado')]),
    LAMINADORA: F(['Desperdicio de desponche [kg]'])
  };
  MACHINE_FIELDS.LINEA = MACHINE_FIELDS.FONDERA;
  const fieldsFor = (name) => { const w = String(name).toUpperCase().replace('Í', 'I').split(/[^A-Z]+/); for (const k of Object.keys(MACHINE_FIELDS)) if (w.includes(k)) return MACHINE_FIELDS[k]; return []; };

  /* Usuarios de estación (ficticios). orders.query.ts asigna códigos de máquina por usuario / claim machineTurn. */
  const USERS = [
    { username: 'imp101', password: 'demo1234', machineTurn: '11 - IMPRESORA 1', codes: ['11'] },
    { username: 'tub202', password: 'demo1234', machineTurn: '22 - TUBERA 2', codes: ['22'] },
    { username: 'fon302', password: 'demo1234', machineTurn: '32 - FONDERA 2', codes: ['32'] }
  ];

  /* ---------- Datos ficticios iniciales ---------- */
  function seed() {
    const now = Date.now(); const H = 3600e3, M = 60e3;
    const employees = ['Operario A. Demo', 'Operario B. Demo', 'Operario C. Demo', 'Operario D. Demo', 'Operario E. Demo', 'Operario F. Demo', 'Operario G. Demo', 'Operario H. Demo']
      .map((name, i) => ({ id: i + 1, name, maquina_name: ['11 - IMPRESORA 1', '22 - TUBERA 2', '32 - FONDERA 2', '12 - IMPRESORA 2'][i % 4] }));
    const LINES = {
      A: ['11 - IMPRESORA 1', '22 - TUBERA 2', '32 - FONDERA 2'],
      B: ['12 - IMPRESORA 2', '21 - TUBERA 1', '31 - FONDERA 1'],
      C: ['11 - IMPRESORA 1', '43 - LINEA 3']
    };
    const INS = {
      IMPRESORA: [['PAPEL KRAFT 80G BOBINA 1240MM', 26000], ['TINTA FLEXO MARRÓN', 120], ['SOLVENTE / ALCOHOL', 60]],
      TUBERA: [['ADHESIVO LATERAL', 80]], FONDERA: [['ADHESIVO DE FONDO', 90]], LINEA: [['ADHESIVO DE FONDO', 110], ['ADHESIVO LATERAL', 70]]
    };
    const MID = { IMPRESORA: 'BOBINA IMPRESA KRAFT 80G', TUBERA: 'TUBOS KRAFT 30x40', FONDERA: 'BOLSA TERMINADA', LINEA: 'BOLSA TERMINADA' };
    const typeOf = (l) => Object.keys(INS).find((k) => l.includes(k));
    const clients = ['Cliente Demo S.A.', 'Comercial Ejemplo S.R.L.', 'Distribuidora Ficticia', 'Panificadora Modelo', 'Almacén de Prueba'];
    const products = ['BOLSA PAPEL KRAFT 80G 30x12x40 IMPRESA 2 COLORES', 'BOLSA PAPEL BLANCO 70G 22x10x30 IMPRESA 1 COLOR', 'BOLSA KRAFT 90G 36x16x45 CON FUELLE', 'BOLSA PANADERA 60G 18x8x28 IMPRESA', 'BOLSA KRAFT 100G 40x18x50 REFORZADA'];
    const orders = []; const machines = []; let mid = 0, sid = 0;
    // [id, plantilla, estado por paso: F=finalizada, P=producción, Z=pausa producción, S=pausa cambio de turno, -=sin máquina]
    const plan = [
      [120, 'A', 'FFF'], [121, 'B', 'FFF'], [122, 'A', 'FFF'], [123, 'C', 'FF'], [124, 'B', 'FFF'], [125, 'A', 'FFF'],
      [126, 'C', 'FF'], [127, 'A', 'FFF'], [128, 'B', 'FFF'], [129, 'B', 'P--'], [130, 'A', 'FFF'], [131, 'A', 'FFF'],
      [132, 'B', '---'], [133, 'A', '---'], [134, 'A', 'FFS'], [135, 'A', 'FP-'], [136, 'A', 'Z--'], [137, 'A', 'S--']
    ];
    const snap = (m, actionType, at, data) => m.snaps.push({ id: ++sid, actionType, datetime: at, captured_by: m._user, data });
    plan.forEach(([id, tpl, st], oi) => {
      const lines = LINES[tpl]; const k = oi % 5;
      const o = {
        id, so_number: 900000 + id, subject: products[k] + ' (DEMO)', account_name: clients[(oi + 2) % 5],
        due_date: DemoShell.isoAddDays(id - 125), status: 'pendiente',
        ancho_util: '12320.00', cantidad_kilogramos: String(18000 + k * 2000) + '.00', cantidad_metros: '12320.00', cilindro: '0', fondo_util: '0', fuerte_util: '0',
        items: [{ product_name: products[k].replace('BOLSA PAPEL ', 'BOLSA ') + ' (DEMO)', quantity: '50000.00', estado_op: 'activo' }],
        planificacion_produccion: lines.map((l) => ({ linea_new: l, producto: MID[typeOf(l)], producto_medio: MID[typeOf(l)] + ' OT ' + id, cant: typeOf(l) === 'IMPRESORA' ? '26000' : '50000' })),
        consumo_insumos: lines.flatMap((l) => INS[typeOf(l)].map(([insumo, cantidad]) => ({ linea: l, insumo, cantidad, unidad: 'kg', lote: '' })))
      };
      orders.push(o);
      let t = now - (140 - id) * 26 * H - 30 * H;
      lines.forEach((l, i) => {
        const s = st[i]; if (!s || s === '-') return;
        const user = USERS.find((u) => u.machineTurn === l);
        const m = { id: ++mid, orderId: id, nombre: l, numero: i + 1, employees: [((id + i) % 8) + 1], logs: [], rows: [], snaps: [], overpass: {}, _user: user ? user.username : 'operador' };
        machines.push(m);
        const log = (estado, at, motivo) => m.logs.push({ estado, fecha_hora: at, motivo, performed_by: m._user });
        snap(m, 'employees-assigned', t, { assignedEmployees: m.employees.slice() });
        log('STARTED', t, ''); t += 5 * M;
        log('PRODUCCION', t, 'Inicio de producción');
        const ins = o.consumo_insumos.filter((c) => c.linea === l);
        const prevMid = i > 0 ? o.planificacion_produccion[i - 1].producto_medio : null;
        const addRow = (article, initialWeight, finalWeight, at) => { m.rows.push({ article, batch: 'L-' + String(id * 10 + m.rows.length + 1).padStart(4, '0'), initialWeight, finalWeight, consumed: r6(initialWeight - finalWeight) }); snap(m, 'input-added', at, { consumptionInputRows: m.rows.map((r) => ({ ...r })) }); };
        // primer turno: consumos (el seed deja algunos artículos sobre el plan)
        ins.forEach((c, j) => addRow(c.insumo, Math.round(c.cantidad * 0.7), Math.round(c.cantidad * 0.1), t + (j + 1) * 20 * M));
        if (prevMid) addRow(prevMid, 30000, 2000, t + 70 * M);
        const fields = fieldsFor(l);
        const vals = (f) => Object.fromEntries(fields.map((x, j) => [x.key, x.mid ? (typeOf(l) === 'IMPRESORA' ? 13000 : 25000) : (j % 3) + 1]));
        if (s === 'Z') { // pausa de producción en curso
          log('PAUSED', now - 38 * M, 'PAUSA DE PRODUCCIÓN: Espera de Aprobacion de Impresión (Del Proceso)');
          return;
        }
        log('PAUSED', t + 2 * H, 'PAUSA DE PRODUCCIÓN: Set Up (Del Proceso)');
        log('PRODUCCION', t + 2 * H + 40 * M, 'Reanudación después de pausa');
        // cambio de turno (incremental)
        snap(m, 'shift-consumption-added', t + 8 * H, { finalConsumption: vals(), finalConsumptionMode: 'incremental', shiftEndRowCount: m.rows.length });
        log('PAUSED', t + 8 * H, 'CAMBIO DE TURNO: Cambio de turnos (Del Proceso)');
        if (s === 'S') { m.employees = []; return; }
        m.employees = [((id + i + 1) % 8) + 1];
        snap(m, 'employees-assigned', t + 8 * H + 10 * M, { assignedEmployees: m.employees.slice() });
        log('PRODUCCION', t + 8 * H + 10 * M, 'Inicio de nuevo turno');
        if (s === 'P') {
          // turno actual: el primer insumo supera la cantidad planificada -> "Sobrepasado"
          const c0 = ins[0]; const c1 = ins[1];
          if (c0) addRow(c0.insumo, c0.cantidad + 1500, 200, now - 50 * M);
          if (c1) addRow(c1.insumo, Math.round(c1.cantidad * 0.5), Math.round(c1.cantidad * 0.2), now - 20 * M);
          m.logs.forEach((x) => { if (x.fecha_hora > now) x.fecha_hora = now - 60 * M; });
          return;
        }
        const fin = t + 15 * H;
        const shiftVals = m.snaps.find((x) => x.actionType === 'shift-consumption-added').data.finalConsumption;
        const totals = Object.fromEntries(Object.entries(vals()).map(([kk, v]) => [kk, r6(v + (shiftVals[kk] || 0))]));
        snap(m, 'final-consumption-added', fin, { finalConsumption: totals, finalConsumptionMode: 'cumulative', shiftEndRowCount: m.rows.length });
        log('FINISHED', fin, '');
        t = fin + 2 * H;
      });
    });
    machines.forEach((m) => delete m._user);
    // OT cuyas máquinas están todas finalizadas -> status 'completado'
    orders.forEach((o) => { if (o.planificacion_produccion.every((p) => machines.some((m) => m.orderId === o.id && m.nombre === p.linea_new && m.logs.at(-1).estado === 'FINISHED'))) o.status = 'completado'; });
    return { orders, machines, employees, preEmployees: {}, actions: [], _seq: { machine: mid, snap: sid } };
  }
  function r6(n) { return Math.round((Number(n) + Number.EPSILON) * 1e6) / 1e6; }

  /* ---------- Estado ---------- */
  let store;
  ({ store } = DemoShell.init({
    id: 'bolpar', name: 'Bolpar OT', seed,
    notes: [
      'Ingreso de estación: imp101 / demo1234 (11 - IMPRESORA 1). También tub202 (22 - TUBERA 2) y fon302 (32 - FONDERA 2).',
      'Cada estación ve una OT solo cuando la máquina anterior del plan está finalizada (gating secuencial del original).',
      'Como en el original, recargar la página cierra la sesión; los datos quedan guardados en este navegador.',
      'Simulado: "Exportar" genera un CSV local en vez del Excel del servidor; "Ver Stock CRM" no está disponible; el historial de la OT se deriva de los registros locales.'
    ],
    onReset: () => { user = null; modules.active = 'orders'; closeAllDialogs(); history.replaceState(null, '', '#/'); toast('Datos de la demostración restablecidos.', 'positive'); render(); }
  }));
  const db = () => store.data;
  const save = () => store.save();

  let user = null; // auth en memoria (Pinia): recargar = cerrar sesión (IndexPage.vue)
  const modules = { active: 'orders', filter: 'all', search: '', empSearch: '', statusSearch: '', compSearch: '', expanded: {} };

  /* ---------- Utilidades de formato (utils/money.utils.ts, Intl es-PY 0-6 decimales) ---------- */
  const group = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  function formatMoney(v) {
    if (v === null || v === undefined) return '';
    const s = String(v).replace(/[^0-9,.]/g, ''); const [int, dec] = s.split('.');
    let out = group(int || '0'); if (dec !== undefined && dec !== '') out += ',' + dec;
    return out.replace(/,0+$/, '');
  }
  function fmtQty(n) {
    const v = r6(Number(n) || 0); const neg = v < 0; const [i, d] = Math.abs(v).toFixed(6).split('.');
    const dd = d.replace(/0+$/, ''); return (neg ? '-' : '') + group(i) + (dd ? ',' + dd : '');
  }
  // parseNonnegativeAmount (OrderDetailsHeader ~l.640-670): "1.234,5", "1,234.5", "12,5"; rechaza negativos.
  function parseAmount(raw) {
    let s = String(raw ?? '').trim().replace(/\s/g, '');
    if (!s || !/^[0-9.,]+$/.test(s)) return NaN;
    const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc >= 0 && ld >= 0) { s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); }
    else if (lc >= 0) { s = (s.match(/,/g).length > 1) ? s.replace(/,/g, '') : s.replace(',', '.'); }
    else if (ld >= 0 && (s.match(/\./g).length > 1 || /^\d{1,3}(\.\d{3})+$/.test(s))) s = s.replace(/\./g, '');
    const n = Number(s); return Number.isFinite(n) && n >= 0 ? n : NaN;
  }
  const fmtDT = (ms) => ms ? new Date(ms).toLocaleString('es-PY') : '—';
  const dmyhm = (ms) => { const d = new Date(ms); const p = (x) => String(x).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const p = (x) => String(x).padStart(2, '0'); return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
  const code = (name) => (String(name).match(/^(\d+)/) || [])[1] || null; // getMachineCode

  /* ---------- Dominio ---------- */
  const orderById = (id) => db().orders.find((o) => o.id === Number(id));
  const empName = (id) => (db().employees.find((e) => e.id === Number(id)) || {}).name || 'Empleado ' + id;
  const machineFor = (o, idx) => { const p = o.planificacion_produccion[idx]; if (!p) return null; const ms = db().machines.filter((m) => m.orderId === o.id && m.nombre === p.linea_new); return ms.sort((a, b) => b.id - a.id)[0] || null; };
  const lastLog = (m) => (m && m.logs.length ? m.logs[m.logs.length - 1] : null);
  const statusOf = (m) => (lastLog(m) || {}).estado || null;
  const pauseType = (m) => { const l = lastLog(m); if (!l || l.estado !== 'PAUSED') return null; return /^CAMBIO DE TURNO/.test(l.motivo) ? 'SHIFT_CHANGE' : 'PRODUCTION_PAUSE'; }; // OrderDetailsHeader.vue:886-894
  // hasFinishedPlanMachine: paso inexistente (anterior al primero) cuenta como finalizado
  const planFinished = (o, idx) => idx < 0 || statusOf(machineFor(o, idx)) === 'FINISHED';
  function authorizedIndex(o, u = user) { if (!u) return -1; return o.planificacion_produccion.findIndex((p) => u.codes.includes(code(p.linea_new))); }
  // orders.query.ts: pending | finished | hidden (gating secuencial)
  function flowStatus(o, u = user) {
    const idx = authorizedIndex(o, u); if (idx < 0) return 'hidden';
    const cur = machineFor(o, idx);
    if (statusOf(cur) === 'FINISHED') return 'finished';
    if (planFinished(o, idx - 1) || cur) return 'pending';
    return 'hidden';
  }
  const allFinished = (o) => o.planificacion_produccion.every((_, i) => planFinished(o, i));
  const isEditable = (o) => o.status !== 'completado' && flowStatus(o) !== 'finished';
  const checkpoint = (m) => { const s = (m ? m.snaps : []).filter((x) => x.actionType === 'shift-consumption-added' || x.actionType === 'final-consumption-added'); return s.length ? s[s.length - 1].data.shiftEndRowCount : 0; }; // list-snapshots-query.ts:235-290
  const turnRows = (m) => (m ? m.rows.slice(checkpoint(m)) : []);
  const requiredArticles = (o, idx) => { const p = o.planificacion_produccion[idx]; const list = o.consumo_insumos.filter((c) => c.linea === p.linea_new).map((c) => c.insumo); const prev = idx > 0 ? o.planificacion_produccion[idx - 1].producto_medio : null; return [...new Set([...(prev ? [prev] : []), ...list])]; };
  const missingArticles = (o, idx, m) => { const have = new Set(turnRows(m).map((r) => r.article.toLowerCase())); return requiredArticles(o, idx).filter((a) => !have.has(a.toLowerCase())); };
  // Consumo total (list-snapshots-query.ts:349-420): incremental suma, cumulative sobrescribe
  function consumptionTotals(m) {
    let tot = {};
    (m ? m.snaps : []).filter((s) => s.actionType === 'shift-consumption-added' || s.actionType === 'final-consumption-added').sort((a, b) => a.datetime - b.datetime).forEach((s) => {
      if (s.data.finalConsumptionMode === 'cumulative') tot = { ...s.data.finalConsumption };
      else for (const [k, v] of Object.entries(s.data.finalConsumption || {})) tot[k] = r6((tot[k] || 0) + Number(v));
    });
    return tot;
  }
  // Tiempos (OrderDetailsHeader.vue:1740-1860)
  function times(m, now = Date.now()) {
    const logs = m ? m.logs : []; const firstProd = logs.find((l) => l.estado === 'PRODUCCION');
    if (!firstProd) return { total: 0, paused: 0, effective: 0 };
    const finished = statusOf(m) === 'FINISHED'; const end = finished ? lastLog(m).fecha_hora : now;
    let paused = 0, start = null;
    logs.forEach((l) => {
      if (l.estado === 'PAUSED' && /^PAUSA DE PRODUCCI/.test(l.motivo)) start = l.fecha_hora;
      else if (l.estado === 'PRODUCCION' && start !== null) { paused += l.fecha_hora - start; start = null; }
    });
    if (start !== null) paused += end - start;
    const total = end - firstProd.fecha_hora; return { total, paused, effective: total - paused };
  }
  const latest = (m, estado) => { const l = (m ? m.logs : []).filter((x) => x.estado === estado); return l.length ? l[l.length - 1].fecha_hora : null; };
  const overKey = (m, line, article) => `overpass__machine-${m ? m.id : 'new'}__turn-${checkpoint(m)}__${line}__${article}`;
  function planRows(o, idx, m) {
    const line = o.planificacion_produccion[idx].linea_new; const cur = turnRows(m);
    return o.consumo_insumos.filter((c) => c.linea === line).map((c) => {
      const real = r6(cur.filter((r) => r.article.toLowerCase() === c.insumo.toLowerCase()).reduce((a, r) => a + r.consumed, 0));
      const over = real > Number(c.cantidad); const key = overKey(m, line, c.insumo);
      const reason = m ? m.overpass[key] : null;
      const prevReason = m ? Object.entries(m.overpass).find(([k]) => k !== key && k.endsWith(`__${line}__${c.insumo}`)) : null;
      return { ...c, real, over, key, reason, prevReason: prevReason ? prevReason[1] : null };
    });
  }

  /* ---------- Mutaciones ("API") ---------- */
  function addAction(title, description, icon, color) { db().actions.unshift({ id: Date.now() + Math.random(), title, description, dateTime: dmyhm(Date.now()), icon, color }); } // utils/action/history.ts
  function addSnap(m, actionType, data) { m.snaps.push({ id: store.nextId('snap'), actionType, datetime: Date.now(), captured_by: user.username, data }); }
  function postStatus(m, estado, motivo, expected) {
    // create-machine-status.query.ts valida el estado esperado antes de registrar la transición
    if (expected !== undefined && statusOf(m) !== expected) throw new Error('Estado inesperado: ' + statusOf(m));
    m.logs.push({ estado, fecha_hora: Date.now(), motivo, performed_by: user.username });
  }
  const preKey = (o, idx) => `${o.id}__plan_${idx}__${o.planificacion_produccion[idx].linea_new}`;
  const assigned = (o, idx, m) => (m ? m.employees : (db().preEmployees[preKey(o, idx)] || []));

  /* ---------- Toasts (Notify) ---------- */
  function toast(msg, type = 'info') {
    const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
    const box = document.getElementById('toasts'); box.appendChild(t); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => t.remove(), 3800);
  }

  /* ---------- Diálogos ---------- */
  const dialogs = [];
  function openDialog({ title, body, actions = [], persistent = false, cls = '', onMount }) {
    const wrap = document.createElement('div'); wrap.className = 'dlg-backdrop';
    const id = 'dlg' + Math.random().toString(36).slice(2, 8);
    wrap.innerHTML = `<div class="dlg ${cls}" role="dialog" aria-modal="true" aria-labelledby="${id}">
      ${title ? `<div class="dlg-title" id="${id}">${title}</div>` : ''}<div class="dlg-body">${body}</div>
      ${actions.length ? `<div class="dlg-actions">${actions.map((a, i) => `<button type="button" class="btn ${a.cls || 'flat'}" data-i="${i}">${a.label}</button>`).join('')}</div>` : ''}</div>`;
    const prev = document.activeElement;
    const d = { el: wrap, persistent, close() { wrap.remove(); const i = dialogs.indexOf(d); if (i >= 0) dialogs.splice(i, 1); if (prev && prev.isConnected) prev.focus(); } };
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('.dlg-actions [data-i]'); if (b) { const a = actions[+b.dataset.i]; if (!a.onClick || a.onClick(d) !== false) d.close(); return; }
      if (e.target === wrap && !persistent) d.close();
    });
    document.body.appendChild(wrap); dialogs.push(d);
    onMount && onMount(d, wrap);
    const f = wrap.querySelector('input:not([type=checkbox]),select,textarea') || wrap.querySelector('button'); f && f.focus();
    return d;
  }
  function closeAllDialogs() { while (dialogs.length) dialogs[dialogs.length - 1].close(); const mp = document.getElementById('pauseMini'); mp && mp.remove(); }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dialogs.length && !document.querySelector('.dshell-modal')) { const d = dialogs[dialogs.length - 1]; if (!d.persistent) { e.preventDefault(); d.close(); } }
    if (e.key === 'Tab' && dialogs.length) { // trampa de foco simple
      const el = dialogs[dialogs.length - 1].el; const f = [...el.querySelectorAll('button,input,select,textarea,[tabindex="0"]')].filter((x) => !x.disabled && x.offsetParent);
      if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- Login (LoginPage.vue) ---------- */
  function viewLogin() {
    return `<div class="login-page"><form class="login-card" data-form="login" novalidate>
      <div class="login-brand">${ic('hexagon')} BOLPAR</div>
      <h1 class="login-title">Iniciar sesión</h1>
      <label class="field"><span>Nombre de usuario</span><input id="username" name="username" autocomplete="username" value="imp101"></label>
      <label class="field"><span>Contraseña</span><input id="password" name="password" type="password" autocomplete="current-password" value="demo1234"></label>
      <div class="field-error" id="loginErr" role="alert"></div>
      <button class="btn primary block" type="submit">Ingresar</button>
      <div class="caption center">Versión 0.2.1</div>
      <div class="demo-hint"><strong>Demo — estaciones de prueba</strong> (contraseña <code>demo1234</code>)
        <div class="station-pick">${USERS.map((u) => `<button type="button" class="btn outline sm" data-act="pick-user" data-u="${u.username}">${u.username} · ${esc(u.machineTurn)}</button>`).join('')}</div>
      </div></form></div>`;
  }

  /* ---------- Layout con sidebar (OrderListPage.vue) ---------- */
  const MENU = [['orders', 'list_alt', 'Órdenes'], ['employees', 'groups', 'Empleados'], ['otStatus', 'account_tree', 'Estados de las OT'], ['completedOrders', 'task_alt', 'OT Completadas'], ['history', 'history', 'Historial']];
  function viewDashboard() {
    const mod = modules.active;
    return `<div class="dashboard">
      <header class="mobile-bar"><button class="icon-btn" data-act="drawer" aria-label="Abrir menú" aria-controls="sidebar" aria-expanded="false">${ic('menu')}</button><span class="brand-sm">${ic('hexagon')} BOLPAR</span></header>
      <div class="drawer-scrim" data-act="drawer-close"></div>
      <aside class="sidebar" id="sidebar">
        <div class="brand">${ic('hexagon', 'brand-ico')}<span class="brand-title">BOLPAR</span></div>
        <nav class="menu" aria-label="Módulos">${MENU.map(([k, i, l]) => `<button class="menu-item${mod === k ? ' active' : ''}" data-act="module" data-m="${k}" ${mod === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></button>`).join('')}</nav>
        <div class="sidebar-user"><div class="sidebar-user-info"><span class="avatar">${esc(user.username[0].toUpperCase())}</span><div><div class="bold">${esc(user.username)}</div><div class="caption">${esc(user.machineTurn)}</div></div></div>
          <button class="logout-btn" data-act="logout">Cerrar sesión</button></div>
      </aside>
      <main class="content ${mod === 'orders' ? '' : 'single'}">${({ orders: viewOrders, employees: viewEmployees, otStatus: viewOtStatus, completedOrders: viewCompleted, history: viewHistory })[mod]()}</main></div>`;
  }
  const actionItem = (a) => `<li class="action-item"><span class="avatar sm c-${a.color}">${ic(a.icon)}</span><div><div class="bold">${esc(a.title)}</div><div class="caption">${esc(a.description)}</div><div class="caption muted">${esc(a.dateTime)}</div></div></li>`;
  function viewOrders() {
    const q = modules.search.trim().toLowerCase();
    const list = db().orders.map((o) => ({ o, f: flowStatus(o) })).filter(({ f }) => f !== 'hidden')
      .filter(({ f }) => modules.filter === 'all' || (modules.filter === 'pending' ? f === 'pending' : f === 'finished'))
      .filter(({ o }) => !q || [o.id, o.subject, o.account_name, o.due_date].join(' ').toLowerCase().includes(q))
      .sort((a, b) => a.o.id - b.o.id);
    const acts = db().actions.slice(0, 10);
    const fb = (k, l) => `<button class="${modules.filter === k ? 'active' : ''}" data-act="filter" data-f="${k}" aria-pressed="${modules.filter === k}">${l}</button>`;
    return `<section class="history-panel"><h2 class="section-title">Historial de acciones</h2>
        <ul class="action-list">${acts.length ? acts.map(actionItem).join('') : '<li class="empty">Todavía no hay acciones registradas.</li>'}</ul></section>
      <section class="orders-panel"><div class="top-row"><h2 class="section-title">Listado de órdenes</h2>
        <div class="status-filter" role="group" aria-label="Filtrar órdenes">${fb('all', 'Todos')}${fb('pending', 'Pendientes')}${fb('finished', 'Completados')}</div></div>
        <input class="main-search" type="search" placeholder="Buscar" aria-label="Buscar órdenes" data-input="search" value="${esc(modules.search)}">
        <ul class="main-list">${list.length ? list.map(({ o, f }) => `<li><button class="order-row" data-act="open-order" data-id="${o.id}" data-flow="${f}">
          <span class="ot-avatar">${o.id}</span><span class="order-main"><span class="bold two-lines">${esc(o.subject)}</span><span class="caption">${esc(o.account_name)}</span></span>
          <span class="order-due"><span class="caption">Vencimiento</span><span class="caption due">${esc(o.due_date)}</span></span></button></li>`).join('') : '<li class="empty">No hay órdenes para mostrar.</li>'}</ul></section>`;
  }
  function viewEmployees() {
    const q = modules.empSearch.trim().toLowerCase(); const l = db().employees.filter((e) => !q || e.name.toLowerCase().includes(q));
    return `<section class="module-panel"><h2 class="section-title">Empleados</h2>
      <label class="search-wrap">${ic('search')}<input class="main-search" type="search" placeholder="Buscar empleados" aria-label="Buscar empleados" data-input="empSearch" value="${esc(modules.empSearch)}"></label>
      <ul class="employees-list">${l.length ? l.map((e) => `<li class="employee-item"><span class="avatar">${esc(e.name[0])}</span><div><div class="bold">${esc(e.name)}</div><div class="caption">${esc(e.maquina_name)}</div></div></li>`).join('') : '<li class="empty">No hay empleados para mostrar.</li>'}</ul></section>`;
  }
  // Pills de Estados de las OT (OrderListPage.vue ~1417-1433)
  const pill = (st) => { const [cls, label] = st === 'FINISHED' ? ['done', 'Completado'] : st === 'PAUSED' ? ['paused', 'En pausa'] : (st === 'STARTED' || st === 'PRODUCCION') ? ['process', 'En proceso'] : ['idle', 'Sin iniciar']; return `<span class="pill ${cls}">${label}</span>`; };
  function viewOtStatus() {
    const q = modules.statusSearch.trim().toLowerCase();
    const all = db().orders.slice().sort((a, b) => b.id - a.id);
    const l = all.filter((o) => !q || [o.id, o.subject, o.account_name, o.so_number].join(' ').toLowerCase().includes(q));
    return `<section class="module-panel ot-status-panel"><div class="ot-status-toolbar"><div><h2 class="section-title">Estados de las OT</h2><div class="caption">Seguimiento de órdenes y avance por máquina</div></div><span class="badge navy">${all.length} OT</span></div>
      <label class="search-wrap wide">${ic('search')}<input class="main-search" type="search" placeholder="Buscar por OT, producto o cliente..." aria-label="Buscar por OT, producto o cliente" data-input="statusSearch" value="${esc(modules.statusSearch)}"></label>
      <div class="ot-cards">${l.length ? l.map((o) => { const open = !!modules.expanded[o.id]; const n = o.planificacion_produccion.length; return `<div class="ot-card${open ? ' open' : ''}">
        <button class="ot-card-head" data-act="toggle-ot" data-id="${o.id}" aria-expanded="${open}"><span class="ot-card-main"><span class="ot-title">OT ${o.id} <span class="so-pill">${o.so_number}</span></span><span class="ot-subject">${esc(o.subject)}</span>
          <span class="ot-meta"><span>${ic('business')} ${esc(o.account_name)}</span><span>${ic('factory')} ${n} máquina${n === 1 ? '' : 's'}</span></span></span>
          <span class="ot-toggle">${open ? 'Ocultar' : 'Ver detalle'}<span class="rnd">${ic(open ? 'expand_less' : 'expand_more')}</span></span></button>
        ${open ? `<ol class="ot-steps">${n ? o.planificacion_produccion.map((p, i) => `<li><span class="num">${i + 1}</span><span class="grow"><span class="bold">${esc(p.linea_new || 'Máquina sin definir')}</span><span class="caption">${esc(p.producto_medio)}</span></span>${pill(statusOf(machineFor(o, i)))}</li>`).join('') : '<li class="empty">Esta OT no tiene máquinas planificadas.</li>'}</ol>` : ''}</div>`; }).join('') : '<div class="empty">No hay órdenes para mostrar.</div>'}</div></section>`;
  }
  // completadas-100: backend no disponible -> se deriva: todas las máquinas del plan FINISHED (simulado)
  const completedOrders = () => db().orders.filter(allFinished).map((o) => ({ id: o.id, so_number: o.so_number, subject: o.subject, status: o.status, machines_count: o.planificacion_produccion.filter((_, i) => statusOf(machineFor(o, i)) === 'FINISHED').length, plan_count: o.planificacion_produccion.length, finished_at: Math.max(...o.planificacion_produccion.map((_, i) => latest(machineFor(o, i), 'FINISHED') || 0)) })).sort((a, b) => b.id - a.id);
  function viewCompleted() {
    const q = modules.compSearch.trim().toLowerCase(); const all = completedOrders();
    const l = all.filter((c) => !q || [c.id, c.so_number, c.subject].join(' ').toLowerCase().includes(q));
    return `<section class="module-panel"><div class="ot-status-toolbar"><h2 class="section-title">OT Completadas</h2><span class="badge navy">${all.length} registros</span></div>
      <label class="search-wrap">${ic('search')}<input class="main-search" type="search" placeholder="Buscar OT completada" aria-label="Buscar OT completada" data-input="compSearch" value="${esc(modules.compSearch)}"></label>
      <ul class="completed-list">${l.length ? l.map((c) => `<li class="completed-item"><div class="grow"><div class="bold">OT ${c.id}</div><div class="caption two-lines">${esc(c.subject)}</div><div class="caption">Máquinas: ${c.machines_count} / ${c.plan_count} · Estado: ${esc(c.status)} · Finalizado: ${fmtDT(c.finished_at)}</div></div>
        <div class="completed-actions"><button class="btn outline navy" data-act="history-dialog" data-id="${c.id}">${ic('history')} Historial</button><button class="btn navy-fill" data-act="export" data-id="${c.id}">${ic('download')} Exportar</button><button class="btn outline orange" data-act="crm" data-id="${c.id}">${ic('inventory_2')} Ver Stock CRM</button></div></li>`).join('') : '<li class="empty">No hay OT completadas al 100%.</li>'}</ul></section>`;
  }
  function viewHistory() {
    const a = db().actions;
    return `<section class="module-panel"><h2 class="section-title">Historial completo de acciones</h2><ul class="action-list">${a.length ? a.map(actionItem).join('') : '<li class="empty">Todavía no hay acciones registradas.</li>'}</ul></section>`;
  }

  /* ---------- Detalle de OT (OrderDetailsPage.vue + OrderDetailsHeader.vue) ---------- */
  let detailTab = 'product', timelineOpen = true, pauseMinimized = false;
  function viewDetail(o) {
    const idx = authorizedIndex(o); const p = o.planificacion_produccion[idx]; const m = machineFor(o, idx);
    const st = statusOf(m); const editable = isEditable(o); const fields = fieldsFor(p.linea_new); const tot = consumptionTotals(m);
    const emp = assigned(o, idx, m); const t = times(m);
    const stepLabel = st === 'FINISHED' ? ['Completado', 'check', 'green'] : st === 'PRODUCCION' ? ['En producción', 'arrow_right', 'orange'] : st === 'PAUSED' ? ['Pausado', 'pause', 'orange'] : st === 'STARTED' ? ['Preparado', 'timer', 'grey'] : ['Pendiente', 'timer', 'grey'];
    const pr = planRows(o, idx, m); const overCount = pr.filter((r) => r.over).length;
    const cur = turnRows(m); const hist = m ? m.rows.length - cur.length : 0; const missing = st === 'PRODUCCION' ? missingArticles(o, idx, m) : [];
    const showReal = ['FINISHED', 'PRODUCCION', 'PAUSED'].includes(st);
    const pt = pauseType(m);
    // botón principal (l.1052-1186): oculto en PAUSED/FINISHED
    const mainLabel = !st || st === 'STARTED' ? 'Iniciar Producción' : st === 'PRODUCCION' ? 'Finalizar Producción' : st === 'PAUSED' ? 'Reanudar Producción' : 'Finalizado';
    const btns = [];
    if (editable) {
      if (st === 'PRODUCCION') btns.push(`<button class="btn orange9" data-act="shift">${ic('groups')} Cambio de turno</button>`, `<button class="btn amber9" data-act="pause">${ic('pause')} Pausa</button>`);
      if (st === 'PAUSED' && pt === 'SHIFT_CHANGE') btns.push(`<span class="chip orange">${ic('swap_horiz')} Cambio de turno</span>`, `<button class="btn blue9" data-act="new-turn">${ic('play_arrow')} Iniciar nuevo turno</button>`);
      if (st === 'PAUSED' && pt === 'PRODUCTION_PAUSE') btns.push(`<button class="btn blue9" data-act="resume">${ic('play_arrow')} Reanudar</button>`);
      if (st !== 'PAUSED' && st !== 'FINISHED') btns.push(`<button class="btn blue12" data-act="main">${mainLabel}</button>`);
    }
    return `<div class="detail-page">
      <aside class="detail-left">
        <div class="card"><div class="tabs" role="tablist"><button role="tab" aria-selected="${detailTab === 'product'}" class="${detailTab === 'product' ? 'active' : ''}" data-act="tab" data-t="product">Producto</button><button role="tab" aria-selected="${detailTab === 'ot'}" class="${detailTab === 'ot' ? 'active' : ''}" data-act="tab" data-t="ot">OT</button></div>
          <div class="card-sec">${detailTab === 'product' ? `<div class="h6">${esc(o.items[0].product_name)}</div><hr>
            ${[['Ancho útil', o.ancho_util], ['Cantidad de Kilogramos', o.cantidad_kilogramos], ['Cantidad de Metros', o.cantidad_metros], ['Cilindro', o.cilindro], ['Fondo útil', o.fondo_util], ['Fuerte útil', o.fuerte_util]].map(([k, v]) => `<div class="kv"><div>${k}</div><div class="v">${formatMoney(v)}</div></div>`).join('')}`
            : `<div class="h6">OT ${o.id} · ${esc(o.subject)}</div><hr><div class="kv"><div>Nombre del cliente</div><div class="v">${esc(o.account_name)}</div></div><div class="kv"><div>Vencimiento</div><div class="v">${esc(o.due_date)}</div></div>`}</div></div>
        <div class="card card-sec"><div class="h-total">Consumo total</div><div class="caption">Acumulado de los turnos registrados</div><hr>
          <div id="totals">${fields.map((f) => `<div class="kv"><div>${esc(f.label)}</div><div class="v">${fmtQty(tot[f.key] || 0)}</div></div>`).join('') || '<div class="caption">Sin campos para esta máquina.</div>'}</div><hr>
          <div class="caption">Los valores se actualizan al registrar cada cambio de turno o finalizar la máquina.</div></div>
      </aside>
      <section class="detail-center">
        <div class="detail-head"><button class="btn grey round" data-act="back">${ic('arrow_back')} Volver</button><div class="grow"><div class="caption">Máquina actual</div><h1 class="h5">${esc(p.linea_new)}</h1></div>
          <button class="btn outline emp-btn" data-act="employees" ${(!editable || st === 'FINISHED') ? 'disabled' : ''}>${emp.length} empleado${emp.length === 1 ? '' : 's'} ${ic('expand_more')}</button></div>
        ${editable && !emp.length && st !== 'FINISHED' && pt !== 'PRODUCTION_PAUSE' ? `<div class="banner warn">${ic('warning')} No puede iniciar producción. Asigne un empleado antes.</div>` : ''}
        ${missing.length ? `<div class="banner orange">${ic('warning')} Faltan registros de consumo real de algunos artículos de este turno. Podés continuar de todas maneras desde la confirmación correspondiente.</div>` : ''}
        <div class="card"><h2 class="card-title">Plan de consumo</h2><div class="table-wrap"><table class="tbl" id="planTable"><thead><tr><th class="left">Artículo</th><th>Cantidad plan</th><th>Consumo real</th><th>Unidad</th><th>Justificación</th></tr></thead><tbody>
          ${pr.map((r) => `<tr data-article="${esc(r.insumo)}"${r.over ? ' class="over"' : ''}><td class="left">${esc(r.insumo)}</td><td>${fmtQty(r.cantidad)}</td><td class="real">${fmtQty(r.real)}</td><td>${esc(r.unidad)}</td><td>${r.over
            ? `${r.reason ? `<div class="reason ok">${esc(r.reason)}</div>` : ''}${editable ? `<button class="btn grey round sm" data-act="overpass" data-key="${esc(r.key)}" data-article="${esc(r.insumo)}">Seleccionar ${ic('expand_more')}</button>` : ''}`
            : (r.prevReason ? '<span class="reason muted">Justificado en turno anterior</span>' : '')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sin artículos planificados para esta máquina.</td></tr>'}
          </tbody></table></div>
          <div class="plan-foot"><span class="caption">Cantidad de artículos</span><span class="chip grey">Total: ${pr.length}</span>${overCount ? `<span class="chip red" id="overCount">Sobrepasado: ${overCount}</span>` : ''}</div></div>
        ${showReal ? `<div class="card"><div class="card-title-row"><h2 class="card-title">Consumo real</h2>${editable && st === 'PRODUCCION' ? `<button class="btn grey round" data-act="add-row">${ic('add')} Agregar registro</button>` : ''}</div>
          <div class="turn-info"><span class="chip outline-primary">${ic('groups')} Turno actual</span><span class="caption" id="turnCount">Registros del turno: ${cur.length}</span><span class="caption" id="histCount">Registros históricos: ${hist}</span></div>
          <div class="table-wrap"><table class="tbl" id="realTable"><thead><tr><th class="left">Artículo</th><th>Lote</th><th>Cantidad inicial</th><th>Cantidad final</th><th>Consumo real</th></tr></thead><tbody>
          ${m.rows.map((r, i) => `<tr class="${i >= m.rows.length - cur.length ? 'cur' : 'hist'}"><td class="left">${esc(r.article)}</td><td>${esc(r.batch)}</td><td>${fmtQty(r.initialWeight)}</td><td>${fmtQty(r.finalWeight)}</td><td>${fmtQty(r.consumed)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No data available</td></tr>'}
          </tbody></table></div><div class="pager caption">Records per page: 10 &nbsp; ${m.rows.length ? `1-${m.rows.length} of ${m.rows.length}` : '0-0 of 0'}</div></div>` : ''}
      </section>
      <aside class="detail-right">
        <div class="caption">Estado de procesos</div>
        <button class="step active" data-act="noop"><span class="step-av ${stepLabel[2]}">${ic(stepLabel[1])}</span><span><span class="bold">${esc(p.linea_new)}</span><span class="step-st" id="stepStatus">${stepLabel[0]}</span></span></button>
        <div class="card timeline-card"><button class="tl-head" data-act="timeline" aria-expanded="${timelineOpen}"><span><span class="h-total">Historial de producción</span><span class="caption">Movimientos actuales de la OT seleccionada</span></span>${ic(timelineOpen ? 'expand_less' : 'expand_more')}</button>
          ${timelineOpen ? `<ul class="timeline">${timelineItems(m).map((e) => `<li><span class="dot ${e.color}"></span><div class="bold">${esc(e.title)}</div>${e.detail ? `<div class="caption pre">${esc(e.detail)}</div>` : ''}<div class="caption">Usuario: ${esc(e.by)}</div><div class="caption">Fecha y hora: ${fmtDT(e.at)}</div></li>`).join('') || '<li class="empty">Sin movimientos.</li>'}</ul>` : ''}</div>
      </aside>
      <footer class="detail-footer"><div class="foot-dates">
        <div><div class="caption">Fecha de preparación</div><div class="bold">${fmtDT(latest(m, 'STARTED'))}</div></div>
        <div><div class="caption">Fecha de producción</div><div class="bold">${fmtDT(latest(m, 'PRODUCCION'))}</div></div>
        <div><div class="caption">Fecha de finalización</div><div class="bold">${fmtDT(latest(m, 'FINISHED'))}</div></div>
        <div><div class="caption">Tiempo total</div><div class="bold" id="tTotal">${hms(t.total)}</div></div>
        <div><div class="caption">Tiempo en pausa</div><div class="bold t-orange" id="tPaused">${hms(t.paused)}</div></div>
        <div><div class="caption">Tiempo efectivo</div><div class="bold t-green" id="tEff">${hms(t.effective)}</div></div></div>
        <div class="foot-actions">${btns.join('')}</div></footer></div>`;
  }
  // ProductionTimeline.vue:148-170
  function timelineItems(m) {
    if (!m) return [];
    const L = { STARTED: ['Inicio de producción cambio', 'grey'], PRODUCCION: ['Producción en curso', 'green'], PAUSED: ['Pausa', 'orange'], FINISHED: ['Finalización', 'green'] };
    const S = { 'input-added': ['Registro de consumo', 'purple'], 'employees-assigned': ['Empleados designados', 'blue'], 'justification-added': ['Justificación añadida', 'amber'], 'final-consumption-added': ['Consumo final añadido', 'deep-purple'], 'shift-consumption-added': ['Consumo registrado por cambio de turno', 'deep-orange'] };
    const a = m.logs.map((l) => ({ at: l.fecha_hora, by: l.performed_by, title: L[l.estado][0], color: L[l.estado][1], detail: l.estado === 'PAUSED' ? `Estado: Pausa\nMotivo: ${l.motivo}` : (l.motivo || '') }));
    const b = m.snaps.map((s) => ({ at: s.datetime, by: s.captured_by, title: S[s.actionType][0], color: S[s.actionType][1], detail: s.actionType === 'employees-assigned' ? (s.data.assignedEmployees.map(empName).join(', ') || 'Sin empleados') : s.actionType === 'input-added' ? (() => { const r = s.data.consumptionInputRows.at(-1); return r ? `${r.article} · Lote ${r.batch} · ${fmtQty(r.consumed)}` : ''; })() : s.actionType === 'justification-added' ? s.data.reason || '' : '' }));
    return [...a, ...b].sort((x, y) => y.at - x.at);
  }

  /* ---------- Acciones de detalle ---------- */
  const ctx = () => { const o = orderById(currentOrderId()); const idx = authorizedIndex(o); return { o, idx, p: o.planificacion_produccion[idx], m: machineFor(o, idx) }; };
  const currentOrderId = () => Number((location.hash.match(/^#\/orders\/(\d+)/) || [])[1]);

  function startProduction() {
    const { o, idx, p } = ctx(); let { m } = ctx();
    if (!assigned(o, idx, m).length) { toast('Debe asignar empleados antes de iniciar la producción.', 'negative'); return; }
    if (!m) { // preStartMachine: crea la máquina y registra STARTED; migra empleados preseleccionados
      m = { id: store.nextId('machine'), orderId: o.id, nombre: p.linea_new, numero: idx + 1, employees: db().preEmployees[preKey(o, idx)].slice(), logs: [], rows: [], snaps: [], overpass: {} };
      delete db().preEmployees[preKey(o, idx)]; db().machines.push(m);
      addSnap(m, 'employees-assigned', { assignedEmployees: m.employees.slice() });
      postStatus(m, 'STARTED', '');
    }
    if (statusOf(m) === 'STARTED') postStatus(m, 'PRODUCCION', 'Inicio de producción', 'STARTED');
    addAction('Inicio de producción', `OT ${o.id} · ${p.linea_new}`, 'play_arrow', 'positive');
    save(); toast('Producción iniciada correctamente.', 'positive'); render();
  }
  const fieldsHTML = (fields, prefix) => fields.map((f) => `<label class="field"><span>${esc(f.label)}${f.mid ? ' *' : ''}</span><input inputmode="decimal" name="${prefix}${f.key}" data-key="${f.key}" data-label="${esc(f.label)}" placeholder="0"></label>`).join('');
  function readFields(root, fields) {
    const out = {}; let err = null;
    root.querySelectorAll('[data-key]').forEach((inp) => { const raw = inp.value.trim() === '' ? '0' : inp.value; const n = parseAmount(raw); inp.classList.toggle('invalid', Number.isNaN(n)); if (Number.isNaN(n) && !err) err = inp.dataset.label; else out[inp.dataset.key] = r6(n); });
    return { out, err };
  }
  function missingDialog(list, onContinue) {
    openDialog({ title: 'Hay consumos sin registrar', body: `<p>En este turno faltan registros de los siguientes productos:</p><ul class="miss">${list.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>`,
      actions: [{ label: 'Volver a cargar', cls: 'flat' }, { label: 'Continuar de todas maneras', cls: 'primary', onClick: () => { onContinue(); } }] });
  }
  const reasonSelectHTML = (id) => `<label class="field"><span>Motivo</span><select id="${id}"><option value="">Seleccione…</option>${PAUSE_REASONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select></label>
    <label class="field other-reason" hidden><span>Especifique el motivo</span><input id="${id}Other"></label>`;
  const wireReason = (root, id) => { const s = root.querySelector('#' + id); s.addEventListener('change', () => { root.querySelector('.other-reason').hidden = s.value !== 'Otro (Ingresar el motivo)'; }); };
  const readReason = (root, id) => { const v = root.querySelector('#' + id).value; if (v === 'Otro (Ingresar el motivo)') return root.querySelector('#' + id + 'Other').value.trim(); return v; };

  function pauseDialog() {
    openDialog({ title: 'Pausar producción', body: reasonSelectHTML('pauseReason') + '<div class="field-error" id="pauseErr" role="alert"></div>', onMount: (d, el) => wireReason(el, 'pauseReason'),
      actions: [{ label: 'Cerrar' }, { label: 'Confirmar pausa', cls: 'amber9', onClick: (d) => {
        const r = readReason(d.el, 'pauseReason'); if (!r) { d.el.querySelector('#pauseErr').textContent = 'Campo requerido'; return false; }
        const { o, p, m } = ctx(); postStatus(m, 'PAUSED', 'PAUSA DE PRODUCCIÓN: ' + r, 'PRODUCCION');
        addAction('Pausa de producción', `OT ${o.id} · ${p.linea_new} · ${r}`, 'pause', 'warning');
        save(); toast('Producción pausada correctamente.', 'positive'); pauseMinimized = false; setTimeout(render); } }] });
  }
  function resume() {
    const { o, p, m } = ctx(); postStatus(m, 'PRODUCCION', 'Reanudación después de pausa', 'PAUSED'); // no requiere empleados
    addAction('Reanudación de producción', `OT ${o.id} · ${p.linea_new}`, 'play_arrow', 'info');
    save(); closeAllDialogs(); toast('Producción reanudada correctamente.', 'positive'); render();
  }
  function shiftDialog() {
    const { p } = ctx(); const fields = fieldsFor(p.linea_new);
    openDialog({ title: 'Cambio de turno', cls: 'wide', body: `<div class="caption">${esc(p.linea_new)}</div><p>Se cerrará el turno actual, conservando sus consumos y el historial de producción.</p>
      <div class="sub">1. Motivo del cambio</div>${reasonSelectHTML('shiftReason')}<div class="sub">2. Consumo del turno</div><div class="grid-fields">${fieldsHTML(fields, 's_')}</div><div class="field-error" id="shiftErr" role="alert"></div>`,
      onMount: (d, el) => wireReason(el, 'shiftReason'),
      actions: [{ label: 'Cerrar' }, { label: 'Confirmar cambio de turno', cls: 'orange9', onClick: (d) => {
        const err = d.el.querySelector('#shiftErr'); const r = readReason(d.el, 'shiftReason'); if (!r) { err.textContent = 'Seleccione el motivo del cambio.'; return false; }
        const { out, err: bad } = readFields(d.el, fields); if (bad) { err.textContent = 'Ingrese una cantidad válida (cero permitido): ' + bad; return false; }
        const { o, idx, m } = ctx(); const miss = missingArticles(o, idx, m);
        const doIt = () => {
          addSnap(m, 'shift-consumption-added', { finalConsumption: out, finalConsumptionMode: 'incremental', shiftEndRowCount: m.rows.length, transactionId: 'tx-' + Date.now() });
          postStatus(m, 'PAUSED', 'CAMBIO DE TURNO: ' + r, 'PRODUCCION');
          m.employees = []; // set-employees []
          addAction('Cambio de turno', `OT ${o.id} · ${m.nombre} · ${r}`, 'groups', 'orange');
          save(); closeAllDialogs(); toast('Turno cerrado y consumo total registrado correctamente.', 'positive'); render();
        };
        if (miss.length) { missingDialog(miss, doIt); return false; }
        doIt(); } }] });
  }
  function newTurn() {
    const { o, idx, p, m } = ctx();
    employeeDialog(o, idx, m, () => {
      postStatus(m, 'PRODUCCION', 'Inicio de nuevo turno', 'PAUSED');
      addAction('Inicio de nuevo turno', `OT ${o.id} · ${p.linea_new}`, 'groups', 'info');
      save(); toast('Nuevo turno iniciado correctamente.', 'positive'); render();
    }, true);
  }
  function finishDialog() {
    const { p } = ctx(); const fields = fieldsFor(p.linea_new);
    openDialog({ title: 'Finalizar ' + esc(p.linea_new), cls: 'wide', body: `<p>Ingrese la producción y los desperdicios correspondientes al último turno de esta máquina.</p><div class="grid-fields">${fieldsHTML(fields, 'f_')}</div><div class="field-error" id="finErr" role="alert"></div>`,
      actions: [{ label: 'Cerrar' }, { label: 'Finalizar máquina', cls: 'positive', onClick: (d) => {
        const { out, err: bad } = readFields(d.el, fields); if (bad) { d.el.querySelector('#finErr').textContent = 'Cantidad inválida: ' + bad; return false; }
        const { o, idx, m } = ctx(); const miss = missingArticles(o, idx, m);
        const doIt = () => {
          // totales = suma de turnos anteriores + último turno (finish-machine-production.query.ts)
          const prev = consumptionTotals(m); const totals = {}; fields.forEach((f) => { totals[f.key] = r6((prev[f.key] || 0) + (out[f.key] || 0)); });
          m.processData = totals;
          postStatus(m, 'FINISHED', '', 'PRODUCCION');
          addSnap(m, 'final-consumption-added', { finalConsumption: totals, finalConsumptionMode: 'cumulative', shiftEndRowCount: m.rows.length });
          addAction('Máquina finalizada', `OT ${o.id} · ${m.nombre}`, 'flag', 'positive');
          if (allFinished(o)) o.status = 'completado'; // simulado: el backend marca la OT completada
          save(); closeAllDialogs(); toast('Producción finalizada correctamente.', 'positive'); render();
        };
        if (miss.length) { missingDialog(miss, doIt); return false; }
        doIt(); } }] });
  }
  function addRowDialog() {
    const { o, idx } = ctx(); const opts = requiredArticles(o, idx);
    openDialog({ title: 'Agregar registro', body: `<label class="field"><span>Producto</span><select id="rowArt">${opts.map((a) => `<option>${esc(a)}</option>`).join('')}</select></label>
      <label class="field"><span>Lote</span><input id="rowBatch"></label>
      <label class="field"><span>Cantidad inicial</span><input id="rowIni" inputmode="decimal"><small>Cantidad disponible al iniciar el uso del lote</small></label>
      <label class="field"><span>Cantidad final</span><input id="rowFin" inputmode="decimal"><small>Cantidad restante después del consumo</small></label>
      <div class="preview">Consumo real calculado: <strong id="rowPrev">0</strong></div><div class="field-error" id="rowErr" role="alert"></div>`,
      onMount: (d, el) => { const upd = () => { const a = parseAmount(el.querySelector('#rowIni').value), b = parseAmount(el.querySelector('#rowFin').value); el.querySelector('#rowPrev').textContent = !isNaN(a) && !isNaN(b) ? fmtQty(a - b) : '0'; }; el.addEventListener('input', upd); },
      actions: [{ label: 'Cerrar' }, { label: 'Guardar consumo', cls: 'primary', onClick: (d) => {
        const el = d.el; const err = el.querySelector('#rowErr'); const batch = el.querySelector('#rowBatch').value.trim();
        const a = parseAmount(el.querySelector('#rowIni').value), b = parseAmount(el.querySelector('#rowFin').value);
        if (!batch) { err.textContent = 'Lote: Campo requerido'; return false; }
        if (isNaN(a) || isNaN(b)) { err.textContent = 'Ingrese cantidades válidas.'; return false; }
        if (b > a) { err.textContent = 'La cantidad final debe ser menor o igual a la inicial'; return false; }
        const { m } = ctx(); m.rows.push({ article: el.querySelector('#rowArt').value, batch, initialWeight: a, finalWeight: b, consumed: r6(a - b) });
        addSnap(m, 'input-added', { consumptionInputRows: m.rows.map((r) => ({ ...r })) });
        save(); toast('Consumo registrado correctamente.', 'positive'); setTimeout(render); } }] });
  }
  function employeeDialog(o, idx, m, after, required) {
    const sel = new Set(assigned(o, idx, m).map(Number));
    const list = () => db().employees;
    openDialog({ title: 'Seleccionar empleados', body: `<input class="main-search" type="search" placeholder="Buscar empleados" aria-label="Buscar empleados" id="empQ"><ul class="check-list" id="empList">${list().map((e) => `<li><label><input type="checkbox" value="${e.id}" ${sel.has(e.id) ? 'checked' : ''}> ${esc(e.name)} <span class="caption">${esc(e.maquina_name)}</span></label></li>`).join('')}</ul><div class="field-error" id="empErr" role="alert"></div>`,
      onMount: (d, el) => el.querySelector('#empQ').addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); el.querySelectorAll('#empList li').forEach((li) => { li.hidden = !li.textContent.toLowerCase().includes(q); }); }),
      actions: [{ label: 'Cerrar' }, { label: 'Confirmar', cls: 'primary', onClick: (d) => {
        const ids = [...d.el.querySelectorAll('#empList input:checked')].map((x) => Number(x.value));
        if (!ids.length) { d.el.querySelector('#empErr').textContent = 'Seleccione al menos un empleado.'; return false; }
        if (m) { m.employees = ids; addSnap(m, 'employees-assigned', { assignedEmployees: ids.slice() }); } else db().preEmployees[preKey(o, idx)] = ids;
        save(); if (after) setTimeout(after); else { toast('Empleados asignados correctamente.', 'positive'); setTimeout(render); } } }] });
  }
  function overpassDialog(key, article) {
    const { m } = ctx(); const cur = m.overpass[key] || '';
    openDialog({ title: 'Seleccionar motivo', cls: 'wide', body: `<div class="caption">${esc(article)}</div><div class="inline-input"><input id="opFree" placeholder="Buscar o especificar otro motivo" aria-label="Buscar o especificar otro motivo"><button type="button" class="btn flat sm" id="opFreeOk">Confirmar este motivo</button></div>
      <div id="opCats">${OVERPASS_CATS.map(([c, l]) => `<fieldset><legend>${esc(c)}</legend>${l.map((r) => `<label class="chk"><input type="checkbox" value="${esc(r)}" ${cur.split('; ').includes(r) ? 'checked' : ''}> ${esc(r)}</label>`).join('')}</fieldset>`).join('')}</div><div class="field-error" id="opErr" role="alert"></div>`,
      onMount: (d, el) => {
        el.querySelector('#opFree').addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); el.querySelectorAll('#opCats .chk').forEach((x) => { x.hidden = !x.textContent.toLowerCase().includes(q); }); });
        el.querySelector('#opFreeOk').addEventListener('click', () => { const v = el.querySelector('#opFree').value.trim(); if (!v) { el.querySelector('#opErr').textContent = 'Ingrese un motivo.'; return; } setReason(key, v); d.close(); });
      },
      actions: [{ label: 'Cerrar' }, { label: 'Confirmar', cls: 'primary', onClick: (d) => { const v = [...d.el.querySelectorAll('#opCats input:checked')].map((x) => x.value).join('; '); if (!v) { d.el.querySelector('#opErr').textContent = 'Seleccione al menos un motivo.'; return false; } setReason(key, v); } }] });
  }
  function setReason(key, reason) {
    const { m } = ctx(); m.overpass[key] = reason;
    addSnap(m, 'justification-added', { overpassJustifications: { ...m.overpass }, reason }); // justification-added
    save(); toast('Justificación registrada.', 'positive'); setTimeout(render);
  }
  // ProductionPauseTimer.vue (persistente mientras PRODUCTION_PAUSE)
  function ensurePauseTimer() {
    const onDetail = /^#\/orders\/\d+/.test(location.hash) && user;
    const c = onDetail ? ctx() : null; const active = c && c.m && pauseType(c.m) === 'PRODUCTION_PAUSE' && isEditable(c.o);
    const existing = dialogs.find((d) => d.el.querySelector('.pause-timer'));
    let mini = document.getElementById('pauseMini');
    if (!active) { existing && existing.close(); mini && mini.remove(); return; }
    const reason = lastLog(c.m).motivo.replace(/^PAUSA DE PRODUCCIÓN:\s*/, '');
    if (pauseMinimized) {
      existing && existing.close();
      if (!mini) { mini = document.createElement('div'); mini.id = 'pauseMini'; mini.className = 'pause-mini'; mini.innerHTML = `${ic('pause_circle')}<span id="pmTime"></span><button class="btn blue9 sm" id="pmResume">Reanudar</button><button class="btn flat sm" id="pmMax" aria-label="Mostrar temporizador">${ic('expand_less')}</button>`; document.body.appendChild(mini);
        mini.querySelector('#pmResume').onclick = resume; mini.querySelector('#pmMax').onclick = () => { pauseMinimized = false; ensurePauseTimer(); }; }
      tick(); return;
    }
    mini && mini.remove();
    if (existing) return;
    openDialog({ persistent: true, title: 'Producción en pausa', body: `<div class="pause-timer">${ic('pause_circle', 'big-pause')}<div class="bold">${esc(c.m.nombre)}</div><div class="caption">Motivo de la pausa</div><div>${esc(reason)}</div><div class="caption">Tiempo transcurrido</div><div class="big-time" id="pauseElapsed">00:00:00</div></div>`,
      actions: [{ label: 'Minimizar', cls: 'outline grey', onClick: () => { pauseMinimized = true; setTimeout(ensurePauseTimer); } }, { label: 'Reanudar producción', cls: 'blue9', onClick: () => { setTimeout(resume); } }] });
    tick();
  }
  function tick() {
    if (!user || !/^#\/orders\/\d+/.test(location.hash)) return;
    const c = ctx(); if (!c.m) return; const t = times(c.m);
    const set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
    set('tTotal', hms(t.total)); set('tPaused', hms(t.paused)); set('tEff', hms(t.effective));
    if (pauseType(c.m) === 'PRODUCTION_PAUSE') { const el = hms(Date.now() - lastLog(c.m).fecha_hora); set('pauseElapsed', el); set('pmTime', el); }
  }
  setInterval(tick, 1000);

  /* ---------- Historial de OT (OrderHistoryDialog.vue) — derivado de registros locales (simulado) ---------- */
  const EV = { OT_RECEIVED: ['cloud', 'blue'], EMPLOYEES_ASSIGNED: ['groups', 'indigo'], MACHINE_STARTED: ['play_circle', 'cyan'], MACHINE_PRODUCTION_STARTED: ['factory', 'primary'], MACHINE_PAUSED: ['pause_circle', 'orange'], MACHINE_RESUMED: ['play_arrow', 'teal'], SHIFT_CHANGED: ['swap_horiz', 'deep-orange'], MACHINE_FINISHED: ['flag', 'green'], CONSUMPTION_REGISTERED: ['inventory_2', 'purple'], FINAL_CONSUMPTION_REGISTERED: ['assignment', 'deep-purple'], JUSTIFICATION_REGISTERED: ['description', 'amber'], OT_COMPLETED: ['task_alt', 'positive'] };
  function orderEvents(o) {
    const ev = [];
    db().machines.filter((m) => m.orderId === o.id).forEach((m) => {
      m.logs.forEach((l) => {
        const t = l.estado === 'STARTED' ? ['MACHINE_STARTED', 'Máquina preparada'] : l.estado === 'FINISHED' ? ['MACHINE_FINISHED', 'Máquina finalizada'] : l.estado === 'PAUSED' ? (/^CAMBIO DE TURNO/.test(l.motivo) ? ['SHIFT_CHANGED', 'Cambio de turno'] : ['MACHINE_PAUSED', 'Producción pausada']) : (/^Reanudación/.test(l.motivo) ? ['MACHINE_RESUMED', 'Producción reanudada'] : ['MACHINE_PRODUCTION_STARTED', 'Producción iniciada']);
        ev.push({ event_type: t[0], event_label: t[1], event_at: l.fecha_hora, performed_by: l.performed_by, machine: m.nombre, detail: l.motivo ? 'Motivo / justificación: ' + l.motivo : '' });
      });
      m.snaps.forEach((s) => {
        const t = { 'input-added': ['CONSUMPTION_REGISTERED', 'Consumo registrado'], 'employees-assigned': ['EMPLOYEES_ASSIGNED', 'Empleados asignados'], 'justification-added': ['JUSTIFICATION_REGISTERED', 'Justificación registrada'], 'shift-consumption-added': ['CONSUMPTION_REGISTERED', 'Consumo registrado por cambio de turno'], 'final-consumption-added': ['FINAL_CONSUMPTION_REGISTERED', 'Consumo final registrado'] }[s.actionType];
        const detail = s.actionType === 'employees-assigned' ? 'Empleados asignados: ' + (s.data.assignedEmployees.map(empName).join(', ') || '—') : s.actionType === 'input-added' ? (() => { const r = s.data.consumptionInputRows.at(-1); return r ? `${r.article} · Lote ${r.batch} · ${fmtQty(r.consumed)}` : ''; })() : s.actionType === 'justification-added' ? 'Motivo / justificación: ' + s.data.reason : '';
        ev.push({ event_type: t[0], event_label: t[1], event_at: s.datetime, performed_by: s.captured_by, machine: m.nombre, detail });
      });
    });
    if (allFinished(o)) { const at = Math.max(...ev.map((e) => e.event_at)); ev.push({ event_type: 'OT_COMPLETED', event_label: 'OT completada', event_at: at + 1, performed_by: 'sistema', machine: '', detail: '' }); }
    return ev.sort((a, b) => b.event_at - a.event_at);
  }
  function historyDialog(id) {
    const o = orderById(id); const ev = orderEvents(o);
    openDialog({ title: `Historial de la OT ${o.id}`, cls: 'wide', body: `<div class="hist-chips"><span class="chip grey">${ev.length} eventos</span><span class="chip grey">OT ID: ${o.id}</span><span class="caption">${esc(o.subject)}</span><span class="tag-sim">simulado</span></div>
      <ul class="hist-list">${ev.map((e) => `<li><span class="avatar sm c-${EV[e.event_type][1]}">${ic(EV[e.event_type][0])}</span><div class="grow"><div class="bold">${esc(e.event_label)}${e.machine ? ` · <span class="caption">${esc(e.machine)}</span>` : ''}</div>${e.detail ? `<div class="caption">${esc(e.detail)}</div>` : ''}<div class="caption">Usuario: ${esc(e.performed_by)} · ${fmtDT(e.event_at)}</div></div></li>`).join('')}</ul>`,
      actions: [{ label: 'Exportar ', cls: 'flat', onClick: () => { exportCsv(o.id); return false; } }, { label: 'Cerrar', cls: 'primary' }] });
  }
  function exportCsv(id) {
    const o = orderById(id); const rows = [['OT', 'Máquina', 'Evento', 'Fecha', 'Usuario', 'Detalle']];
    orderEvents(o).reverse().forEach((e) => rows.push([o.id, e.machine, e.event_label, fmtDT(e.event_at), e.performed_by, e.detail]));
    db().machines.filter((m) => m.orderId === o.id).forEach((m) => { const tot = consumptionTotals(m); fieldsFor(m.nombre).forEach((f) => rows.push([o.id, m.nombre, 'Consumo total', '', '', f.label + ': ' + fmtQty(tot[f.key] || 0)])); m.rows.forEach((r) => rows.push([o.id, m.nombre, 'Consumo real', '', '', `${r.article} | ${r.batch} | ${r.initialWeight} | ${r.finalWeight} | ${r.consumed}`])); });
    const csv = '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `OT_${o.so_number}_registro_completo.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Exportación simulada: se descargó un CSV (el original genera un Excel en el servidor).', 'info');
  }

  /* ---------- Render + eventos ---------- */
  function render() {
    if (!user) { closeAllDialogs(); app.innerHTML = viewLogin(); return; }
    const m = location.hash.match(/^#\/orders\/(\d+)/);
    if (m) {
      const o = orderById(m[1]);
      if (!o || flowStatus(o) === 'hidden') { history.replaceState(null, '', '#/'); return render(); }
      app.innerHTML = viewDetail(o); ensurePauseTimer(); return;
    }
    closeAllDialogs(); app.innerHTML = viewDashboard();
  }
  window.addEventListener('hashchange', () => { detailTab = 'product'; pauseMinimized = false; render(); window.scrollTo(0, 0); });

  app.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form="login"]'); if (!f) return; e.preventDefault();
    const un = f.username.value.trim(), pw = f.password.value; const err = f.querySelector('#loginErr');
    if (!un || !pw) { err.textContent = 'Campo requerido'; return; }
    const u = USERS.find((x) => x.username === un && x.password === pw);
    if (!u) { err.textContent = 'Usuario o contraseña incorrectos.'; return; }
    user = { ...u }; modules.active = 'orders'; history.replaceState(null, '', '#/'); render();
  });
  app.addEventListener('input', (e) => {
    const k = e.target.dataset.input; if (!k) return; modules[k] = e.target.value;
    const pos = e.target.selectionStart; render(); const n = app.querySelector(`[data-input="${k}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {} }
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act;
    const sb = () => app.querySelector('.dashboard');
    switch (a) {
      case 'pick-user': { const u = USERS.find((x) => x.username === b.dataset.u); app.querySelector('#username').value = u.username; app.querySelector('#password').value = u.password; break; }
      case 'module': modules.active = b.dataset.m; render(); { const h = app.querySelector('.section-title'); h && h.setAttribute('tabindex', '-1'); h && h.focus(); } break;
      case 'drawer': sb().classList.add('drawer-open'); b.setAttribute('aria-expanded', 'true'); app.querySelector('.menu-item.active').focus(); break;
      case 'drawer-close': sb().classList.remove('drawer-open'); break;
      case 'logout': user = null; history.replaceState(null, '', '#/'); render(); break;
      case 'filter': modules.filter = b.dataset.f; render(); break;
      case 'open-order': location.hash = '#/orders/' + b.dataset.id; break;
      case 'toggle-ot': modules.expanded[b.dataset.id] = !modules.expanded[b.dataset.id]; render(); app.querySelector(`[data-act="toggle-ot"][data-id="${b.dataset.id}"]`).focus(); break;
      case 'history-dialog': historyDialog(b.dataset.id); break;
      case 'export': exportCsv(b.dataset.id); break;
      case 'crm': toast('Simulado: "Ver Stock CRM" abre un resumen del CRM en el sistema original; no disponible en la demo.', 'info'); break;
      case 'back': location.hash = '#/'; break;
      case 'tab': detailTab = b.dataset.t; render(); app.querySelector(`[data-act="tab"][data-t="${detailTab}"]`).focus(); break;
      case 'timeline': timelineOpen = !timelineOpen; render(); app.querySelector('[data-act="timeline"]').focus(); break;
      case 'employees': { const { o, idx, m } = ctx(); employeeDialog(o, idx, m); break; }
      case 'main': { const st = statusOf(ctx().m); if (!st || st === 'STARTED') startProduction(); else if (st === 'PRODUCCION') finishDialog(); break; }
      case 'pause': pauseDialog(); break;
      case 'resume': resume(); break;
      case 'shift': shiftDialog(); break;
      case 'new-turn': newTurn(); break;
      case 'add-row': addRowDialog(); break;
      case 'overpass': overpassDialog(b.dataset.key, b.dataset.article); break;
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const d = app.querySelector('.dashboard.drawer-open'); if (d) d.classList.remove('drawer-open'); } });

  window.__bolpar = { db, flowStatus: (id, u) => flowStatus(orderById(id), u ? USERS.find((x) => x.username === u) : user), times, consumptionTotals, machineFor, orderById, parseAmount, formatMoney, fmtQty, checkpoint, completedOrders, statusOf };
  render();
})();
