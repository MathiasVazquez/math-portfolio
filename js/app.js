/* Lógica del sitio: grilla de proyectos, vista de proyecto, búsqueda rápida, tema y navegación.
   Cada demo es una aplicación independiente en demos/<id>/index.html. */
(function () {
  const { esc, toast, reducedMotion } = UI;
  const { projects, email } = window.PORTFOLIO;
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Pantallas ilustrativas (galería y tarjetas) ---------- */
  const demoUrl = (id) => `demos/${id}/index.html`;
  function screen(type, hue, caption) {
    if (type.startsWith('img:')) return `<div class="screen shot"><img src="${esc(type.slice(4))}" alt="${caption ? esc(caption) : ''}" loading="lazy" decoding="async"></div>`;
    const bars = (n) => Array.from({ length: n }, (_, i) => `<i style="--v:${30 + ((i * 37 + hue) % 60)}%"></i>`).join('');
    const body = {
      kanban: `<div class="sc-cols">${[3, 2, 1].map((n) => `<div>${'<b></b>'.repeat(n)}</div>`).join('')}</div>`,
      machines: `<div class="sc-machines">${[1, 1, 0, 1].map((on) => `<div class="${on ? 'on' : ''}"><em></em><b></b></div>`).join('')}</div>`,
      table: `<div class="sc-table">${'<div><b></b><b></b><b></b><em></em></div>'.repeat(5)}</div>`,
      map: `<div class="sc-map"><svg viewBox="0 0 100 60" preserveAspectRatio="none"><polyline points="10,40 35,15 60,30 85,12" /><polyline class="alt" points="10,40 40,50 75,45" /></svg>${[[35, 15], [60, 30], [85, 12], [40, 50], [75, 45]].map(([x, y]) => `<span style="left:${x}%;top:${(y / 60) * 100}%"></span>`).join('')}</div>`,
      chart: `<div class="sc-chart">${bars(8)}</div>`,
      form: `<div class="sc-form"><b></b><b></b><b class="half"></b><b class="half"></b><em></em></div>`,
      site: `<div class="sc-site"><div class="sc-hero"><b></b><b class="half"></b></div><div class="sc-row"><b></b><b></b><b></b></div></div>`,
      grid: `<div class="sc-grid">${'<b></b>'.repeat(6)}</div>`
    }[type];
    return `<div class="screen" style="--h:${hue}" ${caption ? `role="img" aria-label="${esc(caption)} (ilustración)"` : 'aria-hidden="true"'}><div class="sc-top"><i></i><i></i><i></i></div><div class="sc-body"><div class="sc-side"></div><div class="sc-main">${body}</div></div></div>`;
  }

  /* ---------- Grilla de proyectos ---------- */
  const state = { filter: 'todos', q: '', current: null };
  function card(p) {
    const i = projects.indexOf(p);
    return `<article class="project-card reveal" style="--h:${p.hue}" data-id="${p.id}">
      <div class="pc-art">${screen(p.gallery[0][0], p.hue)}</div>
      <div class="pc-info">
        <span class="pc-index">${pad(i + 1)} — ${esc(p.categoryLabel)}</span>
        <h3><button class="pc-open" data-open="${p.id}">${esc(p.name)}</button></h3>
        <p>${esc(p.subtitle)}</p>
        <ul class="tags">${p.tags.slice(0, 4).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="pc-actions"><a class="btn btn-primary btn-sm" href="${demoUrl(p.id)}">Probar demo</a><button class="btn btn-line btn-sm" data-open="${p.id}" aria-label="Ver detalles de ${esc(p.name)}">Detalles</button></div>
      </div></article>`;
  }
  function renderGrid() {
    const q = state.q.trim().toLowerCase();
    const list = projects.filter((p) => (state.filter === 'todos' || p.category === state.filter) &&
      (!q || [p.name, p.subtitle, p.description, ...p.tags].join(' ').toLowerCase().includes(q)));
    $('projectGrid').innerHTML = list.length ? list.map(card).join('') :
      `<div class="grid-empty"><strong>Ningún proyecto coincide con «${esc(state.q)}».</strong><button class="btn btn-line btn-sm" id="clearSearch">Limpiar búsqueda</button></div>`;
    $('projectCount').textContent = `${list.length} proyecto${list.length === 1 ? '' : 's'} visibles`;
    $('clearSearch')?.addEventListener('click', () => { $('projectSearch').value = ''; state.q = ''; renderGrid(); $('projectSearch').focus(); });
    observeReveals();
  }
  $('projectGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b) return openProject(b.dataset.open);
    if (e.target.closest('a, button')) return; // «Probar demo» y otros controles siguen su propio comportamiento
    const c = e.target.closest('.project-card');
    if (c && !getSelection().toString()) openProject(c.dataset.id); // toda la tarjeta abre «Detalles» (salvo al seleccionar texto)
  });
  /* inclinación sutil de tarjeta siguiendo el puntero */
  $('projectGrid').addEventListener('pointermove', (e) => {
    const c = e.target.closest('.project-card'); if (!c || e.pointerType !== 'mouse' || reducedMotion()) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5) * -4 + 'deg');
    c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 5 + 'deg');
  });
  $('projectGrid').addEventListener('pointerout', (e) => { const c = e.target.closest('.project-card'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
  document.querySelectorAll('.filter').forEach((b) => b.addEventListener('click', () => {
    state.filter = b.dataset.filter;
    document.querySelectorAll('.filter').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    renderGrid();
  }));
  let searchT; $('projectSearch').addEventListener('input', (e) => { clearTimeout(searchT); searchT = setTimeout(() => { state.q = e.target.value; renderGrid(); }, 120); });

  /* ---------- Vista de proyecto ---------- */
  const dlg = $('projectDialog');
  function infoHTML(p) {
    return `<div class="pv-info-grid">
      <div class="pv-lead">
        <p class="pv-sub">${esc(p.subtitle)}</p>
        <p class="pv-desc">${esc(p.description)}</p>
        <a class="btn btn-primary" href="${demoUrl(p.id)}">Probar demo <span aria-hidden="true">→</span></a>
        <p class="pv-demo-note"><span class="demo-flag">Demo · datos ficticios</span> ${esc(p.demoNote)}</p>
        ${p.links.length ? `<div class="pv-links">${p.links.map((l) => `<a class="btn btn-line btn-sm" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join('')}</div>` : ''}
      </div>
      <dl class="pv-meta">
        <div><dt>Stack</dt><dd><ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></dd></div>
        <div><dt>Funcionalidades</dt><dd><ul class="pv-feat">${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></dd></div>
        <div><dt>Desarrollo técnico</dt><dd><ul class="pv-tech">${p.technical.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></dd></div>
      </dl>
    </div>
    <div class="pv-gallery">
      <div class="pv-gallery-main" id="pvGalleryMain">${screen(p.gallery[0][0], p.hue, p.gallery[0][1])}</div>
      <div class="pv-thumbs" role="group" aria-label="Galería de vistas">${p.gallery.map(([t, c], i) => `<button class="${i ? '' : 'on'}" data-shot="${i}" aria-pressed="${!i}"><span class="pv-thumb">${screen(t, p.hue)}</span><small>${esc(c)}</small></button>`).join('')}</div>
      <p class="footnote">Las capturas reales tienen los datos de clientes difuminados u ocultos; las marcadas «demo» son capturas de la demo con datos ficticios.</p>
    </div>`;
  }

  function openProject(id) {
    const p = projects.find((x) => x.id === id); if (!p) return;
    state.current = p;
    dlg.style.setProperty('--h', p.hue);
    $('pvIndex').textContent = pad(projects.indexOf(p) + 1) + ' / ' + pad(projects.length);
    $('pvTitle').textContent = p.name; $('pvCat').textContent = p.categoryLabel;
    $('pvDemoLink').href = demoUrl(p.id);
    $('pvInfo').innerHTML = infoHTML(p);
    dlg.querySelector('.pv-body').scrollTop = 0;
    history.replaceState(null, '', '#p/' + p.id);
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('locked'); $('pvClose').focus(); }
  }
  function closeProject() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('locked');
    const id = state.current?.id; state.current = null;
    if (location.hash.startsWith('#p/')) history.replaceState(null, '', '#proyectos');
    document.querySelector(`.project-card[data-id="${id}"] .pc-open`)?.focus();
  });
  $('pvClose').addEventListener('click', closeProject);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeProject(); });
  const step = (d) => { const i = projects.indexOf(state.current); openProject(projects[(i + d + projects.length) % projects.length].id); };
  $('pvPrev').addEventListener('click', () => step(-1));
  $('pvNext').addEventListener('click', () => step(1));
  $('pvInfo').addEventListener('click', (e) => {
    const t = e.target.closest('[data-shot]'); if (!t) return;
    const [type, cap] = state.current.gallery[+t.dataset.shot];
    $('pvGalleryMain').innerHTML = screen(type, state.current.hue, cap);
    $('pvInfo').querySelectorAll('[data-shot]').forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-pressed', x === t); });
  });
  /* ---------- Rutas por hash: #p/<id> (y #p/<id>/demo redirige a la demo) ---------- */
  function fromHash() {
    const m = location.hash.match(/^#p\/([a-z]+)(\/demo)?$/);
    if (!m || !projects.some((p) => p.id === m[1])) return;
    if (m[2]) location.replace(demoUrl(m[1])); else openProject(m[1]);
  }
  window.addEventListener('hashchange', fromHash);

  /* ---------- Búsqueda rápida (Ctrl+K) ---------- */
  const cmdDlg = $('commandDialog');
  const commands = [['Proyectos', 'Sección', () => go('#proyectos')],
['Perfil', 'Sección', () => go('#sobre-mi')],
['Experiencia', 'Sección', () => go('#experiencia')],
['Educación', 'Sección', () => go('#educacion')],
['Stack', 'Sección', () => go('#stack')],
['Contacto', 'Sección', () => go('#contacto')],
...projects.map((p) => [p.name, 'Proyecto', () => openProject(p.id)]),
    ...projects.map((p) => ['Demo: ' + p.name, 'Abrir demo', () => { location.href = demoUrl(p.id); }]),
    ['Descargar CV', 'Documento PDF', () => { const a = document.createElement('a'); a.href = PORTFOLIO.cv; a.download = ''; a.click(); }],
    ['GitHub', 'Perfil externo', () => window.open(PORTFOLIO.github, '_blank', 'noopener')],
    ['LinkedIn', 'Perfil externo', () => window.open(PORTFOLIO.linkedin, '_blank', 'noopener')],
    ['Cambiar tema', 'Preferencia', () => toggleTheme()]
  ].map(([label, detail, run]) => ({ label, detail, run }));
  let shown = [], sel = 0;
  function go(hash) { document.querySelector(hash)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); }
  function renderCmd() {
    const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const words = norm($('commandInput').value).split(/[\s:]+/).filter(Boolean);
    shown = commands.filter((c) => { const hay = norm(c.label + ' ' + c.detail); return words.every((w) => hay.includes(w)); }).slice(0, 10);
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    $('commandResults').innerHTML = shown.length ? shown.map((c, i) => `<div role="option" id="cmd-${i}" class="cmd-item ${i === sel ? 'on' : ''}" aria-selected="${i === sel}" data-i="${i}"><span>${esc(c.label)}</span><small>${esc(c.detail)}</small></div>`).join('') : '<div class="cmd-empty">Sin resultados</div>';
    $('commandInput').setAttribute('aria-activedescendant', shown.length ? 'cmd-' + sel : '');
    $('commandResults').querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }
  function openCmd() { if (dlg.open) return; $('commandInput').value = ''; sel = 0; renderCmd(); cmdDlg.showModal(); $('commandInput').focus(); }
  function runCmd(i) { const c = shown[i]; if (!c) return; cmdDlg.close(); c.run(); }
  $('commandButton').addEventListener('click', openCmd);
  $('commandInput').addEventListener('input', () => { sel = 0; renderCmd(); });
  $('commandInput').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; renderCmd(); } }
    if (e.key === 'Enter') { e.preventDefault(); runCmd(sel); }
  });
  $('commandResults').addEventListener('click', (e) => { const o = e.target.closest('[data-i]'); if (o) runCmd(+o.dataset.i); });
  cmdDlg.addEventListener('click', (e) => { if (e.target === cmdDlg) cmdDlg.close(); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdDlg.open ? cmdDlg.close() : openCmd(); }
    else if (e.key === '/' && !e.target.closest('input,textarea,select,dialog')) { e.preventDefault(); openCmd(); }
  });

  /* ---------- Tema ---------- */
  function applyTheme(t) {
    document.documentElement.classList.toggle('light', t === 'light');
    $('themeToggle').setAttribute('aria-label', t === 'light' ? 'Activar modo oscuro' : 'Activar modo claro');
    document.querySelector('meta[name="theme-color"]').content = t === 'light' ? '#f3f2ee' : '#0a0c0f';
    document.dispatchEvent(new Event('themechange'));
  }
  function toggleTheme() {
    const t = document.documentElement.classList.contains('light') ? 'dark' : 'light';
    applyTheme(t); try { localStorage.setItem('mv-theme', t); } catch (_) {}
  }
  $('themeToggle').addEventListener('click', toggleTheme);
  applyTheme(document.documentElement.classList.contains('light') ? 'light' : 'dark');

  /* ---------- Menú móvil ---------- */
  const menu = $('mobileMenu'), mbtn = $('mobileMenuButton');
  const setMenu = (open) => { menu.hidden = !open; mbtn.setAttribute('aria-expanded', open); mbtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); document.body.classList.toggle('menu-open', open); };
  mbtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); mbtn.focus(); } });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (m) => m.matches && setMenu(false));

  /* ---------- Reveal, progreso de scroll, sección activa ---------- */
  let io;
  function observeReveals() {
    if (reducedMotion() || !('IntersectionObserver' in window)) { document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in')); return; }
    io = io || new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));
  }
  const bar = $('scrollProgress');
  const onScroll = () => { const max = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`; document.body.classList.toggle('scrolled', scrollY > 20); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const navLinks = [...document.querySelectorAll('.desktop-nav a')];
  const spy = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => {
      const on = a.getAttribute('href') === '#' + en.target.id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main > section[id]').forEach((sec) => spy.observe(sec));

  /* ---------- Varios ---------- */
  $('copyEmail').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(email); toast('Correo copiado'); } catch (_) { toast('Correo: ' + email); }
  });

$('copyPhone').addEventListener('click', async () => {
  const numero = '0976517898';

  try {
    await navigator.clipboard.writeText(numero);
    toast('Número copiado');
  } catch (error) {
    const campo = document.createElement('textarea');
    campo.value = numero;
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.appendChild(campo);
    campo.select();

    const copiado = document.execCommand('copy');
    campo.remove();

    toast(copiado ? 'Número copiado' : 'No se pudo copiar el número');
  }
});

  $('year').textContent = new Date().getFullYear();

  window.Portfolio = { openProject };
  renderGrid();
  observeReveals();
  fromHash();


/* Video secreto Rico... */
const ricoButton = document.getElementById('ricoButton');
const ricoModal = document.getElementById('ricoModal');
const ricoVideo = document.getElementById('ricoVideo');
const ricoClose = document.getElementById('ricoClose');

ricoButton.addEventListener('click', (e) => {
  e.preventDefault();
  ricoModal.showModal();
  ricoVideo.currentTime = 0;
  ricoVideo.play().catch(() => {});
});

ricoClose.addEventListener('click', () => {
  ricoModal.close();
});

ricoModal.addEventListener('click', (e) => {
  if (e.target === ricoModal) ricoModal.close();
});

ricoModal.addEventListener('close', () => {
  ricoVideo.pause();
  ricoVideo.currentTime = 0;
});


})();
