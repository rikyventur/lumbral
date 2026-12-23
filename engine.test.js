const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const E = require('../js/engine.js');

const { COLORS, CARDS, MENTORS } = D;
const names = ['Ana', 'Beto', 'Caro', 'Dani'];
const T = (o = {}) => ({ ambar: 0, coral: 0, musgo: 0, anil: 0, malva: 0, chispa: 0, ...o });

// Partida ya empezada, con el jugador 0 al turno.
function started(n = 2, seed = 7) {
  let st = E.newGame({ players: names.slice(0, n).map((name) => ({ name })), seed });
  for (let i = 0; i < n; i++) st = E.apply(st, i, { type: 'starter', card: st.starters[i][0] });
  st.turn = st.first = 0;
  return st;
}
// Pone una carta concreta en la mesa, sacándola de donde esté.
function toMarket(st, id, slot = 0) {
  const lv = CARDS[id].stage - 1;
  if (st.market[lv][slot] === id) return;
  const old = st.market[lv][slot];
  const at = st.market[lv].indexOf(id);
  if (at >= 0) st.market[lv][at] = old;
  else {
    const d = st.decks[lv].indexOf(id);
    assert.ok(d >= 0, `${id} no está en el mazo`);
    st.decks[lv][d] = old;
  }
  st.market[lv][slot] = id;
}
function nextIs(st, lv, bell) {
  const d = st.decks[lv];
  const i = d.findIndex((id) => CARDS[id].bell === bell);
  [d[i], d[d.length - 1]] = [d[d.length - 1], d[i]];
}
function give(st, seat, tokens) {
  for (const c of E.TOKENS) { st.bank[c] += st.players[seat].tokens[c] - (tokens[c] || 0); }
  st.players[seat].tokens = T(tokens);
}
const throws = (fn, re) => assert.throws(fn, (e) => e instanceof E.RuleError && re.test(e.message));

test('preparación según el número de jugadores', () => {
  for (const [n, lights, anc] of [[2, 4, 3], [3, 5, 4], [4, 7, 5]]) {
    const st = E.newGame({ players: names.slice(0, n).map((name) => ({ name })), seed: 3 });
    for (const c of COLORS) assert.equal(st.bank[c], lights);
    assert.equal(st.bank.chispa, 5);
    assert.equal(st.ancestors.length, anc);
    assert.equal(st.mentorRow.length, 5);
    assert.equal(st.mentorDeck.length, 13);
    assert.ok(st.market.every((r) => r.length === 4 && r.every(Boolean)));
    assert.ok(st.starters.every((h) => h.length === 3 && h.every((id) => CARDS[id].points === 0 && CARDS[id].stage === 1)));
  }
  throws(() => E.newGame({ players: [{ name: 'x' }], seed: 1 }), /2 a 4/);
});

test('la inicial es gratis y lo no elegido vuelve al mazo', () => {
  const st = started(3);
  assert.equal(st.phase, 'turn');
  assert.ok(st.players.every((p) => p.team.length === 1 && E.tokenCount(p) === 0));
  assert.equal(st.decks[0].length, 114 - 4 - 3);
});

test('tomar luces: 3 distintas, 2 iguales con 4 en banca', () => {
  let st = started();
  throws(() => E.apply(st, 1, { type: 'take', colors: ['ambar', 'coral', 'musgo'] }), /turno/);
  throws(() => E.apply(st, 0, { type: 'take', colors: ['ambar', 'coral'] }), /3 luces/);
  throws(() => E.apply(st, 0, { type: 'take', colors: ['ambar', 'ambar', 'coral'] }), /distintas/);
  throws(() => E.apply(st, 0, { type: 'take', colors: ['chispa', 'ambar', 'coral'] }), /no válida/);
  st = E.apply(st, 0, { type: 'take', colors: ['ambar', 'ambar'] });
  assert.equal(st.bank.ambar, 2);
  assert.equal(st.turn, 1);
  throws(() => E.apply(st, 1, { type: 'take', colors: ['ambar', 'ambar'] }), /al menos 4/);
  st.bank = T({ ambar: 1, coral: 1 });
  st = E.apply(st, 1, { type: 'take', colors: ['ambar', 'coral'] });
  assert.equal(E.tokenCount(st.players[1]), 2);
});

test('reservar da Chispa, repone la mesa y tiene tope de 3', () => {
  let st = started();
  const card = st.market[1][2];
  st = E.apply(st, 0, { type: 'reserve', card });
  assert.equal(st.players[0].tokens.chispa, 1);
  assert.equal(st.bank.chispa, 4);
  assert.ok(st.market[1][2] && st.market[1][2] !== card);
  st.turn = 0; st = E.apply(st, 0, { type: 'reserve', level: 2 });
  st.turn = 0; st = E.apply(st, 0, { type: 'reserve', level: 0 });
  st.turn = 0; throws(() => E.apply(st, 0, { type: 'reserve', level: 0 }), /3 reservas/);
});

