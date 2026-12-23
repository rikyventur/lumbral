// Reglas del juego. No toca la pantalla ni la red: recibe un estado y una acción,
// y devuelve el estado nuevo. Lanza RuleError si la acción no es válida.
const LumbralEngine = ((D) => {
  const { COLORS, WILD, CARDS, ANCESTORS, MENTORS, SETUP, LINEAGES, VARIANT, COLOR_NAMES } = D;
  const TOKENS = [...COLORS, WILD];
  const MAX_RESERVES = 3;
  const LOG_SIZE = 60;

  class RuleError extends Error {}
  const fail = (msg) => { throw new RuleError(msg); };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ---------- Azar reproducible ----------
  function rand(st) {
    st.rng = (st.rng + 0x6d2b79f5) | 0;
    let t = st.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(st, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand(st) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ---------- Consultas ----------
  const team = (p) => p.team.map((id) => CARDS[id]);
  const tokenCount = (p) => sum(p.tokens);
  const lightCount = (p) => tokenCount(p) - p.tokens[WILD];
  function bonuses(p) {
    const b = Object.fromEntries(COLORS.map((c) => [c, 0]));
    for (const c of team(p)) b[c.color]++;
    return b;
  }
  // Cuántas criaturas del equipo tienen cada linaje. Los ancestros solo cuentan para fichar.
  function lineageCounts(p, withVisits) {
    const n = {};
    const add = (l) => { n[l] = (n[l] || 0) + 1; };
    team(p).forEach((c) => c.lineages.forEach(add));
    if (withVisits) p.visits.forEach((id) => ANCESTORS[id].lineages.forEach(add));
    return n;
  }
  const score = (p) => team(p).reduce((a, c) => a + c.points, 0)
    + p.visits.reduce((a, id) => a + ANCESTORS[id].points, 0);

  const inTeam = (p, id) => p.team.includes(id);
  const hasKin = (p, mentor) => MENTORS[mentor].kin.some((id) => inTeam(p, id));
  const stageCount = (p, s) => team(p).filter((c) => c.stage === s).length;
  const freeSlots = (p) => MAX_RESERVES - p.reserves.length;

  // Puntos que da cada mentor al terminar.
  const FINALS = {
    hugo: (p) => lineageCounts(p).eco || 0,
    selma: (p) => (hasKin(p, 'selma') ? 1 : 0),
    elias: (p) => (hasKin(p, 'elias') ? 1 : 0),
    marta: (p) => Math.min(4, Math.floor(stageCount(p, 1) / 2)) + (hasKin(p, 'marta') ? 1 : 0),
    casilda: (p) => (p.reserves.length === 0 ? 2 : 0),
    aldara: (p) => [0, 2, 3][Math.min(2, stageCount(p, 3))] + (hasKin(p, 'aldara') ? 1 : 0),
    jacinta: (p) => Math.min(3, Math.floor(tokenCount(p) / 2)),
    ines: (p) => (hasKin(p, 'ines') ? 1 : 0),
    leandro: (p) => MENTORS.leandro.kin.filter((id) => inTeam(p, id)).length,
    dario: (p) => (freeSlots(p) === MAX_RESERVES ? 4 : freeSlots(p)),
  };
  const mentorPoints = (p) => (p.mentor && FINALS[p.mentor] ? FINALS[p.mentor](p) : 0);
  const finalScore = (p) => score(p) + mentorPoints(p);
  const tokenLimit = (p) => (p.mentor === 'jacinta' ? 13 : 10);
  const wildValue = (p) => (p.mentor === 'elias' ? 2 : 1);

  // Lista de requisitos de un mentor con su texto y si el jugador los cumple.
  // El que lleva `alt` basta por sí solo.
  function mentorChecks(st, seat, id) {
    const p = st.players[seat];
    const { need: n, kin } = MENTORS[id];
    const out = [];
    const lin = lineageCounts(p, true);
    const add = (text, ok, extra) => out.push({ text, ok, ...extra });
    if (n.lineage) {
      const k = n.amount || 1;
      add(`${k} de linaje ${n.lineage.map((l) => LINEAGES[l]).join(' o ')}`, n.lineage.some((l) => (lin[l] || 0) >= k));
    }
    if (n.lineages) add(`${n.lineages} linajes distintos`, Object.keys(lin).length >= n.lineages);
    if (n.team) add(`${n.team} criaturas o más`, p.team.length >= n.team);
    if (n.maxTeam) add(`${n.maxTeam} criaturas o menos`, p.team.length <= n.maxTeam);
    if (n.stage2) add('1 criatura de fase II', stageCount(p, 2) >= n.stage2);
    if (n.colors) add(`${n.colors} colores de bono`, Object.values(bonuses(p)).filter(Boolean).length >= n.colors);
    if (n.pair) add(`${n.pair} bonos del mismo color`, Object.values(bonuses(p)).some((x) => x >= n.pair));
    if (n.reserves) add('Al menos 1 reserva', p.reserves.length >= n.reserves);
    if (n.noReserves) add('Sin reservas', p.reserves.length === 0);
    if (n.maxLights) add(`${n.maxLights} luces o menos`, lightCount(p) <= n.maxLights);
    if (n.behind) add('Menos fulgor que algún rival', st.players.some((q, i) => i !== seat && score(q) > score(p)));
    if (n.orKin) add(`Basta con ${kin.map((k) => CARDS[k].name).join(' o ')}`, hasKin(p, id), { alt: true });
    return out;
  }
  function canHire(st, seat, id) {
    const checks = mentorChecks(st, seat, id);
    return checks.some((c) => c.alt && c.ok) || checks.every((c) => c.alt || c.ok);
  }

  function ancestorReady(p, id) {
    const b = bonuses(p);
    return Object.entries(ANCESTORS[id].need).every(([c, n]) => b[c] >= n);
  }

  // Dónde está una carta para este jugador: 'market', 'reserve' o null.
  function locate(st, seat, cardId) {
    if (st.players[seat].reserves.some((r) => r.card === cardId)) return 'reserve';
    if (st.market.some((row) => row.includes(cardId))) return 'market';
    return null;
  }
  function captureBan(p, card) {
    if (p.mentor === 'selma' && card.stage === 3) return `Con ${MENTORS.selma.name} no puedes capturar fase III.`;
    if (p.mentor === 'olmo' && card.lineages.includes('pluma')) return `Con ${MENTORS.olmo.name} no puedes capturar linaje ${LINEAGES.pluma}.`;
    return null;
  }
  const noWilds = (p) => p.mentor === 'noa';

  // Luces que ahorra el mentor. `owed` es lo que queda por pagar tras los bonos.
  function discount(p, card, fromReserve, owed) {
    const kin = p.mentor && hasKin(p, p.mentor);
    switch (p.mentor) {
      case 'vera': return card.stage === 3 ? 1 : 0;
      case 'ada': return fromReserve && card.points >= 4 ? (kin ? 2 : 1) : 0;
      case 'selma': return card.points === 2 ? 1 : 0;
      case 'noa': return owed <= (card.lineages.includes('hueso') ? 2 : 1) ? owed : 0;
      case 'olmo': return card.stage === 2 && bonuses(p)[card.color] >= 1 ? 1 : 0;
      case 'bruno': return bonuses(p)[card.color] >= 2 ? (kin ? 2 : 1) : 0;
      case 'ines': return card.stage === 3 && card.lineages.length === 2 ? 1 : 0;
      case 'leandro': return card.points === 5 ? 1 : 0;
      default: return 0;
    }
  }
  // Coste tras los bonos, sin el descuento del mentor.
  function netCost(p, card) {
    const b = bonuses(p);
    return Object.fromEntries(COLORS.map((c) => [c, Math.max(0, (card.cost[c] || 0) - b[c])]));
  }
  // Chispas necesarias para cubrir lo que falta (`rest`) con `k` luces de descuento.
  function wildsFor(rest, k, value) {
    if (value === 1) return Math.max(0, sum(rest) - k);
    const r = { ...rest };
    // Con Elías cada Chispa paga 2 iguales: el descuento rinde más en las cantidades impares.
    for (const c of COLORS) if (k > 0 && r[c] % 2 === 1) { r[c]--; k--; }
    for (const c of COLORS) while (k > 0 && r[c] > 0) { r[c]--; k--; }
    return COLORS.reduce((a, c) => a + Math.ceil(r[c] / 2), 0);
  }
  // Información de pago: qué se debe, el pago automático y si llega.
  function quote(st, seat, cardId) {
    const p = st.players[seat];
    const card = CARDS[cardId];
    const net = netCost(p, card);
    const k = discount(p, card, locate(st, seat, cardId) === 'reserve', sum(net));
    const value = wildValue(p);
    const pay = {};
    for (const c of COLORS) pay[c] = Math.min(p.tokens[c], net[c]);
    // Si sobra descuento, ahorra del color del que menos te vaya a quedar.
    let spare = k - (sum(net) - sum(pay));
    while (spare > 0 && sum(pay) > 0) {
      const c = COLORS.filter((x) => pay[x] > 0)
        .sort((a, b) => (p.tokens[a] - pay[a]) - (p.tokens[b] - pay[b]))[0];
      pay[c]--; spare--;
    }
    const rest = Object.fromEntries(COLORS.map((c) => [c, net[c] - pay[c]]));
    pay[WILD] = wildsFor(rest, k, value);
    const wilds = noWilds(p) ? 0 : p.tokens[WILD];
    return { net, discount: k, value, pay, affordable: pay[WILD] <= wilds, missing: Math.max(0, pay[WILD] - wilds) };
  }
  // Chispas que harían falta si el jugador paga exactamente `lights`.
  function wildsIfPaying(st, seat, cardId, lights) {
    const q = quote(st, seat, cardId);
    const rest = Object.fromEntries(COLORS.map((c) => [c, q.net[c] - (lights[c] || 0)]));
    return wildsFor(rest, q.discount, q.value);
  }
  // Cartas del equipo que pueden evolucionar a esta.
  const evolveSources = (p, card) => (card.from && inTeam(p, card.from) ? [card.from] : []);

  const lightsInBank = (st) => COLORS.filter((c) => st.bank[c] > 0);
  const reserveLimit = (p) => (p.mentor === 'dario' ? 0 : p.mentor === 'iria' ? 1 : MAX_RESERVES);
  function reserveBan(p) {
    const max = reserveLimit(p);
    if (max === 0) return `Con ${MENTORS.dario.name} no puedes reservar.`;
    if (p.reserves.length < max) return null;
    return max === 1 ? `Con ${MENTORS.iria.name} solo puedes tener 1 reserva.` : 'Ya tienes 3 reservas.';
  }
  function takeProblem(st, seat, colors) {
    const p = st.players[seat];
    const kinds = new Set(colors);
    if (colors.length === 2 && kinds.size === 1) {
      if (p.mentor === 'vera') return `Con ${MENTORS.vera.name} no puedes tomar 2 luces iguales.`;
      const least = p.mentor === 'nerea' ? 3 : 4;
      return st.bank[colors[0]] >= least ? null : `Para tomar 2 iguales deben quedar al menos ${least} en la banca.`;
    }
    if (kinds.size !== colors.length) return 'Toma 3 luces distintas o 2 iguales.';
    if (colors.some((c) => st.bank[c] < 1)) return 'No quedan luces de ese color.';
    const want = Math.min(3, lightsInBank(st).length);
    if (want === 0) return 'No quedan luces en la banca.';
    return colors.length === want ? null : `Toma ${want} luces distintas o 2 iguales.`;
  }
  function hasMove(st, seat) {
    const p = st.players[seat];
    if (lightsInBank(st).length) return true;
    if (!reserveBan(p) && (st.market.some((r) => r.some(Boolean)) || deckSizes(st).some((n) => n > 0))) return true;
    if (st.mentorRow.some((id) => canHire(st, seat, id))) return true;
    const open = [...st.market.flat().filter(Boolean), ...p.reserves.map((r) => r.card)];
    return open.some((id) => !captureBan(p, CARDS[id])
      && (quote(st, seat, id).affordable || evolveSources(p, CARDS[id]).length > 0));
  }
  const deckSizes = (st) => st.decks.map((d) => (typeof d === 'number' ? d : d.length));

  // Quién tiene que actuar ahora.
  function actors(st) {
    if (st.phase === 'starter') return st.players.map((_, i) => i).filter((i) => st.starters[i]);
    return st.phase === 'turn' ? [st.turn] : [];
  }

  // ---------- Cambios de estado ----------
  function log(st, entry) {
    st.log.push({ n: ++st.logCount, ...entry });
    if (st.log.length > LOG_SIZE) st.log.shift();
  }
  function cycleMentors(st) {
    if (!st.mentorDeck.length) return;
    const out = st.mentorRow.shift();
    const inn = st.mentorDeck.pop();
    st.mentorRow.push(inn);
    log(st, { k: 'cycle', out, inn });
  }
  function refill(st, level, slot) {
    const card = st.decks[level].pop() || null;
    st.market[level][slot] = card;
    if (card && CARDS[card].bell) cycleMentors(st);
  }
  // Saca la carta del mercado (y repone) o de la reserva.
  function removeCard(st, seat, cardId) {
    const p = st.players[seat];
    const r = p.reserves.findIndex((x) => x.card === cardId);
    if (r >= 0) { p.reserves.splice(r, 1); return; }
    const level = st.market.findIndex((row) => row.includes(cardId));
    refill(st, level, st.market[level].indexOf(cardId));
  }
  const askLights = (st, n, opts = {}) => st.pending.push({ k: 'lights', n, ...opts });

  // Premios por capturar. `st.players[seat].team` ya incluye la carta nueva.
  function onCapture(st, seat, card, fromReserve) {
    const p = st.players[seat];
    switch (p.mentor) {
      case 'hugo': if (card.lineages.includes('eco')) askLights(st, 2); break;
      case 'telmo':
        if (card.lineages.includes('espora')) askLights(st, 2);
        else if (team(p).some((c) => c.lineages.includes('espora') && c.color === card.color)) askLights(st, 1);
        break;
      case 'roman': if (lightCount(p) <= 1) askLights(st, 2, { distinct: true, upTo: true }); break;
      case 'casilda':
        if (fromReserve && st.bank[WILD] > 0) { st.bank[WILD]--; p.tokens[WILD]++; log(st, { k: 'spark', seat }); }
        break;
      default:
    }
  }

  function lightOptions(st, ask) {
    return COLORS.filter((c) => st.bank[c] > 0 && c !== ask.exclude);
  }
  // Ajusta lo pendiente a lo que queda en la banca y cierra el turno si ya no hay nada.
  function settle(st) {
    while (st.pending.length) {
      const ask = st.pending[0];
      if (ask.k !== 'lights') return;
      const opts = lightOptions(st, ask);
      const room = ask.distinct ? opts.length
        : ask.same ? Math.max(0, ...opts.map((c) => st.bank[c])) : opts.reduce((a, c) => a + st.bank[c], 0);
      ask.n = Math.min(ask.n, room);
      if (ask.n > 0) return;
      st.pending.shift();
    }
    const p = st.players[st.turn];
    const over = tokenCount(p) - tokenLimit(p);
    if (st.acted ? over > 0 : st.mustTrim && over > 0) { st.pending.push({ k: 'discard', n: over }); return; }
    st.mustTrim = false;
    if (!st.acted) return;
    if (!st.visited) {
      const ready = st.ancestors.filter((id) => ancestorReady(p, id));
      if (ready.length > 1) { st.pending.push({ k: 'visit', options: ready }); return; }
      if (ready.length === 1) receiveVisit(st, ready[0]);
    }
    endTurn(st);
  }
  function receiveVisit(st, id) {
    st.ancestors.splice(st.ancestors.indexOf(id), 1);
    st.players[st.turn].visits.push(id);
    st.visited = true;
    log(st, { k: 'visit', seat: st.turn, ancestor: id });
  }
  function endTurn(st) {
    if (!st.lastRound && score(st.players[st.turn]) >= st.target) {
      st.lastRound = true;
      log(st, { k: 'last', seat: st.turn });
    }
    st.acted = false;
    st.visited = false;
    st.turn = (st.turn + 1) % st.players.length;
    if (st.turn !== st.first) return;
    if (st.lastRound) finish(st); else st.round++;
  }
  function finish(st) {
    st.phase = 'end';
    const rows = st.players.map((p, seat) => ({
      seat, base: score(p), mentor: mentorPoints(p), total: finalScore(p),
      team: p.team.length, tokens: tokenCount(p),
    }));
    const cmp = (a, b) => b.total - a.total || a.team - b.team || a.tokens - b.tokens;
    rows.sort(cmp);
    st.result = { rows, winners: rows.filter((r) => cmp(r, rows[0]) === 0).map((r) => r.seat) };
    log(st, { k: 'end', winners: st.result.winners });
  }

  function newGame({ players, seed, target = 15, variant = false }) {
    const setup = SETUP[players.length] || fail('La partida es de 2 a 4 jugadores.');
    const st = {
      phase: 'starter', rng: seed | 0, target, round: 1, turn: 0, first: 0,
      acted: false, visited: false, mustTrim: false, lastRound: false, pending: [], result: null,
      log: [], logCount: 0,
      bank: Object.fromEntries(TOKENS.map((c) => [c, c === WILD ? setup.wilds : setup.lights])),
      players: players.map((p) => ({
        name: p.name, bot: !!p.bot, team: [], reserves: [], visits: [], mentor: null,
        tokens: Object.fromEntries(TOKENS.map((c) => [c, 0])),
      })),
    };
    st.decks = [1, 2, 3].map((s) => shuffle(st, Object.keys(CARDS).filter((id) => CARDS[id].stage === s)));
    if (variant) {
      // Las dos cartas de la variante se ponen arriba del mazo para salir a la mesa.
      st.decks[2] = [...st.decks[2].filter((id) => !VARIANT.cards.includes(id)), ...VARIANT.cards];
    }
    st.market = st.decks.map((d) => [d.pop(), d.pop(), d.pop(), d.pop()]);
    st.ancestors = shuffle(st, Object.keys(ANCESTORS)).slice(0, setup.ancestors);
    // Tres mentores quedan fuera de cada partida.
    if (variant) {
      const order = shuffle(st, Object.keys(MENTORS).filter((id) => !VARIANT.mentors.includes(id))).slice(3);
      order.splice(10, 0, ...shuffle(st, [...VARIANT.mentors])); // puestos 11 y 12
      st.mentorDeck = order.reverse(); // se roba por el final
    } else st.mentorDeck = shuffle(st, Object.keys(MENTORS)).slice(3);
    st.mentorRow = [0, 1, 2, 3, 4].map(() => st.mentorDeck.pop());
    st.starters = st.players.map(() => {
      const hand = [];
      for (let i = st.decks[0].length - 1; hand.length < 3; i--) {
        if (CARDS[st.decks[0][i]].points === 0) hand.push(...st.decks[0].splice(i, 1));
      }
      return hand;
    });
    return st;
  }

  const ACTIONS = {
    starter(st, seat, a) {
      const hand = st.starters[seat];
      if (!hand || !hand.includes(a.card)) fail('Esa criatura no está entre tus opciones.');
      st.players[seat].team.push(a.card);
      st.decks[0].push(...hand.filter((id) => id !== a.card));
      st.starters[seat] = null;
      log(st, { k: 'starter', seat, card: a.card });
      if (st.starters.some(Boolean)) return;
      shuffle(st, st.decks[0]);
      st.first = st.turn = Math.floor(rand(st) * st.players.length);
      st.phase = 'turn';
      log(st, { k: 'start', seat: st.first });
    },
    dismiss(st, seat) {
      const p = st.players[seat];
      if (!p.mentor) fail('No tienes mentor.');
      log(st, { k: 'dismiss', seat, mentor: p.mentor });
      p.mentor = null;
      st.mustTrim = true;
    },
    take(st, seat, a) {
      const colors = a.colors;
      if (!Array.isArray(colors) || colors.length > 3 || colors.some((c) => !COLORS.includes(c))) fail('Elección de luces no válida.');
      const problem = takeProblem(st, seat, colors);
      if (problem) fail(problem);
      const p = st.players[seat];
      let taken = [...colors];
      if (a.swap !== undefined) {
        if (p.mentor !== 'lia' || colors.length !== 3 || !colors.includes(a.swap)) fail('No puedes cambiar esa luz.');
        if (st.bank[WILD] < 1) fail(`No quedan ${COLOR_NAMES[WILD]}s.`);
        taken = [...colors.filter((c) => c !== a.swap), WILD];
      }
      for (const c of taken) { st.bank[c]--; p.tokens[c]++; }
      log(st, { k: 'take', seat, colors: taken });
      const pair = colors.length === 2 && colors[0] === colors[1];
      if (p.mentor === 'nerea' && pair) askLights(st, 2, { same: true, upTo: true, exclude: colors[0] });
      if (p.mentor === 'gaspar') askLights(st, 1);
      if (p.mentor === 'jacinta' && tokenCount(p) >= 6) askLights(st, 1);
      st.acted = true;
    },
    reserve(st, seat, a) {
      const p = st.players[seat];
      const ban = reserveBan(p);
      if (ban) fail(ban);
      const blind = a.card === undefined;
      let card = a.card;
      if (blind) {
        if (![0, 1, 2].includes(a.level) || !st.decks[a.level].length) fail('Ese mazo está vacío.');
        card = st.decks[a.level].pop();
      } else if (!st.market.some((row) => row.includes(card)) || !card) fail('Esa carta ya no está en la mesa.');
      const spark = st.bank[WILD] > 0;
      if (spark) { st.bank[WILD]--; p.tokens[WILD]++; }
      log(st, { k: 'reserve', seat, stage: CARDS[card].stage, card: blind ? null : card, spark });
      if (!blind) removeCard(st, seat, card);
      p.reserves.push({ card, blind });
      if (p.mentor === 'iria') askLights(st, 2, { distinct: true, upTo: true });
      if (p.mentor === 'elias') askLights(st, 1);
      st.acted = true;
    },
    capture(st, seat, a) {
      const p = st.players[seat];
      const where = locate(st, seat, a.card);
      if (!where || !a.card) fail('Esa carta no está disponible.');
      const card = CARDS[a.card];
      const ban = captureBan(p, card);
      if (ban) fail(ban);
      const q = quote(st, seat, card.id);
      let pay = q.pay;
      if (a.pay) {
        pay = {};
        for (const c of COLORS) {
          const n = has(a.pay, c) ? a.pay[c] : 0;
          if (!Number.isInteger(n) || n < 0 || n > p.tokens[c] || n > q.net[c]) fail('Pago no válido.');
          pay[c] = n;
        }
        if (sum(pay) > Math.max(0, sum(q.net) - q.discount)) fail('Estás pagando de más.');
        pay[WILD] = wildsIfPaying(st, seat, card.id, pay);
      }
      if (pay[WILD] > 0 && noWilds(p)) fail(`No te llegan las luces, y con ${MENTORS.noa.name} no puedes gastar ${COLOR_NAMES[WILD]}s.`);
      if (pay[WILD] > p.tokens[WILD]) fail('No te llegan las luces.');
      for (const c of TOKENS) { p.tokens[c] -= pay[c]; st.bank[c] += pay[c]; }
      log(st, { k: 'capture', seat, card: card.id, pay, reserve: where === 'reserve' });
      removeCard(st, seat, card.id);
      p.team.push(card.id);
      onCapture(st, seat, card, where === 'reserve');
      st.acted = true;
    },
    evolve(st, seat, a) {
      const p = st.players[seat];
      const where = locate(st, seat, a.card);
      if (!where || !a.card) fail('Esa carta no está disponible.');
      const card = CARDS[a.card];
      const ban = captureBan(p, card);
      if (ban) fail(ban);
      if (!evolveSources(p, card).includes(a.from)) fail('No tienes la fase anterior de esa criatura.');
      log(st, { k: 'evolve', seat, card: card.id, from: a.from, reserve: where === 'reserve' });
      removeCard(st, seat, card.id);
      p.team[p.team.indexOf(a.from)] = card.id;
      onCapture(st, seat, card, where === 'reserve');
      st.acted = true;
    },
    hire(st, seat, a) {
      const i = st.mentorRow.indexOf(a.mentor);
      if (i < 0) fail('Ese mentor ya no está en la fila.');
      if (!canHire(st, seat, a.mentor)) fail('No cumples sus requisitos.');
      const p = st.players[seat];
      log(st, { k: 'hire', seat, mentor: a.mentor, old: p.mentor });
      p.mentor = a.mentor;
      st.mentorRow.splice(i, 1);
      if (st.mentorDeck.length) st.mentorRow.push(st.mentorDeck.pop());
      // Si el anterior dejaba guardar más fichas, el límite vuelve antes de tomar la luz.
      const over = tokenCount(p) - tokenLimit(p);
      if (over > 0) st.pending.push({ k: 'discard', n: over });
      askLights(st, 1);
      st.acted = true;
    },
    pass(st, seat) {
      if (hasMove(st, seat)) fail('Todavía puedes hacer algo.');
      log(st, { k: 'pass', seat });
      st.acted = true;
    },
  };

  const ANSWERS = {
    lights(st, seat, a, ask) {
      const colors = a.colors;
      if (!Array.isArray(colors) || colors.length > ask.n || (colors.length < ask.n && !ask.upTo)) fail(`Elige ${ask.n} luces.`);
      if (ask.distinct && new Set(colors).size !== colors.length) fail('Deben ser de colores distintos.');
      if (ask.same && new Set(colors).size > 1) fail('Deben ser del mismo color.');
      const p = st.players[seat];
      const opts = lightOptions(st, ask);
      for (const c of colors) {
        if (!opts.includes(c) || st.bank[c] < 1) fail('No quedan luces de ese color.');
        st.bank[c]--; p.tokens[c]++;
      }
      if (colors.length) log(st, { k: 'bonus', seat, colors: [...colors] });
    },
    discard(st, seat, a, ask) {
      const p = st.players[seat];
      const back = {};
      for (const c of TOKENS) {
        const n = a.tokens && has(a.tokens, c) ? a.tokens[c] : 0;
        if (!Number.isInteger(n) || n < 0 || n > p.tokens[c]) fail('Devolución no válida.');
        back[c] = n;
      }
      if (sum(back) !== ask.n) fail(`Devuelve exactamente ${ask.n}.`);
      for (const c of TOKENS) { p.tokens[c] -= back[c]; st.bank[c] += back[c]; }
      log(st, { k: 'discard', seat, n: ask.n });
    },
    visit(st, seat, a, ask) {
      if (!ask.options.includes(a.ancestor)) fail('Ese ancestro no puede visitarte.');
      receiveVisit(st, a.ancestor);
    },
  };

  function apply(prev, seat, action) {
    if (!action || typeof action !== 'object' || typeof action.type !== 'string') fail('Acción no válida.');
    if (prev.phase === 'end') fail('La partida ha terminado.');
    if (!actors(prev).includes(seat)) fail('No es tu turno.');
    const st = clone(prev);
    if (st.phase === 'starter') {
      if (action.type !== 'starter') fail('Primero elige tu criatura inicial.');
      ACTIONS.starter(st, seat, action);
      return st;
    }
    if (st.pending.length) {
      const ask = st.pending[0];
      if (action.type !== ask.k) fail('Antes tienes que resolver lo pendiente.');
      ANSWERS[ask.k](st, seat, action, ask);
      st.pending.shift();
    } else {
      if (action.type === 'starter' || !has(ACTIONS, action.type)) fail('Acción no válida.');
      ACTIONS[action.type](st, seat, action);
    }
    settle(st);
    return st;
  }

  // Lo que puede ver un jugador: sin mazos, sin azar y sin reservas ocultas ajenas.
  function view(st, seat) {
    const v = clone(st);
    const over = st.phase === 'end';
    delete v.rng;
    v.decks = st.decks.map((d) => d.length);
    v.mentorDeck = st.mentorDeck.length;
    v.starters = st.starters.map((h, i) => (h && i !== seat ? true : h));
    v.players.forEach((p, i) => {
      if (i === seat || over) return;
      p.reserves = p.reserves.map((r) => (r.blind ? { blind: true, stage: CARDS[r.card].stage } : r));
    });
    v.you = seat;
    return v;
  }

  return {
    RuleError, TOKENS, MAX_RESERVES, reserveLimit, noWilds, newGame, apply, view, actors, score, finalScore, mentorPoints, bonuses,
    lineageCounts, tokenCount, tokenLimit, lightCount, mentorChecks, canHire, ancestorReady, locate, captureBan, quote,
    wildsIfPaying, evolveSources, takeProblem, reserveBan, lightOptions, hasMove, deckSizes,
  };
})(typeof LumbralData !== 'undefined' ? LumbralData : require('./data.js'));
if (typeof module !== 'undefined') module.exports = LumbralEngine;
