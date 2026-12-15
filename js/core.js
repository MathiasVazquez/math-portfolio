/* Utilidades del sitio. Las demos usan su propio shell en demos/_shell/. */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let toastTimer;
  function toast(msg, kind = 'ok') {
    const t = document.getElementById('toast');
    // Los <dialog> modales viven en la top layer: el toast debe estar dentro del diálogo abierto para verse.
    const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
    if (t.parentElement !== host) host.appendChild(t);
    t.textContent = msg;
    t.dataset.kind = kind;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  window.UI = { esc, toast, reducedMotion };
})();