test('las reservas a ciegas y los mazos no se filtran a los rivales', () => {
  let st = started();
  st = E.apply(st, 0, { type: 'reserve', level: 2 });
  const hidden = st.players[0].reserves[0].card;
  const seen = JSON.stringify(E.view(st, 1));
  assert.ok(!seen.includes(hidden));
  assert.equal(E.view(st, 1).rng, undefined);
  assert.equal(typeof E.view(st, 1).decks[0], 'number');
  assert.equal(E.view(st, 0).players[0].reserves[0].card, hidden);
  const fresh = E.newGame({ players: [{ name: 'a' }, { name: 'b' }], seed: 5 });
  assert.equal(E.view(fresh, 0).starters[1], true);
});

// Cartas con las que se prueba, buscadas por sus características para no depender del reparto.
const find = (fn, what) => Object.values(CARDS).find(fn) || assert.fail(`no hay carta: ${what}`);
const exact = (card) => T(card.cost);
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);

test('el mazo tiene las cantidades del reglamento', () => {
  const all = Object.values(CARDS);
  const by = (f) => all.reduce((o, c) => { o[f(c)] = (o[f(c)] || 0) + 1; return o; }, {});
  assert.deepEqual(by((c) => c.stage), { 1: 114, 2: 100, 3: 53 });
  assert.equal(Object.keys(D.ANCESTORS).length, 14);
  assert.equal(Object.keys(MENTORS).length, 21);
  const points = (s) => all.filter((c) => c.stage === s).reduce((o, c) => { o[c.points] = (o[c.points] || 0) + 1; return o; }, {});
  assert.deepEqual(points(1), { '-1': 2, 0: 96, 1: 16 });
  assert.deepEqual(points(2), { 1: 27, 2: 57, 3: 16 });
  assert.deepEqual(points(3), { 3: 9, 4: 19, 5: 25 });
  assert.deepEqual([1, 2, 3].map((s) => all.filter((c) => c.stage === s && c.bell).length), [20, 55, 14]);
  assert.ok(all.every((c) => c.stage === 1 ? !c.from : CARDS[c.from].stage < c.stage));
  assert.equal(all.filter((c) => c.stage === 1 && !c.to.length).length, 13);
  assert.equal(all.filter((c) => c.to.length === 2).length, 3);
});

test('linajes, cadenas y criaturas afines son los del reglamento', () => {
  const all = Object.values(CARDS);
  // cartas de cada linaje en fases I, II y III
  const expected = { eco: [8, 6, 2], brasa: [10, 10, 6], oleaje: [12, 7, 6], raiz: [12, 11, 5], tormenta: [11, 7, 5], escarcha: [10, 10, 2], hueso: [9, 12, 4], espora: [11, 10, 6], duna: [9, 9, 9], pluma: [8, 8, 8], cristal: [12, 10, 4], seda: [10, 10, 3], roca: [12, 7, 2], niebla: [9, 10, 4], sol: [7, 10, 7], sombra: [8, 8, 5], hierro: [6, 8, 6], luna: [9, 7, 4] };
  for (const [l, n] of Object.entries(expected)) assert.deepEqual([1, 2, 3].map((s) => all.filter((c) => c.stage === s && c.lineages.includes(l)).length), n, l);
  // cadenas: 49 de tres fases, 49 de dos, 3 saltos de I a III y 13 sueltas
  const families = {};
  for (const c of all) (families[c.family] = families[c.family] || new Set()).add(c.stage);
  const kinds = Object.values(families).map((x) => [...x].sort().join('')).reduce((o, k) => { o[k] = (o[k] || 0) + 1; return o; }, {});
  assert.deepEqual(kinds, { 123: 49, 12: 49, 13: 3, 1: 13 });
  // huella de las afines: fase, linajes, bono y puntos
  const mark = (id) => { const c = CARDS[id]; return `${c.stage} ${c.lineages.join('+')} ${c.color}${c.points}`; };
  const kin = Object.fromEntries(Object.values(MENTORS).filter((m) => m.kin.length).map((m) => [m.id, m.kin.map(mark)]));
  assert.deepEqual(kin, {
    ada: ['2 tormenta coral1', '3 tormenta coral3'],
    selma: ['2 escarcha ambar1', '2 escarcha+niebla ambar1'],
    elias: ['1 roca+cristal coral1', '1 roca+cristal ambar1'],
    marta: ['3 seda+pluma malva3', '3 seda+pluma ambar3'],
    bruno: ['1 roca+duna musgo1', '2 hierro+duna ambar3'],
    aldara: ['3 sol+pluma malva5'],
    ines: ['3 sol+duna ambar5', '2 hueso+hierro ambar3'],
    leandro: ['3 brasa+pluma musgo5', '2 tormenta coral1'],
  });
  assert.deepEqual(D.VARIANT.cards, [MENTORS.ines.kin[0], MENTORS.leandro.kin[0]]);
});

