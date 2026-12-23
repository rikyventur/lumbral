// Ilustraciones originales en SVG, dibujadas por código. No hay archivos de imagen.
const LumbralArt = ((T) => {
  // Los tonos claro y oscuro de cada luz salen del color elegido en el diseño.
  const LIGHT = Object.fromEntries(Object.entries(T.active.luces).map(([k, l]) => [k, {
    base: l.color, deep: T.mix(l.color, '#120c22', 0.58), pale: T.mix(l.color, '#ffffff', 0.62),
  }]));
  const INK = '#1d1a2b';

  // ---------- Piezas ----------
  const e = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${x}/>`;
  const c = (cx, cy, r, fill, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${x}/>`;
  const p = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
  const l = (d, stroke, w, x = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const both = (s) => `${s}<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
  const at = (x, y, s, k = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${s}</g>`;
  const glow = (cx, cy, r, color, o = 0.5) => c(cx, cy, r, color, `opacity="${o * 0.35}"`) + c(cx, cy, r * 0.65, color, `opacity="${o * 0.6}"`);
  const star = (x, y, r, fill) => p(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, fill);
  const leaf = (fill, vein) => p('M0 0C-9 -7 -9 -20 0 -30C9 -20 9 -7 0 0Z', fill) + l('M0 -2L0 -22', vein, 1.6);
  const gem = (a, b, d) => p('M0 -26L10 -10L6 4L-6 4L-10 -10Z', a) + p('M0 -26L10 -10L0 -6Z', b) + p('M0 -6L10 -10L6 4Z', d);

  function eyes(y, dx, r, { mood = 'calm', iris = null, white = false } = {}) {
    const one = (x) => (white ? c(x, y, r * 1.45, '#fff') : '')
      + (iris ? e(x, y, r, r * 1.12, iris) + e(x, y, r * 0.55, r * 0.8, INK) : e(x, y, r, r * 1.18, INK))
      + c(x - r * 0.3, y - r * 0.45, r * 0.34, '#fff');
    const lid = mood === 'fierce'
      ? l(`M${100 - dx - r * 1.3} ${y - r * 1.7}L${100 - dx + r * 1.1} ${y - r * 0.95}`, INK, r * 0.45)
        + l(`M${100 + dx + r * 1.3} ${y - r * 1.7}L${100 + dx - r * 1.1} ${y - r * 0.95}`, INK, r * 0.45) : '';
    return one(100 - dx) + one(100 + dx) + lid;
  }
  const smile = (y, w = 5, color = INK) => l(`M${100 - w} ${y}Q${100 - w / 2} ${y + w * 0.7} 100 ${y}Q${100 + w / 2} ${y + w * 0.7} ${100 + w} ${y}`, color, 2);
  const nose = (y, w = 4.5, fill = INK) => p(`M${100 - w} ${y - w * 0.5}Q100 ${y - w} ${100 + w} ${y - w * 0.5}Q${100 + w * 0.6} ${y + w * 0.7} 100 ${y + w * 0.8}Q${100 - w * 0.6} ${y + w * 0.7} ${100 - w} ${y - w * 0.5}Z`, fill);
  const blush = (y, dx, fill) => both(e(100 - dx, y, 5.5, 3.2, fill, 'opacity=".55"'));

  // Mamífero sentado de frente. Cambia de proporciones con la fase: cría, joven y adulto.
  const POSE = {
    1: { hy: 104, hw: 41, hh: 35, bw: 27, top: 122, paw: 9 },
    2: { hy: 84, hw: 35, hh: 31, bw: 34, top: 104, paw: 11 },
    3: { hy: 70, hw: 32, hh: 29, bw: 45, top: 86, paw: 14 },
  };
  function sitter(s, col, { behind = '', chest = '', ears = '', face = '', front = '', wide = 1, eye = {}, muzzle = true, snout = 1 } = {}) {
    const q = POSE[s];
    const w = q.bw * wide;
    const body = p(`M${100 - w * 0.5} ${q.top}C${100 - w * 0.95} ${q.top + 18} ${100 - w * 1.25} 150 ${100 - w * 1.08} 178L${100 + w * 1.08} 178C${100 + w * 1.25} 150 ${100 + w * 0.95} ${q.top + 18} ${100 + w * 0.5} ${q.top}Z`, col.main);
    const belly = p(`M${100 - w * 0.34} ${q.top + 14}C${100 - w * 0.6} 145 ${100 - w * 0.55} 165 ${100 - w * 0.42} 178L${100 + w * 0.42} 178C${100 + w * 0.55} 165 ${100 + w * 0.6} 145 ${100 + w * 0.34} ${q.top + 14}Z`, col.light);
    const paws = both(e(100 - w * 0.62, 176, q.paw, q.paw * 0.62, col.paw || col.dark));
    const head = e(100, q.hy, q.hw, q.hh, col.main);
    const mz = muzzle ? e(100, q.hy + q.hh * 0.42, q.hw * 0.42 * snout, q.hh * 0.36 * snout, col.light) + nose(q.hy + q.hh * 0.28, q.hw * 0.11, col.nose || INK) + smile(q.hy + q.hh * 0.5, q.hw * 0.13) : '';
    return behind + body + belly + chest + paws + ears + head + face + mz
      + eyes(q.hy + q.hh * 0.02, q.hw * 0.47, q.hw * 0.135, { mood: s === 3 ? 'fierce' : 'calm', ...eye }) + front;
  }

  // Ave de frente.
  function bird(s, col, { crest = '', face = '', tail = '', feet = '#d98a2b', beak = '#f2a63a', eye = {}, chest = '', plump = 1 } = {}) {
    const k = [0, 0.78, 0.96, 1.1][s];
    const w = 40 * k * plump;
    const top = 176 - 112 * k;
    const wing = both(p(`M${100 - w * 0.72} ${top + 48 * k}C${100 - w * 1.5} ${top + 62 * k} ${100 - w * 1.55} ${top + 92 * k} ${100 - w * 1.05} ${top + 106 * k}C${100 - w * 0.72} ${top + 98 * k} ${100 - w * 0.6} ${top + 74 * k} ${100 - w * 0.72} ${top + 48 * k}Z`, col.dark));
    const body = p(`M100 ${top}C${100 + w * 0.95} ${top} ${100 + w * 1.15} ${top + 50 * k} ${100 + w * 1.05} ${top + 76 * k}C${100 + w * 0.95} 178 ${100 - w * 0.95} 178 ${100 - w * 1.05} ${top + 76 * k}C${100 - w * 1.15} ${top + 50 * k} ${100 - w * 0.95} ${top} 100 ${top}Z`, col.main);
    const belly = e(100, top + 80 * k, w * 0.66, 28 * k, col.light);
    const legs = both(l(`M${100 - w * 0.35} 170L${100 - w * 0.35} 179M${100 - w * 0.55} 180L${100 - w * 0.35} 176L${100 - w * 0.15} 180`, feet, 4 * k));
    const ey = top + 34 * k;
    const bk = p(`M${100 - 8 * k} ${ey + 6 * k}Q100 ${ey - 1 * k} ${100 + 8 * k} ${ey + 6 * k}L100 ${ey + 19 * k}Z`, beak);
    return tail + legs + body + belly + chest + wing + crest + face + eyes(ey, w * 0.42, 6 * k, { mood: s === 3 ? 'fierce' : 'calm', ...eye }) + bk;
  }

  const bolt = (fill) => p('M4 -22L-9 3L-1 3L-5 22L10 -5L1 -5Z', fill);
  const flame = (a, b) => p('M0 0C-14 -4 -13 -19 -4 -27C-4 -20 2 -21 1 -34C12 -25 15 -6 0 0Z', a) + p('M0 -1C-7 -4 -6 -12 0 -18C6 -11 7 -4 0 -1Z', b);

  // ---------- Criaturas ----------
  const CREATURES = {
    zorro(s) {
      const col = { main: '#e98b34', dark: '#6b3420', light: '#fff0d6' };
      const q = POSE[s];
      const tailTip = (x, y, k) => glow(x, y, 24 * k, '#ffe07a', 0.9) + at(x, y + 10 * k, flame('#ffd257', '#fff7d0'), k);
      const tail = (x, y, k, r) => at(x, y, p('M0 0C22 -10 34 -34 22 -62C6 -52 -10 -30 -10 -4Z', col.main) + p('M22 -62C28 -50 26 -40 20 -32C14 -40 14 -52 22 -62Z', col.light), k, r);
      const behind = s === 1 ? tail(122, 172, 0.95, 20) + tailTip(154, 116, 0.55)
        : s === 2 ? tail(128, 174, 1.25, 14) + tail(72, 174, 1.0, -64) + tailTip(173, 98, 0.75)
          : tail(134, 176, 1.5, 24) + tail(66, 176, 1.5, -78) + tail(112, 160, 1.6, 0) + tailTip(184, 92, 0.8) + tailTip(148, 58, 0.7) + tailTip(18, 116, 0.7);
      const h = q.hh;
      const ears = both(p(`M${100 - q.hw * 0.92} ${q.hy - h * 0.2}L${100 - q.hw * 0.86} ${q.hy - h * 1.75}L${100 - q.hw * 0.12} ${q.hy - h * 0.78}Z`, col.main)
        + p(`M${100 - q.hw * 0.78} ${q.hy - h * 0.6}L${100 - q.hw * 0.78} ${q.hy - h * 1.42}L${100 - q.hw * 0.36} ${q.hy - h * 0.85}Z`, col.dark));
      const face = both(p(`M100 ${q.hy + h * 0.05}C${100 - q.hw * 0.3} ${q.hy + h * 0.1} ${100 - q.hw * 0.9} ${q.hy + h * 0.1} ${100 - q.hw * 0.97} ${q.hy + h * 0.22}C${100 - q.hw * 0.8} ${q.hy + h * 0.85} ${100 - q.hw * 0.3} ${q.hy + h} 100 ${q.hy + h}Z`, col.light));
      const mark = s > 1 ? star(100, q.hy - h * 0.52, s * 3.4, '#ffe07a') : '';
      return sitter(s, col, { behind, ears, face, front: mark });
    },
    gato(s) {
      const col = { main: '#d9a441', dark: '#8a5a1c', light: '#fbe9bf' };
      const q = POSE[s];
      const wheat = (k) => l('M0 0L0 -34', '#a87a1f', 2.4) + [0, 1, 2, 3].map((i) => both2(e(-5, -20 - i * 7, 3, 5.5, '#f3cf62', 'transform="rotate(-24 -5 ' + (-20 - i * 7) + ')"'))).join('') + e(0, -48, 3.2, 6, '#f3cf62');
      const both2 = (x) => `${x}<g transform="scale(-1 1)">${x}</g>`;
      const behind = l(`M128 168C${158 + s * 4} 166 ${160 + s * 6} 138 ${148 + s * 6} ${128 - s * 8}`, col.main, 9 + s * 1.5) + at(148 + s * 6, 132 - s * 8, wheat(1), 0.6 + s * 0.14, 14);
      const mane = s === 1 ? '' : Array.from({ length: s === 2 ? 13 : 19 }, (_, i, ) => {
        const n = s === 2 ? 13 : 19; const a = (i / n) * 360;
        return `<g transform="translate(100 ${q.hy + 4}) rotate(${a})">${e(0, -q.hh * (s === 2 ? 1.05 : 1.28), 8.5, s === 2 ? 14 : 21, i % 2 ? '#b97722' : '#f0c04a')}</g>`;
      }).join('');
      const ears = mane + both(p(`M${100 - q.hw * 0.9} ${q.hy - q.hh * 0.25}Q${100 - q.hw * 0.95} ${q.hy - q.hh * 1.35} ${100 - q.hw * 0.72} ${q.hy - q.hh * 1.3}Q${100 - q.hw * 0.3} ${q.hy - q.hh * 1.1} ${100 - q.hw * 0.2} ${q.hy - q.hh * 0.7}Z`, col.main)
        + c(100 - q.hw * 0.62, q.hy - q.hh * 0.86, q.hw * 0.15, '#e9967a'));
      const face = [-1, 0, 1].map((i) => l(`M${100 + i * 8} ${q.hy - q.hh * 0.9}L${100 + i * 6} ${q.hy - q.hh * 0.52}`, col.dark, 3.4)).join('')
        + both(l(`M${100 - q.hw * 0.95} ${q.hy + q.hh * 0.3}L${100 - q.hw * 0.62} ${q.hy + q.hh * 0.32}`, col.dark, 2.6));
      return sitter(s, col, { behind, ears, face, eye: { iris: '#7ea63a' } });
    },
    escarabajo(s) {
      const k = [0, 0.78, 1, 1.2][s];
      const w = 46 * k; const cy = 176 - 52 * k; const h = 50 * k;
      const legs = both([0, 1, 2].map((i) => l(`M${100 - w * 0.7} ${cy + (i - 0.6) * 20 * k}L${100 - w * 1.28} ${cy + (i - 0.9) * 22 * k}L${100 - w * 1.42} ${cy + (i + 0.1) * 24 * k}`, '#4a2a16', 5 * k)).join(''));
      const shell = e(100, cy, w, h, '#a95a12') + e(100, cy, w * 0.93, h * 0.93, '#f0a029')
        + p(`M${100 - w * 0.6} ${cy - h * 0.5}Q${100 - w * 0.35} ${cy - h * 0.86} ${100 - w * 0.08} ${cy - h * 0.84}L${100 - w * 0.12} ${cy - h * 0.2}Q${100 - w * 0.5} ${cy - h * 0.1} ${100 - w * 0.6} ${cy - h * 0.5}Z`, '#ffd98a', 'opacity=".75"')
        + l(`M100 ${cy - h * 0.9}L100 ${cy + h * 0.92}`, '#8a4710', 3);
      const inside = s === 1 ? c(116, cy + 14, 5, '#8a4710', 'opacity=".6"')
        : both(at(100 - w * 0.42, cy + h * 0.5, gem('#ffcf66', '#fff0bd', '#e08a18'), 0.62 * k, -14) + (s === 3 ? at(100 - w * 0.62, cy + h * 0.06, gem('#ffcf66', '#fff0bd', '#e08a18'), 0.62, -34) : ''));
      const hy = cy - h * 0.86; const hr = 21 * k + (s === 1 ? 5 : 0);
      const horn = s === 1 ? both(l(`M92 ${hy - hr * 0.7}Q84 ${hy - hr * 1.4} 78 ${hy - hr * 1.5}`, '#4a2a16', 3) + c(78, hy - hr * 1.5, 3.6, '#ffd257'))
        : s === 2 ? p(`M92 ${hy - hr * 0.6}Q96 ${hy - hr * 1.7} 100 ${hy - hr * 2}Q104 ${hy - hr * 1.7} 108 ${hy - hr * 0.6}Z`, '#4a2a16')
          : p(`M88 ${hy - hr * 0.5}Q94 ${hy - hr * 1.6} 84 ${hy - hr * 2.3}Q98 ${hy - hr * 2} 100 ${hy - hr * 1.65}Q102 ${hy - hr * 2} 116 ${hy - hr * 2.3}Q106 ${hy - hr * 1.6} 112 ${hy - hr * 0.5}Z`, '#4a2a16') + both(l(`M${100 - hr * 0.8} ${hy}Q${100 - hr * 2} ${hy - 8} ${100 - hr * 1.7} ${hy - hr * 1.35}`, '#4a2a16', 7));
      return legs + shell + inside + horn + e(100, hy, hr * 1.12, hr * 0.92, '#6d3c18') + eyes(hy, hr * 0.5, hr * 0.24, { white: true, mood: s === 3 ? 'fierce' : 'calm' }) + smile(hy + hr * 0.5, hr * 0.2, '#f7d9a0');
    },
    pollo(s) {
      const t = s === 1 ? 1 : 3;
      const col = { main: s === 1 ? '#ffd23f' : '#f2b01e', dark: s === 1 ? '#e39a1a' : '#5b3a86', light: '#fff3c4' };
      const crest = s === 1 ? at(100, 86, bolt('#5b3a86'), 0.62, 12) : at(100, 46, bolt('#e8503f'), 1.05, 6) + at(82, 54, bolt('#e8503f'), 0.75, -24) + at(118, 54, bolt('#e8503f'), 0.75, 30);
      const tail = s === 1 ? '' : [-46, -28, -10, 10, 28, 46].map((r, i) => at(100, 160, p('M0 0C-14 -40 -12 -84 4 -112C16 -84 14 -40 0 0Z', i % 2 ? '#5b3a86' : '#7e57b0') + at(4, -92, bolt('#ffe27a'), 0.5), 1, r * 1.5)).join('');
      const face = s === 1 ? '' : both(p('M92 92Q84 104 92 116Q99 108 98 96Z', '#e8503f'));
      return bird(t, col, { crest, tail, face, plump: s === 1 ? 1.12 : 0.9 });
    },
    cangrejo(s) {
      const k = [0, 0.74, 0.95, 1.14][s]; const cy = 176 - 38 * k; const w = 50 * k;
      const col = '#e4604a'; const dk = '#8f2c26';
      const legs = both([0, 1, 2].map((i) => l(`M${100 - w * 0.6} ${cy + 10 * k}Q${100 - w * (1.15 + i * 0.12)} ${cy - 4 * k + i * 11 * k} ${100 - w * (1.2 - i * 0.16)} ${174 + i}`, dk, 6 * k)).join(''));
      const claw = both(l(`M${100 - w * 0.8} ${cy}Q${100 - w * 1.4} ${cy - 10 * k} ${100 - w * 1.28} ${cy - 40 * k}`, col, 10 * k)
        + at(100 - w * 1.28, cy - 44 * k, p('M0 10C-20 8 -26 -14 -14 -34C-12 -22 -6 -16 2 -14C4 -22 8 -28 16 -32C22 -14 16 8 0 10Z', col) + p('M-14 -34C-12 -22 -6 -16 2 -14L-2 -6C-14 -10 -18 -22 -14 -34Z', '#ffb29f'), k * (s === 3 ? 1.15 : 0.85), -8));
      const coral = (x, y, z, r, f) => at(x, y, l('M0 0L0 -26M0 -10L-10 -20M0 -14L10 -26M-10 -20L-10 -30M10 -26L10 -36', f, 6) , z, r);
      const top = s === 1 ? '' : coral(76, cy - 24 * k, 0.8, -14, '#ff9ec0') + coral(124, cy - 24 * k, 0.8, 14, '#ffc46b') + (s === 3 ? coral(100, cy - 30 * k, 1.25, 0, '#ff9ec0') + coral(54, cy - 12, 0.8, -36, '#7fd0c9') + coral(146, cy - 12, 0.8, 36, '#7fd0c9') : '');
      const shell = p(`M${100 - w} ${cy + 6 * k}C${100 - w} ${cy - 40 * k} ${100 + w} ${cy - 40 * k} ${100 + w} ${cy + 6 * k}C${100 + w * 0.8} ${cy + 36 * k} ${100 - w * 0.8} ${cy + 36 * k} ${100 - w} ${cy + 6 * k}Z`, col)
        + p(`M${100 - w * 0.86} ${cy + 12 * k}Q100 ${cy + 26 * k} ${100 + w * 0.86} ${cy + 12 * k}C${100 + w * 0.7} ${cy + 36 * k} ${100 - w * 0.7} ${cy + 36 * k} ${100 - w * 0.86} ${cy + 12 * k}Z`, '#ffcdb8')
        + both(c(100 - w * 0.5, cy - 14 * k, 4.4 * k, '#ffb29f') + c(100 - w * 0.68, cy - 2 * k, 3 * k, '#ffb29f'));
      const ex = 15 * k; const ey = cy - 34 * k - (s === 1 ? 8 : 0);
      const stalks = s < 3 ? both(l(`M${100 - ex} ${cy - 20 * k}L${100 - ex} ${ey}`, dk, 5 * k)) + eyes(ey - 4, ex, 7.5 * k, { white: true }) : eyes(cy - 6, 17, 7, { white: true, mood: 'fierce' });
      return legs + claw + top + shell + stalks + smile(cy + 6 * k, 6 * k);
    },
    cabra(s) {
      const col = { main: '#c9b7a8', dark: '#4a2f33', light: '#f7ece2', nose: '#5a2b2b' };
      const q = POSE[s]; const h = q.hh; const w = q.hw;
      const hot = ['', '#ff9a55', '#ff7a3a', '#ff5a2a'][s];
      const horn = s === 1 ? p(`M${100 - w * 0.5} ${q.hy - h * 0.8}Q${100 - w * 0.62} ${q.hy - h * 1.35} ${100 - w * 0.36} ${q.hy - h * 1.5}Q${100 - w * 0.2} ${q.hy - h * 1.1} ${100 - w * 0.2} ${q.hy - h * 0.85}Z`, hot)
        : s === 2 ? l(`M${100 - w * 0.36} ${q.hy - h * 0.8}Q${100 - w * 0.6} ${q.hy - h * 1.9} ${100 - w * 1.25} ${q.hy - h * 1.75}`, '#4a2f33', 13) + l(`M${100 - w * 0.4} ${q.hy - h * 1.05}Q${100 - w * 0.65} ${q.hy - h * 1.85} ${100 - w * 1.25} ${q.hy - h * 1.75}`, hot, 5)
          : l(`M${100 - w * 0.4} ${q.hy - h * 0.7}C${100 - w * 1.2} ${q.hy - h * 2} ${100 - w * 2.4} ${q.hy - h * 1.1} ${100 - w * 1.95} ${q.hy + h * 0.1}C${100 - w * 1.7} ${q.hy + h * 0.5} ${100 - w * 1.35} ${q.hy + h * 0.3} ${100 - w * 1.45} ${q.hy - h * 0.1}`, '#4a2f33', 16)
            + l(`M${100 - w * 0.5} ${q.hy - h * 0.85}C${100 - w * 1.2} ${q.hy - h * 1.95} ${100 - w * 2.35} ${q.hy - h * 1.1} ${100 - w * 1.95} ${q.hy + h * 0.1}`, hot, 5, 'stroke-dasharray="9 9"');
      const ears = both(horn + p(`M${100 - w * 0.8} ${q.hy - h * 0.35}Q${100 - w * 1.7} ${q.hy - h * 0.45} ${100 - w * 1.6} ${q.hy + h * 0.15}Q${100 - w * 1.1} ${q.hy + h * 0.2} ${100 - w * 0.75} ${q.hy + h * 0.05}Z`, col.dark));
      const wool = [-2, -1, 0, 1, 2].map((i) => c(100 + i * w * 0.24, q.hy - h * (0.86 - Math.abs(i) * 0.09), w * 0.21, col.light)).join('');
      const beard = s > 1 ? p(`M${100 - 8} ${q.hy + h * 0.72}Q100 ${q.hy + h * (s === 3 ? 2 : 1.5)} 108 ${q.hy + h * 0.72}Z`, col.light) : '';
      const embers = s > 1 ? both(glow(100 - w * (s === 2 ? 1.25 : 1.95), q.hy - h * (s === 2 ? 1.75 : 0.3), 14, hot, 0.8)) : '';
      const chest = s === 3 ? both(l('M72 118L82 132L74 148', hot, 4)) + l('M100 112L94 128L104 140', hot, 4) : '';
      return embers + sitter(s, col, { ears, face: wool, front: beard, chest, eye: { iris: '#e8963a' } });
    },
    sapo(s) {
      const k = [0, 0.76, 0.96, 1.14][s]; const w = 54 * k; const y = 178;
      const m = '#7f9a62'; const dk = '#4d6340'; const lt = '#e9e6b8';
      const cap = (cx, cy, r, f, sp = '#ffe9dc') => l(`M${cx} ${cy}L${cx} ${cy + r * 0.9}`, '#f3e3cf', r * 0.5) + p(`M${cx - r} ${cy + r * 0.15}C${cx - r} ${cy - r * 1.05} ${cx + r} ${cy - r * 1.05} ${cx + r} ${cy + r * 0.15}Q${cx} ${cy + r * 0.45} ${cx - r} ${cy + r * 0.15}Z`, f)
        + c(cx - r * 0.42, cy - r * 0.22, r * 0.17, sp) + c(cx + r * 0.2, cy - r * 0.45, r * 0.2, sp) + c(cx + r * 0.6, cy - r * 0.08, r * 0.13, sp);
      const legs = both(p(`M${100 - w * 0.6} ${y - 34 * k}C${100 - w * 1.45} ${y - 44 * k} ${100 - w * 1.4} ${y} ${100 - w * 0.9} ${y}L${100 - w * 0.4} ${y}Z`, dk));
      const body = p(`M${100 - w * 0.98} ${y - 28 * k}C${100 - w * 0.98} ${y - 78 * k} ${100 + w * 0.98} ${y - 78 * k} ${100 + w * 0.98} ${y - 28 * k}C${100 + w * 0.98} ${y + 2} ${100 - w * 0.98} ${y + 2} ${100 - w * 0.98} ${y - 28 * k}Z`, m)
        + e(100, y - 16 * k, w * 0.68, 17 * k, lt);
      const bumps = both(c(100 - w * 0.68, y - 46 * k, 4 * k, dk) + c(100 - w * 0.8, y - 30 * k, 3 * k, dk));
      const head = cap(100, y - 72 * k, (s === 1 ? 34 : s === 2 ? 40 : 54) * (s === 1 ? 1 : 0.95), '#e0523f')
        + (s > 1 ? cap(100 - w * 0.95, y - 62 * k, 15 * k, '#f08a4b') + cap(100 + w * 0.98, y - 56 * k, 12 * k, '#f08a4b') : '')
        + (s === 3 ? cap(56, y - 104, 15, '#a44bb0') + cap(146, y - 100, 12, '#a44bb0') : '');
      const ey = y - 56 * k;
      const lids = both(c(100 - w * 0.5, ey, 14 * k, m));
      const front = both(e(100 - w * 0.42, y - 1, 12 * k, 5 * k, dk));
      const spores = s === 3 ? [[38, 60], [164, 52], [26, 96], [176, 88]].map(([x, z]) => glow(x, z, 9, '#ffd9b0', 0.9) + c(x, z, 2.4, '#fff')).join('') : '';
      return spores + legs + head + body + bumps + lids + eyes(ey, w * 0.5, 7.4 * k, { iris: '#f0b53a' }) + l(`M${100 - w * 0.6} ${y - 34 * k}Q100 ${y - 22 * k} ${100 + w * 0.6} ${y - 34 * k}`, dk, 3 * k) + front;
    },
    cardenal(s) {
      const t = s === 1 ? 1 : 3;
      const col = { main: '#dc4437', dark: '#8d1f2a', light: s === 1 ? '#ffc9ae' : '#ffb37a' };
      const crest = s === 1 ? p('M88 98Q92 76 80 66Q104 70 112 96Z', '#dc4437')
        : p('M82 60Q84 26 62 12Q94 14 102 34Q106 16 130 10Q114 34 118 60Z', '#dc4437') + p('M92 56Q94 36 82 24Q100 32 108 54Z', '#ffb050');
      const top = s === 1 ? 89 : 53;
      const k = s === 1 ? 0.78 : 1.1;
      const face = p(`M${100 - 27 * k} ${top + 30 * k}Q100 ${top + 14 * k} ${100 + 27 * k} ${top + 30 * k}Q${100 + 20 * k} ${top + 58 * k} 100 ${top + 58 * k}Q${100 - 20 * k} ${top + 58 * k} ${100 - 27 * k} ${top + 30 * k}Z`, '#3c1420');
      const tail = s === 1 ? '' : [-34, -12, 12, 34].map((r) => at(100, 150, p('M0 0C-14 26 -12 44 0 58C12 44 14 26 0 0Z', '#8d1f2a') + e(0, 44, 4, 7, '#ffb050'), 0.9, r + 0)).join('') + both(p('M60 108C20 84 6 52 14 28C30 48 50 56 66 84Z', '#b52d30') + p('M58 104C34 86 24 66 24 50C38 66 52 72 62 90Z', '#ff8a4a'));
      return bird(t, col, { crest, face, tail, eye: { white: true }, plump: s === 1 ? 1.05 : 0.88 });
    },
    ciervo(s) {
      const col = { main: '#b98b5a', dark: '#5b3b26', light: '#f6e6c8' };
      const q = POSE[s]; const h = q.hh; const w = q.hw; const g = '#6fb04a'; const g2 = '#3e7a35';
      const antler = s === 1 ? at(100 - w * 0.35, q.hy - h * 0.8, l('M0 0L-2 -12', '#7a5433', 4) + at(-2, -10, leaf(g, g2), 0.7, -24) + at(-2, -8, leaf('#a4d468', g2), 0.55, 34), 1)
        : s === 2 ? l(`M${100 - w * 0.35} ${q.hy - h * 0.8}L${100 - w * 0.7} ${q.hy - h * 1.9}M${100 - w * 0.52} ${q.hy - h * 1.35}L${100 - w * 1.05} ${q.hy - h * 1.5}`, '#7a5433', 6) + [[0.7, 1.85, -10], [1.05, 1.5, -60], [0.62, 1.6, 40]].map(([a, b, r]) => at(100 - w * a, q.hy - h * b, leaf(g, g2), 0.75, r)).join('')
          : l(`M${100 - w * 0.35} ${q.hy - h * 0.7}C${100 - w * 0.5} ${q.hy - h * 1.4} ${100 - w * 1.5} ${q.hy - h * 1.3} ${100 - w * 1.75} ${q.hy - h * 2.1}M${100 - w * 0.95} ${q.hy - h * 1.3}L${100 - w * 0.9} ${q.hy - h * 2.15}M${100 - w * 1.4} ${q.hy - h * 1.5}L${100 - w * 2.2} ${q.hy - h * 1.35}`, '#7a5433', 8)
            + [[1.75, 2.0], [0.9, 2.05], [2.2, 1.35], [1.35, 1.75]].map(([a, b], i) => c(100 - w * a, q.hy - h * b, 15 - i, i % 2 ? g : g2) + c(100 - w * a - 4, q.hy - h * b - 4, 7, '#a4d468')).join('');
      const ears = both(antler + p(`M${100 - w * 0.75} ${q.hy - h * 0.45}Q${100 - w * 1.65} ${q.hy - h * 0.95} ${100 - w * 1.6} ${q.hy - h * 0.25}Q${100 - w * 1.15} ${q.hy + h * 0.12} ${100 - w * 0.75} ${q.hy - h * 0.05}Z`, col.main) + e(100 - w * 1.2, q.hy - h * 0.38, w * 0.22, h * 0.14, '#e8b7a0'));
      const spots = both([[0.72, 0.2], [0.86, 0.45], [0.7, 0.62]].map(([a, b]) => c(100 - q.bw * a, q.top + (178 - q.top) * b + 8, 3.6, col.light)).join(''));
      const moss = s === 3 ? both(p('M100 92C78 92 58 104 56 122C68 116 70 126 80 118C84 126 94 122 100 116Z', g2) + p('M100 90C82 92 66 100 62 112C74 108 78 114 86 108C90 114 96 112 100 108Z', g)) : '';
      return sitter(s, col, { ears, chest: spots + moss, eye: { iris: s === 3 ? '#cfe88a' : null } });
    },
    caracol(s) {
      const k = [0, 0.74, 0.95, 1.12][s]; const y = 178; const sh = 36 * k; const sx = 112; const sy = y - 14 * k - sh;
      const body = p(`M${100 - 66 * k} ${y}C${100 - 70 * k} ${y - 26 * k} ${100 - 60 * k} ${y - 52 * k} ${100 - 46 * k} ${y - 52 * k}C${100 - 26 * k} ${y - 52 * k} ${100 - 28 * k} ${y - 22 * k} ${100 - 4 * k} ${y - 18 * k}L${100 + 52 * k} ${y - 14 * k}Q${100 + 72 * k} ${y - 6 * k} ${100 + 78 * k} ${y}Z`, '#d9cf9a')
        + p(`M${100 - 66 * k} ${y}Q${100 - 66 * k} ${y - 9 * k} ${100 - 50 * k} ${y - 9 * k}L${100 + 56 * k} ${y - 7 * k}L${100 + 78 * k} ${y}Z`, '#b3a56c');
      const shell = c(sx, sy, sh, '#7a5a38') + c(sx, sy, sh * 0.86, '#a37a4a')
        + l(`M${sx + sh * 0.6} ${sy + sh * 0.3}A${sh * 0.62} ${sh * 0.62} 0 1 1 ${sx + sh * 0.2} ${sy - sh * 0.58}A${sh * 0.44} ${sh * 0.44} 0 0 1 ${sx - sh * 0.1} ${sy + sh * 0.28}A${sh * 0.24} ${sh * 0.24} 0 0 1 ${sx - sh * 0.04} ${sy - sh * 0.16}`, '#5c4026', 4.4 * k);
      const tree = s === 1 ? at(sx, sy - sh * 0.9, leaf('#7cbf4d', '#3e7a35'), 0.95, -16) + at(sx, sy - sh * 0.9, leaf('#a4d468', '#3e7a35'), 0.8, 30)
        : l(`M${sx} ${sy - sh * 0.8}L${sx} ${sy - sh * (s === 2 ? 1.5 : 1.7)}`, '#5c4026', 6 * k + s)
          + (s === 2 ? [[0, 1.85, 20], [-18, 1.55, 15], [18, 1.55, 15]] : [[0, 2.15, 27], [-28, 1.75, 21], [28, 1.75, 21], [0, 1.6, 20]]).map(([dx, a, r], i) => c(sx + dx, sy - sh * a, r, i % 2 ? '#4c8f3f' : '#63a848') + c(sx + dx - r * 0.3, sy - sh * a - r * 0.3, r * 0.42, '#9ad065')).join('');
      const moss = p(`M${sx - sh * 0.72} ${sy - sh * 0.62}Q${sx} ${sy - sh * 1.3} ${sx + sh * 0.72} ${sy - sh * 0.62}Q${sx + sh * 0.4} ${sy - sh * 0.42} ${sx + sh * 0.16} ${sy - sh * 0.68}Q${sx - sh * 0.1} ${sy - sh * 0.36} ${sx - sh * 0.34} ${sy - sh * 0.64}Q${sx - sh * 0.5} ${sy - sh * 0.44} ${sx - sh * 0.72} ${sy - sh * 0.62}Z`, '#5b9a42');
      const hx = 100 - 47 * k; const hy = y - 50 * k; const ey = hy - 24 * k;
      const eye = (x) => l(`M${x} ${hy}L${x + (x < hx ? -4 : 4)} ${ey}`, '#d9cf9a', 6 * k) + c(x + (x < hx ? -4 : 4), ey - 3, 8.4 * k, '#fff') + c(x + (x < hx ? -5 : 3), ey - 3, 4.8 * k, INK) + c(x + (x < hx ? -7 : 1), ey - 5, 1.7 * k, '#fff');
      return tree + body + shell + moss + eye(hx - 9 * k) + eye(hx + 9 * k) + l(`M${hx - 10 * k} ${hy + 14 * k}Q${hx - 3 * k} ${hy + 20 * k} ${hx + 5 * k} ${hy + 14 * k}`, '#6b5f35', 2.6) + e(hx - 13 * k, hy + 8 * k, 4 * k, 2.6 * k, '#eda184', 'opacity=".6"');
    },
    oso(s) {
      const col = { main: ['', '#8c8f80', '#7c8570', '#5f6b62'][s], dark: '#3b4038', light: '#d9d8c2' };
      const q = POSE[s]; const h = q.hh; const w = q.hw;
      const ears = both(c(100 - w * 0.74, q.hy - h * 0.74, w * 0.3, col.main) + c(100 - w * 0.74, q.hy - h * 0.74, w * 0.16, col.dark));
      const mossHead = p(`M${100 - w * 0.72} ${q.hy - h * 0.7}Q100 ${q.hy - h * 1.4} ${100 + w * 0.72} ${q.hy - h * 0.7}Q${100 + w * 0.5} ${q.hy - h * 0.36} ${100 + w * 0.25} ${q.hy - h * 0.62}Q100 ${q.hy - h * 0.2} ${100 - w * 0.25} ${q.hy - h * 0.62}Q${100 - w * 0.5} ${q.hy - h * 0.36} ${100 - w * 0.72} ${q.hy - h * 0.7}Z`, '#5b9a42');
      const sprout = at(100, q.hy - h * 1.0, leaf('#7cbf4d', '#3e7a35'), 0.62, -28) + at(100, q.hy - h * 1.0, leaf('#a4d468', '#3e7a35'), 0.62, 28);
      const rocks = s === 1 ? '' : both(p(`M${100 - q.bw * 1.0} ${q.top + 34}L${100 - q.bw * 1.08} ${q.top + 10}L${100 - q.bw * 0.66} ${q.top - 8}L${100 - q.bw * 0.32} ${q.top + 12}L${100 - q.bw * 0.5} ${q.top + 36}Z`, '#a9ab9d') + p(`M${100 - q.bw * 1.08} ${q.top + 10}L${100 - q.bw * 0.66} ${q.top - 8}L${100 - q.bw * 0.32} ${q.top + 12}L${100 - q.bw * 0.7} ${q.top + 16}Z`, '#5b9a42'));
      const fog = s === 3 ? both(p('M4 172Q20 150 44 160Q60 148 74 166Q84 172 80 180L4 180Z', '#dfe9e6', 'opacity=".55"')) : '';
      return sitter(s, col, { ears, face: s === 3 ? mossHead : '', chest: rocks, front: (s < 3 ? sprout : both(at(100 - w * 0.5, q.hy - h * 0.95, leaf('#7cbf4d', '#3e7a35'), 0.7, -30))) + fog, wide: 1.16, snout: 1.15 });
    },
    camaleon(s) {
      const k = s === 1 ? 0.8 : 1.12; const m = s === 1 ? '#7cc06a' : '#4fae8b'; const dk = s === 1 ? '#3f7f45' : '#24645e'; const lt = '#dff2b8';
      const y = 178;
      const spiral = l(`M${100 + 40 * k} ${y - 26 * k}C${100 + 88 * k} ${y - 26 * k} ${100 + 88 * k} ${y - 90 * k} ${100 + 56 * k} ${y - 88 * k}C${100 + 34 * k} ${y - 84 * k} ${100 + 42 * k} ${y - 56 * k} ${100 + 58 * k} ${y - 62 * k}`, m, 12 * k);
      const body = p(`M${100 - 40 * k} ${y - 30 * k}C${100 - 30 * k} ${y - 82 * k} ${100 + 34 * k} ${y - 84 * k} ${100 + 52 * k} ${y - 26 * k}C${100 + 40 * k} ${y - 4 * k} ${100 - 20 * k} ${y - 4 * k} ${100 - 40 * k} ${y - 30 * k}Z`, m)
        + (s === 1 ? '' : [0, 1, 2, 3].map((i) => l(`M${76 + i * 20} ${y - 74 + Math.abs(i - 1.5) * 8}Q${70 + i * 20} ${y - 48} ${80 + i * 19} ${y - 22}`, ['#8fe0c0', '#ffe07a', '#8fe0c0', '#b7a4ff'][i], 6)).join(''));
      const ridge = Array.from({ length: s === 1 ? 4 : 7 }, (_, i) => { const n = s === 1 ? 4 : 7; const t = i / (n - 1); const x = 100 + (-14 + 52 * t) * k; const z = y - (72 - Math.pow((t - 0.35) * 2, 2) * 17) * k; return p(`M${x - 6 * k} ${z + 4}L${x} ${z - 10 * k}L${x + 6 * k} ${z + 4}Z`, dk); }).join('');
      const legs = [[-16, 0], [28, 0]].map(([dx]) => l(`M${100 + dx * k} ${y - 24 * k}L${100 + (dx - 6) * k} ${y - 4}M${100 + (dx - 14) * k} ${y - 2}L${100 + (dx + 4) * k} ${y - 2}`, dk, 8 * k)).join('');
      const hx = 100 - 46 * k; const hy = y - 60 * k;
      const head = p(`M${hx - 30 * k} ${hy + 14 * k}C${hx - 32 * k} ${hy - 12 * k} ${hx - 8 * k} ${hy - 26 * k} ${hx + 8 * k} ${hy - (s === 1 ? 32 : 50) * k}C${hx + 26 * k} ${hy - 20 * k} ${hx + 28 * k} ${hy + 14 * k} ${hx + 14 * k} ${hy + 28 * k}C${hx - 6 * k} ${hy + 32 * k} ${hx - 26 * k} ${hy + 28 * k} ${hx - 30 * k} ${hy + 14 * k}Z`, m)
        + p(`M${hx - 27 * k} ${hy + 18 * k}Q${hx - 6 * k} ${hy + 22 * k} ${hx + 8 * k} ${hy + 10 * k}Q${hx + 8 * k} ${hy + 28 * k} ${hx - 10 * k} ${hy + 29 * k}Q${hx - 24 * k} ${hy + 27 * k} ${hx - 27 * k} ${hy + 18 * k}Z`, lt)
        + l(`M${hx - 28 * k} ${hy + 15 * k}Q${hx - 6 * k} ${hy + 20 * k} ${hx + 9 * k} ${hy + 8 * k}`, dk, 2.6)
        + c(hx - 6 * k, hy - 3 * k, 13 * k, dk) + c(hx - 6 * k, hy - 3 * k, 10 * k, '#ffe9a6') + c(hx - 9 * k, hy - 4 * k, 5.2 * k, INK) + c(hx - 11 * k, hy - 6 * k, 1.8 * k, '#fff');
      const mist = s === 1 ? e(150, 168, 26, 9, '#e4f1ec', 'opacity=".5"') : e(150, 164, 40, 12, '#e4f1ec', 'opacity=".5"') + e(40, 172, 34, 10, '#e4f1ec', 'opacity=".5"');
      return spiral + ridge + legs + body + head + mist;
    },
    ballena(s) {
      const k = [0, 0.74, 0.96, 1.16][s]; const cy = [0, 122, 112, 108][s]; const m = ['', '#5fa6e6', '#4a86d2', '#33589f'][s]; const dk = '#1f3f78';
      const w = 62 * k; const h = 42 * k; const x = 94;
      const tail = p(`M${x + w * 0.8} ${cy + 4}Q${x + w * 1.25} ${cy - 6} ${x + w * 1.28} ${cy - h * 0.8}Q${x + w * 0.96} ${cy - h * 1.25} ${x + w * 0.92} ${cy - h * 1.35}Q${x + w * 1.28} ${cy - h * 1.45} ${x + w * 1.38} ${cy - h * 1.02}Q${x + w * 1.5} ${cy - h * 1.45} ${x + w * 1.78} ${cy - h * 1.3}Q${x + w * 1.72} ${cy - h * 0.9} ${x + w * 1.5} ${cy - h * 0.72}Q${x + w * 1.4} ${cy + h * 0.6} ${x + w * 0.6} ${cy + h * 0.8}Z`, m);
      const body = p(`M${x - w} ${cy + 6}C${x - w} ${cy - h * 1.2} ${x + w * 0.5} ${cy - h * 1.25} ${x + w} ${cy}C${x + w * 0.9} ${cy + h * 0.9} ${x - w} ${cy + h * 1.4} ${x - w} ${cy + 6}Z`, m)
        + p(`M${x - w} ${cy + 8}Q${x - w * 0.2} ${cy + h * 0.45} ${x + w * 0.72} ${cy + h * 0.42}C${x + w * 0.2} ${cy + h * 1.02} ${x - w * 0.9} ${cy + h * 1.2} ${x - w} ${cy + 8}Z`, '#e4f2ff')
        + [0, 1, 2].map((i) => l(`M${x - w * (0.86 - i * 0.06)} ${cy + h * (0.36 + i * 0.17)}Q${x - w * 0.3} ${cy + h * (0.62 + i * 0.13)} ${x + w * (0.3 - i * 0.12)} ${cy + h * (0.6 + i * 0.1)}`, '#a9cdee', 2.2)).join('');
      const fin = p(`M${x - w * 0.1} ${cy + h * 0.4}Q${x - w * 0.02} ${cy + h * 1.3} ${x + w * 0.42} ${cy + h * 1.42}Q${x + w * 0.44} ${cy + h * 0.8} ${x + w * 0.24} ${cy + h * 0.36}Z`, dk);
      const eye = c(x - w * 0.52, cy + 1, 5.6 * k + 1, INK) + c(x - w * 0.55, cy - 1.4, 2 * k, '#fff') + e(x - w * 0.36, cy + 10 * k, 5 * k, 3 * k, '#ff9fb0', 'opacity=".55"');
      const cloud = (cx, z, r, o = 0.95) => `<g opacity="${o}">` + e(cx, z, r * 1.7, r * 0.62, '#f3f8ff') + c(cx - r * 0.7, z - r * 0.3, r * 0.62, '#f3f8ff') + c(cx + r * 0.1, z - r * 0.58, r * 0.8, '#fff') + c(cx + r * 0.85, z - r * 0.25, r * 0.55, '#f3f8ff') + '</g>';
      const spout = s === 1 ? l(`M${x - 6} ${cy - h * 0.98}Q${x - 6} ${cy - h * 1.5} ${x - 20} ${cy - h * 1.6}M${x - 6} ${cy - h * 1.1}Q${x - 6} ${cy - h * 1.5} ${x + 8} ${cy - h * 1.6}`, '#cfeaff', 5)
        : cloud(x - 6, cy - h * 1.18, 20 * k) + (s === 3 ? cloud(x + 34, cy - h * 1.0, 13) : '');
      const gold = s === 3 ? [[-0.2, -0.62], [0.14, -0.7], [0.44, -0.46], [-0.02, -0.3], [0.32, -0.12], [0.62, -0.1]].map(([a, b], i) => star(x + w * a, cy + h * b, i % 2 ? 5 : 7, '#ffe07a')).join('') + l(`M${x - w * 0.2} ${cy - h * 0.62}L${x + w * 0.14} ${cy - h * 0.7}L${x + w * 0.44} ${cy - h * 0.46}L${x + w * 0.62} ${cy - h * 0.1}M${x + w * 0.14} ${cy - h * 0.7}L${x - w * 0.02} ${cy - h * 0.3}L${x + w * 0.32} ${cy - h * 0.12}`, '#ffe07a', 1.2, 'opacity=".7"') : '';
      return tail + spout + body + gold + fin + eye + cloud(150, 176, 12 + s * 3, 0.7) + cloud(46, 180, 10 + s * 3, 0.7);
    },
    buho(s) {
      const col = { main: ['', '#6d8fc4', '#54719f', '#33466f'][s], dark: ['', '#48689c', '#39507a', '#1f2c4d'][s], light: '#e3ecf8' };
      const k = [0, 0.78, 0.96, 1.1][s]; const top = 176 - 112 * k; const w = 40 * k * 1.12; const ey = top + 34 * k;
      const face = both(c(100 - w * 0.4, ey, 18 * k, '#f4eede') + c(100 - w * 0.4, ey, 12.5 * k, '#ffd257'));
      const crest = both(p(`M${100 - w * 0.25} ${top + 5 * k}Q${100 - w * 0.9} ${top - (s === 1 ? 6 : 14) * k} ${100 - w * (s === 3 ? 1.25 : 0.95)} ${top - (s === 3 ? 32 : 14) * k}Q${100 - w * 1.0} ${top + 14 * k} ${100 - w * 0.7} ${top + 22 * k}Z`, col.dark));
      const rows = Array.from({ length: s + 1 }, (_, r) => Array.from({ length: 4 - (r % 2) }, (_x, i) => { const n = 4 - (r % 2); return l(`M${100 + (i - (n - 1) / 2) * 11 * k - 4 * k} ${top + (66 + r * 10) * k}q${4 * k} ${5 * k} ${8 * k} 0`, col.dark, 2.2); }).join('')).join('');
      const tail = s === 3 ? both(p('M62 92C20 66 -4 78 -4 112C10 104 14 112 14 124C26 116 32 124 34 136C46 128 58 134 66 146Z', '#28375c') + star(26, 92, 5, '#ffe7a0') + star(46, 108, 4, '#ffe7a0')) : '';
      const moon = s > 1 ? p(`M${100 - 9} ${top + 9 * k}A10 10 0 1 0 ${100 + 9} ${top + 9 * k}A8 8 0 1 1 ${100 - 9} ${top + 9 * k}Z`, '#ffe7a0') : '';
      return bird(s, col, { crest, face, tail, chest: rows, plump: 1.12, eye: { mood: 'calm' }, beak: '#e08b2c' }) + moon;
    },
    medusa(s) {
      const k = [0, 0.74, 0.96, 1.2][s]; const w = 46 * k; const cy = [0, 104, 92, 86][s]; const m = ['', '#79c6e8', '#5aa3e6', '#5a6fd8'][s];
      const n = s + 3;
      const arms = Array.from({ length: n }, (_, i) => { const x = 100 + (i - (n - 1) / 2) * ((w * 1.55) / (n - 1)); const L = (s === 1 ? 44 : 66) + (i % 2) * 14; const d = i % 2 ? 9 : -9; return l(`M${x} ${cy + 4}q${d} ${L * 0.25} 0 ${L * 0.5}t${d * 0.4} ${L * 0.5}`, i % 2 ? '#bfe6ff' : m, (i % 2 ? 4 : 7) * k, 'opacity=".9"'); }).join('');
      const bell = glow(100, cy - 10 * k, w * 1.5, '#9be0ff', 0.55) + p(`M${100 - w} ${cy + 6 * k}C${100 - w * 1.1} ${cy - 68 * k} ${100 + w * 1.1} ${cy - 68 * k} ${100 + w} ${cy + 6 * k}Q${100 + w * 0.75} ${cy + 18 * k} ${100 + w * 0.5} ${cy + 6 * k}Q${100 + w * 0.25} ${cy + 18 * k} 100 ${cy + 6 * k}Q${100 - w * 0.25} ${cy + 18 * k} ${100 - w * 0.5} ${cy + 6 * k}Q${100 - w * 0.75} ${cy + 18 * k} ${100 - w} ${cy + 6 * k}Z`, m)
        + p(`M${100 - w * 0.78} ${cy - 16 * k}C${100 - w * 0.7} ${cy - 42 * k} ${100 - w * 0.3} ${cy - 48 * k} ${100 - w * 0.1} ${cy - 47 * k}C${100 - w * 0.4} ${cy - 38 * k} ${100 - w * 0.6} ${cy - 28 * k} ${100 - w * 0.62} ${cy - 14 * k}Z`, '#fff', 'opacity=".5"');
      const crown = s === 1 ? '' : s === 2 ? at(100, cy - 32 * k, bolt('#ffe27a'), 0.62, 10) : at(100, cy - 34 * k, bolt('#ffe27a'), 0.8, 8) + both(at(100 - w * 0.55, cy - 22 * k, bolt('#ffe27a'), 0.5, -18) + l(`M${100 - w * 1.1} ${cy + 26}l-12 14l9 3l-14 18`, '#ffe27a', 3.4));
      return arms + bell + crown + eyes(cy - 8 * k, w * 0.4, 6 * k) + blush(cy + 1 * k, w * 0.64, '#ff9fd0') + smile(cy - 1 * k, 4 * k);
    },
    foca(s) {
      const k = s === 1 ? 0.84 : 1.14; const m = s === 1 ? '#b9dcee' : '#86b9dc'; const dk = s === 1 ? '#7fb2cf' : '#3f6fa3'; const y = 178;
      const tail = p(`M${100 + 34 * k} ${y - 14 * k}Q${100 + 62 * k} ${y - 16 * k} ${100 + 74 * k} ${y - 38 * k}Q${100 + 84 * k} ${y - 20 * k} ${100 + 74 * k} ${y - 12 * k}Q${100 + 82 * k} ${y - 4 * k} ${100 + 68 * k} ${y}L${100 + 20 * k} ${y}Z`, dk);
      const body = p(`M100 ${y - 98 * k}C${100 + 36 * k} ${y - 98 * k} ${100 + 36 * k} ${y - 60 * k} ${100 + 44 * k} ${y - 34 * k}C${100 + 52 * k} ${y - 6 * k} ${100 + 40 * k} ${y} ${100} ${y}C${100 - 40 * k} ${y} ${100 - 52 * k} ${y - 6 * k} ${100 - 44 * k} ${y - 34 * k}C${100 - 36 * k} ${y - 60 * k} ${100 - 36 * k} ${y - 98 * k} 100 ${y - 98 * k}Z`, m) + e(100, y - 20 * k, 28 * k, 19 * k, '#f2faff');
      const flip = both(p(`M${100 - 36 * k} ${y - 30 * k}Q${100 - 70 * k} ${y - 18 * k} ${100 - 66 * k} ${y}Q${100 - 40 * k} ${y - 2 * k} ${100 - 28 * k} ${y - 12 * k}Z`, dk));
      const g = (x, z, q, r) => at(x, z, gem('#8fd6f5', '#e2f8ff', '#4f9fd0'), q, r);
      const cr = s === 1 ? g(100, y - 94 * k, 0.8, 0) : g(100, y - 96 * k, 1.35, 0) + g(80, y - 92 * k, 1, -26) + g(120, y - 92 * k, 1, 26) + g(48, y - 52 * k, 1.05, -40) + g(152, y - 52 * k, 1.05, 40);
      const fy = y - 62 * k;
      return tail + cr + body + flip + e(100, fy + 10 * k, 15 * k, 9 * k, '#f2faff') + nose(fy + 5 * k, 4.6 * k) + smile(fy + 11 * k, 4.6 * k) + eyes(fy - 4 * k, 16 * k, 6.4 * k) + both(l(`M${100 - 12 * k} ${fy + 10 * k}l${-14 * k} ${-2 * k}M${100 - 12 * k} ${fy + 13 * k}l${-13 * k} ${3 * k}`, '#5d86a6', 1.6)) + blush(fy + 7 * k, 25 * k, '#ff9fb0');
    },
    murcielago(s) {
      const k = [0, 0.76, 0.95, 1.12][s]; const cy = [0, 122, 108, 100][s]; const m = ['', '#a57fc9', '#7f56ab', '#533079'][s]; const dk = ['', '#6e4a96', '#4b2a72', '#2d1748'][s];
      const S = [0, 50, 76, 92][s];
      const wing = both(p(`M${100 - 16 * k} ${cy}C${100 - S * 0.5} ${cy - 44 * k} ${100 - S * 0.85} ${cy - 46 * k} ${100 - S} ${cy - 34 * k}C${100 - S * 0.98} ${cy - 8} ${100 - S * 0.96} ${cy + 14 * k} ${100 - S * 0.9} ${cy + 36 * k}Q${100 - S * 0.76} ${cy + 14 * k} ${100 - S * 0.62} ${cy + 32 * k}Q${100 - S * 0.5} ${cy + 14 * k} ${100 - S * 0.36} ${cy + 34 * k}Q${100 - S * 0.24} ${cy + 20 * k} ${100 - 12 * k} ${cy + 26 * k}Z`, dk)
        + l(`M${100 - 16 * k} ${cy}Q${100 - S * 0.6} ${cy - 30 * k} ${100 - S} ${cy - 34 * k}M${100 - S * 0.7} ${cy - 36 * k}L${100 - S * 0.62} ${cy + 30 * k}M${100 - S * 0.52} ${cy - 27 * k}L${100 - S * 0.36} ${cy + 31 * k}`, m, 3)
        + (s === 3 ? star(100 - S * 0.8, cy - 8, 6, '#ffe7a0') + star(100 - S * 0.46, cy + 2, 4.5, '#ffe7a0') : ''));
      const r = 27 * k + (s === 1 ? 4 : 0);
      const ears = both(p(`M${100 - r * 0.85} ${cy - r * 0.4}Q${100 - r * 1.3} ${cy - r * 1.9} ${100 - r * 0.95} ${cy - r * 2.1}Q${100 - r * 0.3} ${cy - r * 1.6} ${100 - r * 0.1} ${cy - r * 0.8}Z`, m) + p(`M${100 - r * 0.72} ${cy - r * 0.7}Q${100 - r * 0.98} ${cy - r * 1.6} ${100 - r * 0.84} ${cy - r * 1.75}Q${100 - r * 0.45} ${cy - r * 1.4} ${100 - r * 0.32} ${cy - r * 0.85}Z`, '#f0a9c8'));
      const body = e(100, cy + r * 1.1, r * 0.72, r * 0.95, m) + e(100, cy + r * 1.15, r * 0.45, r * 0.68, '#e6d3f5') + both(l(`M${100 - r * 0.3} ${cy + r * 1.95}l-3 7`, dk, 4));
      const ruff = s > 1 ? Array.from({ length: 9 }, (_, i) => c(100 + (i - 4) * r * 0.2, cy + r * (0.86 - Math.abs(i - 4) * 0.07), r * 0.2, '#f1e4fa')).join('') : '';
      const moon = s > 1 ? p(`M${100 - 8} ${cy - r * 0.66}A9 9 0 1 0 ${100 + 8} ${cy - r * 0.66}A7.4 7.4 0 1 1 ${100 - 8} ${cy - r * 0.66}Z`, '#ffe7a0') : '';
      return wing + body + ears + ruff + e(100, cy, r, r * 0.88, m) + moon + eyes(cy + 1, r * 0.44, r * 0.2, { iris: s === 3 ? '#ffd257' : null, mood: s === 3 ? 'fierce' : 'calm' }) + nose(cy + r * 0.36, 3.4 * k, '#f0a9c8') + smile(cy + r * 0.52, 5 * k) + p(`M${100 - 5 * k} ${cy + r * 0.56}l2.4 5.5l2.4 -5Z`, '#fff');
    },
    armadillo(s) {
      const col = { main: '#8f86a6', dark: '#4c4566', light: '#e6dff0', nose: '#4c4566' };
      const q = POSE[s]; const w = q.bw; const h = q.hh;
      const R = [0, 46, 60, 74][s]; const cy = 176 - R * 0.78;
      const shell = c(100, cy, R, '#4c4566') + [0.86, 0.66, 0.46].map((t, i) => c(100, cy, R * t, ['#6c6290', '#8d6fc0', '#b890e8'][i])).join('');
      const n = [0, 5, 7, 9][s];
      const gems = Array.from({ length: n }, (_, i) => { const a = -78 + (156 * i) / (n - 1); return `<g transform="translate(100 ${cy}) rotate(${a})">${at(0, -R * 0.93, gem('#c58bf0', '#f2dcff', '#8b4fc2'), 0.55 + s * 0.2 + (i % 2) * 0.12)}</g>`; }).join('');
      const ears = both(e(100 - q.hw * 0.62, q.hy - h * 0.95, q.hw * 0.19, h * 0.46, col.main, `transform="rotate(-18 ${100 - q.hw * 0.62} ${q.hy - h * 0.95})"`) + e(100 - q.hw * 0.62, q.hy - h * 0.92, q.hw * 0.1, h * 0.3, '#e7b6d6', `transform="rotate(-18 ${100 - q.hw * 0.62} ${q.hy - h * 0.92})"`));
      const plate = p(`M${100 - q.hw * 0.7} ${q.hy - h * 0.42}Q100 ${q.hy - h * 1.35} ${100 + q.hw * 0.7} ${q.hy - h * 0.42}Q100 ${q.hy - h * 0.7} ${100 - q.hw * 0.7} ${q.hy - h * 0.42}Z`, '#6c6290') + (s > 1 ? at(100, q.hy - h * 0.72, gem('#c58bf0', '#f2dcff', '#8b4fc2'), 0.5 + s * 0.12) : '');
      return sitter(s, col, { behind: gems + shell, ears, face: plate, wide: 0.92, eye: { mood: 'calm' } });
    },
    bruma(s) {
      const k = [0, 0.78, 0.98, 1.16][s]; const y = 178; const m = ['', '#d9c9ee', '#b79fdc', '#7d63b0'][s]; const w = 40 * k; const top = y - 104 * k;
      const wisps = s === 1 ? '' : both(l(`M${100 - w * 1.0} ${top + 62 * k}C${100 - w * 1.7} ${top + 50 * k} ${100 - w * 1.8} ${top + 18 * k} ${100 - w * 1.3} ${top + 12 * k}C${100 - w * 1.05} ${top + 14 * k} ${100 - w * 1.15} ${top + 32 * k} ${100 - w * 1.35} ${top + 28 * k}`, m, 9 * k));
      const n = 5;
      const hem = Array.from({ length: n }, (_, i) => { const x0 = 100 + w * 1.15 - (i * 2.3 * w) / n; const x1 = x0 - (2.3 * w) / n; return `Q${(x0 + x1) / 2} ${i % 2 ? y - 20 * k : y + 8 * k} ${x1} ${y - 8 * k}`; }).join('');
      const cloak = p(`M100 ${top}C${100 + w * 0.95} ${top} ${100 + w * 0.9} ${top + 56 * k} ${100 + w * 1.15} ${y - 8 * k}${hem}C${100 - w * 0.9} ${top + 56 * k} ${100 - w * 0.95} ${top} 100 ${top}Z`, m)
        + p(`M100 ${top + 8 * k}C${100 - w * 0.7} ${top + 8 * k} ${100 - w * 0.72} ${top + 40 * k} ${100 - w * 0.8} ${top + 66 * k}C${100 - w * 0.5} ${top + 40 * k} ${100 - w * 0.5} ${top + 18 * k} 100 ${top + 8 * k}Z`, '#fff', 'opacity=".38"');
      const fy = top + 38 * k;
      const maskIt = e(100, fy, w * 0.62, 20 * k, '#2f2347');
      const eye = both(e(100 - 11 * k, fy, 5.4 * k, 7.4 * k, '#ffeaa0') + c(100 - 11 * k, fy + 1, 2.4 * k, '#fff'));
      const lamp = (x, z, q) => glow(x, z, 20 * q, '#ffe07a', 0.9) + p(`M${x - 6 * q} ${z - 8 * q}L${x + 6 * q} ${z - 8 * q}L${x + 8 * q} ${z + 9 * q}L${x - 8 * q} ${z + 9 * q}Z`, '#ffe9a6', 'stroke="#4d3a6b" stroke-width="2.4"') + l(`M${x - 4 * q} ${z - 9 * q}Q${x} ${z - 17 * q} ${x + 4 * q} ${z - 9 * q}`, '#4d3a6b', 2.4);
      const extra = s === 1 ? '' : s === 2 ? lamp(100 + w * 1.35, top + 46 * k, 1) : both(lamp(100 - w * 1.32, top + 48 * k, 1.05)) + p(`M${100 - 22} ${top + 12}Q${100 - 26} ${top - 24} ${100 - 6} ${top - 8}Q100 ${top - 38} ${100 + 6} ${top - 8}Q${100 + 26} ${top - 24} ${100 + 22} ${top + 12}Q100 ${top - 2} ${100 - 22} ${top + 12}Z`, '#ffe7a0');
      const fog = e(62, 180, 34, 7, '#efe6fa', 'opacity=".5"') + e(142, 181, 38, 7, '#efe6fa', 'opacity=".5"');
      return wisps + cloak + maskIt + eye + extra + fog;
    },
    liebre(s) {
      const col = { main: s === 1 ? '#c7a6de' : '#9a72c4', dark: '#523278', light: '#f6ebff', nose: '#e07aa8' };
      const t = s === 1 ? 1 : 3; const q = POSE[t]; const h = q.hh; const w = q.hw;
      const ear = s === 1 ? p(`M${100 - w * 0.62} ${q.hy - h * 0.6}C${100 - w * 1.0} ${q.hy - h * 1.7} ${100 - w * 0.72} ${q.hy - h * 2.5} ${100 - w * 0.42} ${q.hy - h * 2.45}C${100 - w * 0.12} ${q.hy - h * 2.2} ${100 - w * 0.12} ${q.hy - h * 1.4} ${100 - w * 0.16} ${q.hy - h * 0.8}Z`, col.main) + p(`M${100 - w * 0.5} ${q.hy - h * 0.9}C${100 - w * 0.72} ${q.hy - h * 1.6} ${100 - w * 0.58} ${q.hy - h * 2.15} ${100 - w * 0.42} ${q.hy - h * 2.2}C${100 - w * 0.26} ${q.hy - h * 1.9} ${100 - w * 0.26} ${q.hy - h * 1.4} ${100 - w * 0.28} ${q.hy - h * 0.9}Z`, '#f2b3d4')
        : p(`M${100 - w * 0.7} ${q.hy - h * 0.55}L${100 - w * 1.35} ${q.hy - h * 1.3}L${100 - w * 1.0} ${q.hy - h * 1.35}L${100 - w * 1.5} ${q.hy - h * 2.25}L${100 - w * 0.5} ${q.hy - h * 1.35}L${100 - w * 0.72} ${q.hy - h * 1.2}L${100 - w * 0.12} ${q.hy - h * 0.75}Z`, col.main) + p(`M${100 - w * 0.62} ${q.hy - h * 0.8}L${100 - w * 0.98} ${q.hy - h * 1.18}L${100 - w * 0.72} ${q.hy - h * 1.22}L${100 - w * 1.12} ${q.hy - h * 1.8}L${100 - w * 0.45} ${q.hy - h * 1.2}L${100 - w * 0.3} ${q.hy - h * 0.9}Z`, '#ffe27a');
      const tail = s === 1 ? c(134, 164, 13, col.light) : c(150, 150, 20, col.light) + at(172, 120, bolt('#ffe27a'), 0.9, 24) + at(24, 118, bolt('#ffe27a'), 0.8, -24);
      const mark = s === 1 ? at(100, q.hy - h * 0.5, bolt('#ffe27a'), 0.42, 8) : at(100, q.hy - h * 0.56, bolt('#ffe27a'), 0.5, 8) + '';
      const chest = s === 1 ? '' : at(100, 130, bolt('#ffe27a'), 1.1, 6);
      const cheeks = both(e(100 - w * 0.74, q.hy + h * 0.35, 6, 3.6, '#f2a3cc', 'opacity=".6"'));
      return sitter(t, col, { behind: tail, ears: both(ear), face: mark + cheeks, chest, eye: { iris: s === 1 ? null : '#ffd257' }, wide: s === 1 ? 1 : 0.88 });
    },
  };

  // ---------- Fondos según linaje ----------
  const rnd = (n) => { let x = n * 7919 + 13; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
  function scene(kind, color, seed = 1) {
    const L = LIGHT[color] || LIGHT.anil; const r = rnd(seed + 3);
    const hills = (y, h, f, o = 1) => { let d = `M0 200L0 ${y}`; for (let x = 0; x <= 200; x += 40) d += `Q${x + 10} ${y - h * (0.4 + r())} ${x + 40} ${y - h * 0.2 * r()}`; return p(`${d}L240 200Z`, f, `opacity="${o}"`); };
    const many = (n, f) => Array.from({ length: n }, (_, i) => f(r() * 200, r(), i)).join('');
    const bg = `<rect width="200" height="200" fill="url(#sky)"/>`;
    const defs = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.deep}"/><stop offset=".72" stop-color="${L.base}"/><stop offset="1" stop-color="${L.pale}"/></linearGradient></defs>`;
    const D = L.deep;
    const sets = {
      brasa: () => c(100, 92, 70, L.pale, 'opacity=".25"') + hills(158, 30, D, 0.55) + many(16, (x, a) => c(x, a * 150, 1 + a * 2.2, '#ffe7a0', 'opacity=".85"')),
      oleaje: () => many(9, (x, a) => c(x, a * 150, 2 + a * 5, 'none', `stroke="${L.pale}" stroke-width="1.6" opacity=".6"`)) + [150, 164, 178].map((y, i) => { let d = `M-10 200L-10 ${y}`; for (let x = -10; x < 210; x += 28) d += `q7 -10 14 0t14 0`; return p(`${d}L220 200Z`, D, `opacity="${0.3 + i * 0.12}"`); }).join(''),
      raiz: () => many(7, (x, a, i) => l(`M${i * 32 + 4} 200L${i * 32 + 4 + a * 8} ${30 + a * 30}`, D, 7 + a * 9, 'opacity=".4"')) + hills(166, 22, D, 0.6) + many(9, (x, a) => at(x, a * 130 + 10, leaf(L.pale, D), 0.4, a * 360)),
      tormenta: () => many(4, (x, a, i) => e(i * 60 + 10, 22 + a * 14, 46, 18, D, 'opacity=".7"')) + at(38, 74, bolt(L.pale), 1.5, 10) + at(166, 66, bolt(L.pale), 1.1, -12) + many(14, (x, a) => l(`M${x} ${a * 170}l-5 14`, L.pale, 1.4, 'opacity=".5"')) + hills(170, 16, D, 0.55),
      roca: () => p('M-6 200L20 96L44 128L62 70L96 200Z', D, 'opacity=".4"') + p('M108 200L142 84L160 118L184 76L214 200Z', D, 'opacity=".5"') + hills(176, 14, D, 0.6),
      pluma: () => many(5, (x, a, i) => e(x, 24 + i * 30, 34 + a * 14, 8, L.pale, 'opacity=".35"')) + many(6, (x, a) => at(x, a * 140 + 20, p('M0 0Q-8 -14 0 -28Q8 -14 0 0Z', '#fff', 'opacity=".7"'), 0.6, a * 300)) + hills(182, 12, D, 0.5),
      espora: () => many(6, (x, a, i) => { const X = i * 38 + 6; const H = 34 + a * 60; const R = 14 + a * 14; return l(`M${X} 200L${X} ${200 - H}`, D, 7, 'opacity=".45"') + p(`M${X - R} ${200 - H}Q${X} ${200 - H - R * 1.8} ${X + R} ${200 - H}Z`, D, 'opacity=".55"'); }) + many(18, (x, a) => c(x, a * 170, 1.4 + a * 1.6, '#fff', 'opacity=".7"')),
      luna: () => c(148, 46, 27, L.pale, 'opacity=".95"') + c(140, 40, 5, L.base, 'opacity=".35"') + c(156, 54, 7, L.base, 'opacity=".3"') + many(16, (x, a) => star(x, a * 130, 2 + a * 2.6, '#fff')) + hills(172, 18, D, 0.6),
      cristal: () => many(9, (x, a, i) => at(i * 25, 204, gem(D, L.pale, D), 2 + a * 2.6, (i - 4) * 6)).replace(/<g /g, '<g opacity=".45" ') + many(8, (x, a) => star(x, a * 110, 3 + a * 3, L.pale)),
      escarcha: () => hills(150, 34, '#eaf6ff', 0.55) + hills(172, 18, '#ffffff', 0.7) + many(15, (x, a) => `<g transform="translate(${x} ${a * 150}) rotate(${a * 90})">${l('M-5 0L5 0M-2.5 -4.3L2.5 4.3M2.5 -4.3L-2.5 4.3', '#fff', 1.6, 'opacity=".85"')}</g>`),
      duna: () => c(46, 58, 24, L.pale, 'opacity=".8"') + p('M0 200L0 138Q46 104 96 140Q140 170 200 126L200 200Z', D, 'opacity=".35"') + p('M0 200L0 168Q70 138 120 166Q160 188 200 160L200 200Z', D, 'opacity=".5"') + many(5, (x, a) => l(`M${x} ${150 + a * 30}q9 -5 18 0`, L.pale, 1.6, 'opacity=".6"')),
      sombra: () => '<rect width="200" height="200" fill="#0d0a18" opacity=".45"/>' + many(6, (x, a, i) => p(`M${i * 38 - 8} 0Q${i * 38 + 12} ${40 + a * 60} ${i * 38 + 30} 0Z`, '#0d0a18', 'opacity=".55"')) + many(5, (x, a) => e(x, 40 + a * 90, 3.4, 5, L.pale, 'opacity=".9"') + e(x + 11, 40 + a * 90, 3.4, 5, L.pale, 'opacity=".9"')) + hills(170, 20, '#0d0a18', 0.55),
      hierro: () => [0, 1, 2, 3, 4].map((i) => `<rect x="${i * 44 - 6}" y="0" width="26" height="200" fill="${D}" opacity=".32"/>`).join('') + [38, 120].map((y) => `<rect x="0" y="${y}" width="200" height="16" fill="${D}" opacity=".5"/>` + [12, 56, 100, 144, 188].map((x) => c(x, y + 8, 3.4, L.pale, 'opacity=".75"')).join('')).join(''),
      eco: () => [26, 48, 70, 92, 114].map((q, i) => c(100, 104, q, 'none', `stroke="${L.pale}" stroke-width="${5 - i * 0.7}" opacity="${0.5 - i * 0.07}"`)).join('') + hills(178, 14, D, 0.5),
      seda: () => [0, 1, 2, 3, 4, 5].map((i) => l(`M${i * 40 - 10} 0Q${i * 40 + 34} ${70 + r() * 40} ${i * 40 - 14} 200`, '#fff', 1.8, 'opacity=".5"')).join('') + [40, 86, 132].map((y) => l(`M0 ${y}Q50 ${y + 18} 100 ${y}T200 ${y}`, '#fff', 1.4, 'opacity=".4"')).join('') + hills(176, 16, D, 0.45),
      sol: () => Array.from({ length: 14 }, (_, i) => `<g transform="translate(100 88) rotate(${(i * 360) / 14})">${p('M-9 -46L9 -46L22 -170L-22 -170Z', L.pale, 'opacity=".26"')}</g>`).join('') + c(100, 88, 62, L.pale, 'opacity=".4"') + hills(176, 18, D, 0.5),
      hueso: () => [0, 1, 2, 3].map((i) => l(`M${-10 + i * 58} 200Q${-22 + i * 58} 70 ${30 + i * 58} 46`, '#f4ecd8', 9, 'opacity=".4"')).join('') + hills(168, 20, D, 0.55),
      niebla: () => many(8, (x, a, i) => e(x, 30 + i * 21, 60 + a * 30, 9, '#fff', `opacity="${0.12 + a * 0.16}"`)) + hills(170, 26, D, 0.4),
    };
    return defs + bg + sets[kind]() + e(100, 180, 78, 9, '#000', 'opacity=".22"');
  }

  // ---------- Ancestros: máscaras rituales con corona según su linaje ----------
  function ancestorFace(a) {
    const hues = [['#ffb347', '#a33a1c'], ['#9ccf6a', '#2f5a33'], ['#7cc9f0', '#1d4c86'], ['#e7a0d8', '#6a2f78'], ['#f7d9c2', '#a2473f'], ['#ffe27a', '#3f3f8c'], ['#d9b8ff', '#5b3596'], ['#d8c7a8', '#5d4a3a'], ['#f3efc9', '#31427c'], ['#dfe7e4', '#4b5f6b'], ['#a8f0dc', '#40368a'], ['#c9d98a', '#4c4a2c'], ['#efe3c4', '#5a4a6e'], ['#b9c3cf', '#3a4152']];
    const i = a.look; const [li, dk] = hues[i]; const n = [7, 9, 6, 5, 8, 5, 7, 5, 8, 6, 9, 7, 6, 5][i];
    const ray = [
      flame(li, '#fff3c0'), leaf(li, dk), p('M0 0C-12 -10 -10 -26 0 -36C10 -26 12 -10 0 0Z', li), l('M0 0L0 -20', '#f3e3cf', 7) + p('M-14 -18Q0 -42 14 -18Z', li),
      p('M0 0Q-9 -20 0 -42Q9 -20 0 0Z', li) + l('M0 -4L0 -34', dk, 1.6), at(0, -18, bolt(li)), gem(li, '#fff', dk), p('M-10 0L-7 -24L6 -30L11 0Z', li) + p('M-10 0L-7 -24L0 -20L-1 0Z', dk, 'opacity=".35"'),
      star(0, -20, 14, li), e(0, -14, 9, 18, li, 'opacity=".85"'), p('M0 0L-6 -34L0 -46L6 -34Z', li), l('M0 0L0 -22M0 -12L-9 -26M0 -14L9 -30', li, 5),
      l('M0 0L0 -24', li, 7) + c(-5, -27, 6, li) + c(5, -27, 6, li), p('M-13 0L-13 -14L-5 -20L-5 -34L5 -34L5 -20L13 -14L13 0Z', li) + c(0, -12, 4, dk),
    ][i];
    const crown = Array.from({ length: n }, (_, j) => { const t = -84 + (168 * j) / (n - 1); return `<g transform="translate(100 104) rotate(${t})"><g transform="translate(0 -52) scale(1.12)">${ray}</g></g>`; }).join('');
    const shape = [
      'M100 46C142 46 152 82 146 112C140 146 118 168 100 172C82 168 60 146 54 112C48 82 58 46 100 46Z',
      'M100 44C136 44 152 70 148 104C146 138 128 164 100 170C72 164 54 138 52 104C48 70 64 44 100 44Z',
      'M100 50C150 50 156 96 140 130C128 154 114 164 100 166C86 164 72 154 60 130C44 96 50 50 100 50Z',
    ][i % 3];
    const brow = [
      l('M66 88Q80 76 94 90', dk, 5), l('M64 92L92 84', dk, 5), l('M66 82Q78 74 92 82', dk, 5), l('M64 86L92 94', dk, 5),
    ][i % 4];
    const eye = [
      e(79, 102, 11, 8, '#1a1626') + c(79, 102, 4, '#fff6c9'), p('M66 104Q80 90 93 104Q80 114 66 104Z', '#1a1626') + c(80, 103, 4, '#fff6c9'), l('M68 104Q80 112 92 104', '#1a1626', 5),
    ][i % 3];
    const paint = [
      l('M72 120L78 146', dk, 5) + l('M62 116L70 138', dk, 5), c(72, 126, 4, dk) + c(82, 134, 4, dk) + c(68, 138, 3, dk), l('M62 120Q76 122 80 140', dk, 5),
      p('M60 116L82 122L66 132Z', dk),
    ][i % 4];
    const mouth = [l('M88 146Q100 154 112 146', dk, 5), e(100, 146, 8, 5, dk), l('M90 146L110 146', dk, 5)][(i + 1) % 3];
    return glow(100, 104, 92, li, 0.7) + crown + p(shape, dk, 'transform="translate(100 108) scale(1.08) translate(-100 -108)"') + p(shape, li) + p('M100 60L108 84L100 132L92 84Z', '#fff', 'opacity=".5"') + both(brow + eye + paint) + mouth + at(100, 72, star(0, 0, 10, dk));
  }

  // ---------- Mentores ----------
  // piel, pelo, ropa, fondo, peinado, complemento
  const PEOPLE = {
    nerea: ['#c98d62', '#23405e', '#2f8fa8', '#0f4a66', 'bob', 'goggles'], bruno: ['#e8b48c', '#6b3a22', '#8d7a66', '#54483d', 'short', 'beard'],
    ada: ['#f3cdb0', '#c8542c', '#4b3f72', '#7b5a1e', 'bun', 'glasses'], telmo: ['#8a5a3c', '#d9d9d2', '#6d8f4e', '#3f5b35', 'bald', 'mustache'],
    iria: ['#f0c39c', '#e3b04b', '#8c4a3a', '#2c4a72', 'braid', 'feather'], casilda: ['#d9a27c', '#e9e6ee', '#24395c', '#c9862c', 'bun', 'lantern'],
    gaspar: ['#c98d62', '#1f1b24', '#5a1f35', '#2d2a45', 'long', 'patch'], lia: ['#6f452f', '#1a1626', '#3f3f8c', '#1d1f4f', 'afro', 'stars'],
    hugo: ['#f3cdb0', '#8f5a2c', '#c25b3f', '#7da65a', 'curly', 'freckles'], marta: ['#e8b48c', '#4a2a3e', '#b0578c', '#d8a9b8', 'fringe', 'glasses'],
    elias: ['#a56a45', '#2a1c18', '#3b8f86', '#8e5fc2', 'short', 'monocle'], jacinta: ['#f0c39c', '#a33d2a', '#e0b04a', '#a4583a', 'curly', 'scarf'],
    roman: ['#d9a27c', '#3d2c1e', '#3f6b3a', '#6b8f45', 'long', 'hood'], selma: ['#cfa384', '#b9b4c6', '#5a5670', '#8d94ad', 'long', 'veil'],
    olmo: ['#f3cdb0', '#c9c2b2', '#7b5a3a', '#c7ab72', 'bald', 'hat'], vera: ['#8a5a3c', '#e2542f', '#3b2a33', '#c4422a', 'mohawk', 'soot'],
    aldara: ['#c98d62', '#e8dcc0', '#d8902a', '#7a2f3a', 'braid', 'banner'], ines: ['#8a5a3c', '#2a1c18', '#f0e6d2', '#b5622a', 'bun', 'laurel'], leandro: ['#f0c39c', '#7a3b1e', '#2b3f66', '#a83a2e', 'curly', 'laurel'],
    dario: ['#e8b48c', '#191521', '#a22f3f', '#4a1f4c', 'fringe', 'paint'], noa: ['#6f452f', '#f0d6a0', '#d85f8f', '#f0a63a', 'puffs', 'ribbon'],
  };
  function mentor(id) {
    const [skin, hair, cloth, bg, cut, extra] = PEOPLE[id];
    const shade = 'rgba(40,10,20,.16)';
    const back = {
      bob: p('M52 84C48 40 152 40 148 84L150 124Q138 134 132 120L68 120Q62 134 50 124Z', hair), bun: c(100, 32, 19, hair) + p('M56 92C50 42 150 42 144 92Z', hair),
      long: p('M52 88C44 34 156 34 148 88L156 166L44 166Z', hair), braid: p('M56 90C50 42 150 42 144 90Z', hair) + [0, 1, 2, 3].map((i) => e(146 + i, 104 + i * 17, 11 - i, 11, hair)).join('') + c(150, 170, 5, '#e8604c'),
      afro: [[62, 62, 26], [100, 46, 34], [138, 62, 26], [54, 88, 18], [146, 88, 18]].map(([x, y, r]) => c(x, y, r, hair)).join(''), curly: [[62, 70, 17], [78, 50, 18], [100, 44, 19], [122, 50, 18], [138, 70, 17], [58, 92, 13], [142, 92, 13]].map(([x, y, r]) => c(x, y, r, hair)).join(''),
      puffs: both(c(50, 56, 23, hair)) + p('M58 90C54 46 146 46 142 90Z', hair), short: '', bald: '', fringe: p('M54 90C46 40 154 40 146 90L144 112L56 112Z', hair), mohawk: p('M88 58Q78 20 104 8Q126 24 112 58Z', hair),
    }[cut];
    const front = {
      bob: p('M60 80C64 52 128 46 140 80Q112 74 100 62Q88 78 60 80Z', hair), bun: p('M60 82C62 50 138 50 140 82Q120 64 100 62Q80 64 60 82Z', hair), long: p('M60 86C60 50 98 50 100 58C102 50 140 50 140 86Q128 66 100 60Q72 66 60 86Z', hair),
      braid: p('M60 84C60 48 142 48 140 80Q104 78 88 62Q78 78 60 84Z', hair), afro: p('M62 78Q100 50 138 78Q100 62 62 78Z', hair), curly: [[72, 66, 11], [88, 60, 11], [104, 59, 11], [120, 62, 11], [131, 70, 9]].map(([x, y, r]) => c(x, y, r, hair)).join(''),
      puffs: p('M62 80C66 52 134 52 138 80Q100 58 62 80Z', hair), short: p('M58 86C54 44 146 44 142 86Q138 70 128 66Q100 72 74 64Q62 70 58 86Z', hair), bald: both(p('M59 88Q54 100 60 112Q68 104 66 88Z', hair)), fringe: p('M60 88C58 46 142 46 140 88L128 82L116 90L102 82L88 90L74 82Z', hair), mohawk: both(p('M62 78Q68 62 80 58Q74 70 66 86Z', hair, 'opacity=".5"')),
    }[cut];
    const deco = {
      goggles: `<g fill="#bfeaf5" stroke="#3b2a22" stroke-width="4">${both('<circle cx="83" cy="62" r="12"/>')}</g>` + l('M95 62L105 62M71 60L60 66M129 60L140 66', '#3b2a22', 4), beard: p('M62 104Q66 142 100 146Q134 142 138 104Q128 118 114 114Q100 108 86 114Q72 118 62 104Z', hair) + l('M92 122Q100 127 108 122', '#e8b48c', 3),
      glasses: both(c(82, 96, 12, 'rgba(255,255,255,.25)', 'stroke="#3b2a22" stroke-width="3"')) + l('M94 96L106 96', '#3b2a22', 3), mustache: p('M100 113Q84 108 74 120Q88 126 100 118Q112 126 126 120Q116 108 100 113Z', hair),
      feather: at(64, 66, p('M0 0Q-14 -24 -4 -48Q12 -26 0 0Z', '#6fa3c9') + l('M0 0L-4 -40', '#fff', 1.8), 1, -24), lantern: glow(152, 134, 34, '#ffe07a', 0.9) + p('M142 122L162 122L166 152L138 152Z', '#ffe9a6', 'stroke="#3b2a22" stroke-width="4"') + l('M145 121Q152 108 159 121', '#3b2a22', 4),
      patch: e(118, 96, 11, 10, INK) + l('M110 90L64 68M128 90L140 82', INK, 3), stars: [[46, 38, 8], [160, 44, 10], [76, 26, 5], [128, 22, 6], [168, 92, 6]].map((q) => star(...q, '#ffe7a0')).join(''),
      freckles: both(c(76, 107, 1.8, '#b5643c') + c(82, 110, 1.8, '#b5643c') + c(71, 111, 1.8, '#b5643c')), monocle: c(118, 96, 13, 'rgba(210,190,255,.4)', 'stroke="#e0b04a" stroke-width="3.4"') + l('M130 102Q138 124 132 146', '#e0b04a', 2), scarf: p('M60 74Q100 40 140 74L138 60Q100 26 62 60Z', '#e8604c') + both(c(80, 57, 3, '#fff')) + c(100, 50, 3, '#fff') + p('M136 66L158 60L150 78Z', '#e8604c'),
      hood: p('M100 26C158 26 160 92 150 134L138 126C144 90 138 54 100 52C62 54 56 90 62 126L50 134C40 92 42 26 100 26Z', '#2f5230'), veil: p('M100 24C160 26 156 96 164 168L140 168C146 110 142 54 100 52C58 54 54 110 60 168L36 168C44 96 40 26 100 24Z', '#d7dbe8', 'opacity=".88"'), hat: e(100, 60, 58, 11, '#5b4129') + p('M68 60Q66 24 100 26Q134 24 132 60Z', '#7b5a3a') + p('M67 56L133 56L133 48L67 48Z', '#c4422a'),
      soot: e(76, 112, 8, 4, 'rgba(20,10,16,.4)') + e(124, 80, 7, 3.4, 'rgba(20,10,16,.4)'), paint: both(p('M82 106L86 128L78 128Z', '#a22f3f')) + p('M118 74L122 88L114 88Z', '#a22f3f'), ribbon: both(c(50, 56, 6, '#d85f8f') + p('M50 56L34 44L36 66Z', '#d85f8f') + p('M50 56L64 42L68 60Z', '#d85f8f')),
      laurel: both([0, 1, 2, 3].map((i) => `<g transform="translate(${61 + i * 9} ${70 - i * 7}) rotate(${-62 + i * 16})">${p('M0 0C-6 -5 -6 -14 0 -20C6 -14 6 -5 0 0Z', '#ffd257')}</g>`).join('')), banner: l('M34 60L34 190', '#5b4129', 5) + p('M34 26L84 34L68 48L84 62L34 58Z', '#ffd257') + star(52, 43, 9, '#7a2f3a'),
    }[extra];
    const under = ['stars', 'hood', 'banner'].includes(extra) ? deco : '';
    const body = p('M30 200C32 156 66 146 84 142L116 142C134 146 168 156 170 200Z', cloth) + p('M84 142Q100 164 116 142L122 148Q100 178 78 148Z', '#fff', 'opacity=".25"') + p('M86 124L114 124L116 144Q100 160 84 144Z', skin) + p('M86 128Q100 142 114 128L115 136Q100 150 85 136Z', shade);
    const face = both(e(59, 97, 7, 10, skin)) + p('M60 88C58 50 142 50 140 88C140 122 118 138 100 138C82 138 60 122 60 88Z', skin);
    const mouth = extra === 'beard' ? '' : l('M92 120Q100 127 108 120', '#8c3b36', 3);
    const features = both(e(82, 97, 4.6, 5.8, INK) + c(80.5, 94.6, 1.6, '#fff') + l('M74 85Q82 80 90 84', cut === 'bald' ? '#6b6358' : hair, 3.4)) + l('M100 98Q105 108 98 109', 'rgba(80,20,20,.45)', 2.6) + both(e(73, 110, 6, 3.6, '#e8604c', 'opacity=".28"')) + mouth;
    return `<rect width="200" height="200" fill="${bg}"/>` + c(100, 96, 78, '#fff', 'opacity=".12"') + c(100, 96, 56, '#fff', 'opacity=".1"') + back + under + body + face + features + front + (under ? '' : deco);
  }

  // ---------- Iconos ----------
  const LINEAGE_ICONS = {
    brasa: p('M12 2C13 8 19 10 19 16A7 6.6 0 0 1 5 16C5 12 8 11 8 7C10 8 11 9 11 11C13 9 12 5 12 2Z', 'currentColor'),
    oleaje: l('M2 9q2.5 -4 5 0t5 0t5 0t5 0M2 16q2.5 -4 5 0t5 0t5 0t5 0', 'currentColor', 2.8),
    raiz: p('M12 21C4 17 4 8 12 2C20 8 20 17 12 21Z', 'currentColor') + l('M12 20L12 9M12 15L9 12M12 13L15 10', 'var(--pip,#000)', 1.6),
    tormenta: p('M14 1L4 14L11 14L9 23L20 9L13 9Z', 'currentColor'),
    roca: p('M2 20L8 7L12 12L15 4L22 20Z', 'currentColor'),
    pluma: p('M20 3C8 3 4 11 5 19L3 22M5 19C15 20 20 13 20 3Z', 'currentColor') + l('M3 22L14 10', 'currentColor', 2) + l('M6 18L15 9', 'var(--pip,#000)', 1.4),
    espora: p('M2 12C2 1 22 1 22 12Q12 15 2 12Z', 'currentColor') + p('M9 14L15 14L16 21Q12 23 8 21Z', 'currentColor'),
    luna: p('M15 2A10.5 10.5 0 1 0 22 16A9 9 0 0 1 15 2Z', 'currentColor'),
    cristal: p('M12 1L20 9L12 23L4 9Z', 'currentColor') + l('M4 9L20 9M12 9L12 21', 'var(--pip,#000)', 1.4),
    niebla: l('M4 7L17 7M7 12L21 12M3 17L15 17', 'currentColor', 3),
    escarcha: l('M12 2L12 22M3.4 7L20.6 17M20.6 7L3.4 17', 'currentColor', 2.8),
    duna: p('M0 20C5 9 9 8 13 14C15 10 19 10 24 20Z', 'currentColor') + c(18, 6, 3, 'currentColor'),
    sombra: p('M0 12Q12 -1 24 12Q12 25 0 12Z', 'currentColor') + c(12, 12, 4, 'var(--pip,#000)'),
    hierro: p('M7 5L23 5L23 9Q17 10 16 14L18 17L20 17L20 21L6 21L6 17L8 17L10 14Q9 12 6 11Q1 10 1 6L7 7Z', 'currentColor'),
    eco: c(5, 12, 3.4, 'currentColor') + l('M11 7Q14 12 11 17M16 3.5Q22 12 16 20.5', 'currentColor', 2.8),
    seda: e(12, 12, 7, 11, 'currentColor') + l('M6 8Q12 12 18 8M5.4 13Q12 17 18.6 13', 'var(--pip,#000)', 1.6),
    sol: c(12, 12, 5.2, 'currentColor') + l('M12 1L12 3M12 21L12 23M1 12L3 12M21 12L23 12M4.2 4.2L5.6 5.6M18.4 18.4L19.8 19.8M4.2 19.8L5.6 18.4M18.4 5.6L19.8 4.2', 'currentColor', 2.6),
    hueso: l('M8 16L16 8', 'currentColor', 5) + c(5, 16, 3, 'currentColor') + c(8, 19, 3, 'currentColor') + c(16, 5, 3, 'currentColor') + c(19, 8, 3, 'currentColor'),
  };
  // Cada luz lleva una forma propia, para no depender solo del color.
  const LIGHT_MARKS = {
    ambar: c(12, 12, 6, 'currentColor'), coral: p('M12 5L19 18L5 18Z', 'currentColor'), musgo: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>',
    anil: p('M12 4C16 10 18 12 18 15A6 5.5 0 0 1 6 15C6 12 8 10 12 4Z', 'currentColor'), malva: p('M12 4L20 12L12 20L4 12Z', 'currentColor'), chispa: p('M12 1Q12 12 23 12Q12 12 12 23Q12 12 1 12Q12 12 12 1Z', 'currentColor'),
  };
  const bellIcon = p('M12 2A2 2 0 0 1 14 4C18 5 19 9 19 13L21 17L3 17L5 13C5 9 6 5 10 4A2 2 0 0 1 12 2Z', 'currentColor') + p('M9 19A3 3 0 0 0 15 19Z', 'currentColor');
  const icon = (inner, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

  // ---------- Color según linaje ----------
  // Cada dibujo nace con unos colores; en otro linaje se giran hacia los suyos.
  const NATURAL = { zorro: ['brasa', 28], gato: ['raiz', 40], escarabajo: ['cristal', 37], pollo: ['tormenta', 46], cangrejo: ['oleaje', 8], cabra: ['roca', 27], sapo: ['espora', 88], cardenal: ['pluma', 5], ciervo: ['raiz', 31], caracol: ['espora', 52], oso: ['roca', 90], camaleon: ['niebla', 112], ballena: ['oleaje', 212], buho: ['pluma', 217], medusa: ['oleaje', 205], foca: ['cristal', 204], murcielago: ['luna', 270], armadillo: ['cristal', 257], bruma: ['niebla', 265], liebre: ['tormenta', 276] };
  const TINTS = { // tono, saturación, luz
    brasa: [14, 1.25, 0], oleaje: [205, 1.15, 0], raiz: [96, 0.95, -0.03], tormenta: [48, 1.3, 0.04], roca: [30, 0.45, -0.04], pluma: [188, 0.75, 0.1], espora: [328, 0.95, 0], luna: [236, 0.95, -0.03], cristal: [172, 1.0, 0.03], niebla: [222, 0.38, 0.1],
    escarcha: [197, 0.85, 0.15], duna: [37, 0.9, 0.06], sombra: [268, 0.7, -0.17], hierro: [212, 0.28, -0.05], eco: [292, 0.9, 0.04], seda: [345, 0.8, 0.14], sol: [44, 1.35, 0.08], hueso: [44, 0.34, 0.17],
  };
  const GLOW = new Set(['#ffd257', '#ffe07a', '#ffe27a', '#ffe7a0', '#ffe9a6', '#ffeaa0', '#ffe9dc', INK]);
  function tint(markup, art, lineage) {
    const [own, from] = NATURAL[art];
    if (own === lineage) return markup;
    const [to, sat, light] = TINTS[lineage];
    return markup.replace(/#[0-9a-f]{6}/g, (h) => {
      if (GLOW.has(h)) return h;
      const [R, G, B] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
      const hi = Math.max(R, G, B); const lo = Math.min(R, G, B); const d = hi - lo; const lum = (hi + lo) / 2;
      if (d < 0.04) return h;
      const hue = 60 * (hi === R ? ((G - B) / d + 6) % 6 : hi === G ? (B - R) / d + 2 : (R - G) / d + 4);
      if (art === 'buho' && hue > 15 && hue < 60) return h; // pico y patas
      const s0 = d / (1 - Math.abs(2 * lum - 1));
      // Los tonos lejanos al principal (picos, marcas) giran menos para conservar el contraste.
      let off = ((hue - from + 540) % 360) - 180; off *= 0.55;
      const S = Math.min(0.95, (0.16 + s0 * 0.84) * sat); const X = lum > 0.86 ? lum : Math.min(0.86, Math.max(0.13, lum + light));
      const H = (to + off + 360) % 360; const a = S * Math.min(X, 1 - X);
      const f = (n) => { const k = (n + H / 30) % 12; return Math.round(255 * (X - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
      return `#${f(0)}${f(8)}${f(4)}`;
    });
  }
  // Dos emblemas del linaje acompañan a las fases II y III.
  const emblem = (lin, look, color) => (look < 2 ? '' : both(`<g transform="translate(${look === 3 ? 14 : 20} ${look === 3 ? 20 : 30}) scale(${look === 3 ? 1.15 : 0.9})" color="${LIGHT[color].pale}" opacity=".9">${LINEAGE_ICONS[lin]}</g>`));

  // ---------- Salida ----------
  const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${inner}</svg>`;
  const cache = new Map();
  function uri(key, make) {
    if (!cache.has(key)) cache.set(key, `data:image/svg+xml,${encodeURIComponent(svg(make()))}`);
    return cache.get(key);
  }
  const seedOf = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7);
  // Estos dibujos solo tienen dos formas.
  const FORMS = { pollo: 2, cardenal: 2, camaleon: 2, foca: 2, liebre: 2 };
  const card = (cd) => uri(`c:${cd.id}`, () => scene(cd.lineages[cd.lineages.length - 1], cd.color, seedOf(cd.id)) + emblem(cd.lineages[0], cd.look, cd.color) + tint(CREATURES[cd.art](Math.min(cd.look, FORMS[cd.art] || 3)), cd.art, cd.tone));
  const ancestor = (a) => uri(`a:${a.id}`, () => `<rect width="200" height="200" fill="#1b2036"/>${ancestorFace(a)}`);
  const person = (id) => uri(`m:${id}`, () => mentor(id));

  return {
    LIGHT, card, ancestor, person,
    lineage: (l2, cls) => icon(LINEAGE_ICONS[l2], cls), light: (c2, cls) => icon(LIGHT_MARKS[c2], cls), bell: (cls) => icon(bellIcon, cls),
  };
})(typeof LumbralTema !== 'undefined' ? LumbralTema : require('./tema.js'));
if (typeof module !== 'undefined') module.exports = LumbralArt;
