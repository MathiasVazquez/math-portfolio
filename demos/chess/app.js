/* Demo fiel de ChessTournament (Flask, una sola página en app.py).
   Cada acción replica una ruta del original y vuelve a "/" con un mensaje flash (patrón PRG):
     /agregar_jugador, /iniciar_torneo, /registrar_resultado, /desempatar, /resetear, /exportar_PDF.
   Reglas copiadas del código original:
     - Ida y vuelta: para cada i<j (orden de inscripción) se agrega (Pi,Pj) y (Pj,Pi) si no existen   (generar_todas_las_partidas)
     - Puntos = contador acumulado: 1-0 → +1 a jugador1, 0-1 → +1 a jugador2, 0.5-0.5 → +0.5 a ambos     (actualizar_puntos)
     - Orden = sorted(puntos, reverse=True), estable; puestos compartidos 1,2,2,4                          (calcular_puestos)
     - Alerta roja por cada grupo empatado (cualquier puesto); "Ganador" solo si no hay empate en el 1.º  (grupos_empatados)
     - Desempate: agrega (A,B) solo si no existe ni (A,B) ni (B,A) — tras iniciar el torneo no agrega nada (bug original)
     - Los puntos se muestran como en Python: 1 (int), 1.5 y 1.0 (float tras un empate). */
