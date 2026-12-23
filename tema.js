// Lee el diseño, lo revisa y lo aplica a la página. No hace falta tocar este archivo.
const LumbralTema = ((file) => {
  const KEY = 'lumbral-diseno';
  const HEX = /^#[0-9a-f]{6}$/i;
  const LETRAS = {
    redonda: { nombre: 'Redonda', titulos: 'Caprasimo, Georgia, serif', texto: 'Atkinson, system-ui, sans-serif' },
    limpia: { nombre: 'Limpia', titulos: 'Atkinson, system-ui, sans-serif', texto: 'Atkinson, system-ui, sans-serif' },
    clasica: { nombre: 'Clásica', titulos: 'Georgia, "Times New Roman", serif', texto: 'Georgia, "Times New Roman", serif' },
  };
  // Todo lo que llega pasa por aquí: solo se aceptan claves conocidas, colores válidos y texto sin marcas.
  const text = (v, def, max) => (typeof v === 'string' && v.trim() ? v.replace(/[<>&"'`]/g, '').trim().slice(0, max) || def : def);
  const color = (v, def) => (HEX.test(v) ? v.toLowerCase() : def);
  const obj = (v) => (v && typeof v === 'object' ? v : {});
  function clean(raw, base) {
    const r = obj(raw); const b = base || r;
    const names = (src, fields) => Object.fromEntries(Object.entries(obj(src)).slice(0, 60).filter(([k]) => /^[a-z-]{1,24}$/.test(k)).map(([k, v]) => {
      if (!fields) return [k, text(v, '', 18)];
      return [k, Object.fromEntries(fields.map((f) => [f, text(obj(v)[f], '', 22)]))];
    }));
    return {
      titulo: text(r.titulo, b.titulo, 24), lema: text(r.lema, b.lema, 220),
      colores: Object.fromEntries(Object.keys(b.colores).map((k) => [k, color(obj(r.colores)[k], b.colores[k])])),
      letra: LETRAS[r.letra] ? r.letra : b.letra, costes: r.costes === 'columna' ? 'columna' : 'fila',
      esquinas: Math.min(16, Math.max(0, Number.isFinite(r.esquinas) ? r.esquinas : b.esquinas)),
      luces: Object.fromEntries(Object.keys(b.luces).map((k) => { const l = obj(obj(r.luces)[k]); return [k, { nombre: text(l.nombre, b.luces[k].nombre, 14), color: color(l.color, b.luces[k].color) }]; })),
      linajes: names(r.linajes), mentores: names(r.mentores, ['nombre', 'oficio']), ancestros: names(r.ancestros),
    };
  }

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => `#${a.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')).join('')}`;
  const mix = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((n, i) => n + (y[i] - n) * t)); };
  const lum = (h) => { const [r, g, b] = rgb(h).map((n) => { const v = n / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const on = (bg) => (contrast(bg, '#1d1a2b') >= contrast(bg, '#ffffff') * 0.8 ? '#1d1a2b' : '#ffffff');

  const base = clean(file, file);
  let active = base; let origin = 'archivo';
  if (typeof location !== 'undefined') {
    const preview = new URLSearchParams(location.hash.slice(1)).get('vista');
    try {
      if (preview) { active = clean(JSON.parse(decodeURIComponent(escape(atob(preview)))), base); origin = 'vista'; } else {
        const saved = localStorage.getItem(KEY);
        if (saved) { active = clean(JSON.parse(saved), base); origin = 'prueba'; }
      }
    } catch { /* un diseño ilegible no debe impedir jugar */ }
  }

  function apply(d, root = document.documentElement) {
    const { fondo, texto, acento, carta, tinta } = d.colores;
    const dark = lum(fondo) < 0.3;
    const set = {
      '--night': fondo, '--night-2': mix(fondo, dark ? '#7fa0d0' : '#ffffff', dark ? 0.13 : 0.55), '--night-3': mix(fondo, dark ? '#7fa0d0' : '#5a6478', dark ? 0.24 : 0.16),
      '--line': mix(fondo, dark ? '#8fb0e0' : '#2a3040', dark ? 0.38 : 0.34), '--text': texto, '--soft': mix(texto, fondo, 0.27),
      '--lamp': acento, '--lamp-deep': mix(acento, '#7a4a00', 0.22), '--on-lamp': on(acento), '--mark': contrast(acento, fondo) >= 3 ? acento : texto,
      '--paper': carta, '--ink': tinta, '--ink-soft': mix(tinta, carta, 0.35),
      '--good': dark ? '#9fdc7c' : '#2c6a1c', '--bad': dark ? '#ff9d8a' : '#a3271b', '--info': dark ? '#a9d3ff' : '#1c4f8c', '--alert': dark ? '#5a2430' : '#f6cfc8',
      '--display': LETRAS[d.letra].titulos, '--body': LETRAS[d.letra].texto, '--round': d.esquinas / 100,
    };
    for (const [k, v] of Object.entries(set)) root.style.setProperty(k, v);
    for (const [k, l] of Object.entries(d.luces)) { root.style.setProperty(`--${k}`, l.color); root.style.setProperty(`--on-${k}`, on(l.color)); }
    root.style.colorScheme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = fondo;
    root.dataset.costes = d.costes;
    root.dataset.letra = d.letra;
  }
  if (typeof document !== 'undefined') apply(active);

  return { KEY, LETRAS, base, active, origin, clean, apply, mix, contrast };
})(typeof LumbralDiseno !== 'undefined' ? LumbralDiseno : require('./diseno.js'));
if (typeof module !== 'undefined') module.exports = LumbralTema;