test('capturar descuenta bonos y usa Chispas para lo que falta', () => {
  let st = started();
  st.players[0].team = [];
  const card = find((c) => c.stage === 1 && c.cost.coral === 1 && c.cost.anil === 2, 'coste');
  toMarket(st, card.id);
  give(st, 0, { ...card.cost, anil: 1 });
  throws(() => E.apply(st, 0, { type: 'capture', card: card.id }), /No te llegan/);
  give(st, 0, { ...card.cost, anil: 1, chispa: 1 });
  st = E.apply(st, 0, { type: 'capture', card: card.id });
  assert.deepEqual(st.players[0].tokens, T());
  assert.deepEqual(st.players[0].team, [card.id]);
  // un bono añil abarata 1
  st = started();
  st.players[0].team = [find((c) => c.stage === 1 && c.color === 'anil' && c.id !== card.id, 'añil').id];
  toMarket(st, card.id);
  assert.equal(E.quote(st, 0, card.id).net.anil, 1);
});

test('el pago manual permite guardar luces usando Chispas, pero no pagar de más', () => {
  const st = started();
  st.players[0].team = [];
  const card = find((c) => c.stage === 1 && c.cost.coral === 1 && c.cost.anil === 2, 'coste');
  toMarket(st, card.id);
  give(st, 0, { ...card.cost, chispa: 1 });
  const ok = E.apply(st, 0, { type: 'capture', card: card.id, pay: { ...card.cost, anil: 1 } });
  assert.deepEqual(ok.players[0].tokens, T({ anil: 1 }));
  throws(() => E.apply(st, 0, { type: 'capture', card: card.id, pay: { anil: 0 } }), /No te llegan/);
  throws(() => E.apply(st, 0, { type: 'capture', card: card.id, pay: { ...card.cost, coral: 2 } }), /no válido/);
  throws(() => E.apply(st, 0, { type: 'capture', card: card.id, pay: { coral: -1 } }), /no válido/);
});

test('evolucionar es gratis y sustituye a la fase anterior', () => {
  let st = started();
  st.players[0].team = ['zorrilu'];
  toMarket(st, 'zorrumbre');
  throws(() => E.apply(st, 1, { type: 'evolve', card: 'zorrumbre', from: 'zorrilu' }), /turno/);
  throws(() => E.apply(st, 0, { type: 'evolve', card: 'zorrumbre', from: 'gatrigo' }), /fase anterior/);
  st = E.apply(st, 0, { type: 'evolve', card: 'zorrumbre', from: 'zorrilu' });
  assert.deepEqual(st.players[0].team, ['zorrumbre']);
  assert.equal(E.score(st.players[0]), CARDS.zorrumbre.points);
});

test('las dos crías de -1 saltan a fase III y ganan 6 puntos', () => {
  const minus = Object.values(CARDS).filter((c) => c.points === -1);
  assert.equal(minus.length, 2);
  for (const low of minus) {
    const st = started();
    st.players[0].team = [low.id];
    const high = CARDS[low.to[0]];
    assert.equal(high.stage, 3);
    toMarket(st, high.id);
    const r = E.apply(st, 0, { type: 'evolve', card: high.id, from: low.id });
    assert.equal(E.score(r.players[0]) - E.score(st.players[0]), 6);
  }
});

test('el límite de 10 fichas obliga a devolver el exceso', () => {
  let st = started(4);
  st.players[0].team = [];
  give(st, 0, { ambar: 3, coral: 3, musgo: 3 });
  st = E.apply(st, 0, { type: 'take', colors: ['anil', 'malva', 'ambar'] });
  assert.deepEqual(st.pending, [{ k: 'discard', n: 2 }]);
  assert.equal(st.turn, 0);
  throws(() => E.apply(st, 0, { type: 'discard', tokens: { coral: 1 } }), /exactamente 2/);
  st = E.apply(st, 0, { type: 'discard', tokens: { coral: 2 } });
  assert.equal(E.tokenCount(st.players[0]), 10);
  assert.equal(st.turn, 1);
});

test('la campana renueva la fila de mentores; reservar a ciegas no', () => {
  const st = started();
  nextIs(st, 0, true);
  const row = [...st.mentorRow];
  const top = st.mentorDeck.at(-1);
  let after = E.apply(st, 0, { type: 'reserve', card: st.market[0][0] });
  assert.deepEqual(after.mentorRow, [...row.slice(1), top]);
  after = E.apply(st, 0, { type: 'reserve', level: 0 });
  assert.deepEqual(after.mentorRow, row);
  nextIs(st, 0, false);
  after = E.apply(st, 0, { type: 'reserve', card: st.market[0][0] });
  assert.deepEqual(after.mentorRow, row);
});

