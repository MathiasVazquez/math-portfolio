/* Shell común de las demos: barra «Demo», reinicio de datos, regreso al portafolio y almacenamiento local.
   Cada demo llama a DemoShell.init({ id, name, seed, notes }) y usa el store devuelto.
   Los datos viven solo en localStorage del navegador del visitante (clave mvdemo:<id>); no hay red. */
(function () {
  const KEY = (id) => 'mvdemo:' + id + ':v1';
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function confirmBox(title, text, okLabel) {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'dshell-modal';
      wrap.innerHTML = `<div class="dshell-dialog" role="alertdialog" aria-modal="true" aria-labelledby="dsh-t" aria-describedby="dsh-d">
        <h2 id="dsh-t"></h2><p id="dsh-d"></p>
        <div class="dshell-actions"><button class="dshell-btn" data-v="0">Cancelar</button><button class="dshell-btn primary" data-v="1"></button></div></div>`;
      wrap.querySelector('#dsh-t').textContent = title;
      wrap.querySelector('#dsh-d').textContent = text;
      wrap.querySelector('[data-v="1"]').textContent = okLabel;
      const prev = document.activeElement;
      const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey, true); prev && prev.focus && prev.focus(); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
      wrap.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === wrap) done(false); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(wrap);
      wrap.querySelector('[data-v="0"]').focus();
    });
  }

  function init({ id, name, seed, notes = [], onReset }) {
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY(id))); } catch (_) { data = null; }
    if (!data) data = clone(seed());

    const store = {
      get data() { return data; },
      save() { try { localStorage.setItem(KEY(id), JSON.stringify(data)); } catch (_) {} },
      reset() { data = clone(seed()); try { localStorage.removeItem(KEY(id)); } catch (_) {} },
      nextId(key) { data._seq = data._seq || {}; data._seq[key] = (data._seq[key] || 0) + 1; return data._seq[key]; }
    };

    const back = new URL('../../index.html#p/' + id, location.href).href;
    const bar = document.createElement('div');
    bar.className = 'dshell-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Controles de la demostración');
    bar.innerHTML = `<span class="dshell-flag">Demo<span class="dshell-long">&nbsp;· datos ficticios</span></span>
      <span class="dshell-name"><strong></strong> — réplica funcional para el portafolio</span>
      <span class="dshell-spacer"></span>
      <span class="dshell-info"><button class="dshell-btn" type="button" aria-expanded="false" data-info aria-label="Acerca de esta demo"><span aria-hidden="true">i</span><span class="dshell-long">&nbsp;Acerca de esta demo</span></button></span>
      <button class="dshell-btn" type="button" data-reset>↺ Reiniciar <span class="dshell-long">datos</span></button>
      <a class="dshell-btn primary" href="${back}">← Volver <span class="dshell-long">al portafolio</span></a>`;
    bar.querySelector('.dshell-name strong').textContent = name;
    document.body.prepend(bar);
    if (!document.querySelector('link[rel="icon"]')) {
      const ic = document.createElement('link'); ic.rel = 'icon';
      ic.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230a0c0f'/%3E%3Ctext x='16' y='21' font-family='Arial' font-weight='700' font-size='13' text-anchor='middle' fill='%23c6f35e'%3EMV%3C/text%3E%3C/svg%3E";
      document.head.appendChild(ic);
    }

    const infoBtn = bar.querySelector('[data-info]');
    let pop = null;
    const closePop = () => { if (pop) { pop.remove(); pop = null; infoBtn.setAttribute('aria-expanded', 'false'); } };
    infoBtn.addEventListener('click', () => {
      if (pop) return closePop();
      pop = document.createElement('div');
      pop.className = 'dshell-pop';
      pop.innerHTML = '<strong>Demostración local</strong>Funciona solo en tu navegador con datos ficticios. No se conecta a servidores, bases de datos ni servicios reales.<ul></ul>';
      notes.forEach((n) => { const li = document.createElement('li'); li.textContent = n; pop.querySelector('ul').appendChild(li); });
      infoBtn.parentElement.appendChild(pop);
      infoBtn.setAttribute('aria-expanded', 'true');
    });
    document.addEventListener('click', (e) => { if (pop && !e.target.closest('.dshell-info')) closePop(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); });

    bar.querySelector('[data-reset]').addEventListener('click', async () => {
      if (!(await confirmBox('Reiniciar datos', 'Se descartarán los cambios realizados y se restaurarán los datos ficticios iniciales.', 'Reiniciar'))) return;
      store.reset();
      onReset && onReset();
    });

    return { store, confirm: confirmBox };
  }

  /* Utilidades compartidas */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const isoToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const isoAddDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  /* Generador mínimo de PDF (texto, Helvetica) para reproducir exportaciones simples sin dependencias.
     pages: [[{x, y, size, bold, text}]] en puntos, origen abajo-izquierda (como reportlab). */
  function pdf(pages, filename, size) {
    const [pw, ph] = size || [595.28, 841.89]; // A4 por defecto; p. ej. [612, 792] = Letter
    const enc = (t) => String(t).replace(/[\\()]/g, (m) => '\\' + m);
    const latin = (t) => { let out = ''; for (const ch of String(t)) { const c = ch.charCodeAt(0); out += c < 256 ? ch : '?'; } return out; };
    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    const fontR = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontB = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const pagesId = objs.length + 1; objs.push(null);
    const kids = [];
    pages.forEach((lines) => {
      const stream = lines.map((l) => `BT /${l.bold ? 'F2' : 'F1'} ${l.size} Tf ${l.x} ${l.y} Td (${enc(latin(l.text))}) Tj ET`).join('\n');
      const c = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /Font << /F1 ${fontR} 0 R /F2 ${fontB} 0 R >> >> /Contents ${c} 0 R >>`));
    });
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    const cat = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    let body = '%PDF-1.4\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(body.length); body += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = body.length;
    body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    body += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const bytes = new Uint8Array(body.length);
    for (let i = 0; i < body.length; i++) bytes[i] = body.charCodeAt(i) & 255;
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return blob;
  }

  window.DemoShell = { init, esc, isoToday, isoAddDays, pdf, confirm: confirmBox };
})();
