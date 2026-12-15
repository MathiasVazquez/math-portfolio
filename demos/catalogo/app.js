/* Demo fiel de "Catálogo de Productos" (Flask + PostgreSQL).
   Cada vista replica un template original y cada acción replica la ruta Flask equivalente (app.py):
     /login (192-206), /logout (209-213), / (216-220), /categorias (223-259),
     /categorias/editar/<id> (262-314), /categorias/eliminar/<id> (317-341),
     /categoria/<slug> (344-425), /editar/<id> (428-496), /eliminar/<id> (499-522).
   Reglas tomadas del código original:
     - ganancia = precio_reventa - precio_compra                          (app.py:403)
     - resumen: cantidad, Σ compra, Σ reventa, ganancia = reventa - compra (app.py:395-413)
     - formato "Gs. " + "{:,.0f}" (coma de miles, sin decimales)          (categoria.html)
     - productos ORDER BY descripcion ASC (391); categorías ORDER BY nombre ASC (113, 177)
     - productos.categoria guarda el NOMBRE de la categoría (no FK); renombrar propaga (300-309)
   La demo no tiene autenticación real: credenciales de prueba visibles en la pantalla de login. */
(function () {
  const { esc } = DemoShell;
  const app = document.getElementById('app');

  /* ---------- Datos ficticios iniciales ---------- */
  // Categorías por defecto del original (app.py:11-27)
  const CATS = [
    ['Verdulería', 'verduleria', '🥦', '#2E7D32'], ['Lácteos', 'lacteos', '🥛', '#1976D2'], ['Carnes', 'carnes', '🥩', '#C62828'],
    ['Pollo', 'pollo', '🍗', '#EF6C00'], ['Enlatados', 'enlatados', '🥫', '#6D4C41'], ['Agranel', 'agranel', '🛒', '#00897B'],
    ['Panificados', 'panificados', '🍞', '#8D6E63'], ['Confites', 'confites', '🍬', '#D81B60'], ['Dulces y salados', 'dulces-salados', '🍪', '#5E35B1'],
    ['Bebidas', 'bebidas', '🥤', '#039BE5'], ['Productos de limpieza', 'productos-limpieza', '🧴', '#00838F'], ['Especias', 'especias', '🌶️', '#E53935'],
    ['Embutidos', 'embutidos', '🌭', '#AD1457'], ['Cigarrillos', 'cigarrillos', '🚬', '#546E7A'], ['Perfumería', 'perfumeria', '🧼', '#7B1FA2']
  ];
  function seed() {
    const categorias = CATS.map(([nombre, slug, icono, color], i) => ({ id: i + 1, nombre, slug, icono, color }));
    // Productos y comercios ficticios. Agranel reproduce los totales de la captura original: 39,200 / 49,500 / 10,300.
    const P = [
      ['Agranel', 'Arroz tipo 1 (1 kg)', 6500, 8000, 'Distribuidora El Trigal'],
      ['Agranel', 'Azúcar blanca (1 kg)', 5200, 6500, 'Distribuidora El Trigal'],
      ['Agranel', 'Poroto rojo (1 kg)', 11000, 14000, 'Mayorista Central'],
      ['Agranel', 'Harina 000 (1 kg)', 4500, 6000, 'Mayorista Central'],
      ['Agranel', 'Yerba mate (500 g)', 12000, 15000, 'Almacén Don Ramón'],
      ['Bebidas', 'Gaseosa cola 500 ml', 4500, 6000, 'Distribuidora Norte'],
      ['Bebidas', 'Agua mineral 2 L', 5000, 7000, 'Distribuidora Norte'],
      ['Lácteos', 'Leche entera 1 L', 6000, 7500, 'Lácteos La Pradera'],
      ['Lácteos', 'Queso Paraguay (kg)', 32000, 40000, 'Lácteos La Pradera'],
      ['Especias', 'Pimentón dulce 50 g', 3000, 4500, 'Mayorista Central'],
      ['Dulces y salados', 'Galletitas surtidas', 7000, 9500, 'Almacén Don Ramón'],
      ['Productos de limpieza', 'Detergente 750 ml', 8000, 11000, 'Limpiezas del Este']
    ];
    const productos = P.map(([categoria, descripcion, precio_compra, precio_reventa, lugar_compra], i) => {
      const t = `2026-11-30 01:${String(13 + i).padStart(2, '0')}:44.202110`;
      return { id: i + 1, categoria, descripcion, precio_compra, precio_reventa, lugar_compra, created_at: t, updated_at: t };
    });
    return { logged: false, categorias, productos, _seq: { categoria: categorias.length, producto: productos.length } };
  }

  let flashes = [];
  const { store } = DemoShell.init({
    id: 'catalogo', name: 'Catálogo de Productos', seed,
    notes: [
      'Usuario de prueba: demo · contraseña: demo1234 (no hay autenticación real).',
      'La ganancia es precio de reventa menos precio de compra; los totales suman precios unitarios (el sistema original no maneja stock).',
      'Los datos se guardan sólo en este navegador (localStorage). Productos y comercios son ficticios.'
    ],
    onReset: () => { flashes = [['success', 'Datos de la demostración restablecidos.']]; history.replaceState(null, '', '#/login'); render(); }
  });
  const db = () => store.data;

  /* ---------- Helpers equivalentes a los del original ---------- */
  const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0, roundingMode: 'halfEven' });
  const gs = (v) => 'Gs. ' + fmt.format(Number(v)); // "Gs. {:,.0f}"
  const cmp = (a, b) => a.localeCompare(b, 'es');
  // slugify (app.py:43-62)
  function slugify(t) {
    t = t.trim().toLowerCase();
    const rep = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n', 'ü': 'u' };
    for (const [v, n] of Object.entries(rep)) t = t.split(v).join(n);
    let s = '';
    for (const ch of t) { if (/[\p{L}\p{N}]/u.test(ch)) s += ch; else if (' -_/'.includes(ch)) s += '-'; }
    while (s.includes('--')) s = s.replace(/--/g, '-');
    return s.replace(/^-+|-+$/g, '');
  }
  // str(datetime.now()) → "YYYY-MM-DD HH:MM:SS.ffffff"
  function ahora() {
    const d = new Date(); const p = (n, l = 2) => String(n).padStart(l, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}${p(Math.floor(Math.random() * 1000), 3)}`;
  }
  const categorias = () => [...db().categorias].sort((a, b) => cmp(a.nombre, b.nombre));
  const conteo = (c) => db().productos.filter((p) => p.categoria === c.nombre).length; // GROUP BY categoria
  const lugares = () => [...new Set(db().productos.map((p) => p.lugar_compra))].sort(cmp); // SELECT DISTINCT ... ORDER BY
  const catBySlug = (s) => db().categorias.find((c) => c.slug === s);
  const catById = (id) => db().categorias.find((c) => c.id === +id);
  const prodById = (id) => db().productos.find((p) => p.id === +id);
  const resumenDe = (c) => {
    const productos = db().productos.filter((p) => p.categoria === c.nombre).sort((a, b) => cmp(a.descripcion, b.descripcion))
      .map((p) => ({ ...p, ganancia: p.precio_reventa - p.precio_compra })); // app.py:403
    let total_compra = 0, total_reventa = 0;
    productos.forEach((p) => { total_compra += p.precio_compra; total_reventa += p.precio_reventa; });
    return { productos, resumen: { cantidad: productos.length, total_compra, total_reventa, ganancia_total: total_reventa - total_compra } };
  };
  const num2 = (v) => Number(v).toFixed(2); // NUMERIC(12,2) mostrado en el formulario de edición

  const flash = (cat, m) => flashes.push([cat, m]);
  const go = (h) => { if (location.hash !== h) location.hash = h; else render(); };
  const flashHTML = () => {
    if (!flashes.length) return '';
    const h = `<section class="flash-stack">${flashes.map(([c, m]) => `<div class="flash flash-${c}" role="status">${esc(m)}</div>`).join('')}</section>`;
    flashes = []; return h;
  };
  const datalist = () => `<datalist id="lugares_compra">${lugares().map((l) => `<option value="${esc(l)}">`).join('')}</datalist>`;

  /* ---------- Vistas (templates) ---------- */
  const views = {
    login: () => `
<section class="login-wrapper">
    <div class="login-card">
        <div class="login-header">
            <h2>Entrar al sistema</h2>
            <p>Ingresa tu usuario y contraseña.</p>
            <p class="demo-hint">Demo: usuario <strong>demo</strong> · contraseña <strong>demo1234</strong></p>
        </div>
        <form method="post" data-form="login" class="formulario-grid formulario-login">
            <div class="campo campo-grande">
                <label for="usuario">Usuario</label>
                <input type="text" name="usuario" id="usuario" autocomplete="username" required>
            </div>
            <div class="campo campo-grande">
                <label for="password">Contraseña</label>
                <input type="password" name="password" id="password" autocomplete="current-password" required>
            </div>
            <div class="formulario-acciones">
                <button type="submit" class="btn-principal btn-full">Entrar</button>
            </div>
        </form>
    </div>
</section>`,

    index: () => `
<section class="encabezado-pagina">
    <div>
        <p class="ruta">Inicio</p>
        <h2>Categorías</h2>
        <p class="subtexto">Selecciona una categoría para administrar sus productos.</p>
    </div>
    <a class="btn-secundario" href="#/categorias">Administrar categorías</a>
</section>
<section class="grid-categorias">
    ${categorias().map((c) => `
    <a class="categoria-card" href="#/categoria/${encodeURIComponent(c.slug)}" style="--categoria-color: ${esc(c.color)}">
        <div class="categoria-card-icono" aria-hidden="true">${esc(c.icono)}</div>
        <div class="categoria-card-texto">
            <h3>${esc(c.nombre)}</h3>
            <p>${conteo(c)} producto(s)</p>
        </div>
        <div class="categoria-card-boton">Entrar</div>
    </a>`).join('')}
</section>`,

    categoria: (c) => {
      const { productos, resumen } = resumenDe(c);
      return `
<section class="encabezado-pagina">
    <div>
        <p class="ruta">Categorías / ${esc(c.nombre)}</p>
        <h2>${esc(c.icono)} ${esc(c.nombre)}</h2>
        <p class="subtexto">Agrega y administra productos de forma simple.</p>
    </div>
    <a class="btn-secundario" href="#/">Volver</a>
</section>
<section class="grid-resumen" data-resumen>
    <div class="resumen-card"><span class="resumen-label">Productos</span><strong data-k="cantidad">${resumen.cantidad}</strong></div>
    <div class="resumen-card"><span class="resumen-label">Compra total</span><strong data-k="compra">${gs(resumen.total_compra)}</strong></div>
    <div class="resumen-card"><span class="resumen-label">Reventa total</span><strong data-k="reventa">${gs(resumen.total_reventa)}</strong></div>
    <div class="resumen-card"><span class="resumen-label">Ganancia estimada</span><strong data-k="ganancia">${gs(resumen.ganancia_total)}</strong></div>
</section>
<section class="bloque">
    <div class="bloque-titulo">
        <h3>Agregar producto</h3>
        <p>Completa estos datos y presiona el botón grande para guardar.</p>
    </div>
    <form method="post" data-form="nuevoProducto" data-slug="${esc(c.slug)}" class="formulario-grid">
        <div class="campo campo-grande">
            <label for="descripcion">Descripción de mercadería</label>
            <input type="text" name="descripcion" id="descripcion" placeholder="Ej.: Coca Cola 500 ml" autocomplete="off" required>
        </div>
        <div class="campo">
            <label for="precio_compra">Precio de compra</label>
            <input type="number" step="0.01" inputmode="decimal" name="precio_compra" id="precio_compra" placeholder="Ej.: 4500" required>
        </div>
        <div class="campo">
            <label for="precio_reventa">Precio de reventa</label>
            <input type="number" step="0.01" inputmode="decimal" name="precio_reventa" id="precio_reventa" placeholder="Ej.: 6000" required>
        </div>
        <div class="campo campo-grande">
            <label for="lugar_compra">Lugar de compra</label>
            <input type="text" name="lugar_compra" id="lugar_compra" list="lugares_compra" placeholder="Ej.: Casa Comercial San Miguel" autocomplete="off" required>
            ${datalist()}
        </div>
        <div class="formulario-acciones">
            <button type="submit" class="btn-principal btn-xl btn-full-mobile">Agregar producto</button>
        </div>
    </form>
</section>
<section class="bloque">
    <div class="bloque-titulo">
        <h3>Productos registrados</h3>
        <p>Tarjetas grandes para ver mejor desde celular o tablet.</p>
    </div>
    ${productos.length ? `<div class="productos-grid">${productos.map((p) => `
        <article class="producto-card" data-id="${p.id}">
            <div class="producto-card-header">
                <div>
                    <h4>${esc(p.descripcion)}</h4>
                    <span class="producto-id">ID #${p.id}</span>
                </div>
            </div>
            <div class="producto-datos">
                <div class="dato-item"><span class="dato-label">Precio de compra</span><strong>${gs(p.precio_compra)}</strong></div>
                <div class="dato-item"><span class="dato-label">Precio de reventa</span><strong>${gs(p.precio_reventa)}</strong></div>
                <div class="dato-item"><span class="dato-label">Ganancia</span><strong data-k="ganancia">${gs(p.ganancia)}</strong></div>
                <div class="dato-item dato-largo"><span class="dato-label">Lugar de compra</span><strong>${esc(p.lugar_compra)}</strong></div>
                <div class="dato-item"><span class="dato-label">Creado</span><strong>${esc(p.created_at)}</strong></div>
                <div class="dato-item"><span class="dato-label">Última edición</span><strong>${esc(p.updated_at)}</strong></div>
            </div>
            <div class="producto-acciones">
                <a class="btn-editar btn-full-mobile" href="#/editar/${p.id}">Editar</a>
                <a class="btn-eliminar btn-full-mobile" href="#/eliminar/${p.id}" data-confirm="¿Seguro que deseas eliminar este producto?">Eliminar</a>
            </div>
        </article>`).join('')}
    </div>` : `<div class="mensaje-vacio"><p>No hay productos cargados todavía en esta categoría.</p></div>`}
</section>`;
    },

    categorias: () => `
<section class="encabezado-pagina">
    <div>
        <p class="ruta">Categorías</p>
        <h2>Gestión de categorías</h2>
        <p class="subtexto">Crea, edita o elimina categorías sin tocar el código.</p>
    </div>
    <a class="btn-secundario" href="#/">Volver al inicio</a>
</section>
<section class="bloque">
    <div class="bloque-titulo">
        <h3>Nueva categoría</h3>
        <p>Completa los datos y guarda.</p>
    </div>
    <form method="post" data-form="nuevaCategoria" class="formulario-grid">
        <div class="campo">
            <label for="nombre">Nombre de categoría</label>
            <input type="text" name="nombre" id="nombre" placeholder="Ej.: Congelados" required>
        </div>
        <div class="campo">
            <label for="icono">Icono</label>
            <input type="text" name="icono" id="icono" placeholder="Ej.: ❄️" maxlength="5" required>
        </div>
        <div class="campo campo-grande">
            <label for="color">Color</label>
            <input type="color" name="color" id="color" value="#1F7A4C" required>
        </div>
        <div class="formulario-acciones">
            <button type="submit" class="btn-principal btn-xl btn-full-mobile">Guardar categoría</button>
        </div>
    </form>
</section>
<section class="bloque">
    <div class="bloque-titulo">
        <h3>Categorías cargadas</h3>
        <p>Administra las categorías del sistema.</p>
    </div>
    <div class="productos-grid">
        ${categorias().map((c) => `
        <article class="producto-card" data-cat="${c.id}">
            <div class="producto-card-header">
                <div>
                    <h4>${esc(c.icono)} ${esc(c.nombre)}</h4>
                    <span class="producto-id">${conteo(c)} producto(s)</span>
                </div>
            </div>
            <div class="dato-item dato-largo">
                <span class="dato-label">Color</span>
                <strong>${esc(c.color)}</strong>
                <div class="color-muestra" style="background-color: ${esc(c.color)};"></div>
            </div>
            <div class="producto-acciones">
                <a class="btn-editar btn-full-mobile" href="#/categorias/editar/${c.id}">Editar</a>
                <a class="btn-eliminar btn-full-mobile" href="#/categorias/eliminar/${c.id}" data-confirm="¿Seguro que deseas eliminar esta categoría?">Eliminar</a>
            </div>
        </article>`).join('')}
    </div>
</section>`,

    editarCategoria: (c) => `
<section class="encabezado-pagina">
    <div>
        <p class="ruta">Categorías / Editar</p>
        <h2>Editar categoría</h2>
        <p class="subtexto">Si cambias el nombre, los productos se actualizan automáticamente.</p>
    </div>
    <a class="btn-secundario" href="#/categorias">Volver</a>
</section>
<section class="bloque">
    <form method="post" data-form="editarCategoria" data-id="${c.id}" class="formulario-grid">
        <div class="campo">
            <label for="nombre">Nombre</label>
            <input type="text" name="nombre" id="nombre" value="${esc(c.nombre)}" required>
        </div>
        <div class="campo">
            <label for="icono">Icono</label>
            <input type="text" name="icono" id="icono" value="${esc(c.icono)}" maxlength="5" required>
        </div>
        <div class="campo campo-grande">
            <label for="color">Color</label>
            <input type="color" name="color" id="color" value="${esc(c.color)}" required>
        </div>
        <div class="formulario-acciones">
            <button type="submit" class="btn-principal btn-xl btn-full-mobile">Guardar cambios</button>
        </div>
    </form>
</section>`,

    editarProducto: (p) => `
<section class="encabezado-pagina">
    <div>
        <p class="ruta">Editar producto</p>
        <h2>Modificar producto</h2>
        <p class="subtexto">También puedes moverlo a otra categoría.</p>
    </div>
    <a class="btn-secundario" href="#/">Inicio</a>
</section>
<section class="bloque">
    <div class="bloque-titulo">
        <h3>Datos del producto</h3>
        <p>Edita los campos y guarda los cambios.</p>
    </div>
    <form method="post" data-form="editarProducto" data-id="${p.id}" class="formulario-grid">
        <div class="campo campo-grande">
            <label for="categoria">Categoría</label>
            <select name="categoria" id="categoria" required>
                ${categorias().map((c) => `<option value="${esc(c.nombre)}"${c.nombre === p.categoria ? ' selected' : ''}>${esc(c.icono)} ${esc(c.nombre)}</option>`).join('')}
            </select>
        </div>
        <div class="campo campo-grande">
            <label for="descripcion">Descripción de mercadería</label>
            <input type="text" name="descripcion" id="descripcion" value="${esc(p.descripcion)}" required>
        </div>
        <div class="campo">
            <label for="precio_compra">Precio de compra</label>
            <input type="number" step="0.01" inputmode="decimal" name="precio_compra" id="precio_compra" value="${num2(p.precio_compra)}" required>
        </div>
        <div class="campo">
            <label for="precio_reventa">Precio de reventa</label>
            <input type="number" step="0.01" inputmode="decimal" name="precio_reventa" id="precio_reventa" value="${num2(p.precio_reventa)}" required>
        </div>
        <div class="campo campo-grande">
            <label for="lugar_compra">Lugar de compra</label>
            <input type="text" name="lugar_compra" id="lugar_compra" list="lugares_compra" value="${esc(p.lugar_compra)}" required>
            ${datalist()}
        </div>
        <div class="campo">
            <label for="created_at">Fecha de creación</label>
            <input type="text" id="created_at" value="${esc(p.created_at)}" readonly>
        </div>
        <div class="campo">
            <label for="updated_at">Última edición</label>
            <input type="text" id="updated_at" value="${esc(p.updated_at)}" readonly>
        </div>
        <div class="formulario-acciones">
            <button type="submit" class="btn-principal btn-xl btn-full-mobile">Guardar cambios</button>
        </div>
    </form>
</section>`,

    // El original responde texto plano con 404 ("Categoría no encontrada", "Producto no encontrado")
    texto: (t) => `<p class="texto-plano">${esc(t)}</p><p><a class="btn-secundario" href="#/">Inicio</a></p>`
  };

  /* ---------- Router (equivalente a las rutas Flask) ---------- */
  function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    let m;
    if (h === '/logout') { db().logged = false; store.save(); flash('success', 'Sesión cerrada correctamente.'); return { redirect: '#/login' }; }
    if (h === '/login') return { view: views.login, title: 'Login' };
    if (!db().logged) return { redirect: '#/login' }; // @login_requerido
    if (h === '/') return { view: views.index, title: 'Inicio' };
    if (h === '/categorias') return { view: views.categorias, title: 'Categorías' };
    if ((m = h.match(/^\/categorias\/editar\/(\d+)$/))) {
      const c = catById(m[1]);
      return c ? { view: () => views.editarCategoria(c), title: 'Editar categoría' } : { view: () => views.texto('Categoría no encontrada'), title: '404' };
    }
    if ((m = h.match(/^\/categorias\/eliminar\/(\d+)$/))) { // app.py:317-341
      const c = catById(m[1]);
      if (!c) return { view: () => views.texto('Categoría no encontrada'), title: '404' };
      if (conteo(c) > 0) flash('error', 'No puedes eliminar una categoría que tiene productos cargados.');
      else { db().categorias = db().categorias.filter((x) => x.id !== c.id); store.save(); flash('success', 'Categoría eliminada correctamente.'); }
      return { redirect: '#/categorias' };
    }
    if ((m = h.match(/^\/categoria\/([^/]+)$/))) {
      const c = catBySlug(decodeURIComponent(m[1]));
      return c ? { view: () => views.categoria(c), title: c.nombre } : { view: () => views.texto('Categoría no encontrada'), title: '404' };
    }
    if ((m = h.match(/^\/editar\/(\d+)$/))) {
      const p = prodById(m[1]);
      return p ? { view: () => views.editarProducto(p), title: 'Editar producto' } : { view: () => views.texto('Producto no encontrado'), title: '404' };
    }
    if ((m = h.match(/^\/eliminar\/(\d+)$/))) { // app.py:499-522
      const p = prodById(m[1]);
      if (!p) return { view: () => views.texto('Producto no encontrado'), title: '404' };
      const c = db().categorias.find((x) => x.nombre === p.categoria);
      db().productos = db().productos.filter((x) => x.id !== p.id); store.save();
      flash('success', 'Producto eliminado correctamente.');
      return { redirect: c ? '#/categoria/' + encodeURIComponent(c.slug) : '#/' };
    }
    return { view: () => views.texto('Not Found'), title: '404' };
  }
  function render() {
    const r = route();
    if (r.redirect) { history.replaceState(null, '', r.redirect); return render(); }
    document.getElementById('menu').hidden = !db().logged;
    document.title = r.title + ' — Catálogo Web (demo)';
    app.innerHTML = flashHTML() + r.view();
    if (/login/.test(location.hash)) app.querySelector('#usuario')?.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

  /* ---------- Acciones (POST) ---------- */
  const g = (fd, k) => String(fd.get(k) || '').trim();
  const actions = {
    login(fd) { // app.py:192-206 (credenciales de demo en lugar de las del config)
      if (g(fd, 'usuario') === 'demo' && g(fd, 'password') === 'demo1234') {
        db().logged = true; store.save(); flash('success', 'Sesión iniciada correctamente.'); return go('#/');
      }
      flash('error', 'Usuario o contraseña incorrectos.'); render();
    },
    nuevaCategoria(fd) { // app.py:226-256
      const nombre = g(fd, 'nombre'), icono = g(fd, 'icono') || '📦', color = g(fd, 'color') || '#1F7A4C';
      if (!nombre) { flash('error', 'Debes completar el nombre de la categoría.'); return render(); }
      const slug = slugify(nombre);
      if (db().categorias.some((c) => c.nombre === nombre || c.slug === slug)) { flash('error', 'Ya existe una categoría con ese nombre.'); return render(); }
      db().categorias.push({ id: store.nextId('categoria'), nombre, slug, icono, color }); store.save();
      flash('success', 'Categoría creada correctamente.'); render();
    },
    editarCategoria(fd, form) { // app.py:270-312
      const c = catById(form.dataset.id);
      const nombre = g(fd, 'nombre'), icono = g(fd, 'icono') || '📦', color = g(fd, 'color') || '#1F7A4C';
      if (!nombre) { flash('error', 'Debes completar el nombre de la categoría.'); return render(); }
      const slug = slugify(nombre);
      if (db().categorias.some((x) => (x.nombre === nombre || x.slug === slug) && x.id !== c.id)) { flash('error', 'Ya existe otra categoría con ese nombre.'); return render(); }
      const anterior = c.nombre;
      Object.assign(c, { nombre, slug, icono, color });
      if (nombre !== anterior) { const t = ahora(); db().productos.forEach((p) => { if (p.categoria === anterior) { p.categoria = nombre; p.updated_at = t; } }); }
      store.save(); flash('success', 'Categoría editada correctamente.'); go('#/categorias');
    },
    nuevoProducto(fd, form) { // app.py:352-383
      const descripcion = g(fd, 'descripcion'), pc = g(fd, 'precio_compra'), pr = g(fd, 'precio_reventa'), lugar_compra = g(fd, 'lugar_compra');
      if (!descripcion || !pc || !pr || !lugar_compra) { flash('error', 'Completa todos los campos para guardar el producto.'); return render(); }
      const c = catBySlug(form.dataset.slug); const t = ahora();
      db().productos.push({ id: store.nextId('producto'), categoria: c.nombre, descripcion, precio_compra: round2(parseFloat(pc)), precio_reventa: round2(parseFloat(pr)), lugar_compra, created_at: t, updated_at: t });
      store.save(); flash('success', 'Producto guardado correctamente.'); render();
    },
    editarProducto(fd, form) { // app.py:439-482
      const p = prodById(form.dataset.id);
      const descripcion = g(fd, 'descripcion'), pc = g(fd, 'precio_compra'), pr = g(fd, 'precio_reventa'), lugar_compra = g(fd, 'lugar_compra'), cat = g(fd, 'categoria');
      if (!descripcion || !pc || !pr || !lugar_compra || !cat) { flash('error', 'Completa todos los campos para editar el producto.'); return render(); }
      const destino = db().categorias.find((c) => c.nombre === cat);
      if (!destino) { flash('error', 'La categoría seleccionada no existe.'); return render(); }
      Object.assign(p, { categoria: cat, descripcion, precio_compra: round2(parseFloat(pc)), precio_reventa: round2(parseFloat(pr)), lugar_compra, updated_at: ahora() });
      store.save(); flash('success', 'Producto editado correctamente.'); go('#/categoria/' + encodeURIComponent(destino.slug));
    }
  };
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; } // columna NUMERIC(12,2)

  app.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    actions[f.dataset.form](new FormData(f), f);
    window.scrollTo(0, 0);
  });
  // onclick="return confirm('...')" del original, con el diálogo accesible del shell
  app.addEventListener('click', async (e) => {
    const a = e.target.closest('a[data-confirm]');
    if (!a) return;
    e.preventDefault();
    if (await DemoShell.confirm('Confirmar', a.dataset.confirm, 'Aceptar')) location.hash = a.getAttribute('href');
  });

  window.__catalogo = { db, gs, slugify, resumenDe };
  render();
})();