test('visita de ancestro: automática si es una, a elegir si son varias, y solo una por turno', () => {
  const st = started();
  const by = (color, n) => Object.values(CARDS).filter((c) => c.color === color && c.stage === 1).slice(0, n).map((c) => c.id);
  st.players[0].team = [...by('anil', 3), ...by('ambar', 4), ...by('malva', 3)];
  st.ancestors = ['cuarzon', 'piedramadre'];
  let one = E.apply(st, 0, { type: 'take', colors: ['ambar', 'coral', 'musgo'] });
  assert.deepEqual(one.players[0].visits, ['cuarzon']);
  st.ancestors = ['cuarzon', 'tronadora'];
  one = E.apply(st, 0, { type: 'take', colors: ['ambar', 'coral', 'musgo'] });
  assert.equal(one.pending[0].k, 'visit');
  one = E.apply(one, 0, { type: 'visit', ancestor: 'tronadora' });
  assert.deepEqual(one.players[0].visits, ['tronadora']);
  assert.deepEqual(one.ancestors, ['cuarzon']);
  assert.equal(one.turn, 1);
});

test('fichar comprueba requisitos, da 1 luz y repone la fila', () => {
  const st = started();
  st.players[0].team = ['pinzuelo', 'gatrigo'];
  st.mentorRow = ['nerea', 'casilda', 'lia', 'hugo', 'elias'];
  st.mentorDeck = ['noa', 'bruno'];
  throws(() => E.apply(st, 0, { type: 'hire', mentor: 'nerea' }), /requisitos/);
  st.players[0].team = ['pinzuelo', 'gatrigo', 'zorrilu'];
  let r = E.apply(st, 0, { type: 'hire', mentor: 'nerea' });
  assert.deepEqual(r.mentorRow, ['casilda', 'lia', 'hugo', 'elias', 'bruno']);
  assert.equal(r.pending[0].k, 'lights');
  r = E.apply(r, 0, { type: 'lights', colors: ['malva'] });
  assert.equal(r.players[0].tokens.malva, 1);
  assert.equal(r.turn, 1);
});

test('los ancestros aportan linaje para fichar pero no bonos ni recuento final', () => {
  const st = started();
  st.players[0].team = ['gatrigo', 'zorrilu', 'cabrizo'];
  st.players[0].visits = ['marejona'];
  assert.ok(E.canHire(st, 0, 'nerea'));
  assert.equal(E.lineageCounts(st.players[0]).oleaje, undefined);
  // como el ejemplo del reglamento: 1 criatura Eco y un ancestro Eco permiten fichar a Hugo, pero solo puntúa la criatura
  const eco = find((c) => c.stage === 1 && c.lineages.includes('eco'), 'eco');
  st.players[0].team = [eco.id]; st.players[0].visits = ['campanaria'];
  assert.ok(E.canHire(st, 0, 'hugo'));
  assert.equal(E.mentorPoints({ ...st.players[0], mentor: 'hugo' }), 1);
});

test('los campeones se fichan por requisitos o por criatura afín', () => {
  const st = started();
  st.players[0].team = ['medusola'];
  assert.ok(E.canHire(st, 0, 'leandro'));
  assert.ok(!E.canHire(st, 0, 'ines'));
  st.players[0].team = ['medusomnia'];
  assert.ok(!E.canHire(st, 0, 'leandro'), 'otra fase no sustituye a la especie');
  const teamOf = (l, n) => { const first = find((c) => c.stage === 1 && c.lineages[0] === l, l); const out = [first]; for (const c of Object.values(CARDS)) if (out.length < n && c.stage === 1 && !out.some((o) => o.color === c.color || o.lineages.some((x) => c.lineages.includes(x)))) out.push(c); return out.map((c) => c.id); };
  st.players[0].team = teamOf('brasa', 4);
  assert.ok(E.canHire(st, 0, 'leandro'));
  st.players[0].team = teamOf('brasa', 3);
  assert.ok(!E.canHire(st, 0, 'leandro'));
});

test('despedir a Jacinta obliga a volver a 10 fichas antes de actuar', () => {
  let st = started(4);
  st.players[0].mentor = 'jacinta';
  give(st, 0, { ambar: 4, coral: 4, musgo: 4 });
  st = E.apply(st, 0, { type: 'dismiss' });
  assert.deepEqual(st.pending, [{ k: 'discard', n: 2 }]);
  st = E.apply(st, 0, { type: 'discard', tokens: { ambar: 2 } });
  assert.equal(st.turn, 0);
  st = E.apply(st, 0, { type: 'reserve', level: 0 });
  assert.equal(st.pending[0].k, 'discard');
});

