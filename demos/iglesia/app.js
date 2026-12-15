/* Demo fiel de "Inventario para Iglesia" (en realidad, registro de ofrendas) — versión Flask (app.py + templates/).
   Cada ruta Flask es una ruta hash:
     /login, /registro_ofrenda, /ver_ofrendas, /eliminar_ofrenda/<id>, /confirmar_eliminacion/<id> (POST), /historial, /logout.
   Reglas tomadas del original:
     - login con usuario y contraseña; fallo → página de texto plano "Credenciales incorrectas. Inténtalo de nuevo."
     - sesión de 10 minutos de inactividad (PERMANENT_SESSION_LIFETIME = 600, se renueva en cada petición)
     - fecha de la ofrenda = fecha actual YYYY-MM-DD; lista ORDER BY id DESC; historial ORDER BY fecha DESC
     - eliminar: solo ofrendas propias (si no, vuelve a la lista sin mensaje) y código de seguridad "1234" (visible en pantalla)
     - historial INSERT/DELETE con valor_anterior / valor_nuevo (guardados, no mostrados)
     - format_currency: f"{num:,.2f}" con puntos de miles y coma decimal → "S/. 1.234,50" */
(function () {
  const { esc } = DemoShell;
  const page = document.getElementById('page');
  const SESSION_MS = 600 * 1000;
  const CODIGO_SEGURIDAD = '1234';

  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmtStamp = (d) => `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const pyDict = (o) => o == null ? 'None' : '{' + Object.entries(o).map(([k, v]) => `'${k}': ${typeof v === 'string' ? `'${v}'` : (Number.isInteger(v) && k === 'monto' ? v.toFixed(1) : v)}`).join(', ') + '}';

  /* ---------- Datos ficticios ---------- */
  function seed() {
    const users = [
      { id: 1, username: 'tesorero_demo', password: 'demo1234' },
      { id: 2, username: 'secretaria_demo', password: 'demo1234' }
    ];
    const rows = [
      [1, 120000, '2026-11-02', 2], [2, 64000, '2026-11-09', 1],
      [3, 99000, '2026-11-16', 1], [4, 310250, '2026-11-23', 1], [5, 47000, '2026-11-30', 2],
      [6, 220000, '2026-11-30', 1], [7, 85500.5, '2026-12-07', 2], [8, 150000, '2026-12-07', 1]
    ];
    const historial = []; let hid = 0;
    rows.forEach(([id, monto, fecha, uid]) => historial.push({ id: ++hid, usuario: users[uid - 1].username, fecha: `${fecha} ${pad(9 + (id % 3))}:${pad(10 + id)}:00`, accion: 'INSERT', tabla: 'Ofrendas', registro_id: id, valor_anterior: 'None', valor_nuevo: pyDict({ monto, fecha, usuario_id: uid }) }));
    [[1, 2, '2026-12-01 18:20:00'], [2, 1, '2026-12-01 18:25:00']].forEach(([id, uid, f]) => {
      const r = rows[id - 1];
      historial.push({ id: ++hid, usuario: users[uid - 1].username, fecha: f, accion: 'DELETE', tabla: 'Ofrendas', registro_id: id, valor_anterior: pyDict({ monto: r[1], fecha: r[2], usuario_id: uid }), valor_nuevo: 'None' });
    });
    const ofrendas = rows.slice(2).map(([id, monto, fecha, usuario_id]) => ({ id, monto, fecha, usuario_id }));
    return { users, ofrendas, historial, session: null, _seq: { ofrenda: 8, historial: hid } };
  }

  const { store, confirm } = DemoShell.init({
    id: 'iglesia', name: 'Registro de Ofrendas (Inventario para Iglesia)', seed,
    notes: [
      'Usuarios de prueba: tesorero_demo y secretaria_demo, ambos con contraseña demo1234.',
      'Aunque el proyecto se llama «Inventario», el sistema original registra ofrendas (monto, fecha y usuario), con historial de inserciones y eliminaciones.',
      'Solo se pueden eliminar las ofrendas propias y hay que ingresar el código de seguridad 1234, que el original muestra en pantalla. Con una ofrenda ajena, el original vuelve a la lista sin mostrar ningún mensaje.',
      'La sesión caduca tras 10 minutos de inactividad, como en el original.',
      'Monto: el original normalizaba el valor dos veces (en el navegador y en el servidor), así que «1.500,50» se guardaba como 150050. Para que la demo no muestre montos erróneos, aquí se normaliza una sola vez («1.500,50» → 1500,50). Los montos enteros se guardan igual que en el original. Se mantiene el formateo en vivo del original: al teclear, la coma decimal desaparece; solo se pueden ingresar decimales pegando el valor.'
    ],
    onReset: () => { go('#/login'); }
  });
  const db = () => store.data;
  const currentUser = () => db().session && db().users.find((u) => u.id === db().session.user_id);

  /* ---------- Helpers del original ---------- */
  function formatCurrency(v) {
    const n = Number(v); if (Number.isNaN(n)) return v;
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, 'X').replace(/\./g, ',').replace(/X/g, '.');
  }
  function parseMonto(s) { // demo: una sola normalización (ver nota); igual que app.py:147-153 aplicado al texto visible
    const t = String(s).replace(/\./g, '').replace(',', '.');
    if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(t)) return 0.0; // float() falla → 0.0
    return parseFloat(t);
  }
  function formatNumberInput(input) { // registro_ofrenda.html:36-50, sin cambios
    let value = input.value.replace(/[^0-9,]/g, '');
    const parts = value.split(',');
    let integer = parts[0] || ''; let decimal = parts[1] || '';
    integer = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (decimal.length > 0) decimal = ',' + decimal.slice(0, 2);
    input.value = integer + (decimal ? decimal : '');
  }
  function insertarHistorial(usuario, accion, tabla, registro_id, valor_anterior, valor_nuevo) {
    db().historial.push({ id: store.nextId('historial'), usuario, fecha: fmtStamp(new Date()), accion, tabla, registro_id, valor_anterior: pyDict(valor_anterior), valor_nuevo: pyDict(valor_nuevo) });
  }

  /* ---------- Sesión (Flask-Login + PERMANENT_SESSION_LIFETIME = 600) ---------- */
  function sessionAlive() {
    const s = db().session;
    if (!s) return false;
    if (Date.now() - s.last > SESSION_MS) { db().session = null; store.save(); return false; }
    s.last = Date.now(); store.save();
    return true;
  }
  setInterval(() => { // al vencer, la siguiente petición del original redirige a /login; aquí se aplica al instante
    const s = db().session;
    if (s && Date.now() - s.last > SESSION_MS) { db().session = null; store.save(); go('#/login'); }
  }, 15000);

  const go = (h) => { if (location.hash !== h) location.hash = h; else route(); };
  const setView = (title, html, hist) => { document.title = title; document.body.classList.toggle('hist', !!hist); page.innerHTML = html; const f = page.querySelector('[autofocus]'); if (f) f.focus(); };

  const header = (h1, sub) => `
        <div class="header">
            <div class="header-title">
                <h1>${h1}</h1>
                <span class="subtitle">${sub}</span>
            </div>
            <span class="user-info">👤 ${esc(currentUser().username)}</span>
        </div>`;

  /* ---------- Vistas ---------- */
  const views = {
    login: () => setView('Login - Gestión de Ofrendas', `
    <div class="container">
        <div class="header-title" style="text-align: center; border-bottom: none; margin-bottom: 40px;">
            <h1>📋 Gestión de Ofrendas</h1>
            <span class="subtitle">Sistema de Registro</span>
        </div>
        <h2 style="text-align: center; margin-bottom: 30px;">Iniciar Sesión</h2>
        <p class="demo-hint">Demo: usuario <strong>tesorero_demo</strong> (o <strong>secretaria_demo</strong>) · contraseña <strong>demo1234</strong></p>
        <form data-form="login">
            <div class="form-group">
                <label for="username">👤 Usuario</label>
                <input type="text" id="username" name="username" placeholder="admin" required autocomplete="username">
            </div>
            <div class="form-group">
                <label for="password">🔐 Contraseña</label>
                <input type="password" id="password" name="password" placeholder="••••••••" required autocomplete="current-password">
            </div>
            <button type="submit">Acceder</button>
        </form>
    </div>`),

    loginFail: () => setView('Login - Gestión de Ofrendas', '<div class="plain-text" role="alert">Credenciales incorrectas. Inténtalo de nuevo.</div>'),

    registro: () => setView('Registrar Ofrenda', `
    <div class="container">
        ${header('📋 Gestión de Ofrendas', 'Registro de Donaciones')}
        <h2>Registrar Nueva Ofrenda</h2>
        <form data-form="registro">
            <div class="form-group">
                <label for="monto">💰 Monto (S/.)</label>
                <input type="text" id="monto" name="monto" placeholder="0.00" required inputmode="decimal">
            </div>
            <button type="submit">Guardar Ofrenda</button>
        </form>
        <div class="nav-links">
            <a href="#/ver_ofrendas">📋 Ver Registro</a>
            <a href="#/historial">📜 Ver Historial</a>
            <a href="#/logout" class="logout-btn">🚪 Cerrar Sesión</a>
        </div>
    </div>`),

    ofrendas: () => {
      const list = db().ofrendas.map((o) => ({ ...o, user: db().users.find((u) => u.id === o.usuario_id) }))
        .filter((o) => o.user).sort((a, b) => b.id - a.id); // JOIN Users ... ORDER BY id DESC
      setView('Ofrendas Registradas', `
    <div class="container">
        ${header('📖 Gestión de Ofrendas', 'Registro Completo')}
        <h2>📋 Ofrendas Registradas</h2>
        <table class="responsive-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th class="col-monto" title="Monto"><span class="th-icon" aria-hidden="true">💰</span><span class="th-text">Monto</span></th>
                    <th class="col-fecha" title="Fecha"><span class="th-icon" aria-hidden="true">📅</span><span class="th-text">Fecha</span></th>
                    <th class="col-usuario" title="Usuario"><span class="th-icon" aria-hidden="true">👤</span><span class="th-text">Usuario</span></th>
                    <th class="col-acciones" title="Acciones"><span class="th-icon" aria-hidden="true">⚙️</span><span class="th-text">Acciones</span></th>
                </tr>
            </thead>
            <tbody>
            ${list.length ? list.map((o) => `
                <tr data-id="${o.id}">
                    <td data-label="ID">${o.id}</td>
                    <td class="col-monto" data-label="💰"><span class="cell-value">S/. ${formatCurrency(o.monto)}</span></td>
                    <td class="col-fecha" data-label="📅"><span class="cell-value">${esc(o.fecha)}</span></td>
                    <td class="col-usuario" data-label="👤"><span class="cell-value">${esc(o.user.username)}</span></td>
                    <td class="col-acciones" data-label="⚙️"><div class="action-cell">
                        <a href="#/eliminar_ofrenda/${o.id}" class="btn-eliminar action-link" data-confirm aria-label="Eliminar ofrenda ${o.id}">Eliminar</a>
                    </div></td>
                </tr>`).join('') : `
                <tr><td colspan="5" style="text-align: center; color: #999; padding: 30px;">No hay ofrendas registradas</td></tr>`}
            </tbody>
        </table>
        <p class="demo-hint small">Demo: solo puedes eliminar tus propias ofrendas. Si eliges una de otro usuario, el sistema original vuelve a esta lista sin mostrar ningún mensaje.</p>
        <div class="nav-links">
            <a href="#/registro_ofrenda">➕ Registrar Ofrenda</a>
            <a href="#/historial">📜 Ver Historial</a>
            <a href="#/logout" class="logout-btn">🚪 Cerrar sesión</a>
        </div>
    </div>`);
    },

    confirmar: (o, error) => setView('Confirmar Eliminación', `
    <div class="container">
        ${header('📋 Gestión de Ofrendas', 'Confirmar Eliminación')}
        ${error ? `<div class="alert" role="alert">⚠️ ${esc(error)}</div>` : ''}
        <div class="warning-box">🔴 ADVERTENCIA: Está a punto de eliminar un registro de ofrenda</div>
        <div class="info-section">
            <h3>Detalles de la Ofrenda a Eliminar</h3>
            <div class="info-row"><span class="info-label">Monto:</span><span class="info-value">S/. ${Number(o.monto).toFixed(2)}</span></div>
            <div class="info-row"><span class="info-label">Fecha:</span><span class="info-value">${esc(o.fecha)}</span></div>
        </div>
        <form data-form="confirmar" data-id="${o.id}">
            <div class="form-group">
                <label for="codigo">🔐 Código de Seguridad</label>
                <p style="color: #666; font-size: 13px; margin: 8px 0 12px 0;">
                    Para confirmar la eliminación, ingresa el código: <strong style="color: #e74c3c; font-size: 16px;">1234</strong>
                </p>
                <input type="text" id="codigo" name="codigo" placeholder="Ingresa el código" required autofocus>
            </div>
            <button type="submit" style="background-color: #e74c3c;">🗑️ Eliminar Ofrenda</button>
        </form>
        <div class="nav-links">
            <a href="#/ver_ofrendas" class="cancel-btn">❌ Cancelar</a>
        </div>
    </div>`),

    historial: () => {
      const logs = [...db().historial].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id); // ORDER BY fecha DESC
      const card = (img, alt, title, value, k) => `
        <div class="card" data-card="${k}">
            <img src="img/${img}.png" alt="${alt}" class="card-icon">
            <div class="card-text"><span class="card-title">${title}</span><span class="card-value">${esc(value)}</span></div>
        </div>`;
      setView('Historial de Acciones', `
    <div class="container">
        <h1>📋 Historial de Acciones</h1>
        <span class="subtitle">Registro de cambios en el sistema</span>
        ${logs.length ? `
        <div class="summary-cards">
            ${card('clock', 'Total', 'Total Acciones', logs.length, 'total')}
            ${card('check', 'Insert', 'Inserciones', logs.filter((l) => l.accion === 'INSERT').length, 'insert')}
            ${card('trash', 'Delete', 'Eliminaciones', logs.filter((l) => l.accion === 'DELETE').length, 'delete')}
            ${card('calendar', 'Última acción', 'Última Acción', logs[0].fecha, 'last')}
        </div>
        <div class="table-wrap"><table>
            <thead><tr><th>Usuario</th><th>Acción</th><th>Tabla</th><th>ID Registro</th><th>Fecha</th></tr></thead>
            <tbody>
            ${logs.map((l) => `<tr><td>${esc(l.usuario)}</td><td class="${l.accion.toLowerCase()}">${l.accion}</td><td>${l.tabla}</td><td>${l.registro_id}</td><td>${l.fecha}</td></tr>`).join('')}
            </tbody>
        </table></div>` : '<p>No hay acciones registradas aún.</p>'}
        <div class="nav-links"><a href="#/ver_ofrendas">⬅ Volver a Ofrendas</a></div>
    </div>`, true);
    }
  };

  /* ---------- Router ---------- */
  function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    const protectedRoute = h !== '/login' && h !== '/';
    if (h === '/' ) return go('#/login');
    if (protectedRoute && !sessionAlive()) return go('#/login'); // @login_required → login_view
    if (h === '/login') { if (db().session) sessionAlive(); return views.login(); }
    if (h === '/registro_ofrenda') return views.registro();
    if (h === '/ver_ofrendas') return views.ofrendas();
    if (h === '/historial') return views.historial();
    if (h === '/logout') { db().session = null; store.save(); return go('#/login'); }
    const m = h.match(/^\/eliminar_ofrenda\/(\d+)$/);
    if (m) {
      const o = db().ofrendas.find((x) => x.id === +m[1]);
      if (!o || o.usuario_id !== currentUser().id) return go('#/ver_ofrendas');
      return views.confirmar(o);
    }
    go('#/login'); // ruta desconocida
  }

  /* ---------- Formularios (POST) ---------- */
  page.addEventListener('input', (e) => { if (e.target.id === 'monto') formatNumberInput(e.target); });
  page.addEventListener('click', async (e) => {
    const a = e.target.closest('a[data-confirm]');
    if (!a) return;
    e.preventDefault();
    if (await confirm('Eliminar', '¿Deseas eliminar esta ofrenda?', 'Aceptar')) go(a.getAttribute('href'));
  });
  page.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'login') {
      const u = db().users.find((x) => x.username === f.username.value);
      if (u && u.password === f.password.value) { db().session = { user_id: u.id, last: Date.now() }; store.save(); return go('#/registro_ofrenda'); }
      return views.loginFail();
    }
    if (!sessionAlive()) return go('#/login');
    const user = currentUser();
    if (kind === 'registro') {
      const monto = parseMonto(f.monto.value);
      const fecha = fmtDate(new Date());
      const id = store.nextId('ofrenda');
      db().ofrendas.push({ id, monto, fecha, usuario_id: user.id });
      insertarHistorial(user.username, 'INSERT', 'Ofrendas', id, null, { monto, fecha, usuario_id: user.id });
      store.save();
      return views.registro(); // redirect('/registro_ofrenda'), sin mensaje
    }
    if (kind === 'confirmar') {
      const id = +f.dataset.id;
      const o = db().ofrendas.find((x) => x.id === id);
      if (f.codigo.value !== CODIGO_SEGURIDAD) return views.confirmar(o, 'Código incorrecto. Intenta nuevamente.');
      if (o && o.usuario_id === user.id) {
        db().ofrendas = db().ofrendas.filter((x) => x.id !== id);
        insertarHistorial(user.username, 'DELETE', 'Ofrendas', id, { monto: o.monto, fecha: o.fecha, usuario_id: o.usuario_id }, null);
        store.save();
      }
      return go('#/ver_ofrendas');
    }
  });

  window.addEventListener('hashchange', route);
  window.__iglesia = { db, store, formatCurrency, parseMonto, SESSION_MS };
  route();
})();
