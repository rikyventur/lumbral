// Editor visual de diseno.js. No cambia nada en el servidor: descarga un archivo o lo prueba en este navegador.
(() => {
  const T = LumbralTema; const D = LumbralData; const Art = LumbralArt;
  document.documentElement.removeAttribute('style'); // el editor no usa los colores que se están editando
  const $ = (s) => document.querySelector(s);
  const copy = (o) => JSON.parse(JSON.stringify(o));
  let d = copy(T.active);
  let scene = 'mesa';

  const PRESETS = {
    Original: { colores: T.base.colores, luces: Object.fromEntries(Object.entries(T.base.luces).map(([k, l]) => [k, l.color])) },
    Bosque: { colores: { fondo: '#16302a', texto: '#eef3e2', acento: '#f4c95d', carta: '#f6f1df', tinta: '#1c2620' }, luces: { ambar: '#e0a030', coral: '#d9604a', musgo: '#7fae4a', anil: '#4a90b8', malva: '#a77bc0', chispa: '#f4efd6' } },
    'De día': { colores: { fondo: '#e9eef2', texto: '#1f2a3a', acento: '#f2b632', carta: '#ffffff', tinta: '#1f2a3a' }, luces: { ambar: '#f0ab2e', coral: '#ea5f4c', musgo: '#64a63f', anil: '#3f86d6', malva: '#a964cc', chispa: '#fff3c4' } },
    Contraste: { colores: { fondo: '#000000', texto: '#ffffff', acento: '#ffe600', carta: '#ffffff', tinta: '#000000' }, luces: { ambar: '#ffb000', coral: '#ff5b3a', musgo: '#3fbf5a', anil: '#2f7dff', malva: '#d26bff', chispa: '#ffffff' } },
  };
  const COLOR_LABELS = { fondo: 'Fondo', texto: 'Texto', acento: 'Botones y avisos', carta: 'Papel de las cartas', tinta: 'Tinta de las cartas' };

  // `data-p` es la ruta del valor dentro del diseño, por ejemplo luces.ambar.color
  const get = (p) => p.split('.').reduce((o, k) => (o ? o[k] : undefined), d);
  function set(p, v) {
    const keys = p.split('.'); const last = keys.pop();
    keys.reduce((o, k) => { if (!o[k]) o[k] = {}; return o[k]; }, d)[last] = v;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const field = (p, max, hint, label) => `<input type="text" data-p="${p}" maxlength="${max}" value="${esc(get(p) || '')}" placeholder="${esc(hint)}" aria-label="${esc(label)}">`;
  const swatch = (p, label) => `<input type="color" data-p="${p}" value="${get(p)}" aria-label="${esc(label)}">`;
  const seg = (p, options) => `<div class="seg">${Object.entries(options).map(([v, t]) => `<label><input type="radio" name="${p}" data-p="${p}" value="${v}" ${get(p) === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;

  function draw() {
    const open = [...document.querySelectorAll('details')].map((x) => x.open);
    const O = D.ORIGINAL;
    $('#panel').innerHTML = `<h1>Diseñador</h1><p class="lead">Cambia el aspecto del juego sin tocar las reglas.</p>
      <fieldset><legend>Empezar desde</legend><div class="presets">${Object.entries(PRESETS).map(([n, p]) => `<button type="button" data-preset="${n}"><span class="sw">${[p.colores.fondo, p.colores.acento, ...Object.values(p.luces).slice(0, 5)].map((c) => `<i style="background:${c}"></i>`).join('')}</span>${n}</button>`).join('')}</div></fieldset>
      <fieldset><legend>Portada</legend><label>Título<input type="text" data-p="titulo" maxlength="24" value="${esc(d.titulo)}"></label><label>Presentación<textarea data-p="lema" maxlength="220">${esc(d.lema)}</textarea></label></fieldset>
      <fieldset><legend>Colores</legend>${Object.entries(COLOR_LABELS).map(([k, t]) => `<div class="line"><span>${t}</span>${swatch(`colores.${k}`, t)}</div>`).join('')}<p class="warn" id="warn" role="status"></p></fieldset>
      <fieldset><legend>Luces</legend>${Object.keys(d.luces).map((k) => `<div class="line">${swatch(`luces.${k}.color`, `Color de ${O_LIGHTS[k]}`)}${field(`luces.${k}.nombre`, 14, O_LIGHTS[k], `Nombre de la luz ${O_LIGHTS[k]}`)}</div>`).join('')}</fieldset>
      <fieldset><legend>Letra</legend>${seg('letra', Object.fromEntries(Object.entries(T.LETRAS).map(([k, l]) => [k, l.nombre])))}</fieldset>
      <fieldset><legend>Costes en la carta</legend>${seg('costes', { fila: 'En fila, abajo', columna: 'En columna, sobre el dibujo' })}</fieldset>
      <fieldset><legend>Esquinas de las cartas</legend><input type="range" data-p="esquinas" min="0" max="16" value="${d.esquinas}" aria-label="Esquinas de las cartas, de rectas a redondas"></fieldset>
      <details><summary>Nombres de los linajes</summary>${Object.entries(O.linajes).map(([k, n]) => `<div class="line">${Art.lineage(k)}${field(`linajes.${k}`, 18, n, `Linaje ${n}`)}</div>`).join('')}</details>
      <details><summary>Nombres de los mentores</summary>${Object.entries(O.mentores).map(([k, m]) => `<div class="line"><img src="${Art.person(k)}" alt="">${field(`mentores.${k}.nombre`, 22, m.nombre, `Nombre de ${m.nombre}`)}${field(`mentores.${k}.oficio`, 22, m.oficio, `Oficio de ${m.nombre}`)}</div>`).join('')}</details>
      <details><summary>Nombres de los ancestros</summary>${Object.entries(O.ancestros).map(([k, n]) => `<div class="line"><img src="${Art.ancestor(D.ANCESTORS[k])}" alt="">${field(`ancestros.${k}`, 18, n, `Ancestro ${n}`)}</div>`).join('')}</details>`;
    document.querySelectorAll('details').forEach((x, i) => { x.open = !!open[i]; });
  }
  const O_LIGHTS = Object.fromEntries(Object.entries(T.base.luces).map(([k, l]) => [k, l.nombre]));

  // ---------- Vista previa ----------
  const frames = [...document.querySelectorAll('iframe')];
  let front = 0; let turn = 0; let timer;
  function fit() {
    const { width, height } = $('.frames').getBoundingClientRect();
    const w = Math.max(width, 1280); const k = width / w;
    frames.forEach((f) => { f.style.width = `${w}px`; f.style.height = `${height / k}px`; f.style.transform = `scale(${k})`; });
  }
  function preview() {
    const packed = btoa(unescape(encodeURIComponent(JSON.stringify(T.clean(d, T.base)))));
    const mine = ++turn; const back = frames[1 - front];
    // Se carga detrás y se enseña al terminar, para que no parpadee.
    back.onload = () => { if (mine !== turn) return; back.classList.remove('off'); frames[front].classList.add('off'); front = 1 - front; };
    back.src = `index.html?v=${mine}#escena=${scene}&vista=${encodeURIComponent(packed)}`;
    const { colores: c } = d; const low = (a, b) => T.contrast(a, b) < 4.5;
    $('#warn').textContent = [low(c.texto, c.fondo) && 'El texto se lee mal sobre el fondo.', low(c.tinta, c.carta) && 'La tinta se lee mal sobre el papel de las cartas.'].filter(Boolean).join(' ');
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(preview, 250); };
  const note = (t) => { $('#note').textContent = t; };

  // ---------- Archivo ----------
  function file() {
    const out = T.clean(d, T.base);
    // Los nombres sin cambiar no se escriben, para que el archivo quede corto.
    for (const g of ['linajes', 'ancestros']) out[g] = Object.fromEntries(Object.entries(out[g]).filter(([, v]) => v));
    out.mentores = Object.fromEntries(Object.entries(out.mentores).map(([k, m]) => [k, Object.fromEntries(Object.entries(m).filter(([, v]) => v))]).filter(([, m]) => Object.keys(m).length));
    return `// Aspecto del juego. Puedes editarlo a mano o usar disenador.html, que genera este mismo archivo.\nconst LumbralDiseno = ${JSON.stringify(out, null, 2)};\nif (typeof module !== 'undefined') module.exports = LumbralDiseno;\n`;
  }
  const actions = {
    download() {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([file()], { type: 'text/javascript' })); a.download = 'diseno.js'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      note('Descargado. Sustituye con él el archivo js/diseno.js para que lo vea todo el mundo.');
    },
    try() {
      try { localStorage.setItem(T.KEY, JSON.stringify(T.clean(d, T.base))); note('Guardado solo en este navegador. Abre el juego para verlo; en la portada puedes quitarlo.'); } catch { note('Este navegador no deja guardar la prueba. Descarga el archivo.'); }
    },
    reset() {
      if (!confirm('¿Descartar los cambios y volver al diseño del archivo?')) return;
      d = copy(T.base); try { localStorage.removeItem(T.KEY); } catch { /* sin almacenamiento */ }
      draw(); preview(); note('Has vuelto al diseño de js/diseno.js.');
    },
  };
  document.addEventListener('input', (ev) => {
    const el = ev.target; if (!el.dataset.p) return;
    set(el.dataset.p, el.type === 'range' ? Number(el.value) : el.value); later();
  });
  document.addEventListener('submit', (ev) => ev.preventDefault());
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.do) actions[b.dataset.do]();
    if (b.dataset.preset) { const p = PRESETS[b.dataset.preset]; d.colores = copy(p.colores); for (const [k, c] of Object.entries(p.luces)) d.luces[k].color = c; draw(); preview(); }
    if (b.dataset.scene) { scene = b.dataset.scene; document.querySelectorAll('[data-scene]').forEach((x) => x.setAttribute('aria-pressed', x === b)); preview(); }
  });
  window.addEventListener('resize', fit);
  draw(); fit(); preview();
})();