test('sustituir a Jacinta vuelve a 10 fichas antes de tomar la luz del fichaje', () => {
  let st = started(4);
  st.players[0].mentor = 'jacinta';
  st.players[0].team = ['pinzuelo', 'gatrigo', 'zorrilu'];
  st.mentorRow = ['nerea', 'casilda', 'lia', 'hugo', 'elias'];
  st.mentorDeck = [];
  give(st, 0, { ambar: 5, coral: 5, musgo: 3 });
  st = E.apply(st, 0, { type: 'hire', mentor: 'nerea' });
  assert.deepEqual(st.pending.map((x) => [x.k, x.n]), [['discard', 3], ['lights', 1]]);
  st = E.apply(st, 0, { type: 'discard', tokens: { ambar: 3 } });
  st = E.apply(st, 0, { type: 'lights', colors: ['malva'] });
  assert.deepEqual(st.pending, [{ k: 'discard', n: 1 }]);
  assert.equal(E.apply(st, 0, { type: 'discard', tokens: { coral: 1 } }).turn, 1);
});

test('efectos de cada mentor', async (t) => {
  const base = (mentor, team = [], n = 4) => {
    const st = started(n);
    st.players[0].mentor = mentor;
    st.players[0].team = team;
    st.mentorDeck = [];
    st.mentorRow = Object.keys(MENTORS).filter((m) => m !== mentor).slice(0, 5);
    return st;
  };
  const take3 = { type: 'take', colors: ['anil', 'coral', 'musgo'] };
  // Luces que ahorra el mentor en esa carta, con la mano vacía.
  const saves = (st, card) => {
    const p = st.players[0]; const m = p.mentor;
    give(st, 0, {});
    p.mentor = null; const before = E.quote(st, 0, card.id).pay.chispa;
    p.mentor = m;
    return before - E.quote(st, 0, card.id).pay.chispa;
  };
  const show = (st, card) => { toMarket(st, card.id); return card; };
  const keep = (st, card) => { toMarket(st, card.id); st.market[card.stage - 1][0] = null; st.players[0].reserves = [{ card: card.id }]; return card; };
  const buy = (st, card) => { give(st, 0, {}); show(st, card); give(st, 0, E.quote(st, 0, card.id).net); return E.apply(st, 0, { type: 'capture', card: card.id }); };
  const s = (stage, fn, what) => find((c) => c.stage === stage && fn(c), what);

  await t.test('Hugo: 2 luces por cada Eco, también al evolucionar', () => {
    const eco = s(1, (c) => c.lineages.includes('eco'), 'eco');
    assert.deepEqual(buy(base('hugo'), eco).pending, [{ k: 'lights', n: 2 }]);
    assert.equal(buy(base('hugo'), s(1, (c) => !c.lineages.includes('eco'), 'no eco')).turn, 1);
    const evo = find((c) => c.from && c.lineages.includes('eco'), 'evolución eco');
    const st = base('hugo', [evo.from]); show(st, evo);
    assert.equal(E.apply(st, 0, { type: 'evolve', card: evo.id, from: evo.from }).pending[0].n, 2);
  });
  await t.test('Vera: fase III 1 menos, sin 2 iguales', () => {
    const st = base('vera');
    assert.equal(saves(st, show(st, CARDS.zorralba)), 1);
    assert.equal(saves(st, show(st, CARDS.zorrumbre)), 0);
    throws(() => E.apply(st, 0, { type: 'take', colors: ['anil', 'anil'] }), /Vera/);
  });
  await t.test('Nerea: 2 iguales con 3 en banca y hasta 2 de un segundo color', () => {
    let st = base('nerea', [], 2);
    give(st, 1, { anil: 1 });
    st = E.apply(st, 0, { type: 'take', colors: ['anil', 'anil'] });
    assert.deepEqual(st.pending, [{ k: 'lights', n: 2, same: true, upTo: true, exclude: 'anil' }]);
    throws(() => E.apply(st, 0, { type: 'lights', colors: ['coral', 'musgo'] }), /mismo color/);
    throws(() => E.apply(st, 0, { type: 'lights', colors: ['anil', 'anil'] }), /No quedan/);
    assert.equal(E.tokenCount(E.apply(st, 0, { type: 'lights', colors: ['coral', 'coral'] }).players[0]), 4);
    assert.equal(E.tokenCount(E.apply(st, 0, { type: 'lights', colors: ['coral'] }).players[0]), 3);
    assert.equal(E.apply(st, 0, { type: 'lights', colors: [] }).turn, 1, '«hasta 2» permite no tomar');
  });
  await t.test('Román: 2 distintas si te quedas con 1 luz o menos', () => {
    const card = CARDS.zorrilu;
    assert.deepEqual(buy(base('roman'), card).pending, [{ k: 'lights', n: 2, distinct: true, upTo: true }]);
    const st = base('roman'); show(st, card); give(st, 0, { ...card.cost, malva: 2 });
    assert.equal(E.apply(st, 0, { type: 'capture', card: card.id }).turn, 1);
    give(st, 0, { ...card.cost, chispa: 3 });
    assert.equal(E.apply(st, 0, { type: 'capture', card: card.id }).pending[0].k, 'lights', 'las Chispas no son luces');
  });
  await t.test('Ada: reserva de 4 o más puntos, 2 menos con criatura afín', () => {
    let st = base('ada');
    assert.equal(saves(st, show(st, CARDS.zorralba)), 0);
    assert.equal(saves(st, keep(st, CARDS.zorralba)), 1);
    st.players[0].team = ['medusola'];
    assert.equal(saves(st, CARDS.zorralba), 2);
    st = base('ada');
    assert.equal(saves(st, keep(st, CARDS.zorrumbre)), 0);
  });
  await t.test('Selma: 2 puntos exactos, 1 menos; sin fase III', () => {
    const st = base('selma');
    assert.equal(saves(st, show(st, s(2, (c) => c.points === 2, '2 pts'))), 1);
    assert.equal(saves(st, show(st, s(2, (c) => c.points === 3, '3 pts'))), 0);
    show(st, CARDS.zorralba); st.players[0].team = ['zorrumbre'];
    throws(() => E.apply(st, 0, { type: 'capture', card: 'zorralba' }), /Selma/);
    throws(() => E.apply(st, 0, { type: 'evolve', card: 'zorralba', from: 'zorrumbre' }), /Selma/);
  });
  await t.test('Noa: gratis si queda 1 luz, o 2 si es Hueso; sin Chispas', () => {
    const cheap = s(1, (c) => c.points === -1 && !c.lineages.includes('hueso'), 'coste 1');
    let st = base('noa'); show(st, cheap); give(st, 0, {});
    assert.deepEqual(E.apply(st, 0, { type: 'capture', card: cheap.id }).players[0].team, [cheap.id]);
    const bone = s(1, (c) => c.lineages.includes('hueso') && total(c.cost) >= 3, 'hueso');
    const left = (card, n) => { // bonos justos para que queden n luces por pagar
      let owe = total(card.cost); const team = [];
      for (const c of COLORS) for (let i = 0; i < (card.cost[c] || 0) && owe > n; i++) { team.push(Object.values(CARDS).filter((x) => x.color === c && x.id !== card.id && !team.includes(x.id))[0].id); owe--; }
      return team;
    };
    st = base('noa', left(bone, 2)); show(st, bone); give(st, 0, {});
    assert.ok(E.quote(st, 0, bone.id).affordable);
    const other = s(1, (c) => !c.lineages.includes('hueso') && total(c.cost) >= 3, 'no hueso');
    st = base('noa', left(other, 2)); show(st, other); give(st, 0, { chispa: 5 });
    throws(() => E.apply(st, 0, { type: 'capture', card: other.id }), /Noa/);
  });
  await t.test('Telmo: 2 por Espora, 1 si coincide el color; no se suman', () => {
    const spore = s(1, (c) => c.lineages.includes('espora'), 'espora');
    assert.equal(buy(base('telmo'), spore).pending[0].n, 2);
    const same = s(1, (c) => !c.lineages.includes('espora') && c.color === spore.color, 'mismo color');
    assert.deepEqual(buy(base('telmo', [spore.id]), same).pending, [{ k: 'lights', n: 1 }]);
    const diff = s(1, (c) => !c.lineages.includes('espora') && c.color !== spore.color, 'otro color');
    assert.equal(buy(base('telmo', [spore.id]), diff).turn, 1);
  });
  await t.test('Olmo: fase II con bono de su color; sin Pluma', () => {
    const card = s(2, (c) => !c.lineages.includes('pluma') && !c.cost[c.color], 'fase II');
    const st = base('olmo');
    assert.equal(saves(st, show(st, card)), 0);
    st.players[0].team = [s(1, (c) => c.color === card.color, 'bono').id];
    assert.equal(saves(st, card), 1);
    const bird = show(st, s(1, (c) => c.lineages.includes('pluma'), 'pluma')); give(st, 0, exact(bird));
    throws(() => E.apply(st, 0, { type: 'capture', card: bird.id }), /Olmo/);
  });
  await t.test('Iria: 2 distintas al reservar, con tope de 1', () => {
    let st = E.apply(base('iria'), 0, { type: 'reserve', level: 0 });
    assert.deepEqual(st.pending, [{ k: 'lights', n: 2, distinct: true, upTo: true }]);
    throws(() => E.apply(st, 0, { type: 'lights', colors: ['anil', 'anil'] }), /distintos/);
    st = E.apply(st, 0, { type: 'lights', colors: ['anil', 'coral'] }); st.turn = 0;
    throws(() => E.apply(st, 0, { type: 'reserve', level: 0 }), /1 reserva/);
  });
  await t.test('Elías: 1 luz al reservar y cada Chispa paga 2 iguales', () => {
    const st = base('elias');
    assert.deepEqual(E.apply(st, 0, { type: 'reserve', level: 0 }).pending, [{ k: 'lights', n: 1 }]);
    const card = s(1, (c) => Object.values(c.cost).includes(2) && total(c.cost) >= 3, 'par');
    const pair = COLORS.find((c) => card.cost[c] === 2);
    show(st, card); give(st, 0, { ...card.cost, [pair]: 0, chispa: 1 });
    assert.deepEqual(E.apply(st, 0, { type: 'capture', card: card.id }).players[0].tokens, T());
  });
  await t.test('Bruno: 1 menos con 2 bonos del color, 2 con criatura afín', () => {
    const card = s(3, (c) => !c.cost[c.color], 'fase III');
    const two = Object.values(CARDS).filter((c) => c.stage === 1 && c.color === card.color && !MENTORS.bruno.kin.includes(c.id)).slice(0, 2).map((c) => c.id);
    const st = base('bruno', two.slice(0, 1));
    assert.equal(saves(st, show(st, card)), 0);
    st.players[0].team = two; assert.equal(saves(st, card), 1);
    st.players[0].team = [...two, MENTORS.bruno.kin[0]]; assert.equal(saves(st, card), 2);
  });
  await t.test('Casilda: 1 Chispa tras capturar de la reserva', () => {
    const st = base('casilda'); const card = keep(st, CARDS.zorrilu); give(st, 0, exact(card));
    assert.equal(E.apply(st, 0, { type: 'capture', card: card.id }).players[0].tokens.chispa, 1);
    assert.equal(buy(base('casilda'), card).players[0].tokens.chispa, 0);
  });
  await t.test('Gaspar: 1 luz extra en cada toma', () => {
    assert.deepEqual(E.apply(base('gaspar'), 0, take3).pending, [{ k: 'lights', n: 1 }]);
    assert.deepEqual(E.apply(base('gaspar'), 0, { type: 'take', colors: ['anil', 'anil'] }).pending, [{ k: 'lights', n: 1 }]);
  });
  await t.test('Jacinta: 13 fichas y 1 extra si acabas con 6', () => {
    const st = base('jacinta');
    assert.equal(E.apply(st, 0, take3).turn, 1);
    give(st, 0, { ambar: 3 }); assert.deepEqual(E.apply(st, 0, take3).pending, [{ k: 'lights', n: 1 }]);
    give(st, 0, { ambar: 4, malva: 5 });
    assert.equal(E.apply(E.apply(st, 0, take3), 0, { type: 'lights', colors: ['ambar'] }).turn, 1);
  });
  await t.test('Lía: cambia 1 de las 3 por una Chispa', () => {
    const st = base('lia');
    assert.deepEqual(E.apply(st, 0, { ...take3, swap: 'coral' }).players[0].tokens, T({ anil: 1, musgo: 1, chispa: 1 }));
    throws(() => E.apply(st, 0, { ...take3, swap: 'ambar' }), /cambiar/);
    throws(() => E.apply(st, 0, { type: 'take', colors: ['anil', 'anil'], swap: 'anil' }), /cambiar/);
    st.bank.chispa = 0; throws(() => E.apply(st, 0, { ...take3, swap: 'coral' }), /No quedan/);
    throws(() => E.apply(base('gaspar'), 0, { ...take3, swap: 'coral' }), /cambiar/);
  });
  await t.test('Inés y Leandro: descuentos', () => {
    let st = base('ines');
    assert.equal(saves(st, show(st, CARDS.zorralba)), 1);
    assert.equal(saves(st, show(st, s(3, (c) => c.lineages.length === 1, 'un linaje'))), 0);
    st = base('leandro');
    assert.equal(saves(st, show(st, CARDS.zorralba)), 1);
    assert.equal(saves(st, show(st, s(3, (c) => c.points === 4, '4 pts'))), 0);
  });
  await t.test('Darío: prohíbe reservar', () => {
    throws(() => E.apply(base('dario'), 0, { type: 'reserve', level: 0 }), /Darío/);
  });
  await t.test('puntos finales', () => {
    const pts = (mentor, team, extra = {}) => E.mentorPoints({ team, visits: [], reserves: [], tokens: T(), mentor, ...extra });
    const crias = Object.values(CARDS).filter((c) => c.stage === 1).map((c) => c.id);
    const res = (n) => ({ reserves: Array(n).fill({ card: 'zorrilu' }) });
    assert.equal(pts('marta', crias.slice(0, 5)), 2);
    assert.equal(pts('marta', crias.slice(0, 12)), 4);
    assert.equal(pts('marta', [...crias.slice(0, 10), MENTORS.marta.kin[0]]), 5);
    assert.deepEqual([0, 1].map((n) => pts('casilda', [], res(n))), [2, 0]);
    assert.deepEqual([pts('aldara', []), pts('aldara', ['zorralba']), pts('aldara', ['zorralba', 'cetaurea', 'vesperal']), pts('aldara', MENTORS.aldara.kin)], [0, 2, 3, 3]);
    assert.deepEqual([1, 5, 13].map((n) => pts('jacinta', [], { tokens: T({ ambar: n }) })), [0, 2, 3]);
    assert.deepEqual([0, 1, 2, 3].map((n) => pts('dario', [], res(n))), [4, 2, 1, 0]);
    assert.deepEqual([pts('leandro', []), pts('leandro', MENTORS.leandro.kin.slice(0, 1)), pts('leandro', MENTORS.leandro.kin)], [0, 1, 2]);
    assert.equal(pts('ines', MENTORS.ines.kin), 1);
    assert.equal(pts('selma', MENTORS.selma.kin), 1);
    assert.equal(pts('elias', MENTORS.elias.kin.slice(0, 1)), 1);
    assert.equal(pts('vera', ['zorralba']), 0);
    assert.equal(pts(null, []), 0);
  });
});

