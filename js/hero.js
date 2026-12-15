/* Mapa interactivo del hero: tecnologías ↔ proyectos ↔ integraciones.
   Los nodos son <button> reales (hover, foco y teclado); el canvas solo dibuja las conexiones.
   Las relaciones salen del stack verificado de cada proyecto (ver js/content.js). */
(function () {
  const fig = document.getElementById('heroMap');
  if (!fig) return;
  const canvas = fig.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const nodesBox = fig.querySelector('.hm-nodes');
  const panel = fig.querySelector('.hm-panel');
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* kind: t = tecnología, p = proyecto, i = integración */
  const N = {
    django: ['t', 'Django', 'Framework Python del backend de Bolpar OT: órdenes, máquinas, empleados y registros de estado.'],
    flask: ['t', 'Flask', 'El framework que más usé en estos proyectos: aplicaciones completas y el backend de RouteKind en Zoho Catalyst.'],
    quasar: ['t', 'Vue · Quasar', 'Frontends de Bolpar OT y RouteKind, y la versión migrada del registro de ofrendas.'],
    react: ['t', 'React · TS', 'Church Web: SPA en React 18 con TypeScript, Vite y Material UI.'],
    postgres: ['t', 'PostgreSQL', 'Base de datos relacional del Catálogo de Productos.'],
    supabase: ['t', 'Supabase', 'PostgreSQL gestionado: aloja la base del Catálogo y de la versión Quasar del registro de ofrendas.'],
    pdf: ['t', 'ReportLab', 'Biblioteca Python para generar PDF: ficha del cliente y ranking del torneo.'],
    vercel: ['t', 'Vercel', 'Despliegue de las aplicaciones publicadas.'],
    bolpar: ['p', 'Bolpar OT'], routekind: ['p', 'RouteKind'], cobranza: ['p', 'Cobranza'], catalogo: ['p', 'Catálogo'],
    church: ['p', 'Church Web'], chess: ['p', 'Chess'], iglesia: ['p', 'Ofrendas'],
    rest: ['i', 'APIs REST', 'La capa común: los frontends Quasar consumen APIs REST propias (Django en Bolpar OT, Flask en RouteKind), y esos backends llaman a las APIs de Zoho.'],
    zcrm: ['i', 'Zoho CRM', 'Bolpar OT notifica a Zoho CRM, mediante webhooks, cada cambio de estado de las máquinas, para que el área comercial vea el avance de la producción.'],
    zbooks: ['i', 'Zoho Books', 'RouteKind no duplica datos comerciales: lee clientes, productos, pedidos y facturas desde la API de Zoho Books y se abre como pestaña web dentro de Books.'],
    zcat: ['i', 'Zoho Catalyst', 'Plataforma serverless donde corre el backend Flask de RouteKind. Guarda lo que Books no tiene: usuarios, visitas y posiciones GPS de los choferes.'],
    sap: ['i', 'SAP', 'Integraciones CRM/ERP de mi experiencia profesional. No hay un proyecto público en este portafolio que lo use.'],
    odoo: ['i', 'Odoo', 'Integraciones CRM/ERP de mi experiencia profesional. No hay un proyecto público en este portafolio que lo use.'],
    efact: ['i', 'e-Factura', 'Facturación electrónica y documentos tributarios electrónicos, parte de mi trabajo actual. Sin proyecto público en este portafolio.']
  };
  const E = [
    ['django', 'bolpar'], ['quasar', 'bolpar'], ['bolpar', 'zcrm'], ['bolpar', 'rest'],
    ['quasar', 'routekind'], ['flask', 'routekind'], ['routekind', 'zbooks'], ['routekind', 'zcat'], ['routekind', 'rest'],
    ['flask', 'cobranza'], ['pdf', 'cobranza'],
    ['flask', 'catalogo'], ['postgres', 'catalogo'], ['supabase', 'catalogo'], ['vercel', 'catalogo'],
    ['react', 'church'], ['vercel', 'church'],
    ['flask', 'chess'], ['pdf', 'chess'],
    ['flask', 'iglesia'], ['quasar', 'iglesia'], ['supabase', 'iglesia'],
    ['sap', 'rest'], ['odoo', 'rest'], ['efact', 'rest']
  ];
  const KIND = { t: 'Tecnología', p: 'Proyecto', i: 'Integración' };
  const projects = (window.PORTFOLIO?.projects) || [];
  const proj = (id) => projects.find((p) => p.id === id);
  const neighbors = (id) => E.filter((e) => e.includes(id)).map((e) => (e[0] === id ? e[1] : e[0]));
  const label = (id) => (N[id][0] === 'p' ? proj(id)?.name || N[id][1] : N[id][1]);

  /* Nodos como botones, en tres columnas */
  const cols = { t: [], p: [], i: [] };
  Object.keys(N).forEach((id) => cols[N[id][0]].push(id));
  nodesBox.innerHTML = Object.entries(cols).map(([k, ids]) => `<div class="hm-col hm-${k}" role="group" aria-label="${KIND[k]}s">${ids.map((id) =>
    `<button type="button" class="hm-node" data-node="${id}" aria-describedby="heroMapPanel"><i aria-hidden="true"></i><span>${esc(N[id][1])}</span></button>`).join('')}</div>`).join('');
  const btn = {}; nodesBox.querySelectorAll('[data-node]').forEach((b) => (btn[b.dataset.node] = b));

  let focusId = null, pinned = null, W = 0, H = 0, dpr = 1, raf = 0, t0 = 0;
  const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim();

  /* Punto de conexión: centro del punto del nodo; en proyectos, el borde de la píldora que mira al otro nodo */
  function anchor(id, other) {
    const k = N[id][0], f = canvas.getBoundingClientRect();
    if (k === 'p') {
      const r = btn[id].getBoundingClientRect();
      return { x: (N[other][0] === 't' ? r.left : r.right) - f.left, y: r.top + r.height / 2 - f.top, k };
    }
    const r = btn[id].querySelector('i').getBoundingClientRect();
    return { x: r.left + r.width / 2 - f.left, y: r.top + r.height / 2 - f.top, k };
  }
  function draw(t = 0) {
    ctx.clearRect(0, 0, W, H);
    const active = pinned || focusId, near = active ? new Set([active, ...neighbors(active)]) : null;
    const accent = css('--accent'), line = css('--line-strong');
    E.forEach(([a, b]) => {
      const on = active && (a === active || b === active);
      const A = anchor(a, b), B = anchor(b, a);
      ctx.beginPath(); ctx.moveTo(A.x, A.y);
      if (A.k === B.k) { const bulge = (A.k === 'i' ? -1 : 1) * (26 + Math.abs(A.y - B.y) * 0.25); ctx.bezierCurveTo(A.x + bulge, A.y, B.x + bulge, B.y, B.x, B.y); }
      else { const mx = (A.x + B.x) / 2; ctx.bezierCurveTo(mx, A.y, mx, B.y, B.x, B.y); }
      ctx.strokeStyle = on ? accent : line; ctx.lineWidth = on ? 1.6 : 1;
      ctx.globalAlpha = active ? (on ? 1 : 0.18) : 0.6;
      ctx.setLineDash(on && !reduced.matches ? [5, 5] : []); ctx.lineDashOffset = -t / 60;
      ctx.stroke();
    });
    ctx.globalAlpha = 1; ctx.setLineDash([]);
    Object.keys(btn).forEach((id) => { btn[id].classList.toggle('dim', !!near && !near.has(id)); btn[id].classList.toggle('on', id === active); btn[id].setAttribute('aria-pressed', id === pinned); });
  }
  function loop(t) { draw(t); raf = (pinned || focusId) && !reduced.matches ? requestAnimationFrame(loop) : 0; }
  function refresh() { cancelAnimationFrame(raf); raf = 0; if ((pinned || focusId) && !reduced.matches) raf = requestAnimationFrame(loop); else draw(); }
  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }

  const chips = (ids) => `<div class="hm-links">${ids.map((n) => N[n][0] === 'p'
    ? `<button type="button" class="hm-chip is-p" data-open-project="${n}">${esc(label(n))} <span aria-hidden="true">→</span></button>`
    : `<button type="button" class="hm-chip" data-node-go="${n}">${esc(N[n][1])}</button>`).join('')}</div>`;
  let shown;
  function render(id) {
    if (id === shown) return; // no recrear el panel si no cambia: un clic en curso sobre un chip se perdería
    shown = id;
    fig.classList.toggle('hm-idle', !id);
    if (!id) { panel.innerHTML = ''; return; } // estado inicial: solo el mapa
    const fr = fig.getBoundingClientRect(), br = btn[id].getBoundingClientRect();
    panel.classList.toggle('hm-top', br.top + br.height / 2 > fr.top + fr.height / 2);
    const [k] = N[id], nb = neighbors(id);
    if (k === 'p') {
      const p = proj(id);
      panel.innerHTML = `<p class="hm-kind">Proyecto</p><h3>${esc(label(id))}</h3><p class="hm-text">${esc(p ? p.subtitle : '')}. Clic para ver el detalle.</p>${chips(nb)}`;
      return;
    }
    const ps = nb.filter((n) => N[n][0] === 'p'), others = nb.filter((n) => N[n][0] !== 'p');
    panel.innerHTML = `<p class="hm-kind">${KIND[k]}</p><h3>${esc(N[id][1])}</h3><p class="hm-text">${esc(N[id][2])}</p>` +
      (ps.length ? `<p class="hm-sub">${k === 't' ? 'Usado en' : 'Proyectos relacionados'}</p>${chips(ps)}` : '') +
      (others.length ? `<p class="hm-sub">Se conecta con</p>${chips(others)}` : '');
  }
  function show(id) { focusId = id; render(id || pinned); refresh(); }
  function pin(id) {
    pinned = pinned === id ? null : id;
    if (!pinned) focusId = null; // al deseleccionar se vuelve al estado inicial (solo el mapa)
    render(pinned || focusId); refresh();
  }

  nodesBox.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-node]'); if (b && b.dataset.node !== focusId) show(b.dataset.node); });
  nodesBox.addEventListener('pointerout', (e) => { const b = e.target.closest('[data-node]'); if (b && !b.contains(e.relatedTarget)) show(null); });
  nodesBox.addEventListener('focusin', (e) => { const b = e.target.closest('[data-node]'); if (b) show(b.dataset.node); });
  nodesBox.addEventListener('focusout', (e) => { if (!nodesBox.contains(e.relatedTarget)) show(null); });
  nodesBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-node]'); if (!b) return;
    const id = b.dataset.node;
    if (N[id][0] === 'p' && window.Portfolio) window.Portfolio.openProject(id); else pin(id);
  });
  panel.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open-project]'); if (o && window.Portfolio) return window.Portfolio.openProject(o.dataset.openProject);
    const g = e.target.closest('[data-node-go]'); if (g) { pinned = null; pin(g.dataset.nodeGo); btn[g.dataset.nodeGo].focus(); }
  });
  fig.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pinned) { pinned = null; render(focusId); refresh(); } });

  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('themechange', () => draw());
  reduced.addEventListener?.('change', refresh);
  render(null);
  window.HeroMap = { nodes: N, edges: E, pin, show };
})();
