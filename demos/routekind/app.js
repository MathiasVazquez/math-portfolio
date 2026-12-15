/* Demo RouteKind — réplica del frontend Quasar (nuevo-front) con estado local.
   Fuentes: MainLayout.vue, DashboardPage.vue, PedidosPage.vue, FacturacionPage.vue, ClientsPage.vue, ProductosPage.vue,
   AlmacenesPage.vue, UsuariosPage.vue, ConfiguracionPage.vue, VisitasPage.vue (+ capturas 04/05 de la versión desplegada)
   y backend books_routes.py / operations_routes.py. */
(function () {
  const { esc } = DemoShell;
  const $ = (id) => document.getElementById(id);
  const { store } = DemoShell.init({
    id: 'routekind', name: 'RouteKind', seed: RK_SEED,
    notes: [
      'En el original los clientes, productos, pedidos y facturas se sincronizan con Zoho Books; aquí son datos locales ficticios.',
      'El mapa operativo es un plano esquemático: no usa geolocalización ni mapas reales.',
      'Mapa operativo, Choferes y Viajes y entregas se reconstruyeron a partir de capturas de la versión desplegada.'
    ],
    onReset: () => { notify('Datos de la demostración restablecidos.', 'positive'); location.hash = '#/app'; render(); }
  });
  const db = () => store.data;
  const save = () => store.save();

  /* ---------- Formato (utils/format.js) ---------- */
  const money = (n) => new Intl.NumberFormat('es-PY', { style: 'currency', currency: 'PYG', maximumFractionDigits: 0 }).format(n || 0);
  const fdate = (iso) => { if (!iso) return '-'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const initials = (s) => String(s || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const today = () => DemoShell.isoToday();
  const nowTime = () => new Date().toTimeString().slice(0, 5);

  /* Estados de factura (books_routes.py:128-149): paid→Pagada, overdue→Vencida, void→Anulada, sent/unpaid/partially_paid→Pendiente, otro→capitalizado */
  const invStatus = (raw) => ({ paid: 'Pagada', overdue: 'Vencida', void: 'Anulada', sent: 'Pendiente', unpaid: 'Pendiente', partially_paid: 'Pendiente' }[raw] || raw.charAt(0).toUpperCase() + raw.slice(1));
  const orderChip = (s) => (s === 'Entregado' ? 'success' : s === 'En ruta' ? 'info' : 'warning'); // DashboardPage.vue:197
  const ROUTE_STATES = ['Pendiente', 'En ruta', 'Entregado'];
  const VISIT_STATES = ['Pendiente', 'En curso', 'Completada'];
  const driver = (id) => db().users.find((u) => u.id === id);
  const drivers = () => db().users.filter((u) => u.role === 'mobile');

  /* ---------- Notificaciones (Quasar Notify) ---------- */
  function notify(msg, type = 'positive') {
    const n = document.createElement('div');
    n.className = 'rk-toast ' + type; n.textContent = msg;
    $('notify').appendChild(n);
    setTimeout(() => n.classList.add('out'), 2600); setTimeout(() => n.remove(), 3000);
  }

  /* ---------- Diálogos ---------- */
  function openDialog(title, body, actions, { wide = false, onMount } = {}) {
    const root = $('modalRoot');
    root.innerHTML = `<div class="rk-backdrop" data-close><div class="rk-dialog ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="dlgT">
      <div class="rk-dlg-head"><h2 id="dlgT">${title}</h2><button class="rk-icon-btn sm" data-close aria-label="Cerrar">${ic('close')}</button></div>
      <div class="rk-dlg-body">${body}</div><div class="rk-dlg-actions">${actions}</div></div></div>`;
    const dlg = root.querySelector('.rk-dialog');
    const prev = document.activeElement;
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); };
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.dshell-modal')) close(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.rk-backdrop').addEventListener('click', (e) => { if (e.target.closest('[data-close]') && (e.target.matches('[data-close]') || e.target.closest('button[data-close]'))) close(); });
    (dlg.querySelector('input, select, textarea, button:not([data-close])') || dlg).focus();
    onMount && onMount(dlg, close);
    return { dlg, close };
  }

  /* ---------- Layout ---------- */
  const MENU = [
    ['PRINCIPAL', [['dashboard', 'Dashboard', 'grid_view', '#/app'], ['clientes', 'Clientes', 'people_outline', '#/app/clientes'], ['pedidos', 'Pedidos', 'receipt_long', '#/app/pedidos'], ['productos', 'Productos', 'inventory_2', '#/app/productos'], ['facturacion', 'Facturación', 'request_quote', '#/app/facturacion']]],
    ['OPERACIONES', [['almacenes', 'Almacenes', 'warehouse', '#/app/almacenes'], ['visitas', 'Visitas', 'map', '#/app/visitas'], ['usuarios', 'Usuarios', 'manage_accounts', '#/app/usuarios']]]
  ];
  function sidebar(active) {
    return `<div class="rk-brand"><span class="rk-brand-icon">${ic('local_shipping')}</span><span><strong>RouteKind</strong><small>Business Platform</small></span></div>
      <div class="rk-company"><span class="rk-company-icon">${ic('domain')}</span><span><small>EMPRESA</small><strong>${esc(db().company.tradeName)}</strong></span>${ic('expand_more', 'rk-company-chev')}</div>
      <nav class="rk-nav">${MENU.map(([label, items]) => `<div class="rk-menu-label">${label}</div>${items.map(([k, l, i, h]) => `<a href="${h}" class="rk-item ${active === k ? 'menu-active' : ''}" ${active === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></a>`).join('')}`).join('')}</nav>
      <div class="rk-nav-bottom"><a href="#/app/configuracion" class="rk-item ${active === 'configuracion' ? 'menu-active' : ''}">${ic('settings')}<span>Configuración</span></a><a href="#/login" class="rk-item rk-logout">${ic('logout')}<span>Cerrar sesión</span></a></div>`;
  }
  const head = (title, sub, actions = '') => `<div class="rk-page-head"><div><h1>${title}</h1><p>${sub}</p></div><div class="rk-head-actions">${actions}</div></div>`;
  const btn = (label, icon, attrs = '', cls = 'primary') => `<button class="rk-btn ${cls}" ${attrs}>${icon ? ic(icon) : ''}<span>${label}</span></button>`;
  const refreshBtn = () => btn('Actualizar', 'refresh', 'data-act="refresh"', 'outline');
  const sumCard = (label, value, icon, color) => `<div class="rk-card rk-sum"><span class="rk-tile ${color}">${ic(icon)}</span><div><small>${label}</small><strong>${value}</strong></div></div>`;
  const empty = (t) => `<div class="rk-empty">${t}</div>`;
  const sel = (name, opts, value, label, attrs = '') => `<label class="rk-field"><span>${label}</span><select name="${name}" ${attrs}>${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></label>`;
  const inp = (name, label, value = '', attrs = '') => `<label class="rk-field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`;

  /* ---------- Estado de filtros por página (no persistente) ---------- */
  const ui = { pedidosQ: '', pedidosEstado: 'Todos', factQ: '', factEstado: 'Todos', cliQ: '', prodCat: 'Todas', visQ: '', visChofer: '', visEstado: '', visFecha: '', focusVisit: null };

  /* ---------- Páginas ---------- */
  const pages = {
    dashboard() {
      const d = db(); const ym = today().slice(0, 7);
      // books_routes.py:466-520 — ventas del mes = facturas no anuladas del mes
      const monthSales = d.invoices.filter((i) => i.raw !== 'void' && i.date.startsWith(ym)).reduce((a, i) => a + i.total, 0);
      const pending = d.orders.filter((o) => o.status === 'Pendiente').length;
      const recent = [...d.orders].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5);
      const kpi = (icon, color, val, title, desc) => `<div class="rk-card rk-kpi"><div class="rk-kpi-top"><span class="rk-tile ${color}">${ic(icon)}</span>${ic('trending_up', 'rk-trend')}</div><strong class="rk-kpi-val">${val}</strong><b>${title}</b><small>${desc}</small></div>`;
      return head('Dashboard', 'Resumen general de las operaciones de tu empresa.', btn('Nuevo pedido', 'add', 'data-act="newOrder"')) + `
        <div class="rk-grid4">
          ${kpi('payments', 'blue', money(monthSales), 'Ventas del mes', 'Facturación registrada en Zoho Books')}
          ${kpi('receipt_long', 'purple', d.orders.length, 'Pedidos', `${pending} pedidos pendientes`)}
          ${kpi('groups', 'green', d.customers.length, 'Clientes', 'Contactos de Zoho Books')}
          ${kpi('inventory_2', 'orange', d.products.length, 'Productos', 'Artículos de Zoho Books')}
        </div>
        <div class="rk-dash-row">
          <div class="rk-card rk-table-card"><div class="rk-card-head"><div><h3>Pedidos recientes</h3><small>Últimos movimientos registrados</small></div><a class="rk-link" href="#/app/pedidos">Ver todos</a></div>
            <div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Total</th></tr></thead><tbody>
            ${recent.map((o) => `<tr><td><b>#${o.id}</b></td><td>${esc(o.client)}</td><td><span class="status ${orderChip(o.status)}">${o.status}</span></td><td>${money(o.total)}</td></tr>`).join('')}</tbody></table></div></div>
          <div class="rk-card"><div class="rk-card-head"><div><h3>Actividad reciente</h3><small>Últimas acciones del sistema</small></div></div><div class="rk-activity-empty" aria-label="Sin actividad"></div></div>
        </div>`;
    },

    clientes() {
      const q = ui.cliQ.toLowerCase();
      const list = db().customers.filter((c) => (c.name + c.ruc + c.city).toLowerCase().includes(q));
      return head('Clientes', 'Clientes comerciales sincronizados con Zoho Books.', refreshBtn() + btn('Nuevo cliente', 'add', 'data-act="newCustomer"')) + `
        <div class="rk-card rk-table-card"><div class="rk-filters"><label class="rk-search">${ic('search')}<input id="cliQ" data-filter="cliQ" placeholder="Buscar cliente..." value="${esc(ui.cliQ)}" aria-label="Buscar cliente"></label></div>
        <div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>CLIENTE</th><th>RUC</th><th>TELÉFONO</th><th>CIUDAD</th><th>ESTADO</th><th>ÚLTIMA COMPRA</th></tr></thead><tbody>
        ${list.map((c) => `<tr><td><div class="rk-client"><span class="rk-av">${initials(c.name)}</span><b>${esc(c.name)}</b></div></td><td>${esc(c.ruc || '-')}</td><td>${esc(c.phone)}</td><td>${esc(c.city)}</td><td><span class="status ${c.status === 'Activo' ? 'success' : 'inactive'}">${c.status}</span></td><td>${fdate(c.lastPurchase)}</td></tr>`).join('')}
        </tbody></table>${list.length ? '' : empty('No se encontraron clientes.')}</div></div>`;
    },

    pedidos() {
      const d = db(); const q = ui.pedidosQ.toLowerCase();
      const list = [...d.orders].sort((a, b) => b.id.localeCompare(a.id)).filter((o) => (ui.pedidosEstado === 'Todos' || o.status === ui.pedidosEstado) && (o.id + ' ' + o.client).toLowerCase().includes(q));
      const c = (s) => d.orders.filter((o) => o.status === s).length;
      return head('Pedidos', 'Pedidos de venta sincronizados con Zoho Books y seguimiento de entrega en RouteKind.', refreshBtn() + btn('Nuevo pedido', 'add', 'data-act="newOrder"')) + `
        <div class="rk-grid4">${sumCard('Total pedidos', d.orders.length, 'receipt_long', 'blue')}${sumCard('Pendientes', c('Pendiente'), 'schedule', 'orange')}${sumCard('En ruta', c('En ruta'), 'local_shipping', 'purple')}${sumCard('Entregados', c('Entregado'), 'check_circle', 'green')}</div>
        <div class="rk-card rk-table-card">
          <div class="rk-filters"><label class="rk-search">${ic('search')}<input id="pedQ" data-filter="pedidosQ" placeholder="Buscar pedido o cliente..." value="${esc(ui.pedidosQ)}" aria-label="Buscar pedido o cliente"></label>
            <label class="rk-outlined"><small>Estado</small><select data-filter="pedidosEstado" aria-label="Estado">${['Todos', ...ROUTE_STATES].map((s) => `<option ${s === ui.pedidosEstado ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
          <div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>PEDIDO</th><th>CLIENTE</th><th>FECHA</th><th>ESTADO RUTA</th><th>TOTAL</th><th>ORDEN COMPRA</th></tr></thead><tbody>
          ${list.map((o) => `<tr><td><b>${o.id}</b></td><td><div class="rk-client"><span class="rk-av">${initials(o.client)}</span><div><b>${esc(o.client)}</b><small>${esc(o.ruc || 'Sin RUC operativo')}</small></div></div></td><td>${fdate(o.date)}</td>
            <td><select class="rk-inline-select" data-route-status="${o.id}" aria-label="Estado de ruta de ${o.id}">${ROUTE_STATES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
            <td>${money(o.total)}</td><td>${esc(o.purchaseOrderNumber || '-')}</td></tr>`).join('')}</tbody></table>${list.length ? '' : empty('No hay pedidos para los filtros seleccionados.')}</div>
        </div>`;
    },

    productos() {
      const cats = ['Todas', ...new Set(db().products.map((p) => p.category))];
      const list = db().products.filter((p) => ui.prodCat === 'Todas' || p.category === ui.prodCat);
      return head('Productos', 'Catálogo de artículos sincronizado con Zoho Books.', refreshBtn() + btn('Nuevo producto', 'add', 'data-act="newProduct"')) + `
        <div class="rk-card rk-table-card"><div class="rk-filters"><label class="rk-outlined"><small>Categoría</small><select data-filter="prodCat" aria-label="Categoría">${cats.map((c) => `<option ${c === ui.prodCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
        <div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>PRODUCTO</th><th>CÓDIGO</th><th>CATEGORÍA</th><th>PRECIO</th><th>STOCK</th><th>ESTADO</th></tr></thead><tbody>
        ${list.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.code)}</td><td>${esc(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><span class="status ${p.stock > 0 ? 'success' : 'danger'}">${p.stock > 0 ? 'Disponible' : 'Sin stock'}</span></td></tr>`).join('')}
        </tbody></table></div></div>`;
    },

    facturacion() {
      const all = db().invoices.map((i) => ({ ...i, status: invStatus(i.raw) }));
      const q = ui.factQ.toLowerCase();
      const list = all.filter((i) => (ui.factEstado === 'Todos' || i.status === ui.factEstado) && (i.number + ' ' + i.client).toLowerCase().includes(q));
      const valid = all.filter((i) => i.status !== 'Anulada'); // FacturacionPage.vue:78-80
      return head('Facturación', 'Consulta las facturas de Zoho Books desde RouteKind.', refreshBtn()) + `
        <div class="rk-grid4">${sumCard('Total facturas', all.length, 'request_quote', 'blue')}${sumCard('Total facturado', money(valid.reduce((a, i) => a + i.total, 0)), 'payments', 'green')}${sumCard('Saldo pendiente', money(valid.reduce((a, i) => a + i.balance, 0)), 'account_balance_wallet', 'orange')}${sumCard('Vencidas', all.filter((i) => i.status === 'Vencida').length, 'warning_amber', 'red')}</div>
        <div class="rk-card rk-table-card">
          <div class="rk-filters"><label class="rk-search">${ic('search')}<input id="factQ" data-filter="factQ" placeholder="Buscar factura o cliente..." value="${esc(ui.factQ)}" aria-label="Buscar factura o cliente"></label>
            <label class="rk-outlined"><small>Estado</small><select data-filter="factEstado" aria-label="Estado">${['Todos', 'Pagada', 'Pendiente', 'Vencida', 'Anulada'].map((s) => `<option ${s === ui.factEstado ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
          <div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>FACTURA</th><th>CLIENTE</th><th>FECHA</th><th>VENCIMIENTO</th><th>ESTADO</th><th>TOTAL</th><th>SALDO</th></tr></thead><tbody>
          ${list.map((i) => `<tr><td><b>${i.number}</b></td><td>${esc(i.client)}</td><td>${fdate(i.date)}</td><td>${fdate(i.dueDate)}</td><td><span class="rk-inv-status">${i.status}</span></td><td>${money(i.total)}</td><td>${money(i.balance)}</td></tr>`).join('')}
          </tbody></table>${list.length ? '' : empty('No se encontraron facturas.')}</div>
          <div class="rk-banner">${ic('sync')}<span>Las facturas se leen directamente desde Zoho Books. RouteKind no mantiene una copia contable independiente.</span></div>
        </div>`;
    },

    almacenes() {
      return head('Almacenes', 'Ubicaciones de inventario de Zoho Books.', refreshBtn() + btn('Nuevo almacén', 'add', 'data-act="newWarehouse"')) + `
        <div class="rk-grid3">${db().warehouses.map((w) => `<div class="rk-card rk-wh"><span class="rk-tile blue">${ic('warehouse')}</span><h3>${esc(w.name)}</h3><p>${esc(w.location)} · ${esc(w.address)}</p>${btn('Ver inventario', 'inventory_2', `data-act="whInv" data-id="${w.id}"`, 'outline')}</div>`).join('')}</div>`;
    },

    visitas() {
      const d = db();
      const list = filteredVisits();
      const online = d.devices.filter((x) => x.lastSeenMin <= 10).length;
      const c = (s) => list.filter((v) => v.status === s).length;
      const drv = drivers();
      return head('Visitas', 'Seguimiento de choferes, visitas y entregas.', btn('Nueva visita', 'add', 'data-act="newVisit"')) + `
        <div class="rk-grid4">${sumCard('GPS en línea', `${online}/${d.devices.length}`, 'local_shipping', 'blue')}${sumCard('Pendientes', c('Pendiente'), 'schedule', 'orange')}${sumCard('En curso', c('En curso'), 'sync_alt', 'purple')}${sumCard('Completadas', c('Completada'), 'check_circle', 'green')}</div>
        <div class="rk-card rk-vfilters">
          <input id="visQ" data-filter="visQ" placeholder="Buscar cliente, dirección o pedido" value="${esc(ui.visQ)}" aria-label="Buscar cliente, dirección o pedido">
          <select data-filter="visChofer" aria-label="Chofer"><option value="">Chofer</option>${drv.map((u) => `<option value="${u.id}" ${ui.visChofer === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>
          <select data-filter="visEstado" aria-label="Estado"><option value="">Estado</option>${VISIT_STATES.map((s) => `<option ${ui.visEstado === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <label class="rk-outlined"><small>Fecha</small><input type="date" data-filter="visFecha" value="${ui.visFecha}" aria-label="Fecha"></label>
        </div>
        <div class="rk-map-row">
          <div class="rk-card"><div class="rk-card-head plain"><div><h3 class="light">Mapa operativo</h3><small>Posición actual y secuencia de paradas de cada chofer.</small></div><span class="rk-schem">Plano esquemático · demo</span></div>${mapSVG(list)}</div>
          <div class="rk-card rk-drivers"><div class="rk-card-head plain"><div><h3 class="light">Choferes</h3><small>Haz clic en un chofer para verlo individualmente. Vuelve a hacer clic para quitar el filtro.</small></div></div>
            <ul>${drv.map((u) => { const dev = d.devices.find((x) => x.userId === u.id); const n = list.filter((v) => v.responsibleUserId === u.id).length; return `<li><button class="${ui.visChofer === u.id ? 'on' : ''}" data-act="pickDriver" data-id="${u.id}" aria-pressed="${ui.visChofer === u.id}"><span class="rk-av round" style="--dc:${dcolor(u.id)}">${u.name[0]}</span><span class="rk-drv-txt"><b>${esc(u.name)}</b><small>${dev ? 'Última ubicación ' + ago(dev.lastSeenMin) : 'Sin ubicación'}</small></span><span class="rk-drv-n"><b>${n}</b><small>paradas</small></span></button></li>`; }).join('')}</ul></div>
        </div>
        <div class="rk-card rk-table-card" id="viajes"><div class="rk-card-head plain"><div><h3 class="light">Viajes y entregas</h3><small>${ui.visQ || ui.visChofer || ui.visEstado || ui.visFecha ? 'Resultados según los filtros aplicados.' : 'Sin filtros se muestran todos los viajes registrados, incluidos históricos y completados.'}</small></div><span class="rk-count-chip">${list.length} viajes</span></div>
          <div class="rk-table-wrap"><table class="rk-table rk-trips"><thead><tr><th>#</th><th>CHOFER</th><th>CLIENTE</th><th>DIRECCIÓN</th><th>PEDIDO</th><th>FECHA</th><th>ESTADO</th><th>MAPA</th></tr></thead><tbody>
          ${list.map((v, i) => `<tr class="${ui.focusVisit === v.id ? 'sel' : ''}"><td>${i + 1}</td><td>${esc(driver(v.responsibleUserId)?.name || '-')}</td><td><button class="rk-linklike" data-act="visit" data-id="${v.id}"><b>${esc(v.client)}</b></button></td><td class="rk-addr">${esc(v.address)}</td><td>${esc(v.orderId || '-')}</td><td>${v.date}${v.time ? ' ' + v.time : ''}</td>
            <td><span class="rk-badge ${v.status === 'Completada' ? 'pos' : v.status === 'En curso' ? 'pri' : 'ora'}">${v.status}</span></td>
            <td class="nowrap"><button class="rk-map-ic blue" data-act="focusVisit" data-id="${v.id}" aria-label="Ver ${esc(v.client)} en el mapa operativo">${ic('map')}</button><button class="rk-map-ic green" data-act="extMap" aria-label="Abrir en mapa externo">${ic('public')}</button></td></tr>`).join('')}
          </tbody></table>${list.length ? '' : empty('No hay viajes para los filtros seleccionados.')}</div></div>`;
    },

    usuarios() {
      const roleL = { admin: 'Administrador', supervisor: 'Supervisor', vendedor: 'Vendedor', mobile: 'Chofer (móvil)' };
      return head('Usuarios', 'Usuarios del panel y de la aplicación móvil.', btn('Nuevo usuario', 'add', 'data-act="newUser"')) + `
        <div class="rk-card rk-table-card"><div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>USUARIO</th><th>TIPO</th><th>ROL</th><th>ALMACÉN</th><th>ESTADO</th><th>ÚLTIMO ACCESO</th></tr></thead><tbody>
        ${db().users.map((u) => `<tr><td><div class="rk-client"><span class="rk-av">${initials(u.name)}</span><div><b>${esc(u.name)}</b><small>${esc(u.username)}</small></div></div></td><td>${u.type}</td><td>${roleL[u.role]}</td><td>${esc(db().warehouses.find((w) => w.id === u.warehouseId)?.name || '-')}</td><td><span class="status ${u.status === 'Activo' ? 'success' : 'inactive'}">${u.status}</span></td><td>${esc(u.lastAccess || '-')}</td></tr>`).join('')}
        </tbody></table></div></div>`;
    },

    configuracion() {
      const c = db().company;
      return head('Configuración', 'Datos de la empresa y parámetros de facturación.', btn('Guardar cambios', '', 'type="submit" form="cfgForm"')) + `
        <form id="cfgForm" data-form="config" class="rk-cfg">
          <div class="rk-card"><h3>Empresa</h3><div class="rk-form-grid">
            ${inp('name', 'Razón social', c.name, 'required')}${inp('tradeName', 'Nombre comercial', c.tradeName, 'required')}${inp('ruc', 'RUC', c.ruc)}${inp('phone', 'Teléfono', c.phone)}
            ${inp('email', 'Correo electrónico', c.email, 'type="email"')}${inp('web', 'Sitio web', c.web)}${inp('address', 'Dirección', c.address)}${inp('city', 'Ciudad', c.city)}${inp('country', 'País', c.country)}</div></div>
          <div class="rk-card"><h3>Facturación</h3><div class="rk-form-grid">${inp('est', 'Establecimiento', c.est)}${inp('pto', 'Punto de expedición', c.pto)}${inp('timbrado', 'Timbrado', c.timbrado)}</div></div>
        </form>`;
    }
  };

  /* ---------- Visitas: filtros, mapa esquemático ---------- */
  function filteredVisits() {
    const q = ui.visQ.toLowerCase();
    return [...db().visits].sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || ''))).filter((v) =>
      (!q || (v.client + ' ' + v.address + ' ' + (v.orderId || '')).toLowerCase().includes(q)) && (!ui.visChofer || v.responsibleUserId === ui.visChofer) &&
      (!ui.visEstado || v.status === ui.visEstado) && (!ui.visFecha || v.date === ui.visFecha));
  }
  const DCOL = ['#1e88e5', '#e98b26', '#7858db', '#20a16b'];
  const dcolor = (uid) => DCOL[drivers().findIndex((u) => u.id === uid) % DCOL.length] || '#1e88e5';
  const ago = (m) => (m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`);
  function mapSVG(list) {
    const d = db();
    const seqs = drivers().filter((u) => !ui.visChofer || u.id === ui.visChofer).map((u) => {
      const dev = d.devices.find((x) => x.userId === u.id);
      const stops = list.filter((v) => v.responsibleUserId === u.id && v.status !== 'Completada');
      if (!dev || !stops.length) return '';
      const pts = [[dev.x, dev.y], ...stops.map((v) => [v.x, v.y])].map((p) => p.join(',')).join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${dcolor(u.id)}" stroke-width="3" stroke-dasharray="8 6" opacity=".8"/>`;
    }).join('');
    const pins = list.map((v) => { const col = dcolor(v.responsibleUserId); const done = v.status === 'Completada'; const f = ui.focusVisit === v.id;
      return `<g class="rk-pin ${f ? 'focus' : ''}"><title>${esc(v.client)} · ${v.status}</title>${f ? `<circle cx="${v.x}" cy="${v.y}" r="22" fill="${col}" opacity=".18"/>` : ''}<path d="M${v.x} ${v.y} l-9 -16 a10.5 10.5 0 1 1 18 0 z" fill="${done ? '#fff' : col}" stroke="${col}" stroke-width="2.5" transform="translate(0 -4)"/>${done ? `<path d="M${v.x - 4} ${v.y - 24} l3 3 l6 -6" stroke="${col}" stroke-width="2.2" fill="none"/>` : ''}</g>`; }).join('');
    const trucks = drivers().filter((u) => !ui.visChofer || u.id === ui.visChofer).map((u) => { const dev = d.devices.find((x) => x.userId === u.id); if (!dev) return '';
      return `<g><title>${esc(u.name)} · ${ago(dev.lastSeenMin)}</title><circle cx="${dev.x}" cy="${dev.y}" r="15" fill="${dcolor(u.id)}" stroke="#fff" stroke-width="3"/><text x="${dev.x}" y="${dev.y + 5}" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">${u.name[0]}</text></g>`; }).join('');
    return `<svg class="rk-map" viewBox="0 0 1000 560" role="img" aria-label="Plano esquemático con ${list.length} paradas">
      <rect width="1000" height="560" fill="#eef0e6"/>
      <path d="M0 0h260v180H0zM700 380h300v180H700z" fill="#dcebd2"/><path d="M820 0c-30 80 40 150 10 230s-80 120-60 200" stroke="#bcd9ef" stroke-width="34" fill="none"/>
      <g stroke="#fff" stroke-linecap="round" fill="none"><path d="M0 240 C220 220 420 300 1000 250" stroke-width="16"/><path d="M380 0 L460 560" stroke-width="14"/><path d="M0 420 L1000 340" stroke-width="10"/><path d="M640 0 L600 560" stroke-width="10"/><path d="M120 0 L200 560" stroke-width="8"/><path d="M0 110 L1000 70" stroke-width="7"/></g>
      <g stroke="#f6d48a" stroke-width="5" fill="none"><path d="M0 240 C220 220 420 300 1000 250"/></g>
      ${seqs}${pins}${trucks}</svg>`;
  }

  /* ---------- Router ---------- */
  function render() {
    const h = location.hash.replace(/^#/, '') || '/app';
    if (h === '/login') { db().logged = false; save(); }
    if (!db().logged) return renderLogin();
    const key = h === '/app' || h === '/app/' ? 'dashboard' : h.replace('/app/', '');
    const page = pages[key] || pages.dashboard;
    $('layout').hidden = false; document.querySelector('.rk-login')?.remove();
    $('sidebar').innerHTML = sidebar(pages[key] ? key : 'dashboard');
    $('page').innerHTML = page();
    document.title = (key === 'dashboard' ? 'Dashboard' : key.charAt(0).toUpperCase() + key.slice(1)) + ' — RouteKind (demo)';
  }
  function renderLogin() {
    $('layout').hidden = true;
    let l = document.querySelector('.rk-login');
    if (!l) { l = document.createElement('div'); l.className = 'rk-login'; document.body.appendChild(l); }
    l.innerHTML = `<form class="rk-card rk-login-card" data-form="login"><div class="rk-brand dark"><span class="rk-brand-icon">${ic('local_shipping')}</span><span><strong>RouteKind</strong><small>Business Platform</small></span></div>
      <h1>Iniciar sesión</h1><p class="rk-demo-note">Pantalla aproximada (sin captura del original). Usuario <b>admin</b> · contraseña <b>demo1234</b></p>
      ${inp('user', 'Usuario', '', 'required autocomplete="username"')}${inp('pass', 'Contraseña', '', 'type="password" required autocomplete="current-password"')}<button class="rk-btn primary block">Ingresar</button></form>`;
    l.querySelector('input').focus();
  }
  window.addEventListener('hashchange', () => { render(); $('page').scrollTop = 0; closePops(); if (innerWidth < 900) document.body.classList.remove('rk-drawer-open'); });

  /* ---------- Acciones ---------- */
  function orderDialog() {
    const d = db(); let lines = [{ productId: d.products[0].id, qty: 1 }];
    const prod = (id) => d.products.find((p) => p.id === id);
    const linesHTML = () => lines.map((l, i) => `<div class="rk-line"><label class="rk-field grow"><span>Producto *</span><select data-line="${i}" data-k="productId">${d.products.map((p) => `<option value="${p.id}" ${p.id === l.productId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label class="rk-field qty"><span>Cantidad</span><input type="number" min="1" value="${l.qty}" data-line="${i}" data-k="qty"></label><label class="rk-field"><span>Precio</span><input readonly value="${money(prod(l.productId).price)}"></label>
      <button type="button" class="rk-icon-btn sm" data-del-line="${i}" ${lines.length === 1 ? 'disabled' : ''} aria-label="Eliminar línea">${ic('delete')}</button></div>`).join('') +
      `<div class="rk-line-total">Total: <b>${money(lines.reduce((a, l) => a + (l.qty > 0 ? l.qty : 0) * prod(l.productId).price, 0))}</b></div>`;
    const body = `<form id="orderForm" data-form="order" class="rk-form-grid">
      ${sel('customerId', [['', 'Seleccionar cliente'], ...d.customers.filter((c) => c.status === 'Activo').map((c) => [c.id, c.name])], '', 'Cliente *')}
      ${inp('ruc', 'RUC', '', 'readonly')}${inp('date', 'Fecha', today(), 'type="date"')}${sel('warehouseId', d.warehouses.map((w) => [w.id, w.name]), 'W1', 'Almacén / ubicación')}
      ${inp('po', 'Orden de compra', '')}${sel('status', ROUTE_STATES, 'Pendiente', 'Estado de ruta')}
      <div class="rk-lines span2"><h4>Líneas del pedido</h4><div id="lines">${linesHTML()}</div><button type="button" class="rk-btn flat" id="addLine">${ic('add')}<span>Agregar línea</span></button></div></form>`;
    openDialog('Nuevo pedido', body, `<button class="rk-btn flat" data-close>Cancelar</button><button class="rk-btn primary" type="submit" form="orderForm">Crear pedido</button>`, { wide: true, onMount(dlg, close) {
      const f = dlg.querySelector('form'); const redraw = () => { dlg.querySelector('#lines').innerHTML = linesHTML(); };
      f.customerId.addEventListener('change', () => { f.ruc.value = d.customers.find((c) => c.id === f.customerId.value)?.ruc || ''; });
      dlg.querySelector('#addLine').addEventListener('click', () => { lines.push({ productId: d.products[0].id, qty: 1 }); redraw(); });
      dlg.addEventListener('change', (e) => { const el = e.target.closest('[data-line]'); if (!el) return; const l = lines[+el.dataset.line]; l[el.dataset.k] = el.dataset.k === 'qty' ? parseInt(el.value, 10) || 0 : el.value; redraw(); });
      dlg.addEventListener('click', (e) => { const b = e.target.closest('[data-del-line]'); if (b && lines.length > 1) { lines.splice(+b.dataset.delLine, 1); redraw(); } });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        // books_routes.py:299-344
        if (!f.customerId.value) return notify('Selecciona un cliente de Zoho Books', 'negative');
        if (!lines.length) return notify('El pedido debe contener al menos un producto', 'negative');
        const valid = lines.filter((l) => l.productId && l.qty > 0);
        if (!valid.length) return notify('No hay líneas válidas en el pedido', 'negative');
        const c = d.customers.find((x) => x.id === f.customerId.value);
        const ls = valid.map((l) => ({ productId: l.productId, qty: l.qty, price: prod(l.productId).price }));
        const o = { id: 'OV-' + String(store.nextId('order')).padStart(5, '0'), customerId: c.id, client: c.name, ruc: c.ruc, date: f.date.value || today(), status: f.status.value, purchaseOrderNumber: f.po.value.trim(), warehouseId: f.warehouseId.value, lines: ls, total: ls.reduce((a, l) => a + l.qty * l.price, 0) };
        d.orders.push(o); c.lastPurchase = o.date; save(); close(); notify(`Pedido ${o.id} creado.`); location.hash = '#/app/pedidos'; render();
      });
    } });
  }
  function visitDialog(v) {
    const can = { start: v.status === 'Pendiente', complete: v.status !== 'Completada' }; // VisitasPage.vue:479-486
    const body = `<dl class="rk-dl"><dt>Cliente</dt><dd>${esc(v.client)}</dd><dt>Responsable</dt><dd>${esc(driver(v.responsibleUserId)?.name || '-')}</dd><dt>Fecha</dt><dd>${fdate(v.date)} ${v.time || ''}</dd><dt>Dirección</dt><dd>${esc(v.address)}</dd><dt>Pedido</dt><dd>${esc(v.orderId || '-')}</dd><dt>Estado</dt><dd><span class="rk-badge ${v.status === 'Completada' ? 'pos' : v.status === 'En curso' ? 'pri' : 'ora'}">${v.status}</span></dd>${v.checkDate ? `<dt>Registro</dt><dd>${esc(v.checkDate)}</dd>` : ''}</dl>
      ${can.complete ? `<label class="rk-field"><span>Observaciones</span><textarea id="vNotes" rows="3">${esc(v.notes)}</textarea></label>` : v.notes ? `<p><b>Observaciones:</b> ${esc(v.notes)}</p>` : ''}`;
    openDialog('Detalle de visita', body, `<button class="rk-btn flat" data-close>Cerrar</button>${can.start ? `<button class="rk-btn outline" id="vStart">${ic('my_location')}<span>Iniciar visita</span></button>` : ''}${can.complete ? `<button class="rk-btn positive" id="vDone">${ic('check_circle')}<span>Completar</span></button>` : ''}`, { onMount(dlg, close) {
      const stamp = () => today() + ' ' + nowTime();
      // check-in: STATUS "En curso" + CHECK_DATE (operations_routes.py:114-130); complete: "Completada" + notas (132-149). La geolocalización real se omite.
      dlg.querySelector('#vStart')?.addEventListener('click', () => { v.status = 'En curso'; v.checkDate = stamp(); const dev = db().devices.find((x) => x.userId === v.responsibleUserId); if (dev) { dev.x = v.x; dev.y = v.y; dev.lastSeenMin = 0; } save(); close(); notify('Visita iniciada.'); render(); });
      dlg.querySelector('#vDone')?.addEventListener('click', () => { v.status = 'Completada'; v.notes = dlg.querySelector('#vNotes').value.trim(); v.checkDate = stamp(); const dev = db().devices.find((x) => x.userId === v.responsibleUserId); if (dev) { dev.x = v.x; dev.y = v.y; dev.lastSeenMin = 0; } save(); close(); notify('Visita completada.'); render(); });
    } });
  }

  function simpleForm(title, fields, submitLabel, onSubmit) {
    openDialog(title, `<form id="sf" class="rk-form-grid">${fields}</form>`, `<button class="rk-btn flat" data-close>Cancelar</button><button class="rk-btn primary" type="submit" form="sf">${submitLabel}</button>`, { onMount(dlg, close) {
      dlg.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (onSubmit(Object.fromEntries(new FormData(e.target))) !== false) { save(); close(); render(); } });
    } });
  }
  const act = {
    refresh: () => { render(); notify('Datos actualizados.', 'info'); },
    newOrder: orderDialog,
    newCustomer: () => simpleForm('Nuevo cliente', inp('name', 'Nombre / Razón social *', '', 'required') + inp('ruc', 'RUC') + inp('phone', 'Teléfono') + inp('email', 'Correo electrónico', '', 'type="email"') + inp('city', 'Ciudad'), 'Guardar cliente', (f) => {
      const n = store.nextId('customer'); db().customers.push({ id: 'C' + String(n).padStart(3, '0'), name: f.name.trim(), ruc: f.ruc.trim(), phone: f.phone.trim(), email: f.email.trim(), city: f.city.trim() || '-', status: 'Activo', lastPurchase: null, x: 150 + ((n * 137) % 700), y: 80 + ((n * 89) % 400) }); notify('Cliente creado.'); }),
    newProduct: () => simpleForm('Nuevo producto', inp('name', 'Nombre del producto', '', 'required') + inp('code', 'Código', '', 'required') + inp('category', 'Categoría', '', 'required') + inp('price', 'Precio', '', 'type="number" min="0" required') + inp('stock', 'Stock inicial', '0', 'type="number" min="0"') + inp('description', 'Descripción'), 'Guardar producto', (f) => {
      db().products.push({ id: 'P' + String(store.nextId('product')).padStart(3, '0'), name: f.name.trim(), code: f.code.trim(), category: f.category.trim(), price: +f.price, stock: +f.stock || 0, description: f.description }); notify('Producto creado.'); }),
    newWarehouse: () => simpleForm('Nuevo almacén', inp('name', 'Nombre del almacén', '', 'required') + inp('location', 'Ubicación') + inp('address', 'Dirección'), 'Guardar almacén', (f) => {
      db().warehouses.push({ id: 'W' + store.nextId('warehouse'), name: f.name.trim(), location: f.location.trim(), address: f.address.trim() }); notify('Almacén creado.'); }),
    newUser: () => simpleForm('Nuevo usuario', inp('name', 'Nombre completo', '', 'required') + inp('username', 'Usuario', '', 'required') + inp('email', 'Correo', '', 'type="email"') + sel('type', ['Panel', 'Móvil'], 'Panel', 'Tipo de usuario') + sel('role', [['admin', 'Administrador'], ['supervisor', 'Supervisor'], ['vendedor', 'Vendedor'], ['mobile', 'Chofer (móvil)']], 'vendedor', 'Rol') + sel('warehouseId', db().warehouses.map((w) => [w.id, w.name]), 'W1', 'Almacén') + inp('password', 'Contraseña', '', 'type="password" required minlength="4" autocomplete="new-password"'), 'Guardar usuario', (f) => {
      if (db().users.some((u) => u.username === f.username.trim())) { notify('El usuario ya existe.', 'negative'); return false; }
      const id = 'U' + (store.nextId('user')); db().users.push({ id, name: f.name.trim(), username: f.username.trim(), email: f.email.trim(), type: f.type, role: f.role, warehouseId: f.warehouseId, status: 'Activo', lastAccess: null });
      if (f.role === 'mobile') db().devices.push({ userId: id, x: 100 + Math.round(Math.random() * 800), y: 60 + Math.round(Math.random() * 440), lastSeenMin: 60 * 24 * 30 });
      notify('Usuario creado.'); }),
    newVisit: () => simpleForm('Nueva visita',
      sel('customerId', db().customers.map((c) => [c.id, c.name]), '', 'Cliente') + sel('responsibleUserId', drivers().map((u) => [u.id, u.name]), '', 'Responsable') + sel('orderId', [['', 'Sin pedido'], ...db().orders.filter((o) => o.status !== 'Entregado').map((o) => [o.id, `${o.id} · ${o.client}`])], '', 'Pedido') +
      inp('date', 'Fecha', today(), 'type="date" required') + inp('time', 'Hora', '', 'type="time"') + inp('address', 'Dirección') + sel('status', VISIT_STATES, 'Pendiente', 'Estado') + '<label class="rk-field span2"><span>Observaciones</span><textarea name="notes" rows="2"></textarea></label>', 'Guardar visita', (f) => {
        const c = db().customers.find((x) => x.id === f.customerId);
        db().visits.push({ id: 'V' + String(store.nextId('visit')).padStart(3, '0'), customerId: c.id, client: c.name, responsibleUserId: f.responsibleUserId, date: f.date, time: f.time, address: f.address.trim() || `Calle Ficticia s/n, Barrio Demo, ${c.city}`, status: f.status, notes: f.notes.trim(), x: c.x, y: c.y, orderId: f.orderId, checkDate: f.status === 'Pendiente' ? null : today() + ' ' + nowTime() });
        notify('Visita creada.'); }),
    visit: (el) => visitDialog(db().visits.find((v) => v.id === el.dataset.id)),
    pickDriver: (el) => { ui.visChofer = ui.visChofer === el.dataset.id ? '' : el.dataset.id; render(); },
    focusVisit: (el) => { ui.focusVisit = ui.focusVisit === el.dataset.id ? null : el.dataset.id; render(); document.querySelector('.rk-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    extMap: () => notify('En el sistema original abre la ubicación en un mapa externo; deshabilitado en la demo.', 'info'),
    whInv: (el) => {
      const w = db().warehouses.find((x) => x.id === el.dataset.id);
      openDialog(`Inventario · ${esc(w.name)}`, `<div class="rk-table-wrap"><table class="rk-table"><thead><tr><th>PRODUCTO</th><th>CÓDIGO</th><th>STOCK</th><th>ESTADO</th></tr></thead><tbody>${db().products.map((p) => { const s = w.id === 'W1' ? p.stock : Math.floor(p.stock / 3); return `<tr><td>${esc(p.name)}</td><td>${p.code}</td><td>${s}</td><td><span class="status ${s > 0 ? 'success' : 'danger'}">${s > 0 ? 'Disponible' : 'Sin stock'}</span></td></tr>`; }).join('')}</tbody></table></div>`, '<button class="rk-btn flat" data-close>Cerrar</button>', { wide: true });
    }
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (a && act[a.dataset.act]) { e.preventDefault(); act[a.dataset.act](a); }
  });
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-route-status]');
    if (s) { // PUT /orders/<id>/route-status — cualquier estado a cualquier estado (books_routes.py:347-359)
      const o = db().orders.find((x) => x.id === s.dataset.routeStatus);
      if (!ROUTE_STATES.includes(s.value)) return notify('No se pudo actualizar el estado.', 'negative');
      o.status = s.value; save(); notify(`Estado de ${o.id}: ${o.status}`); render(); return;
    }
    const f = e.target.closest('select[data-filter], input[type=date][data-filter]');
    if (f) { ui[f.dataset.filter] = f.value; render(); }
  });
  let tq;
  document.addEventListener('input', (e) => {
    const f = e.target.closest('input[data-filter]:not([type=date])'); if (!f) return;
    ui[f.dataset.filter] = f.value; clearTimeout(tq);
    tq = setTimeout(() => { const id = f.id; const pos = f.selectionStart; render(); const n = $(id); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 150);
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    if (f.dataset.form === 'login') {
      if (v.user.trim() === 'admin' && v.pass === 'demo1234') { db().logged = true; save(); location.hash = '#/app'; render(); }
      else notify('Usuario o contraseña incorrectos.', 'negative');
    }
    if (f.dataset.form === 'config') { Object.assign(db().company, v); save(); notify('Configuración guardada.'); render(); }
  });

  /* Header: menú lateral, notificaciones, usuario */
  $('menuBtn').innerHTML = ic('menu'); $('bellBtn').innerHTML = ic('notifications_none');
  document.querySelector('.rk-chev').innerHTML = ic('expand_more');
  document.querySelectorAll('#userPop [data-ic]').forEach((a) => a.insertAdjacentHTML('afterbegin', ic(a.dataset.ic)));
  $('menuBtn').addEventListener('click', () => document.body.classList.toggle(innerWidth < 900 ? 'rk-drawer-open' : 'rk-mini'));
  const pops = [['bellBtn', 'bellPop'], ['userBtn', 'userPop']];
  function closePops() { pops.forEach(([b, p]) => { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); }); }
  pops.forEach(([b, p]) => $(b).addEventListener('click', (e) => { e.stopPropagation(); const open = $(p).hidden; closePops(); $(p).hidden = !open; $(b).setAttribute('aria-expanded', String(open)); }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.rk-pop-wrap')) closePops(); if (innerWidth < 900 && document.body.classList.contains('rk-drawer-open') && !e.target.closest('.rk-sidebar, #menuBtn')) document.body.classList.remove('rk-drawer-open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closePops(); document.body.classList.remove('rk-drawer-open'); } });

  window.__rk = { db, invStatus, filteredVisits };
  render();
})();
