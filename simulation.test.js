// Partidas completas entre bots, comprobando que nunca se pierden fichas ni cartas.
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const E = require('../js/engine.js');
const B = require('../js/bots.js');

function check(st, n) {
  const setup = D.SETUP[n];
  for (const c of E.TOKENS) {
    const total = st.bank[c] + st.players.reduce((a, p) => a + p.tokens[c], 0);
    assert.equal(total, c === 'chispa' ? setup.wilds : setup.lights);
    assert.ok(st.bank[c] >= 0 && st.players.every((p) => p.tokens[c] >= 0));
  }
  const cards = [...st.decks.flat(), ...st.market.flat().filter(Boolean),
    ...st.players.flatMap((p) => [...p.team, ...p.reserves.map((r) => r.card)])];
  assert.equal(new Set(cards).size, cards.length, 'carta duplicada');
  assert.ok(st.players.every((p) => p.reserves.length <= 3));
}

function play(n, seed) {
  let st = E.newGame({ players: Array.from({ length: n }, (_, i) => ({ name: `B${i}`, bot: true })), seed, variant: seed % 2 === 1 });
  const stats = { evolve: 0, hire: 0, visit: 0, cycle: 0 };
  let steps = 0;
  let seen = 0;
  while (st.phase !== 'end') {
    assert.ok(++steps < 3000, `partida ${seed} no termina`);
    const seat = E.actors(st)[0];
    st = E.apply(st, seat, B.choose(E.view(st, seat), seat));
    check(st, n);
    for (const e of st.log) if (e.n > seen && e.k in stats) stats[e.k]++;
    seen = st.logCount;
  }
  return { rounds: st.round, stats, win: Math.max(...st.result.rows.map((r) => r.total)), first: st.result.winners.includes(st.first) };
}

for (const n of [2, 3, 4]) {
  test(`60 partidas de ${n} bots terminan y conservan fichas y cartas`, () => {
    const all = Array.from({ length: 60 }, (_, s) => play(n, s * 7919 + n));
    const avg = (f) => (all.reduce((a, g) => a + f(g), 0) / all.length).toFixed(1);
    console.log(`${n} jugadores: ${avg((g) => g.rounds)} rondas, ganador ${avg((g) => g.win)} pts, `
      + `evoluciones ${avg((g) => g.stats.evolve)}, fichajes ${avg((g) => g.stats.hire)}, visitas ${avg((g) => g.stats.visit)}, `
      + `ciclos ${avg((g) => g.stats.cycle)}, gana quien empieza ${avg((g) => (g.first ? 100 : 0))}%`);
  });
}
