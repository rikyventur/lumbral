// Une reglas, bots y red. La interfaz solo habla con una sesión:
//   session.info()  → lo que hay que pintar
//   session.act(a)  → intenta una acción
const LumbralSession = ((E, B, Net) => {
  const SAVE = 'lumbral-partida-3';
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } },
  };
  const newSeed = () => crypto.getRandomValues(new Int32Array(1))[0];
  const cleanName = (s, i = 0) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14) || `Jugador ${i + 1}`;
  const BOT_NAMES = ['Bot Farol', 'Bot Mecha', 'Bot Candil', 'Bot Quinqué'];
  const BOT_DELAY = 1100;

  function myToken() {
    let t = store.get('lumbral-token');
    if (typeof t !== 'string') { t = Net.randomCode() + Net.randomCode() + Net.randomCode(); store.set('lumbral-token', t); }
    return t;
  }

  // Quien tiene el estado real: partida local o anfitrión online.
  function owner({ mode, code = null, seats, state = null, variant = false, onChange, onError }) {
    let botTimer = null;
    let net = null;
    let netStatus = mode === 'host' ? 'connecting' : 'ready';
    let lastHuman = 0;

    const isAuto = (i) => seats[i].bot || seats[i].auto;
    const online = (i) => mode === 'local' || i === 0 || seats[i].bot || !!seats[i].conn;
    const seatInfo = () => seats.map((s, i) => ({ name: s.name, bot: !!s.bot, auto: !!s.auto, online: online(i) }));

    function mySeat() {
      if (mode === 'host') return 0;
      // En un mismo dispositivo la mesa se ve desde quien juega ahora.
      const human = state ? E.actors(state).find((i) => !seats[i].bot) : undefined;
      if (human !== undefined) lastHuman = human;
      return lastHuman;
    }
    function save() {
      if (state && state.phase === 'end') store.del(SAVE);
      else store.set(SAVE, { mode, code, state, variant, seats: seats.map(({ name, bot, auto, token }) => ({ name, bot, auto, token })) });
    }
    function changed() {
      save();
      if (net) seats.forEach((s, i) => { if (s.conn) tell(i); });
      onChange();
      runBots();
    }
    const tell = (i) => net.send(seats[i].conn, state
      ? { t: 'state', view: E.view(state, i), seats: seatInfo() }
      : { t: 'lobby', seats: seatInfo(), you: i, variant });

    function runBots() {
      clearTimeout(botTimer);
      if (!state || state.phase === 'end') return;
      const seat = E.actors(state).find(isAuto);
      if (seat === undefined) return;
      botTimer = setTimeout(() => {
        state = E.apply(state, seat, B.choose(E.view(state, seat), seat));
        changed();
      }, state.phase === 'starter' ? 250 : BOT_DELAY);
    }
    function attempt(seat, action, report) {
      try {
        if (!state) return;
        state = E.apply(state, seat, action);
      } catch (err) {
        if (!(err instanceof E.RuleError)) console.error(err);
        report(err instanceof E.RuleError ? err.message : 'No se pudo hacer esa acción.');
        return;
      }
      changed();
    }

    function greet(conn, msg) {
      const token = typeof msg.token === 'string' ? msg.token.slice(0, 40) : '';
      const name = cleanName(msg.name, seats.length);
      const same = (s) => s.name.toLowerCase() === name.toLowerCase();
      let i = seats.findIndex((s, n) => n > 0 && token && s.token === token);
      // Quien vuelve desde otro dispositivo recupera su sitio si usa el mismo nombre.
      if (i < 0 && state) i = seats.findIndex((s, n) => n > 0 && !s.bot && !s.conn && same(s));
      if (i < 0) {
        if (state) { net.send(conn, { t: 'no', why: 'La partida ya ha empezado. Si estabas dentro, entra con el mismo nombre.' }); return; }
        if (seats.length >= 4) { net.send(conn, { t: 'no', why: 'La sala está completa.' }); return; }
        let unique = name;
        for (let n = 2; seats.some((s) => s.name.toLowerCase() === unique.toLowerCase()); n++) unique = `${name.slice(0, 11)} ${n}`;
        seats.push({ name: unique, token, conn });
      } else {
        const old = seats[i].conn;
        Object.assign(seats[i], { conn, token, auto: false });
        if (old && old !== conn) { net.send(old, { t: 'no', why: 'Has entrado desde otra ventana.' }); }
      }
      changed();
    }

    function gone(conn) {
      const i = seats.findIndex((s) => s.conn === conn);
      if (i < 0) return;
      seats[i].conn = null;
      if (!state) seats.splice(i, 1);
      changed();
    }

    if (mode === 'host') {
      net = Net.host(code, {
        gone,
        status(s) { netStatus = s; onChange(); },
        message(conn, msg) {
          if (msg.t === 'hello') { greet(conn, msg); return; }
          const i = seats.findIndex((s) => s.conn === conn);
          if (i < 0) return;
          if (msg.t === 'act') attempt(i, msg.a, (why) => net.send(conn, { t: 'err', why }));
          if (msg.t === 'bye') gone(conn);
        },
      });
    }

    const api = {
      mode,
      info: () => ({
        mode, code, netStatus, variant, owner: true, seats: seatInfo(), you: mySeat(),
        view: state ? E.view(state, mySeat()) : null,
      }),
      act(action) { attempt(mySeat(), action, onError); },
      addBot() {
        if (state || seats.length >= 4) return;
        const name = BOT_NAMES.find((n) => !seats.some((s) => s.name === n));
        seats.push({ name, bot: true });
        changed();
      },
      removeSeat(i) {
        if (state || i < 1 || !seats[i]) return;
        const { conn } = seats[i];
        seats.splice(i, 1);
        if (conn) net.send(conn, { t: 'no', why: 'El anfitrión te ha sacado de la sala.' });
        changed();
      },
      // Un bot juega por quien se ha desconectado, hasta que vuelva.
      toggleAuto(i) { if (seats[i] && !seats[i].bot && i !== 0) { seats[i].auto = !seats[i].auto; changed(); } },
      setVariant(on) { if (!state) { variant = !!on; changed(); } },
      start() {
        if (seats.length < 2) return;
        state = E.newGame({ players: seats.map(({ name, bot }) => ({ name, bot })), seed: newSeed(), target: LumbralConfig.target, variant });
        lastHuman = 0;
        changed();
      },
      close(forget = true) { clearTimeout(botTimer); if (net) net.close(); if (forget) store.del(SAVE); },
    };
    if (state) runBots();
    return api;
  }

  function local({ names, bots, variant, onChange, onError }) {
    const seats = [...names.map((n, i) => ({ name: cleanName(n, i) })), ...BOT_NAMES.slice(0, bots).map((name) => ({ name, bot: true }))];
    const s = owner({ mode: 'local', seats, variant, onChange, onError });
    return s;
  }
  const hostRoom = ({ name, onChange, onError }) => owner({
    mode: 'host', code: Net.randomCode(), seats: [{ name: cleanName(name) }], onChange, onError,
  });
  function saved() {
    const s = store.get(SAVE);
    return s && Array.isArray(s.seats) && (s.state || s.mode === 'host') ? s : null;
  }
  function resume(handlers) {
    const s = saved();
    // Si la sala aún no había empezado, los invitados volverán a entrar solos.
    if (!s.state) s.seats = s.seats.filter((seat, i) => i === 0 || seat.bot);
    return owner({ ...s, ...handlers });
  }

  function guest({ code, name, onChange, onError }) {
    let netStatus = 'connecting';
    let last = null;
    let refused = null;
    const net = Net.join(code, () => ({ t: 'hello', token: myToken(), name: cleanName(name) }), {
      status(s) { if (refused) return; netStatus = s; onChange(); },
      message(msg) {
        if (msg.t === 'state' || msg.t === 'lobby') last = msg;
        else if (msg.t === 'err') onError(String(msg.why));
        else if (msg.t === 'no') { refused = String(msg.why); netStatus = 'refused'; net.close(); }
        onChange();
      },
    });
    return {
      mode: 'guest',
      info: () => ({
        mode: 'guest', code, netStatus, refused, owner: false, variant: !!(last && last.variant), seats: last ? last.seats : [],
        you: last ? (last.view ? last.view.you : last.you) : 0, view: (last && last.view) || null,
      }),
      act(action) { net.send({ t: 'act', a: action }); },
      retry() { net.retry(); },
      close() { net.close(); },
    };
  }

  // Mesa de muestra para el diseñador: siempre la misma y sin guardar nada.
  function demo() {
    const real = Math.random; let n = 9;
    Math.random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    let st = E.newGame({ players: [{ name: 'Alba' }, { name: 'Beto' }, { name: 'Caro' }], seed: 21 });
    for (let i = 0; st.phase !== 'end' && (i < 34 || st.turn !== 0 || st.pending.length); i++) { const s = E.actors(st)[0]; st = E.apply(st, s, B.choose(E.view(st, s), s)); }
    Math.random = real;
    const info = { mode: 'local', code: null, netStatus: 'ready', owner: true, you: 0, seats: st.players.map((p) => ({ name: p.name, online: true })), view: E.view(st, 0) };
    return { mode: 'local', info: () => info, act() {}, start() {}, close() {} };
  }

  return { local, hostRoom, guest, demo, saved, resume, forget: () => store.del(SAVE), store, cleanName };
})(LumbralEngine, LumbralBots, LumbralNet);