test('variante opcional: las dos criaturas en la mesa y los campeones en los puestos 11 y 12', () => {
  for (let seed = 1; seed < 20; seed++) {
    const st = E.newGame({ players: [{ name: 'a' }, { name: 'b' }], seed, variant: true });
    assert.ok(D.VARIANT.cards.every((id) => st.market[2].includes(id)));
    const order = [...st.mentorRow, ...[...st.mentorDeck].reverse()];
    assert.equal(order.length, 18);
    assert.deepEqual(order.slice(10, 12).sort(), [...D.VARIANT.mentors].sort());
  }
});

test('al llegar a 15 se termina la ronda y se aplican los desempates', () => {
  let st = started(2);
  st.players[0].team = Object.values(CARDS).filter((c) => c.points === 5).slice(0, 3).map((c) => c.id);
  st.ancestors = [];
  assert.equal(E.score(st.players[0]), 15);
  st = E.apply(st, 0, { type: 'take', colors: ['ambar', 'coral', 'musgo'] });
  assert.equal(st.phase, 'turn');
  assert.equal(st.lastRound, true);
  st.players[1].team = [...st.players[0].team];
  const tie = E.apply(st, 1, { type: 'take', colors: ['ambar', 'coral', 'musgo'] });
  assert.equal(tie.phase, 'end');
  assert.deepEqual(tie.result.winners.sort(), [0, 1]);
  throws(() => E.apply(tie, 0, { type: 'take', colors: ['ambar', 'coral', 'musgo'] }), /terminado/);
  st.players[1].team.push(find((c) => c.stage === 1 && c.points === 0, 'cero').id);
  assert.deepEqual(E.apply(st, 1, { type: 'take', colors: ['ambar', 'coral', 'musgo'] }).result.winners, [0], 'menos criaturas gana');
});