(function () {
  const { esc } = DemoShell;
  const app = document.getElementById('app');

  /* ---------- Lógica (equivalente a app.py) ---------- */
  // Los puntos guardan si son "float" de Python (f) para mostrar 1.0 como el original.
  const repr = (j) => (j.f && Number.isInteger(j.puntos) ? j.puntos.toFixed(1) : String(j.puntos));
  const buscar = (d, nombre) => d.jugadores.find((j) => j.nombre === nombre) || null;
  function actualizarPuntos(j1, j2, r) {
    if (r === '1-0') j1.puntos += 1;
    else if (r === '0-1') j2.puntos += 1;
    else if (r === '0.5-0.5') { j1.puntos += 0.5; j2.puntos += 0.5; j1.f = true; j2.f = true; }
  }
  function generarTodas(d) {
    const ex = new Set(d.partidas.map((p) => p.jugador1 + '\u0000' + p.jugador2));
    const js = d.jugadores;
    for (let i = 0; i < js.length; i++) for (let j = i + 1; j < js.length; j++) {
      const a = js[i].nombre, b = js[j].nombre;
      if (!ex.has(a + '\u0000' + b)) d.partidas.push({ jugador1: a, jugador2: b, resultado: null });
      if (!ex.has(b + '\u0000' + a)) d.partidas.push({ jugador1: b, jugador2: a, resultado: null });
    }
  }
  const ordenados = (d) => [...d.jugadores].sort((a, b) => b.puntos - a.puntos); // Array.sort es estable
  function gruposEmpatados(o) {
    const g = []; if (!o.length) return g;
    let pa = o[0].puntos, grupo = [o[0]];
    for (const j of o.slice(1)) {
      if (j.puntos === pa) grupo.push(j);
      else { if (grupo.length > 1) g.push([grupo[0], grupo]); pa = j.puntos; grupo = [j]; }
    }
    if (grupo.length > 1) g.push([grupo[0], grupo]);
    return g;
  }
  function calcularPuestos(o) {
    const r = []; let pa = 1, i = 0;
    while (i < o.length) {
      const grupo = [o[i]];
      while (i + 1 < o.length && o[i + 1].puntos === o[i].puntos) { grupo.push(o[i + 1]); i++; }
      grupo.forEach((j) => r.push([pa, j]));
      pa += grupo.length; i++;
    }
    return r;
  }

  /* ---------- Datos ficticios ---------- */
  function seed() {
    const d = { jugadores: [], partidas: [] };
    ['Alfil Rojo', 'Torre Norte', 'Caballo Veloz', 'Dama Blanca'].forEach((n) => d.jugadores.push({ nombre: n, puntos: 0 }));
    generarTodas(d);
    const res = [['Alfil Rojo', 'Torre Norte', '1-0'], ['Torre Norte', 'Alfil Rojo', '0.5-0.5'], ['Alfil Rojo', 'Caballo Veloz', '1-0'],
      ['Torre Norte', 'Caballo Veloz', '1-0'], ['Dama Blanca', 'Alfil Rojo', '1-0'], ['Dama Blanca', 'Caballo Veloz', '0.5-0.5']];
    res.forEach(([a, b, r]) => { const p = d.partidas.find((x) => x.jugador1 === a && x.jugador2 === b && x.resultado === null); p.resultado = r; actualizarPuntos(buscar(d, a), buscar(d, b), r); });
    return d;
  }

  let flashes = [];
  const { store, confirm } = DemoShell.init({
    id: 'chess', name: 'ChessTournament', seed,
    notes: [
      'Torneo de ejemplo: 4 jugadores ficticios, 6 de 12 partidas jugadas y empate en el 2.º puesto.',
      'Emparejamiento ida y vuelta (n·(n−1) partidas) y puntaje 1 / 0,5 / 0 como contador, igual que el original. Los resultados no se pueden editar.',
      'El botón «Generar match de desempate» conserva el comportamiento del original: si los empatados ya tienen partidas entre sí (siempre, tras iniciar el torneo), no agrega nada pero muestra el mensaje de éxito.',
      'Bootstrap 5.3.3 se reemplazó por un subconjunto local de sus estilos; el PDF (Letter, Helvetica) se genera en el navegador con el mismo texto que reportlab.'
    ],
    onReset: () => { flashes = []; render(); }
  });
  const db = () => store.data;
  const flash = (m) => flashes.push(m);
  const commit = () => { store.save(); render(); };

  /* ---------- Rutas (acciones) ---------- */
  const routes = {
    agregar_jugador(form) {
      const nombre = (form.nombre.value || '').trim();
      if (nombre === '') flash('El nombre no puede estar vacío.');
      else if (buscar(db(), nombre)) flash('Jugador ya registrado.');
      else { db().jugadores.push({ nombre, puntos: 0 }); flash(`Jugador '${nombre}' agregado.`); }
      commit();
    },
    iniciar_torneo() {
      if (db().jugadores.length < 2) { flash('Se necesitan al menos 2 jugadores para iniciar el torneo.'); return commit(); }
      generarTodas(db());
      flash('Torneo iniciado: se generaron todas las partidas (ida y vuelta).');
      commit();
    },
    registrar_resultado(form) {
      const j1 = form.jugador1.value, j2 = form.jugador2.value, resultado = form.resultado.value;
      if (!resultado) { flash('Debe seleccionar un resultado.'); return commit(); }
      const p = db().partidas.find((x) => x.jugador1 === j1 && x.jugador2 === j2 && x.resultado === null);
      if (p) {
        p.resultado = resultado;
        actualizarPuntos(buscar(db(), j1), buscar(db(), j2), resultado);
        flash(`Resultado registrado: ${j1} vs ${j2} = ${resultado}`);
      } else flash('No se encontró la partida pendiente.');
      commit();
    },
    desempatar(form) {
      const nombres = form.jugadores.value.split(',');
      const ex = new Set(db().partidas.map((p) => p.jugador1 + '\u0000' + p.jugador2));
      for (let i = 0; i < nombres.length; i++) for (let j = i + 1; j < nombres.length; j++) {
        const a = nombres[i], b = nombres[j];
        if (!ex.has(a + '\u0000' + b) && !ex.has(b + '\u0000' + a)) db().partidas.push({ jugador1: a, jugador2: b, resultado: null, desempate: true });
      }
      flash('¡Se generó un match de desempate entre los empatados!');
      commit();
    },
    async resetear() {
      if (!(await confirm('Resetear', '¿Estás seguro de que deseas borrar todo?', 'Aceptar'))) return;
      db().jugadores.length = 0; db().partidas.length = 0;
      flash('¡Torneo reiniciado! Todos los datos han sido borrados.');
      commit();
    },
    exportar_PDF() {
      const W = 612, H = 792; // letter
      const pages = [[{ x: 72, y: H - 72, size: 18, bold: true, text: 'Ranking del Torneo de Ajedrez' }]];
      let y = H - 108;
      ordenados(db()).forEach((j, k) => {
        pages[pages.length - 1].push({ x: 72, y, size: 12, text: `${k + 1}. ${j.nombre}: ${repr(j)} puntos` });
        y -= 18;
        if (y < 72) { pages.push([]); y = H - 72; } // c.showPage()
      });
      if (!pages[pages.length - 1].length && pages.length > 1) pages.pop(); // reportlab no emite una página vacía final
      DemoShell.pdf(pages, 'ranking_torneo.pdf', [W, H]);
    }
  };

  /* ---------- Vista (render_template_string de "/") ---------- */
  function render() {
    const d = db();
    const o = ordenados(d);
    const pend = d.partidas.filter((p) => p.resultado === null);
    const fin = d.partidas.filter((p) => p.resultado !== null);
    const grupos = gruposEmpatados(o);
    const hayEmpatePrimero = o.length ? o.filter((j) => j.puntos === o[0].puntos).length > 1 : false;
    const puestos = calcularPuestos(o);
    const msgs = flashes; flashes = [];
    let tbIdx = 0;

    app.innerHTML = `
    <h1 class="mb-4 text-center">Torneo de Ajedrez</h1>
    ${msgs.length ? `<div class="alert alert-success" role="status"><ul class="mb-0">${msgs.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
    ${grupos.map(([pj, grupo]) => {
      const nombres = grupo.map((j) => j.nombre);
      const emp = pend.filter((p) => p.desempate && nombres.includes(p.jugador1) && nombres.includes(p.jugador2));
      return `<div class="alert desempate-alert text-center mb-2">
        Empate en el puesto con ${esc(repr(pj))} puntos entre:
        ${grupo.map((j) => `<strong>${esc(j.nombre)}</strong>`).join(', ')}
        <br>
        <form class="d-inline" data-route="desempatar">
          <input type="hidden" name="jugadores" value="${esc(nombres.join(','))}">
          <button type="submit" class="btn btn-sm btn-danger mt-2">Generar match de desempate</button>
        </form>
        ${tbIdx++ === 0 ? '<small class="nota-original">Comportamiento del original: si los empatados ya tienen partidas entre sí (siempre, tras iniciar el torneo), este botón no agrega ninguna partida aunque muestre el mensaje de éxito.</small>' : ''}
        ${emp.length ? `<div class="mt-2"><strong>Match de desempate pendiente:</strong>
          <ul class="list-unstyled mb-0">${emp.map((p) => `<li><span class="badge desempate-badge">Desempate</span> <strong>${esc(p.jugador1)}</strong> vs <strong>${esc(p.jugador2)}</strong></li>`).join('')}</ul></div>` : ''}
      </div>`;
    }).join('')}

    <div class="card">
      <div class="card-header"><h2 class="h5 mb-0">Jugadores</h2></div>
      <ul class="list-group list-group-flush" id="ranking">
      ${puestos.length ? puestos.map(([pu, j]) => `
        <li class="list-group-item d-flex justify-content-between align-items-center">
          <span>
            <span class="badge puesto-badge me-2">#${pu}</span>
            ${esc(j.nombre)}
            ${!hayEmpatePrimero && pu === 1 ? '<span class="badge bg-success ms-2">Ganador</span>' : ''}
          </span>
          <span class="badge bg-primary rounded-pill">${esc(repr(j))} puntos</span>
        </li>`).join('') : '<li class="list-group-item">No hay jugadores registrados.</li>'}
      </ul>
      <div class="card-body">
        <h3 class="h6">Agregar jugador</h3>
        <form class="row g-2" data-route="agregar_jugador">
          <div class="col-12 col-sm">
            <label class="visually-hidden" for="nombre">Nombre</label>
            <input name="nombre" id="nombre" class="form-control" placeholder="Nombre" required>
          </div>
          <div class="col-12 col-sm-auto">
            <button type="submit" class="btn btn-success w-100">Agregar</button>
          </div>
        </form>
      </div>
    </div>

    <div class="botones-contenedor mb-3">
      <form data-route="iniciar_torneo" class="flex-grow-1"><button type="submit" class="btn btn-warning btn-iniciar-torneo">Iniciar Torneo</button></form>
      <form data-route="resetear"><button type="submit" class="btn btn-danger btn-fijo">Resetear</button></form>
      <form data-route="exportar_PDF"><button type="submit" class="btn btn-secondary btn-fijo">Exportar PDF</button></form>
    </div>

    <div class="row">
      <div class="col-md-6 mb-3 mb-md-0">
        <div class="card">
          <div class="card-header"><h2 class="h6 mb-0">Partidas pendientes</h2></div>
          <ul class="list-group list-group-flush" id="pendientes">
          ${pend.length ? pend.map((p, i) => `
            <li class="list-group-item ${p.desempate ? 'match-desempate' : ''}">
              <strong>${esc(p.jugador1)}</strong> vs <strong>${esc(p.jugador2)}</strong>
              ${p.desempate ? '<span class="badge desempate-badge ms-2">Desempate</span>' : ''}
              <form class="form-inline mt-2" data-route="registrar_resultado">
                <input type="hidden" name="jugador1" value="${esc(p.jugador1)}">
                <input type="hidden" name="jugador2" value="${esc(p.jugador2)}">
                <select name="resultado" class="form-select form-select-sm me-2" required aria-label="Resultado de ${esc(p.jugador1)} vs ${esc(p.jugador2)}">
                  <option value="">Resultado</option>
                  <option value="1-0">Gana ${esc(p.jugador1)}</option>
                  <option value="0-1">Gana ${esc(p.jugador2)}</option>
                  <option value="0.5-0.5">Empate</option>
                </select>
                <button type="submit" class="btn btn-primary btn-sm">Guardar</button>
              </form>
            </li>`).join('') : '<li class="list-group-item">No hay partidas pendientes.</li>'}
          </ul>
        </div>
      </div>
      <div class="col-md-6">
        <div class="card">
          <div class="card-header"><h2 class="h6 mb-0">Partidas finalizadas</h2></div>
          <ul class="list-group list-group-flush" id="finalizadas">
          ${fin.length ? fin.map((p) => `
            <li class="list-group-item ${p.desempate ? 'match-desempate' : ''}">
              <strong>${esc(p.jugador1)}</strong> vs <strong>${esc(p.jugador2)}</strong>
              <span class="badge bg-success ms-2">Resultado: ${esc(p.resultado)}</span>
              ${p.desempate ? '<span class="badge desempate-badge ms-2">Desempate</span>' : ''}
            </li>`).join('') : '<li class="list-group-item">No hay partidas finalizadas.</li>'}
          </ul>
        </div>
      </div>
    </div>`;
    if (msgs.length) app.querySelector('.alert-success').scrollIntoView({ block: 'nearest' });
  }

  app.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-route]');
    if (!f) return;
    e.preventDefault();
    routes[f.dataset.route](f);
  });

  window.__chess = { db, repr, ordenados, calcularPuestos, gruposEmpatados };
  render();
})();
