/* Demo fiel de cobranza_app (Flask + SQLAlchemy).
   Cada vista replica un template original y cada acción replica la ruta Flask equivalente (app.py):
     /login, /logout, / (clients), /clients/new, /clients/<id>, /clients/<id>/loans/new,
     /installments/<id>/update (mark_paid / mark_pending), /clients/<id>/export-pdf.
   Reglas tomadas del código original:
     - valor de cuota = round(monto_total / cantidad_cuotas, 2)      (app.py, new_loan)
     - total pagado = round(suma de cuotas "pagada", 2)               (models.py, Loan.total_paid)
     - saldo = round(max(monto_total - total_pagado, 0), 2)           (models.py, Loan.balance)
     - préstamo "cancelado" si todas las cuotas están "pagada"; si no, "activo" (update_installment)
     - filtro gs: "{:,.0f}" con punto como separador de miles
   No hay interés ni mora en el sistema original, por eso tampoco en la demo. */
(function () {
  const { esc, isoToday } = DemoShell;
  const app = document.getElementById('app');

  /* ---------- Datos ficticios iniciales ---------- */
  function seed() {
    const d = (n) => DemoShell.isoAddDays(n);
    const clients = [
      { id: 1, name: 'Cliente Demo Uno', phone: '0900 000 001', address: 'Barrio Ficticio 123', notes: 'Cobro preferentemente los viernes.', created_at: d(-60) + 'T09:00:00' },
      { id: 2, name: 'Cliente Demo Dos', phone: '0900 000 002', address: '', notes: '', created_at: d(-30) + 'T10:00:00' },
      { id: 3, name: 'Cliente Demo Tres', phone: '', address: 'Calle Ejemplo 45', notes: '', created_at: d(-5) + 'T11:00:00' }
    ];
    const loans = []; const installments = [];
    let lid = 0, iid = 0;
    const mk = (client_id, amount_total, installment_count, start_date, initial_note, paid) => {
      const loan = { id: ++lid, client_id, amount_total, installment_count, installment_value: round2(amount_total / installment_count), start_date, status: 'activo', initial_note, created_at: start_date + 'T12:00:00' };
      loans.push(loan);
      for (let n = 1; n <= installment_count; n++) {
        const p = n <= paid.length;
        installments.push({ id: ++iid, loan_id: loan.id, number: n, amount: loan.installment_value, status: p ? 'pagada' : 'pendiente', payment_date: p ? paid[n - 1] : null, note: '' });
      }
      if (paid.length === installment_count) loan.status = 'cancelado';
    };
    mk(1, 60000000, 30, d(-120), 'Préstamo de ejemplo para la demo', [d(-90), d(-60), d(-30), d(-2)]);
    mk(2, 3000000, 3, d(-90), '', [d(-60), d(-30), d(-1)]);
    mk(2, 1500000, 6, d(-10), 'Segundo préstamo', []);
    installments.find((i) => i.loan_id === 1 && i.number === 5).note = 'Prometió pagar la próxima semana.';
    return { logged: false, clients, loans, installments, _seq: { client: 3, loan: lid, installment: iid } };
  }

  const { store } = DemoShell.init({
    id: 'cobranza', name: 'Sistema de Cobranza', seed,
    notes: ['Usuario de prueba: demo · contraseña: demo1234.', 'Las cuotas no generan interés: el sistema original divide el monto total por la cantidad de cuotas.', 'El PDF se genera en el navegador con el mismo contenido que la exportación original (reportlab).'],
    onReset: () => { flashes = ['Datos de la demostración restablecidos.']; history.replaceState(null, '', '#/login'); render(); }
  });
  const db = () => store.data;

  /* ---------- Helpers equivalentes a los del original ---------- */
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  const gs = (v) => Math.round(Number(v)).toLocaleString('en-US').replace(/,/g, '.'); // "{:,.0f}".replace(",", ".")
  const dmy = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const loansOf = (cid) => db().loans.filter((l) => l.client_id === cid).sort((a, b) => a.id - b.id);
  const instOf = (lid) => db().installments.filter((i) => i.loan_id === lid).sort((a, b) => a.number - b.number);
  const totalPaid = (l) => round2(instOf(l.id).filter((i) => i.status === 'pagada').reduce((a, i) => a + i.amount, 0));
  const balance = (l) => round2(Math.max(l.amount_total - totalPaid(l), 0));

  let flashes = [];
  const flash = (m) => flashes.push(m);
  const go = (h) => { if (location.hash !== h) location.hash = h; else render(); };
  const flashHTML = () => { const h = flashes.map((m) => `<div class="flash" role="status">${esc(m)}</div>`).join(''); flashes = []; return h; };

  /* ---------- Vistas (templates) ---------- */
  const views = {
    login: () => `
      <div class="card">
        <h2>Iniciar sesión</h2>
        <p class="muted">Acceso único al sistema.</p>
        <p class="demo-hint">Demo: usuario <strong>demo</strong> · contraseña <strong>demo1234</strong></p>
        <form method="post" data-form="login">
          <label for="username">Usuario</label>
          <input type="text" id="username" name="username" required autocomplete="username">
          <label for="password">Contraseña</label>
          <input type="password" id="password" name="password" required autocomplete="current-password">
          <button type="submit">Entrar</button>
        </form>
      </div>`,

    clients: () => {
      const list = [...db().clients].sort((a, b) => b.created_at.localeCompare(a.created_at));
      return `
      <div class="card">
        <h2>Clientes</h2>
        <p class="muted">Todos los clientes aparecen en esta pantalla.</p>
        <a class="btn" href="#/clients/new">Nuevo cliente</a>
      </div>
      ${list.length ? list.map((c) => `
      <div class="card">
        <h3>${esc(c.name)}</h3>
        <p class="muted">${esc(c.phone || 'Sin teléfono')}</p>
        <a class="btn" href="#/clients/${c.id}">Ver ficha</a>
      </div>`).join('') : `<div class="card"><p>No hay clientes cargados todavía.</p></div>`}`;
    },

    newClient: () => `
      <div class="card">
        <h2>Nuevo cliente</h2>
        <form method="post" data-form="newClient">
          <label for="name">Nombre</label>
          <input type="text" id="name" name="name" required>
          <label for="phone">Teléfono</label>
          <input type="text" id="phone" name="phone">
          <label for="address">Dirección</label>
          <input type="text" id="address" name="address">
          <label for="notes">Observaciones</label>
          <textarea id="notes" name="notes" rows="4"></textarea>
          <button type="submit">Guardar cliente</button>
        </form>
      </div>`,

    clientDetail: (c) => {
      const loans = loansOf(c.id);
      const tA = loans.reduce((a, l) => a + l.amount_total, 0);
      const tP = loans.reduce((a, l) => a + totalPaid(l), 0);
      const tB = loans.reduce((a, l) => a + balance(l), 0);
      return `
      <div class="card">
        <h2>${esc(c.name)}</h2>
        <p class="muted">${esc(c.phone || 'Sin teléfono')}${c.address ? ` · ${esc(c.address)}` : ''}</p>
        ${c.notes ? `<p><strong>Observaciones:</strong> ${esc(c.notes)}</p>` : ''}
        <div class="grid-3">
          <div class="mini-card"><span class="muted">Total</span><br><strong>${gs(tA)}</strong></div>
          <div class="mini-card"><span class="muted">Pagado</span><br><strong>${gs(tP)}</strong></div>
          <div class="mini-card"><span class="muted">Saldo</span><br><strong>${gs(tB)}</strong></div>
        </div>
        <div class="actions">
          <a class="btn" href="#/clients/${c.id}/loans/new">Nuevo préstamo</a>
          <a class="btn secondary" href="#/clients/${c.id}/export-pdf" data-pdf="${c.id}">Exportar PDF</a>
        </div>
      </div>
      ${loans.length ? loans.map((l) => {
        const inst = instOf(l.id);
        return `
      <div class="card">
        <h3>Préstamo #${l.id}</h3>
        <p class="muted">Inicio: ${dmy(l.start_date)} · Estado: ${esc(l.status)}</p>
        <p>
          <strong>Total:</strong> ${gs(l.amount_total)}<br>
          <strong>Cantidad de cuotas:</strong> ${l.installment_count}<br>
          <strong>Valor de cuota:</strong> ${gs(l.installment_value)}<br>
          <strong>Pagado:</strong> ${gs(totalPaid(l))}<br>
          <strong>Saldo:</strong> ${gs(balance(l))}
        </p>
        ${l.initial_note ? `<p><strong>Nota inicial:</strong> ${esc(l.initial_note)}</p>` : ''}
        <h4>Cuotas</h4>
        <div class="installments-bar" aria-label="Estado de cuotas">
          ${inst.map((i) => `<div class="installment ${i.status === 'pagada' ? 'paid' : 'pending'}" title="Cuota ${i.number}: ${i.status}">${i.number}</div>`).join('')}
        </div>
        <div style="margin-top: 14px;">
          ${inst.map((i) => `
          <div class="mini-card quota-card">
            <form method="post" data-form="updateInstallment" data-id="${i.id}">
              <strong>Cuota ${i.number}</strong><br>
              Monto: ${gs(i.amount)}<br>
              Estado:
              ${i.status === 'pagada' ? '<span class="status-paid"><strong>Pagado</strong></span>' : '<span class="status-pending"><strong>Pendiente</strong></span>'}
              ${i.payment_date ? `<br>Fecha: ${dmy(i.payment_date)}` : ''}
              <div class="note-box">
                <label for="note-${i.id}">Nota</label>
                <textarea id="note-${i.id}" name="note" rows="2" placeholder="Ej: no pagó todo, se atrasará, prometió pagar luego">${esc(i.note || '')}</textarea>
              </div>
              <div class="actions">
                ${i.status === 'pendiente'
                  ? '<button type="submit" name="action" value="mark_paid" class="btn">Pagado</button>'
                  : '<button type="submit" name="action" value="mark_pending" class="btn secondary">Pendiente</button>'}
              </div>
            </form>
          </div>`).join('')}
        </div>
      </div>`; }).join('') : `<div class="card"><p>Este cliente todavía no tiene préstamos cargados.</p></div>`}`;
    },

    newLoan: (c) => `
      <div class="card">
        <h2>Nuevo préstamo para ${esc(c.name)}</h2>
        <form method="post" data-form="newLoan" data-client="${c.id}">
          <label for="amount_total">Monto total</label>
          <input type="number" step="0.01" id="amount_total" name="amount_total" required min="0.01">
          <label for="installment_count">Cantidad de cuotas</label>
          <input type="number" id="installment_count" name="installment_count" min="1" required>
          <label for="start_date">Fecha de inicio</label>
          <input type="date" id="start_date" name="start_date" required value="${isoToday()}">
          <label for="initial_note">Nota inicial</label>
          <textarea id="initial_note" name="initial_note" rows="3"></textarea>
          <button type="submit">Guardar préstamo</button>
        </form>
      </div>`,

    notFound: () => `<div class="card"><h2>Not Found</h2><p class="muted">El recurso solicitado no existe.</p><a class="btn" href="#/">Volver a clientes</a></div>`
  };

  /* ---------- Router (equivalente a las rutas Flask) ---------- */
  function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    let m;
    if (h === '/logout') { db().logged = false; store.save(); return { redirect: '#/login' }; }
    if (h === '/login') return db().logged ? { redirect: '#/' } : { view: views.login, title: 'Login' };
    if (!db().logged) return { redirect: '#/login' }; // @login_required
    if (h === '/') return { view: views.clients, title: 'Clientes' };
    if (h === '/clients/new') return { view: views.newClient, title: 'Nuevo cliente' };
    const client = (id) => db().clients.find((c) => c.id === +id);
    if ((m = h.match(/^\/clients\/(\d+)$/))) return client(m[1]) ? { view: () => views.clientDetail(client(m[1])), title: client(m[1]).name } : { view: views.notFound, title: '404' };
    if ((m = h.match(/^\/clients\/(\d+)\/loans\/new$/))) return client(m[1]) ? { view: () => views.newLoan(client(m[1])), title: 'Nuevo préstamo' } : { view: views.notFound, title: '404' };
    if ((m = h.match(/^\/clients\/(\d+)\/export-pdf$/))) { if (client(m[1])) exportPdf(client(m[1])); return { redirect: '#/clients/' + m[1] }; }
    return { view: views.notFound, title: '404' };
  }
  function render() {
    const r = route();
    if (r.redirect) { history.replaceState(null, '', r.redirect); return render(); }
    document.getElementById('logoutLink').hidden = !db().logged;
    document.title = r.title + ' — Sistema de Cobranza (demo)';
    app.innerHTML = flashHTML() + r.view();
    const first = app.querySelector('input:not([type=hidden]), textarea');
    if (first && /\/new$|login/.test(location.hash)) first.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

  /* ---------- Acciones (POST) ---------- */
  const actions = {
    login(fd) {
      if (fd.get('username').trim() === 'demo' && fd.get('password') === 'demo1234') { db().logged = true; store.save(); return go('#/'); }
      flash('Usuario o contraseña incorrectos.'); render();
    },
    newClient(fd) {
      const name = fd.get('name').trim();
      if (!name) return;
      const c = { id: store.nextId('client'), name, phone: fd.get('phone').trim(), address: fd.get('address').trim(), notes: fd.get('notes').trim(), created_at: new Date().toISOString() };
      db().clients.push(c); store.save();
      flash('Cliente creado correctamente.'); go('#/clients/' + c.id);
    },
    newLoan(fd, form) {
      const cid = +form.dataset.client;
      const amount_total = parseFloat(fd.get('amount_total'));
      const installment_count = parseInt(fd.get('installment_count'), 10);
      if (!(amount_total > 0) || !(installment_count >= 1)) return;
      const installment_value = round2(amount_total / installment_count);
      const loan = { id: store.nextId('loan'), client_id: cid, amount_total, installment_count, installment_value, start_date: fd.get('start_date'), status: 'activo', initial_note: fd.get('initial_note').trim(), created_at: new Date().toISOString() };
      db().loans.push(loan);
      for (let n = 1; n <= installment_count; n++) db().installments.push({ id: store.nextId('installment'), loan_id: loan.id, number: n, amount: installment_value, status: 'pendiente', payment_date: null, note: '' });
      store.save();
      flash('Préstamo y cuotas creados correctamente.'); go('#/clients/' + cid);
    },
    updateInstallment(fd, form, submitter) {
      const inst = db().installments.find((i) => i.id === +form.dataset.id);
      const loan = db().loans.find((l) => l.id === inst.loan_id);
      inst.note = (fd.get('note') || '').trim();
      const action = submitter && submitter.value;
      if (action === 'mark_paid') { inst.status = 'pagada'; inst.payment_date = isoToday(); }
      else if (action === 'mark_pending') { inst.status = 'pendiente'; inst.payment_date = null; }
      loan.status = instOf(loan.id).every((i) => i.status === 'pagada') ? 'cancelado' : 'activo';
      store.save();
      const y = window.scrollY;
      flash('Cuota actualizada correctamente.'); render();
      window.scrollTo(0, y); // el original recarga la ficha; mantenemos la posición para comodidad
      app.querySelector(`[data-id="${inst.id}"] button`)?.focus({ preventScroll: true });
    }
  };
  app.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    actions[f.dataset.form](new FormData(f), f, e.submitter);
  });
  app.addEventListener('click', (e) => {
    const a = e.target.closest('[data-pdf]');
    if (a) { e.preventDefault(); exportPdf(db().clients.find((c) => c.id === +a.dataset.pdf)); }
  });

  /* ---------- Exportar PDF: misma estructura que export_client_pdf (reportlab, A4) ---------- */
  function exportPdf(c) {
    const pages = [[]]; let y = 841.89 - 50;
    const put = (text, size, bold, dy) => {
      if (y < 40) { pages.push([]); y = 841.89 - 50; } // el original no pagina; la demo agrega salto de página para que el texto no se pierda
      pages[pages.length - 1].push({ x: 40, y, size, bold, text }); y -= dy;
    };
    put(`Ficha cliente: ${c.name}`, 16, true, 30);
    put(`Telefono: ${c.phone || '-'}`, 10, false, 15);
    put(`Direccion: ${c.address || '-'}`, 10, false, 25);
    loansOf(c.id).forEach((l) => {
      put(`Prestamo #${l.id}`, 12, true, 20);
      put(`Monto total: ${gs(l.amount_total)}`, 10, false, 15);
      put(`Cantidad cuotas: ${l.installment_count}`, 10, false, 15);
      put(`Valor cuota: ${gs(l.installment_value)}`, 10, false, 20);
      put('Cuotas', 11, true, 15);
      instOf(l.id).forEach((i) => put(`Cuota ${i.number} | ${gs(i.amount)} | ${i.status}`, 10, false, 15));
      y -= 15;
    });
    DemoShell.pdf(pages, `cliente_${c.id}.pdf`);
  }

  // exponer helpers de cálculo para pruebas automatizadas
  window.__cobranza = { round2, gs, totalPaid, balance, db };
  render();
})();