test('las acciones malformadas se rechazan sin romper nada', () => {
  const st = started();
  const junk = [null, 5, 'x', {}, { type: 5 }, { type: '__proto__' }, { type: 'toString' }, { type: 'take' }, { type: 'take', colors: 'abc' },
    { type: 'take', colors: [null, {}, 1] }, { type: 'take', colors: ['ambar', 'coral', 'musgo'], swap: {} }, { type: 'reserve', card: null }, { type: 'reserve', level: '0' }, { type: 'capture' },
    { type: 'capture', card: null }, { type: 'evolve', card: st.market[1][0] }, { type: 'hire' }, { type: 'pass' }, { type: 'lights', colors: [] }];
  const before = JSON.stringify(st);
  for (const a of junk) assert.throws(() => E.apply(st, 0, a), E.RuleError, JSON.stringify(a));
  assert.equal(JSON.stringify(st), before);
});

test('un diseño ajeno no puede colar código ni romper valores', () => {
  const Tema = require('../js/tema.js');
  const bad = Tema.clean({ titulo: '<img src=x onerror=alert(1)>', colores: { fondo: 'red;}body{' }, letra: 'zzz', esquinas: 'x', luces: { ambar: { nombre: '"><b>', color: 5 } }, linajes: { brasa: '<i>Fuego</i>', '__proto__': 'x' }, mentores: 7 }, Tema.base);
  assert.ok(!/[<>"]/.test(bad.titulo + bad.luces.ambar.nombre + bad.linajes.brasa));
  assert.equal(bad.colores.fondo, Tema.base.colores.fondo);
  assert.equal(bad.luces.ambar.color, Tema.base.luces.ambar.color);
  assert.equal(bad.letra, Tema.base.letra);
  assert.deepEqual(Tema.clean(null, Tema.base), Tema.base);
});

test('todos los mentores tienen efecto, prohibición o puntos', () => {
  for (const m of Object.values(MENTORS)) assert.ok(m.text || m.final || m.ban, m.id);
});
