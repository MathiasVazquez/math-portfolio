/* Church Web (IBCBV) — router hash y vistas en JS plano. Réplica de src/main.tsx (createBrowserRouter) y src/routes/*. */
(function () {
  const D = window.CHURCH_DATA;
  const esc = DemoShell.esc;
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  const header = $('#siteHeader');
  const footer = $('#siteFooter');
  const L = D.links;

  const { store } = DemoShell.init({
    id: 'church', name: 'Church Web',
    seed: () => ({}),
    notes: [
      'Réplica en HTML/CSS/JS del sitio React + MUI original; mismos colores, tipografía small-caps, header, drawer móvil y rutas.',
      'Sin peticiones externas: los videos de YouTube, pistas de SoundCloud, mapas de Google, plugin de Facebook y PDF de Firebase se reemplazan por placeholders.',
      'Corrección: cada serie tiene su propia ruta #/predicas-tematicas/<slug>; en el original la página de serie fallaba al recargar (dependía de location.state) y 12 series daban 404.',
      'El formulario de contacto es un agregado de la demo: valida y simula el envío, no envía nada.',
      'Fuentes: el original cargaba Mukta desde Google Fonts; aquí se usa una pila local similar.'
    ],
    onReset: () => { closeModal(); closeDrawer(); location.hash = '#/'; render(); window.scrollTo(0, 0); }
  });
  void store;

  /* ---------- Iconos (rutas de @mui/icons-material) ---------- */
  const I = {
    yt: 'M10 15l5.19-3L10 9v6m11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25.9-.83 1.48-1.73 1.73-.47.13-1.33.22-2.65.28-1.3.07-2.49.1-3.59.1L12 19c-4.19 0-6.8-.16-7.83-.44-.9-.25-1.48-.83-1.73-1.73-.13-.47-.22-1.1-.28-1.9-.07-.8-.1-1.49-.1-2.09L2 12c0-2.19.16-3.8.44-4.83.25-.9.83-1.48 1.73-1.73.47-.13 1.33-.22 2.65-.28 1.3-.07 2.49-.1 3.59-.1L12 5c4.19 0 6.8.16 7.83.44.9.25 1.48.83 1.73 1.73z',
    pod: 'M14 12c0 .74-.4 1.38-1 1.72V22h-2v-8.28c-.6-.35-1-.98-1-1.72 0-1.1.9-2 2-2s2 .9 2 2zm-2-6c-3.31 0-6 2.69-6 6 0 1.74.75 3.31 1.94 4.4l1.42-1.42C8.53 14.25 8 13.19 8 12c0-2.21 1.79-4 4-4s4 1.79 4 4c0 1.19-.53 2.25-1.36 2.98l1.42 1.42C17.25 15.31 18 13.74 18 12c0-3.31-2.69-6-6-6zm0-4C6.48 2 2 6.48 2 12c0 2.85 1.2 5.41 3.11 7.24l1.42-1.42C4.98 16.36 4 14.29 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8c0 2.29-.98 4.36-2.53 5.82l1.42 1.42C20.8 17.41 22 14.85 22 12c0-5.52-4.48-10-10-10z',
    time: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
    label: 'm3.5 18.99 11 .01c.67 0 1.27-.33 1.63-.84L20.5 12l-4.37-6.16c-.36-.51-.96-.84-1.63-.84l-11 .01L8.34 12 3.5 18.99z',
    more: 'M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z',
    wa: 'M16.75 13.96c.25.13.41.2.46.3.06.11.04.61-.21 1.18-.2.56-1.24 1.1-1.7 1.12-.46.02-.47.36-2.96-.73-2.49-1.09-3.99-3.75-4.11-3.92-.12-.17-.96-1.38-.92-2.61.05-1.22.69-1.8.95-2.04.24-.26.51-.29.68-.26h.47c.15 0 .36-.06.55.45l.69 1.87c.06.13.1.28.01.44l-.27.41-.39.42c-.12.12-.26.25-.12.5.12.26.62 1.09 1.32 1.78.91.88 1.71 1.17 1.95 1.3.24.14.39.12.54-.04l.81-.94c.19-.25.35-.19.58-.11l1.67.88M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10c-1.97 0-3.8-.57-5.35-1.55L2 22l1.55-4.65A9.969 9.969 0 0 1 2 12 10 10 0 0 1 12 2m0 2a8 8 0 0 0-8 8c0 1.72.54 3.31 1.46 4.61L4.5 19.5l2.89-.96A7.95 7.95 0 0 0 12 20a8 8 0 0 0 8-8 8 8 0 0 0-8-8z',
    fb: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2m13 2h-2.5A3.5 3.5 0 0 0 12 8.5V11h-2v3h2v7h3v-7h3v-3h-3V9a1 1 0 0 1 1-1h2V5z',
    ig: 'M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z',
    tg: 'M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z'
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
  const ext = (href, html, cls = '', label = '') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer"${label ? ` aria-label="${esc(label)}"` : ''}>${html}</a>`;

  /* ---------- Footer (components/footer/Footer.tsx) ---------- */
  footer.innerHTML = `
    <div class="footer-top">
      <img class="footer-logo" src="img/logo.png" alt="">
      <ul class="inline-list">
        <li><a href="#/nosotros">Sobre nosotros</a></li>
        <li><a href="#/confesion">Confesión Bautista de Fe de Londres de 1689</a></li>
        <li><a href="#/recursos">Recursos</a></li>
        <li><a href="#/contacto">Contacto</a></li>
      </ul>
    </div>
    <div class="socials">
      ${ext(L.whatsapp, svg('wa'), '', 'WhatsApp (enlace externo)')}${ext(L.facebook, svg('fb'), '', 'Facebook (enlace externo)')}
      ${ext(L.instagram, svg('ig'), '', 'Instagram (enlace externo)')}${ext(L.channel, svg('yt'), '', 'YouTube (enlace externo)')}
      ${ext(L.telegram, svg('tg'), '', 'Telegram (enlace externo)')}${ext(L.podcast, svg('pod'), '', 'Podcast en YouTube Music (enlace externo)')}
    </div>
    <p class="copy">COPYRIGHT © 2026 - Iglesia Bautista Columna y Baluarte de la Verdad. Todos los derechos reservados.</p>`;

  /* ---------- Helpers de vistas ---------- */
  const titleBlock = (t, para) => `<div class="title-recursos"><h1 class="prueba023">${t}</h1>${para ? `<div class="parrafo-recursos"><p>${para}</p></div>` : ''}</div>`;
  const cover = (title, i = 0, extra = '') => `<div class="cover${i % 2 ? ' alt' : ''} ${extra}" role="img" aria-label="${esc(title)} (arte no incluido)">${esc(title)}</div>`;
  const mapPh = (cls) => `<div class="ph ${cls}" role="region" aria-label="Mapa (placeholder)">
      <small>Contenido multimedia no incluido en la demo</small>
      <strong>Mapa de Google: Iglesia Bautista Reformada Columna y Baluarte de la Verdad</strong>
      <span>Ñemby, Paraguay · Barrio Cañadita · Calle Don Bosco</span>
      ${ext(L.maps, 'Abrir en Google Maps ↗')}</div>`;

  /* ---------- Vistas ---------- */
  const V = {};

  V.home = () => `
    <div class="main-container">
      <section class="section1" aria-labelledby="serieT">
        <div class="current-serie">Serie actual de sermones</div>
        <h1 style="margin:0">${ext(L.playlists, 'Zacarías. <br> El Discurso de Dios a través de los Profetas Menores.', 'serie-title" id="serieT')}</h1>
        <div class="grid-container">
          ${ext(L.playlists, 'Ver prédicas pasadas ' + svg('yt'), 'hero-btn contained button-responsive-1')}
          ${ext(L.podcast, 'Escucha la serie en nuestro podcast ' + svg('pod'), 'hero-btn outlined button-reponsive-2')}
        </div>
        <img class="down" src="img/down.png" alt="">
      </section>
    </div>
    <section class="section2" aria-labelledby="bienv">
      <h2 class="visitor-welcome-title" id="bienv">Bienvenidos</h2>
      <div class="visitor-info-container">
        ${D.schedule.map((d) => `<div class="visitor-info-box">
          <div class="visitor-info-box-title">${svg('time')}<span>${d.day}</span></div>
          ${d.rows.map(([k, v]) => `<div class="visitor-info-box-content">${svg('label')}<span>${k}:</span><b>${v}</b></div>`).join('')}
        </div>`).join('')}
      </div>
    </section>
    <section class="section3" aria-labelledby="ubic">
      <h2 class="visitor-location-title" id="ubic">Nuestra Ubicación</h2>
      ${mapPh('ubicacion')}
    </section>`;

  V.nosotros = () => `
    <div class="img-title" role="img" aria-label="Banner"></div>
    <div class="page">
      <h1 class="title-nosotros"><span>IBCBV | Sobre Nosotros</span></h1>
      <div class="text-nosotros">
        A mediados del año 2015 algunos hermanos habíamos salido de varias congregaciones por razones del libertinaje rampante y la escasa importancia que le daban al estudio de las ecrituras, así coincidimos en reunirnos cada domingo en una plaza de la ciudad de Ñemby, para buscar la guia del Señor, y poder encontrar una congregación donde reunirnos.
        <br><br><br>
        Luego de tres meses aquello terminó convirtiéndose en una incipiente obra, y entendiendo que estábamos siendo guiados por Dios, notamos esta situación, y asumimos la responsabilidad de constituirnos como una pequeña iglesia local.
        <br><br><br>
        Comenzamos un intenso estudio de las confesiones del siglo XVII, terminamos adoptando la CBFL 1689 "Confesión Bautista de Fe de Londres de 1689" como nuestra, y nos constituimos formalmente como una iglesia bautista que abraza dicha confesión, como una fiel exposición del cuerpo de doctrina que creemos.
      </div>
    </div>`;

  V['que-creemos'] = () => `<div class="page">
      ${titleBlock('En que Creemos', '- Esta seccion pondremos a disposicion de todos informacion y materiales en el cual creemos y lo recomendamos.')}
      <div class="cards cards-res">
        <a class="card card-cree" href="#/confesion"><img class="Card" src="img/confesion.jpg" alt=""><div class="card-cap">Confesion Bautista</div></a>
        <a class="card card-cree" href="#/catecismo-bautista">${cover('Catecismo Bautista', 1, 'Card')}<div class="card-cap">Catecismos Bautista</div></a>
      </div></div>`;

  V.recursos = () => `<div class="page">
      ${titleBlock('Recursos', '- Esta seccion estara destinada a proporcionar una amplia coleccion de materiales de estudio y recursos varios para el beneficio de todas las personas que lo necesiten.')}
      <div class="cards cards-res">
        <a class="card card-res" href="#/himnos"><img class="Card" src="img/himnario.jpg" alt=""><div class="card-cap">Himnario</div></a>
        <a class="card card-res" href="#/predicas-tematicas"><img class="Card" src="img/pulpito.jpg" alt=""><div class="card-cap">Predicas</div></a>
        <a class="card card-res" href="#/lecturas-recomendadas"><img class="Card" src="img/biblioteca.jpg" alt=""><div class="card-cap">Libros</div></a>
      </div></div>`;

  const acc = (id, title, body) => `<div class="acc">
      <button class="acc-btn" type="button" aria-expanded="false" aria-controls="${id}"><span>${title}</span>${svg('more')}</button>
      <div class="acc-panel" id="${id}" role="region" hidden><div class="acc-inner">${body}</div></div></div>`;
  const twoCols = (items) => `<div class="capitulos"><div class="col">${items.filter((_, i) => i % 2 === 0).join('')}</div><div class="col">${items.filter((_, i) => i % 2 === 1).join('')}</div></div>`;

  V.confesion = () => `<div class="page">
      <h1 class="title-confesion"><span>Confesion de Fe de Londres de 1689</span></h1>
      ${twoCols(D.conf.map((c) => acc('cap' + c.n, `<b>${c.n}. </b>${esc(c.title)}`,
        c.content || `<p class="pending">Texto del capítulo ${c.n} no incluido en la demo (se incluyen completos los capítulos 1 a 4 para mantener el tamaño reducido).</p>`)))}
    </div>`;

  V['catecismo-bautista'] = () => `<div class="page">
      <h1 class="title-confesion"><span>Catecismo Bautista</span></h1>
      ${twoCols(D.cat.map((q, i) => acc('q' + (i + 1), esc(q.q), esc(q.a))).concat([acc('qmas', 'P16 – P82', '<p class="pending">El original incluye 82 preguntas; la demo muestra las primeras 15.</p>')]))}
    </div>`;

  V['predicas-tematicas'] = () => `<div class="page">
      <h1 class="title-series" style="font-weight:normal"><span>Series Temáticas</span></h1>
      <div class="cards cards-series">
        ${D.series.map((s, i) => `<a class="card card-serie" href="#/predicas-tematicas/${s.slug}">${s.img ? `<img class="Card" src="${s.img}" alt="">` : cover(s.title, i, 'Card')}<div class="card-cap">${esc(s.title)}</div></a>`).join('')}
      </div></div>`;

  V.serie = (slug) => {
    const s = D.series.find((x) => x.slug === slug);
    if (!s) return null;
    return `<div class="page">
      <h1 class="title-1juan" style="font-weight:normal">${esc(s.title)}</h1>
      <div class="body">
        <p class="thumb-note">Miniaturas de YouTube no incluidas en la demo · se muestran ${s.ids.length} de ${s.total} prédicas</p>
        <div class="thumbs">
          ${s.ids.map((id, i) => `<button class="thumb" type="button" data-sermon="${i}" aria-label="Abrir prédica ${i + 1} de ${esc(s.title)}"><span class="t-icon">${svg('yt')}</span><span class="t-label">${esc(s.title)} · Prédica ${i + 1}</span></button>`).join('')}
        </div>
        <p class="more-note">La serie completa está en el ${ext(L.playlists, 'canal de YouTube de la iglesia ↗')}.</p>
      </div></div>`;
  };

  V.himnos = () => `<div class="page">
      <h1 class="title-series" style="font-weight:normal"><span>Nuestro Himnario</span></h1>
      <div class="hymns">
        ${D.hymns.map((h, i) => `<div class="hymn"><button type="button" aria-pressed="false" aria-label="Reproducir himno ${i + 1}: ${esc(h)} (simulado)">▶</button>
          <div class="h-meta"><div class="h-src">IBCBV · pista piano</div><div class="h-title">Himno ${i + 1} — ${esc(h)}</div><div class="h-bar"><i></i></div><div class="h-note">Contenido multimedia no incluido en la demo</div></div></div>`).join('')}
      </div></div>`;

  V['lecturas-recomendadas'] = () => `<div class="page">
      ${titleBlock('Autores Recomendados')}
      <ul class="authors">${D.authors.filter((a) => a.listed).map((a) => `<li><a href="#/${a.route}">- ${esc(a.name)}</a></li>`).join('')}</ul>
    </div>`;

  V.author = (a) => `<div class="page">
      ${titleBlock('Libros Recomendados')}
      <p class="chapel">Agradecemos a ${ext(L.chapel, 'Chapel Library')} por publicar libros de forma gratuita. <br><small>(${esc(a.name)} · portadas y PDF no incluidos en la demo)</small></p>
      <div class="cards cards-books">
        ${a.books.map((b, i) => `<div class="book-wrap"><button type="button" class="card card-book" data-pdf="${esc(b)}" aria-label="${esc(b)} — PDF (demo)">${cover(b, i)}</button></div>`).join('')}
        ${a.catecismo ? `<div class="book-wrap"><a class="card card-book" href="#/catecismo-bautista">${cover('Catecismo Bautista', 1)}</a></div>` : ''}
        <div class="book-wrap"><button type="button" class="card card-book" data-sugerir aria-label="Sugerir un libro">${cover('Sugerir un libro', 0, 'sug')}</button></div>
      </div></div>`;

  V.contacto = () => `
    <div class="img-title" role="img" aria-label="Banner"></div>
    <div class="page">
      <h1 class="title-iglesia" style="font-weight:normal">IBCBV | Iglesia Bautista Columna y Baluarte de la Verdad</h1>
      <div class="contact-grid">
        <div>
          <div class="info-contac">
            Cell: ${ext(L.whatsapp, '0984448608')} --- Pr. Germán Vázquez<br>
            Correo: <a href="mailto:ibcolumnaybaluarte@gmail.com">ibcolumnaybaluarte@gmail.com</a>
            <h2 class="donde">¿Dónde Encontrarnos?</h2>
            Ubicación: Ñemby-Paraguay<br>Barrio: Cañadita<br>Calle: Don Bosco a/7 cuadras de Acceso Sur
          </div>
          <div class="ph fb-ph"><small>Plugin de Facebook no incluido</small>${ext(L.facebook, 'Ver página de Facebook ↗')}</div>
        </div>
        ${mapPh('ubicacion1')}
      </div>
      <form class="cform" id="cform" novalidate>
        <h2>Escríbenos</h2>
        <p class="hint">Agregado de la demo (el original no tenía formulario). El envío es simulado: no se manda ningún dato.</p>
        <div class="row">
          <div class="field"><label for="cf-name">Nombre</label><input id="cf-name" name="name" autocomplete="name" aria-describedby="cf-name-e"><span class="err" id="cf-name-e"></span></div>
          <div class="field"><label for="cf-email">Correo</label><input id="cf-email" name="email" type="email" autocomplete="email" aria-describedby="cf-email-e"><span class="err" id="cf-email-e"></span></div>
        </div>
        <div class="field"><label for="cf-msg">Mensaje</label><textarea id="cf-msg" name="msg" rows="5" aria-describedby="cf-msg-e"></textarea><span class="err" id="cf-msg-e"></span></div>
        <button type="submit">Enviar mensaje</button>
        <div class="form-ok" id="cf-ok" role="status" hidden></div>
      </form>
    </div>`;

  const errorPage = (path, extra = '') => `<div id="error-page">
      <h1>Oops!</h1><p>Sorry, an unexpected error has occurred.</p><p><i>Not Found</i></p>
      <div class="demo-fix"><b>Demo:</b> no existe la ruta <code>${esc(path)}</code>. ${extra}<br><a href="#/">Volver al inicio</a></div></div>`;

  /* ---------- Router ---------- */
  const TITLES = { '': 'Inicio', nosotros: 'Sobre nosotros', 'que-creemos': 'En qué creemos', recursos: 'Recursos', confesion: 'Confesión 1689', 'catecismo-bautista': 'Catecismo Bautista',
    'predicas-tematicas': 'Series temáticas', himnos: 'Himnario', 'lecturas-recomendadas': 'Lecturas recomendadas', contacto: 'Contacto' };
  let current = null;

  function render() {
    const path = decodeURIComponent((location.hash || '#/').replace(/^#\/?/, '')).replace(/\/+$/, '');
    let html = null, isHome = false, isError = false, title = TITLES[path], serie = null;
    const m = path.match(/^predicas-tematicas\/(.+)$/);
    const author = D.authors.find((a) => a.route === path);
    if (path === '') { html = V.home(); isHome = true; }
    else if (m) { serie = D.series.find((x) => x.slug === m[1]); html = V.serie(m[1]); title = serie && serie.title; }
    else if (author) { html = V.author(author); title = 'Libros de ' + author.name; }
    else if (V[path]) html = V[path]();
    if (html == null) {
      isError = true; title = 'Error';
      const dead = D.deadAuthorRoutes.includes(path) ? 'En el original esta ruta de autor existía pero renderizaba una página vacía.' : '';
      html = errorPage('/' + path, dead);
    }
    current = { path, serie };
    closeDrawer(); closeModal(true);
    app.innerHTML = html;
    header.hidden = isError; footer.hidden = isError;
    header.dataset.home = isHome ? '1' : '';
    onScroll();
    document.title = (title ? title + ' · ' : '') + 'Iglesia Bautista Columna y Baluarte de la Verdad — Demo';
    window.scrollTo(0, 0);
    bindView();
  }

  /* Header: transparente en el inicio hasta hacer scroll (Header.tsx) y siempre dorado en interiores (PageHeader.tsx) */
  function onScroll() { header.classList.toggle('scroll-header', !header.dataset.home || window.scrollY > 0); }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Interacciones por vista ---------- */
  function bindView() {
    app.querySelectorAll('.acc-btn').forEach((b) => b.addEventListener('click', () => toggleAcc(b)));
    app.querySelectorAll('[data-sermon]').forEach((b) => b.addEventListener('click', () => openModal(+b.dataset.sermon, b)));
    app.querySelectorAll('[data-pdf]').forEach((b) => b.addEventListener('click', () => toast(`«${b.dataset.pdf}»: PDF no incluido en la demo (en el original abría un PDF de Chapel Library).`)));
    app.querySelectorAll('[data-sugerir]').forEach((b) => b.addEventListener('click', () => toast('En el original abría un correo de Gmail para sugerir un libro. Desactivado en la demo.')));
    app.querySelectorAll('.hymn button').forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      app.querySelectorAll('.hymn').forEach((h) => { h.classList.remove('playing'); const x = h.querySelector('button'); x.setAttribute('aria-pressed', 'false'); x.textContent = '▶'; });
      if (on) { const h = b.closest('.hymn'); void h.offsetWidth; h.classList.add('playing'); b.setAttribute('aria-pressed', 'true'); b.textContent = '❚❚'; }
    }));
    const f = $('#cform'); if (f) f.addEventListener('submit', submitForm);
  }

  function toggleAcc(b) {
    const p = document.getElementById(b.getAttribute('aria-controls'));
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    if (open) {
      p.hidden = false; p.style.height = '0px';
      requestAnimationFrame(() => { p.style.height = p.scrollHeight + 'px'; });
      p.addEventListener('transitionend', function te() { if (b.getAttribute('aria-expanded') === 'true') p.style.height = 'auto'; p.removeEventListener('transitionend', te); });
    } else {
      p.style.height = p.scrollHeight + 'px';
      requestAnimationFrame(() => { p.style.height = '0px'; });
      p.addEventListener('transitionend', function te() { if (b.getAttribute('aria-expanded') === 'false') p.hidden = true; p.removeEventListener('transitionend', te); });
    }
  }

  function submitForm(e) {
    e.preventDefault();
    const f = e.currentTarget;
    const v = { name: f.name.value.trim(), email: f.email.value.trim(), msg: f.msg.value.trim() };
    const errs = {
      name: v.name.length < 2 ? 'Ingresá tu nombre.' : '',
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) ? 'Ingresá un correo válido.' : '',
      msg: v.msg.length < 10 ? 'El mensaje debe tener al menos 10 caracteres.' : ''
    };
    let first = null;
    [['name', 'cf-name'], ['email', 'cf-email'], ['msg', 'cf-msg']].forEach(([k, id]) => {
      const el = $('#' + id); el.setAttribute('aria-invalid', errs[k] ? 'true' : 'false'); $('#' + id + '-e').textContent = errs[k];
      if (errs[k] && !first) first = el;
    });
    const ok = $('#cf-ok');
    if (first) { ok.hidden = true; first.focus(); return; }
    ok.hidden = false;
    ok.textContent = `Gracias, ${v.name}. Envío simulado: en la demo no se envía ningún mensaje.`;
    f.reset();
  }

  /* ---------- Modal de prédica: una sola instancia (el original creaba un Dialog por miniatura) ---------- */
  const modal = $('#sermonModal');
  let lastFocus = null;
  function openModal(i, from) {
    const s = current && current.serie; if (!s) return;
    const id = s.ids[i];
    $('#smTitle').textContent = `${s.title} · Prédica ${i + 1}`;
    $('#smOut').href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
    $('#smSub').href = L.subscribe;
    lastFocus = from || document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#smClose').focus();
  }
  function closeModal(silent) {
    if (modal.hidden) return;
    modal.hidden = true; document.body.style.overflow = '';
    if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  $('#smClose').addEventListener('click', () => closeModal());
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...modal.querySelectorAll('a[href], button')]; const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  /* ---------- Drawer móvil ---------- */
  const drawer = $('#drawer'), backdrop = $('#drawerBackdrop'), burger = $('#burger');
  function openDrawer() {
    drawer.hidden = false; backdrop.hidden = false; burger.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => drawer.classList.add('open'));
    $('#drawerClose').focus();
  }
  function closeDrawer(focus) {
    if (drawer.hidden) return;
    drawer.classList.remove('open'); backdrop.hidden = true; burger.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!drawer.classList.contains('open')) drawer.hidden = true; }, 230);
    if (focus) burger.focus();
  }
  burger.addEventListener('click', openDrawer);
  $('#drawerClose').addEventListener('click', () => closeDrawer(true));
  backdrop.addEventListener('click', () => closeDrawer(true));
  drawer.querySelectorAll('.drawer-toggle').forEach((t) => t.addEventListener('click', () => {
    const open = t.getAttribute('aria-expanded') !== 'true';
    t.setAttribute('aria-expanded', String(open)); document.getElementById(t.getAttribute('aria-controls')).hidden = !open;
  }));
  drawer.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#/"]'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!modal.hidden) { closeModal(); return; }
    if (!drawer.hidden) closeDrawer(true);
    if (document.activeElement && document.activeElement.closest('.has-sub')) document.activeElement.blur();
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 1020) closeDrawer(); });

  /* Skip link sin romper el router hash */
  document.querySelector('[data-skip]').addEventListener('click', (e) => { e.preventDefault(); app.focus(); });

  /* ---------- Toast ---------- */
  let tt = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3500); }

  window.addEventListener('hashchange', render);
  window.__church = { render, data: D };
  render();
})();
