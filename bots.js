// Jugador automático. Solo usa la vista de su asiento, así que no ve cartas ocultas.
const LumbralBots = ((D, E) => {
  const { COLORS, WILD, CARDS, MENTORS } = D;
  const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);

  // Colores que más faltan para las cartas que interesan.
  function wants(v, seat) {
    const p = v.players[seat];
    const need = Object.fromEntries(COLORS.map((c) => [c, 0]));
    const open = [...v.market.flat().filter(Boolean), ...p.reserves.map((r) => r.card)];
    const goals = open.filter((id) => !E.captureBan(p, CARDS[id])).map((id) => {
      const q = E.quote(v, seat, id);
      const gap = Object.fromEntries(COLORS.map((c) => [c, Math.max(0, q.net[c] - p.tokens[c])]));
      const missing = Math.max(0, total(gap) - q.discount - p.tokens[WILD]);
      const mine = p.reserves.some((r) => r.card === id);
      return { id, gap, missing, worth: (cardValue(v, seat, id) + (mine ? 1.5 : 0)) / (missing + 2) };
    }).sort((a, b) => b.worth - a.worth).slice(0, 3);
    goals.forEach((g, i) => COLORS.forEach((c) => { need[c] += Math.min(3, g.gap[c]) * (3 - i); }));
    return { need, best: goals[0] };
  }

  function cardValue(v, seat, id) {
    const p = v.players[seat];
    const card = CARDS[id];
    const have = E.bonuses(p);
    let val = card.points * 2.2 + Math.max(0.4, 2.2 - 0.35 * p.team.length);
    // Acerca a la visita de un ancestro.
    for (const a of v.ancestors) {
      if (D.ANCESTORS[a].need[card.color] > have[card.color]) val += 0.7;
    }
    if (E.score(p) + card.points >= v.target) val += 20;
    return val;
  }

  function pickLights(v, seat, ask) {
    const { need } = wants(v, seat);
    const bank = { ...v.bank };
    const out = [];
    if (ask.same) {
      const c = E.lightOptions(v, ask).filter((x) => bank[x] >= ask.n).sort((a, b) => need[b] - need[a])[0];
      return { type: 'lights', colors: Array(ask.n).fill(c) };
    }
    while (out.length < ask.n) {
      const c = E.lightOptions(v, ask).filter((x) => bank[x] > 0 && !(ask.distinct && out.includes(x)))
        .sort((a, b) => need[b] - need[a] || bank[b] - bank[a])[0];
      out.push(c); bank[c]--; need[c] = Math.max(0, need[c] - 3);
    }
    return { type: 'lights', colors: out };
  }

  function answer(v, seat, ask) {
    if (ask.k === 'lights') return pickLights(v, seat, ask);
    if (ask.k === 'visit') {
      return { type: 'visit', ancestor: [...ask.options].sort((a, b) => D.ANCESTORS[b].points - D.ANCESTORS[a].points)[0] };
    }
    const { need } = wants(v, seat);
    const left = { ...v.players[seat].tokens };
    const back = {};
    for (let i = 0; i < ask.n; i++) {
      const c = COLORS.filter((x) => left[x] > 0).sort((a, b) => need[a] - need[b] || left[b] - left[a])[0] || WILD;
      left[c]--; back[c] = (back[c] || 0) + 1;
    }
    return { type: 'discard', tokens: back };
  }

  function choose(v, seat) {
    const p = v.players[seat];
    if (v.phase === 'starter') {
      const hand = v.starters[seat];
      return { type: 'starter', card: hand[Math.floor(Math.random() * hand.length)] };
    }
    if (v.pending.length) return answer(v, seat, v.pending[0]);

    const options = [];
    const add = (action, value) => options.push({ action, value: value + Math.random() * 0.3 });
    const open = [...v.market.flat().filter(Boolean), ...p.reserves.map((r) => r.card)];
    for (const id of open) {
      const card = CARDS[id];
      if (E.captureBan(p, card)) continue;
      const q = E.quote(v, seat, id);
      if (q.affordable) add({ type: 'capture', card: id }, cardValue(v, seat, id) + 1 - total(q.pay) * 0.25 - q.pay[WILD] * 0.2);
      for (const from of E.evolveSources(p, card)) {
        const gain = card.points - CARDS[from].points;
        add({ type: 'evolve', card: id, from }, gain * 2.2 + 1 + (E.score(p) + gain >= v.target ? 20 : 0));
      }
    }
    for (const id of v.mentorRow) {
      if (!E.canHire(v, seat, id)) continue;
      const later = MENTORS[id].final ? 1.5 : 2.2;
      if (!p.mentor && p.team.length >= 2) add({ type: 'hire', mentor: id }, later + p.team.length * 0.15);
      else if (p.mentor && v.lastRound) {
        const alt = E.finalScore({ ...p, mentor: id }) - E.finalScore(p);
        if (alt > 0) add({ type: 'hire', mentor: id }, alt * 2);
      }
    }
    const { need, best } = wants(v, seat);
    const room = E.tokenLimit(p) - E.tokenCount(p);
    const avail = COLORS.filter((c) => v.bank[c] > 0).sort((a, b) => need[b] - need[a] || v.bank[b] - v.bank[a]);
    const useful = (cs) => cs.reduce((a, c) => a + Math.min(1, need[c] / 4), 0);
    if (avail.length) {
      const three = avail.slice(0, 3);
      add({ type: 'take', colors: three }, 0.6 + useful(three) * 0.7 - Math.max(0, 3 - room) * 0.7);
      const c = avail[0];
      if (p.mentor === 'lia' && three.length === 3 && v.bank[WILD]) add({ type: 'take', colors: three, swap: three[2] }, 0.95 + useful(three) * 0.7 - Math.max(0, 3 - room) * 0.7);
      if (!E.takeProblem(v, seat, [c, c])) add({ type: 'take', colors: [c, c] }, 0.4 + (need[c] >= 6 ? 1.6 : 0.4) - Math.max(0, 2 - room) * 0.7);
    }
    if (!E.reserveBan(p)) {
      if (best && v.market.flat().includes(best.id) && CARDS[best.id].points >= 2) {
        add({ type: 'reserve', card: best.id }, 0.9 + (v.bank[WILD] ? 0.6 : 0) - p.reserves.length * 0.5 + (best.missing <= 1 ? 0.5 : 0));
      }
      // Último recurso cuando la banca está vacía.
      const level = v.decks.findIndex((n) => n > 0);
      if (level >= 0) add({ type: 'reserve', level }, 0.1);
      const any = v.market.flat().find(Boolean);
      if (any) add({ type: 'reserve', card: any }, 0);
    }
    options.sort((a, b) => b.value - a.value);
    return options.length ? options[0].action : { type: 'pass' };
  }

  return { choose };
})(
  typeof LumbralData !== 'undefined' ? LumbralData : require('./data.js'),
  typeof LumbralEngine !== 'undefined' ? LumbralEngine : require('./engine.js'),
);
if (typeof module !== 'undefined') module.exports = LumbralBots;
