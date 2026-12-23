// Interfaz: pinta lo que dice la sesión y convierte los clics en acciones.
(() => {
  const D = LumbralData; const E = LumbralEngine; const Art = LumbralArt; const S = LumbralSession; const Net = LumbralNet; const Tema = LumbralTema;
  const { COLORS, WILD, COLOR_NAMES, LINEAGES, CARDS, ANCESTORS, MENTORS, VARIANT } = D;
  const { titulo: TITLE, lema: LEAD } = Tema.active;
  const SPARK = COLOR_NAMES[WILD];
  const DEMO = Tema.origin === 'vista';
  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $('#app'); const dialog = $('#dialog');
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const ROMAN = ['', 'I', 'II', 'III'];
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

  let session = null;
  let screen = '';           // pantalla montada: home, wait, table
  let picks = [];            // luces elegidas en la banca
  let spark = null;          // luz que se cambia por una Chispa, con la mentora que lo permite
  let giveBack = {};         // fichas marcadas para devolver
  let dlg = null;            // diálogo abierto: { kind, ... }
  let busy = false;
  let lastMarket = null;
  let lastTurnKey = '';
  let endShown = false;
  let sound = !DEMO && S.store.get('lumbral-sonido') !== false;

  // ---------- Piezas ----------
  const light = (c, n = '', cls = '') => `<span class="light ${cls}" data-c="${c}">${Art.light(c)}${n === '' ? '' : `<b>${n}</b>`}</span>`;
  const lineage = (id, label = false) => `<span class="lineage" title="${LINEAGES[id]}">${Art.lineage(id)}${label ? `<span>${LINEAGES[id]}</span>` : `<span class="sr">${LINEAGES[id]}</span>`}</span>`;
  const costChips = (cost) => COLORS.filter((c) => cost[c]).map((c) => light(c, cost[c])).join('');
  const describeCost = (cost) => COLORS.filter((c) => cost[c]).map((c) => `${cost[c]} ${COLOR_NAMES[c]}`).join(', ');

  const minus = (n) => String(n).replace('-', '−');
  const points = (n) => (n < 0 ? `resta ${plural(-n, 'punto', 'puntos')}` : plural(n, 'punto', 'puntos'));
  const nameSize = (n) => (n.length > 12 ? 'xlong' : n.length > 9 ? 'long' : '');
  function cardFace(card, flag = '') {
    return `<span class="band"><span class="pts">${minus(card.points || '')}</span><span class="lins">${card.lineages.map((x) => lineage(x)).join('')}</span>${light(card.color, '', 'bonus')}</span>
      <span class="art"><img src="${Art.card(card)}" alt="" draggable="false">${card.bell ? `<span class="bell" title="Campana: renueva la fila de mentores">${Art.bell()}</span>` : ''}${flag}</span>
      <span class="name ${nameSize(card.name)}">${card.name}<i>${ROMAN[card.stage]}</i></span>
      <span class="cost">${costChips(card.cost)}</span>`;
  }
  const cardLabel = (card) => `${card.name}, fase ${ROMAN[card.stage]}, ${points(card.points)}, bono ${COLOR_NAMES[card.color]}. Coste: ${describeCost(card.cost)}`;
  function cardButton(id, { cls = '', flag = '' } = {}) {
    const card = CARDS[id];
    return `<button class="card ${cls}" data-c="${card.color}" data-do="card" data-id="${id}" aria-label="${esc(cardLabel(card))}">${cardFace(card, flag)}</button>`;
  }
  const mini = (id, cls = '') => {
    const card = CARDS[id];
    return `<button class="mini ${cls}" data-c="${card.color}" data-do="card" data-id="${id}" aria-label="${esc(cardLabel(card))}"><img src="${Art.card(card)}" alt="" draggable="false">${card.points ? `<b>${minus(card.points)}</b>` : ''}<span class="lins">${card.lineages.map((x) => lineage(x)).join('')}</span></button>`;
  };
  const ancestorTile = (id, tag = 'div', extra = '') => {
    const a = ANCESTORS[id];
    return `<${tag} class="ancestor" ${extra}><img src="${Art.ancestor(a)}" alt=""><span class="a-main"><span class="a-name">${a.name}</span><span class="a-need">${costChips(a.need)}</span></span><span class="a-side"><b>${a.points}</b>${a.lineages.map((x) => lineage(x)).join('')}</span></${tag}>`;
  };
  const mentorRules = (m) => [m.text && `<span>${m.text}</span>`, m.ban && `<span class="ban">${m.ban}</span>`, m.final && `<span class="final">${m.final}</span>`].filter(Boolean).join('');

  // ---------- Estado derivado ----------
  function ctx() {
    const info = session.info();
    const v = info.view;
    if (!v) return { info };
    const me = info.you;
    const p = v.players[me];
    const mine = E.actors(v).includes(me) && !info.seats[me].bot;
    const ask = v.phase === 'turn' && mine ? v.pending[0] : null;
    return { info, v, me, p, mine, ask, free: v.phase === 'turn' && mine && !ask };
  }
  function pickLimit(x) { return x.ask && x.ask.k === 'lights' ? x.ask : null; }
  function canPick(x, c) {
    const lim = pickLimit(x);
    const taken = picks.filter((y) => y === c).length;
    if (x.v.bank[c] <= taken) return false;
    if (lim) return E.lightOptions(x.v, lim).includes(c) && picks.length < lim.n && !(lim.distinct && taken) && !(lim.same && picks.length > taken);
    if (!x.free) return false;
    if (!picks.length) return true;
    if (picks.length === 1 && taken) return !E.takeProblem(x.v, x.me, [c, c]);
    if (picks.length === 2 && picks[0] === picks[1]) return false;
    return picks.length < 3 && !taken;
  }

  // ---------- Portada ----------
  const variantName = 'Variante de los campeones';
  const variantText = `${VARIANT.cards.map((id) => CARDS[id].name).join(' y ')} salen a la mesa desde el principio, y ${VARIANT.mentors.map((id) => MENTORS[id].name).join(' y ')} llegan más tarde.`;
  function home(message = '') {
    if (session) { session.close(false); session = null; }
    screen = 'home'; closeDialog();
    document.title = TITLE;
    const saved = S.saved();
    const code = Net.cleanCode(new URLSearchParams(location.hash.slice(1)).get('sala'));
    const name = esc(S.store.get('lumbral-nombre') || '');
    const fan = ['ballenube', 'zorralba', 'cornabosque', 'nebulon'].map((id) => `<div class="card" data-c="${CARDS[id].color}">${cardFace(CARDS[id])}</div>`).join('');
    app.innerHTML = `<main class="home">
      <section class="intro">
        <h1>${TITLE}</h1>
        <p>${LEAD}</p>
        <div class="fan" aria-hidden="true">${fan}</div>
      </section>
      <section class="start">
        ${message ? `<p class="notice" role="alert">${esc(message)}</p>` : ''}
        ${Tema.origin === 'prueba' ? '<div class="resume"><p>Estás viendo un diseño de prueba, solo en este navegador.</p><button class="btn" data-do="undesign">Quitarlo</button></div>' : ''}
        ${saved ? `<div class="resume"><p>Tienes ${saved.mode === 'host' ? `la sala <b>${esc(saved.code)}</b>` : 'una partida'} a medias.</p><button class="btn main" data-do="resume">Continuar</button><button class="btn text" data-do="forget">Descartar</button></div>` : ''}
        <label class="field">Tu nombre<input id="name" maxlength="14" autocomplete="nickname" value="${name}" placeholder="Por ejemplo, Alba"></label>
        <h2>Online</h2>
        ${code ? `<button class="btn main wide" data-do="join">Entrar en la sala ${code}</button>` : ''}
        <button class="btn ${code ? '' : 'main'} wide" data-do="host">Crear una sala</button>
        <form class="join" data-form="join"><label class="field">Código de sala<input id="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${code}" placeholder="ABCDE"></label><button class="btn">Unirse</button></form>
        <h2>En este dispositivo</h2>
        <form class="local" data-form="local">
          <label class="field">Personas<select id="humans"><option>1</option><option>2</option><option>3</option><option>4</option></select></label>
          <label class="field">Bots<select id="bots"><option>0</option><option selected>1</option><option>2</option><option>3</option></select></label>
          <button class="btn">Jugar</button>
          <label class="check"><input type="checkbox" id="variant">${variantName}</label>
        </form>
        <div class="row"><button class="btn text" data-do="rules">Leer las reglas</button><a class="btn text" href="disenador.html">Cambiar el aspecto</a></div>
      </section></main>`;
  }

  const handlers = { onChange: () => render(), onError: (why) => { busy = false; toast(why); render(); } };
  function open(make) {
    picks = []; giveBack = {}; busy = false; lastMarket = null; lastTurnKey = ''; endShown = false; screen = '';
    session = make();
    render();
  }
  function playerName() {
    const el = $('#name');
    const name = el ? el.value.trim() : S.store.get('lumbral-nombre') || '';
    if (name) S.store.set('lumbral-nombre', name);
    return name;
  }
  function setHash(code) { history.replaceState(null, '', code ? `#sala=${code}` : location.pathname + location.search); }
  function join(code) {
    if (code.length !== 5) { toast('El código tiene 5 letras.'); return; }
    const name = playerName();
    if (!name) { toast('Escribe tu nombre para entrar.'); $('#name').focus(); return; }
    setHash(code);
    open(() => S.guest({ code, name, ...handlers }));
  }
  function resume() {
    open(() => S.resume(handlers));
    const { code } = session.info();
    if (code) setHash(code);
  }

  // ---------- Sala de espera ----------
  function waiting(info) {
    screen = 'wait';
    const link = location.protocol.startsWith('http') ? `${location.origin}${location.pathname}#sala=${info.code}` : '';
    const status = { connecting: 'Conectando…', ready: '', offline: 'Sin conexión con el servidor. Reintentando…', busy: 'Recuperando la sala…', reconnecting: 'Se ha cortado. Reconectando…' }[info.netStatus] || '';
    const seats = info.seats.map((s, i) => `<li><span class="dot ${s.online ? 'on' : ''}"></span><span>${esc(s.name)}${i === info.you ? ' (tú)' : ''}</span>${info.owner && i > 0 ? `<button class="btn text" data-do="kick" data-i="${i}">Quitar</button>` : ''}</li>`).join('');
    const empty = Array.from({ length: Math.max(0, 4 - info.seats.length) }, () => '<li class="empty">Sitio libre</li>').join('');
    const problem = { missing: 'No hay ninguna sala abierta con ese código.', failed: 'No se pudo conectar con la sala. Revisa que quien la creó la tenga abierta.', refused: info.refused }[info.netStatus];
    app.innerHTML = problem ? `<main class="wait"><h1>Sala ${esc(info.code)}</h1><p class="notice" role="alert">${esc(problem)}</p>
        <div class="row">${info.netStatus === 'refused' ? '' : '<button class="btn main" data-do="retry">Reintentar</button>'}<button class="btn" data-do="leave">Volver al inicio</button></div></main>`
      : `<main class="wait"><p class="over">Código de la sala</p><h1 class="code">${esc(info.code)}</h1>
        ${info.owner ? `<p>Compártelo con quien vaya a jugar. Deja esta pestaña abierta: la partida vive aquí.</p>
          <div class="row">${link ? `<button class="btn" data-do="copy" data-text="${esc(link)}">Copiar enlace</button>` : `<button class="btn" data-do="copy" data-text="${esc(info.code)}">Copiar código</button>`}</div>`
    : `<p>${info.seats.length ? 'Ya estás dentro. Empezará quien creó la sala.' : 'Entrando en la sala…'}</p>`}
        ${status ? `<p class="status">${status}</p>` : ''}
        <ul class="seats">${seats}${empty}</ul>
        ${info.owner ? `<label class="check"><input type="checkbox" id="room-variant" ${info.variant ? 'checked' : ''}><span>${variantName}. <span class="hint">${variantText}</span></span></label>` : info.variant ? `<p class="hint">${variantName}: ${variantText}</p>` : ''}
        <div class="row">${info.owner ? `<button class="btn main" data-do="begin" ${info.seats.length < 2 ? 'disabled' : ''}>Empezar</button><button class="btn" data-do="bot" ${info.seats.length > 3 ? 'disabled' : ''}>Añadir un bot</button>` : ''}<button class="btn text" data-do="leave">Salir</button></div></main>`;
  }

  // ---------- Mesa ----------
  const REGIONS = ['head', 'strip', 'ancestors', 'market', 'bank', 'mentors', 'log', 'tray'];
  let cache = {};
  function mountTable() {
    screen = 'table'; cache = {};
    app.innerHTML = `<div class="table"><header id="r-head"></header><section id="r-strip" aria-label="Jugadores"></section>
      <section id="r-ancestors" aria-label="Ancestros"></section><section id="r-market" aria-label="Criaturas"></section>
      <section id="r-bank" aria-label="Banca de luces"></section>
      <aside><section id="r-mentors" aria-label="Mentores"></section><section id="r-log" aria-label="Historial"></section></aside>
      <section id="r-tray" aria-label="Tu zona"></section></div>`;
  }
  function paint(region, html) {
    if (cache[region] === html) return;
    cache[region] = html;
    const el = $(`#r-${region}`);
    const active = el.contains(document.activeElement) ? document.activeElement : null;
    const key = active && active.dataset.do ? `[data-do="${active.dataset.do}"]${active.dataset.id ? `[data-id="${active.dataset.id}"]` : ''}${active.dataset.c ? `[data-c="${active.dataset.c}"]` : ''}` : null;
    el.innerHTML = html;
    if (key) { const again = $(key, el); if (again) again.focus({ preventScroll: true }); }
  }

  const netNote = (info) => ({ offline: 'Sin servidor de salas', busy: 'Recuperando la sala…', connecting: 'Conectando…', reconnecting: 'Reconectando…' }[info.netStatus] || '');
  const parts = {
    head({ info, v }) {
      return `<span class="logo">${TITLE}</span>${info.code ? `<span class="tag">Sala ${esc(info.code)}</span>` : ''}
        <span class="tag">Ronda ${v.round}</span><span class="tag goal ${v.lastRound ? 'hot' : ''}">${v.lastRound ? 'Última ronda' : `Cierra a ${v.target}`}</span>
        ${netNote(info) ? `<span class="tag hot">${netNote(info)}</span>` : ''}
        <span class="grow"></span><button class="btn text" data-do="sound" aria-pressed="${sound}">Sonido: ${sound ? 'sí' : 'no'}</button><button class="btn text" data-do="rules">Reglas</button><button class="btn text" data-do="exit">Salir</button>`;
    },
    strip({ info, v, me }) {
      const now = E.actors(v);
      return v.players.map((p, i) => {
        const b = E.bonuses(p); const s = info.seats[i];
        const state = s.bot ? '' : s.auto ? 'juega un bot' : s.online ? '' : 'sin conexión';
        return `<div class="who ${now.includes(i) ? 'now' : ''} ${i === me ? 'me' : ''}">
          <button class="who-main" data-do="player" data-i="${i}" aria-label="Ver el equipo de ${esc(s.name)}">
            <span class="who-top"><span class="who-name">${esc(s.name)}</span><b class="score">${E.score(p)}</b></span>
            <span class="gems">${COLORS.map((c) => `<span class="gem" data-c="${c}"><b>${b[c]}</b><i>${p.tokens[c]}</i></span>`).join('')}<span class="gem" data-c="chispa"><b>★</b><i>${p.tokens[WILD]}</i></span></span>
            <span class="who-sub">${plural(p.team.length, 'criatura', 'criaturas')} · ${plural(p.reserves.length, 'reserva', 'reservas')}${p.mentor ? ` · ${MENTORS[p.mentor].name}` : ''}</span>
          </button>
          ${state ? `<span class="who-state">${state}${info.owner && info.mode === 'host' && i !== 0 ? `<button class="btn tiny" data-do="auto" data-i="${i}">${s.auto ? 'Quitar bot' : 'Que juegue un bot'}</button>` : ''}</span>` : ''}</div>`;
      }).join('');
    },
    ancestors({ v }) { return `<h2>Ancestros</h2><div class="scroller">${v.ancestors.map((id) => ancestorTile(id)).join('') || '<p class="hint">Todos han hecho ya su visita.</p>'}</div>`; },
    market(x) {
      const { v, me, p, mine, free } = x;
      if (v.phase === 'starter') {
        const hand = v.starters[me];
        return Array.isArray(hand) && mine ? `<div class="starter"><h2>${x.info.mode === 'local' && x.info.seats.filter((s) => !s.bot).length > 1 ? `${esc(p.name)}, elige` : 'Elige'} tu primera criatura</h2><p>Es gratis y ya cuenta para tu equipo. Su color te abarata las siguientes.</p><div class="starter-row">${hand.map((id) => `<button class="card" data-c="${CARDS[id].color}" data-do="starter" data-id="${id}" aria-label="${esc(cardLabel(CARDS[id]))}">${cardFace(CARDS[id])}</button>`).join('')}</div></div>`
          : '<div class="starter"><h2>Esperando a los demás</h2><p>Falta alguien por elegir su primera criatura.</p></div>';
      }
      return [2, 1, 0].map((lv) => {
        const n = v.decks[lv];
        const row = v.market[lv].map((id, slot) => {
          if (!id) return '<span class="card gap"></span>';
          const card = CARDS[id];
          const ok = !E.captureBan(p, card);
          const evo = ok && E.evolveSources(p, card).length > 0;
          const pay = ok && E.quote(v, me, id).affordable;
          const fresh = lastMarket && lastMarket[lv][slot] !== id;
          return cardButton(id, { cls: `${pay ? 'pay' : ''} ${evo ? 'evo' : ''} ${fresh ? 'fresh' : ''} ${mine ? '' : 'idle'}`, flag: evo ? '<span class="flag">Evoluciona</span>' : pay ? '<span class="flag">Te llega</span>' : '' });
        }).join('');
        return `<div class="mrow"><button class="deck" data-do="deck" data-lv="${lv}" ${n && free && !E.reserveBan(p) ? '' : 'disabled'} aria-label="Reservar a ciegas de fase ${ROMAN[lv + 1]}, quedan ${n}"><b>${ROMAN[lv + 1]}</b><span>${plural(n, 'carta', 'cartas')}</span><em>Reservar a ciegas</em></button>${row}</div>`;
      }).join('');
    },
    bank(x) {
      const { v } = x;
      return `<h2>Banca</h2><div class="lights">${COLORS.map((c) => { const n = picks.filter((y) => y === c).length; return `<button class="pick ${n ? 'on' : ''}" data-do="pick" data-c="${c}" ${canPick(x, c) || n ? '' : 'disabled'} aria-label="${COLOR_NAMES[c]}: quedan ${v.bank[c]}${n ? `, elegidas ${n}` : ''}">${light(c, v.bank[c] - n)}${n ? `<span class="plus">+${n}</span>` : ''}</button>`; }).join('')}<span class="pick still" title="${SPARK}: se consigue al reservar">${light(WILD, v.bank[WILD])}</span></div>`;
    },
    mentors({ v, me, free }) {
      return `<h2>Mentores <small>${v.mentorDeck} por llegar</small></h2><div class="scroller">${v.mentorRow.map((id, i) => {
        const m = MENTORS[id]; const checks = E.mentorChecks(v, me, id); const ok = E.canHire(v, me, id);
        return `<button class="mentor ${ok ? 'ok' : ''} ${free ? '' : 'idle'}" data-do="mentor" data-id="${id}"><img src="${Art.person(id)}" alt="" draggable="false"><span class="m-body"><span class="m-name">${m.name} <small>${m.job}</small></span><span class="m-text">${mentorRules(m)}</span><span class="m-need">${checks.map((c) => `<i class="${c.ok ? 'yes' : 'no'}">${c.text}</i>`).join('')}</span></span>${i === 0 && v.mentorDeck ? `<span class="next-out" title="Se marcha con la próxima campana">${Art.bell()}</span>` : ''}</button>`;
      }).join('')}</div>`;
    },
    log(x) { return `<h2>Historial</h2><ol>${[...x.v.log].reverse().slice(0, 30).map((l) => `<li>${logLine(x.v, l)}</li>`).join('')}</ol>`; },
    tray(x) {
      const { v, p, mine, ask } = x;
      if (v.phase === 'starter') return '';
      const byColor = COLORS.map((c) => p.team.filter((id) => CARDS[id].color === c)).filter((g) => g.length);
      const m = p.mentor && MENTORS[p.mentor];
      const discard = ask && ask.k === 'discard';
      return `<div class="turnbar ${mine ? 'mine' : ''}">${turnbar(x)}</div>
        <div class="mine-lights"><h2>Tus luces <small>${E.tokenCount(p)}/${E.tokenLimit(p)}</small></h2><div class="lights">${E.TOKENS.map((c) => { const n = giveBack[c] || 0; const b = c === WILD ? '' : `<i title="Bonos de tu equipo">+${E.bonuses(p)[c]}</i>`; return discard ? `<button class="pick ${n ? 'on' : ''}" data-do="give" data-c="${c}" ${p.tokens[c] - n > 0 && sum(giveBack) < ask.n ? '' : n ? '' : 'disabled'} aria-label="Devolver ${COLOR_NAMES[c]}">${light(c, p.tokens[c] - n)}${n ? `<span class="plus">−${n}</span>` : ''}</button>` : `<span class="own ${p.tokens[c] || (c !== WILD && E.bonuses(p)[c]) ? '' : 'zero'}">${light(c, p.tokens[c])}${b}</span>`; }).join('')}</div></div>
        <div class="team"><h2>Tu equipo <small>${E.score(p)} de fulgor${E.mentorPoints(p) ? `, +${E.mentorPoints(p)} al final` : ''}</small></h2><div class="scroller">${byColor.map((g) => `<div class="pile">${g.map((id) => mini(id)).join('')}</div>`).join('') || '<p class="hint">Aún no tienes criaturas.</p>'}${p.visits.map((id) => `<img class="visit" src="${Art.ancestor(ANCESTORS[id])}" alt="${ANCESTORS[id].name}" title="${ANCESTORS[id].name}: ${points(ANCESTORS[id].points)}">`).join('')}</div></div>
        <div class="reserve"><h2>Reservas <small>${p.reserves.length}/3</small></h2><div class="scroller">${p.reserves.map((r) => mini(r.card, `${E.captureBan(p, CARDS[r.card]) ? '' : E.evolveSources(p, CARDS[r.card]).length ? 'evo' : E.quote(v, x.me, r.card).affordable ? 'pay' : ''}`)).join('') || '<p class="hint">Vacío</p>'}</div></div>
        <div class="my-mentor"><h2>Tu mentor</h2>${m ? `<div class="mentor own-m"><img src="${Art.person(p.mentor)}" alt=""><span class="m-body"><span class="m-name">${m.name} <small>${m.job}</small></span><span class="m-text">${mentorRules(m)}</span>${x.free ? '<button class="btn tiny" data-do="dismiss">Despedir</button>' : ''}</span></div>` : '<p class="hint">Ninguno. Fíchalo cuando cumplas sus requisitos.</p>'}</div>`;
    },
  };

  function turnbar(x) {
    const { v, info, me, mine, ask, free } = x;
    if (v.phase === 'end') return `<p>Partida terminada.</p><button class="btn main" data-do="results">Ver resultado</button>`;
    if (!mine) {
      const who = info.seats[E.actors(v)[0]];
      return `<p>Turno de <b>${esc(who.name)}</b>${!who.bot && !who.online && !who.auto ? ', que se ha desconectado' : ''}.</p>`;
    }
    const many = info.mode === 'local' && info.seats.filter((s) => !s.bot).length > 1;
    const you = many ? `<b>${esc(info.seats[me].name)}</b>, ` : '';
    const cancel = picks.length ? '<button class="btn" data-do="clear">Borrar</button>' : '';
    if (ask && ask.k === 'lights') {
      const kind = [ask.same ? 'iguales' : ask.distinct ? 'de colores distintos' : '', ask.exclude ? `que no sean de ${COLOR_NAMES[ask.exclude]}` : ''].filter(Boolean).join(', ');
      const enough = ask.upTo || picks.length === ask.n;
      return `<p>${you}<b>elige ${ask.upTo ? 'hasta ' : ''}${plural(ask.n, 'luz', 'luces')}</b> de la banca${kind ? ` ${kind}` : ''}.</p><button class="btn main" data-do="take" ${enough && !busy ? '' : 'disabled'}>${ask.upTo && !picks.length ? 'No tomar' : 'Tomar'}</button>${cancel}`;
    }
    if (ask && ask.k === 'discard') return `<p>${you}<b>devuelve ${plural(ask.n, 'ficha', 'fichas')}</b>: toca tus luces.</p><button class="btn main" data-do="return" ${sum(giveBack) === ask.n && !busy ? '' : 'disabled'}>Devolver</button>${sum(giveBack) ? '<button class="btn" data-do="ungive">Borrar</button>' : ''}`;
    if (ask) return `<p>${you}<b>elige qué ancestro te visita</b>.</p><button class="btn main" data-do="visits">Elegir</button>`;
    if (free && picks.length) {
      const problem = E.takeProblem(v, me, picks);
      const swap = !problem && x.p.mentor === 'lia' && picks.length === 3 && v.bank[WILD] > 0
        ? `<span class="swap" role="group" aria-label="Cambiar una luz por ${SPARK}">${light(WILD)} por ${picks.map((c) => `<button class="pick ${spark === c ? 'on' : ''}" data-do="spark" data-c="${c}" aria-pressed="${spark === c}" aria-label="Cambiar ${COLOR_NAMES[c]} por ${SPARK}">${light(c)}</button>`).join('')}</span>` : '';
      return `<p>${problem ? esc(problem) : swap ? `${MENTORS.lia.name} te deja cambiar una por ${SPARK}.` : 'Listo para tomar estas luces.'}</p>${swap}<button class="btn main" data-do="take" ${problem || busy ? 'disabled' : ''}>${swap ? 'Tomar' : `Tomar ${plural(picks.length, 'luz', 'luces')}`}</button>${cancel}`;
    }
    if (!E.hasMove(v, me)) return `<p>${you}no puedes hacer nada este turno.</p><button class="btn main" data-do="pass">Pasar</button>`;
    return `<p>${you}<b>${many ? 'te toca' : 'Te toca'}</b>. Toma luces de la banca, toca una criatura o ficha a un mentor.</p>`;
  }

  function logLine(v, l) {
    const who = l.seat === undefined ? '' : `<b>${esc(v.players[l.seat].name)}</b>`;
    const lights = (cs) => cs.map((c) => light(c)).join('');
    const nm = (id) => CARDS[id].name;
    switch (l.k) {
      case 'starter': return `${who} empieza con ${nm(l.card)}`;
      case 'start': return `Empieza ${who}`;
      case 'take': return `${who} toma ${lights(l.colors)}`;
      case 'bonus': return `${who} toma además ${lights(l.colors)}`;
      case 'spark': return `${who} toma ${light(WILD)} de propina`;
      case 'reserve': return `${who} reserva ${l.card ? nm(l.card) : `a ciegas de fase ${ROMAN[l.stage]}`}${l.spark ? ` y toma ${light(WILD)}` : ''}`;
      case 'capture': return `${who} captura a ${nm(l.card)}${l.reserve ? ' de su reserva' : ''}`;
      case 'evolve': return `${who} evoluciona a ${nm(l.from)} en ${nm(l.card)}`;
      case 'hire': return `${who} ficha a ${MENTORS[l.mentor].name}`;
      case 'dismiss': return `${who} despide a ${MENTORS[l.mentor].name}`;
      case 'cycle': return `Suena la campana: se va ${MENTORS[l.out].name} y llega ${MENTORS[l.inn].name}`;
      case 'visit': return `${ANCESTORS[l.ancestor].name} visita a ${who}`;
      case 'discard': return `${who} devuelve ${plural(l.n, 'ficha', 'fichas')}`;
      case 'last': return `${who} llega a ${v.target}. Última ronda`;
      case 'pass': return `${who} pasa`;
      case 'end': return 'Fin de la partida';
      default: return '';
    }
  }

  // ---------- Diálogos ----------
  function showDialog(next) {
    dlg = next;
    drawDialog();
    if (!dialog.open) dialog.showModal();
  }
  function closeDialog() { dlg = null; if (dialog.open) dialog.close(); }
  function drawDialog() {
    if (!dlg) return;
    const html = dialogs[dlg.kind](dlg.kind === 'rules' ? null : ctx());
    if (html === null) { closeDialog(); return; }
    dialog.className = `dlg-${dlg.kind}`;
    dialog.innerHTML = `${html}${dlg.forced ? '' : '<button class="close" data-do="close" aria-label="Cerrar">×</button>'}`;
  }
  const dialogs = {
    rules: () => `<div class="rules-text">${LumbralRules}</div>`,
    card({ v, me, p, free }) {
      const card = CARDS[dlg.id];
      const where = E.locate(v, me, card.id);
      const owned = v.players.some((q) => q.team.includes(card.id));
      if (!where && !owned && !v.players.some((q) => q.reserves.some((r) => r.card === card.id))) return null;
      const line = [1, 2, 3].map((n) => Object.values(CARDS).filter((c) => c.family === card.family && c.stage === n)).filter((g) => g.length)
        .map((g) => g.map((c) => (c === card ? `<b>${c.name}</b>` : c.name)).join(' o '));
      const info = `<div class="d-info"><h2>${card.name}</h2><p class="chain">${line.length > 1 ? line.join(' › ') : 'No evoluciona'}</p>
        <p class="d-tags">${card.lineages.map((x) => lineage(x, true)).join('')}</p><p>Da 1 bono ${light(card.color)} ${COLOR_NAMES[card.color]}${card.points ? ` y <b>${points(card.points)}</b>` : ''}.</p>`;
      let act = '';
      if (where) {
        const q = E.quote(v, me, card.id);
        const ban = E.captureBan(p, card);
        const pay = dlg.pay || q.pay;
        const wilds = E.wildsIfPaying(v, me, card.id, pay);
        const ok = q.affordable && wilds <= p.tokens[WILD] && !(wilds && E.noWilds(p));
        const canSwap = q.affordable && p.tokens[WILD] > 0 && !E.noWilds(p) && COLORS.some((c) => q.pay[c] > 0);
        const net = sum(q.net);
        act += `<table class="bill"><thead><tr><th></th>${COLORS.filter((c) => card.cost[c]).map((c) => `<th>${light(c)}</th>`).join('')}</tr></thead><tbody>
          <tr><th>Coste</th>${COLORS.filter((c) => card.cost[c]).map((c) => `<td>${card.cost[c]}</td>`).join('')}</tr>
          <tr><th>Con tus bonos</th>${COLORS.filter((c) => card.cost[c]).map((c) => `<td>${q.net[c]}</td>`).join('')}</tr>
          <tr><th>Tienes</th>${COLORS.filter((c) => card.cost[c]).map((c) => `<td class="${p.tokens[c] < q.net[c] ? 'short' : ''}">${p.tokens[c]}</td>`).join('')}</tr></tbody></table>`;
        if (q.discount && net) act += `<p class="good">${MENTORS[p.mentor].name} te descuenta ${plural(q.discount, 'luz', 'luces')}.</p>`;
        if (free) {
          if (ban) act += `<p class="notice">${ban}</p>`;
          else {
            for (const from of E.evolveSources(p, card)) act += `<button class="btn main wide" data-do="evolve" data-id="${card.id}" data-from="${from}">Evolucionar gratis desde ${CARDS[from].name} ${light(CARDS[from].color)}</button>`;
            if (q.affordable) {
              const total = sum(pay) - (pay[WILD] || 0) + wilds;
              act += `<div class="paying"><span>Pagas</span>${total === 0 ? '<b>nada</b>' : COLORS.filter((c) => pay[c] || (canSwap && q.pay[c])).map((c) => `<span class="step">${canSwap ? `<button class="btn tiny" data-do="less" data-c="${c}" aria-label="Pagar una luz ${COLOR_NAMES[c]} con ${SPARK}" ${pay[c] > 0 && wilds < p.tokens[WILD] ? '' : 'disabled'}>−</button>` : ''}${light(c, pay[c])}${canSwap ? `<button class="btn tiny" data-do="more" data-c="${c}" aria-label="Pagar una luz ${COLOR_NAMES[c]} más" ${pay[c] < q.pay[c] ? '' : 'disabled'}>+</button>` : ''}</span>`).join('') + (wilds ? light(WILD, wilds) : '')}</div>`;
              act += `<button class="btn main wide" data-do="capture" data-id="${card.id}" ${ok && !busy ? '' : 'disabled'}>Capturar</button>`;
            } else act += `<p class="hint">Te faltan ${plural(q.missing, 'luz', 'luces')} para capturarla.</p>`;
          }
          if (where === 'market') { const why = E.reserveBan(p); act += `<button class="btn wide" data-do="reserve" data-id="${card.id}" ${why ? 'disabled' : ''}>${why ? esc(why) : `Reservar${v.bank[WILD] ? ` y tomar 1 ${SPARK}` : ''}`}</button>`; }
        }
      }
      return `<div class="d-card"><div class="card big" data-c="${card.color}">${cardFace(card)}</div>${info}${act}</div></div>`;
    },
    mentor({ v, me, p, free }) {
      const m = MENTORS[dlg.id];
      if (!v.mentorRow.includes(dlg.id)) return null;
      const checks = E.mentorChecks(v, me, dlg.id); const ok = E.canHire(v, me, dlg.id);
      return `<div class="d-card"><img class="portrait" src="${Art.person(dlg.id)}" alt=""><div class="d-info"><h2>${m.name}</h2><p class="chain">${m.job}</p><p class="m-text">${mentorRules(m)}</p>
        <ul class="checks">${checks.map((c) => `<li class="${c.ok ? 'yes' : 'no'}">${c.text}<span class="sr">${c.ok ? ', cumplido' : ', pendiente'}</span></li>`).join('')}</ul>
        ${free ? `<button class="btn main wide" data-do="hire" data-id="${dlg.id}" ${ok && !busy ? '' : 'disabled'}>${ok ? 'Fichar y tomar 1 luz' : 'Aún no cumples los requisitos'}</button>${ok && p.mentor ? `<p class="hint">Sustituirá a ${MENTORS[p.mentor].name}.</p>` : ''}` : ''}</div></div>`;
    },
    deck({ v }) { return `<h2>Reservar a ciegas</h2><p>Te llevas la primera carta del mazo de fase ${ROMAN[dlg.lv + 1]} sin enseñarla${v.bank[WILD] ? ` y tomas 1 ${SPARK}` : ''}. No se puede descartar.</p><div class="row"><button class="btn main" data-do="blind" data-lv="${dlg.lv}">Reservar</button><button class="btn" data-do="close">Cancelar</button></div>`; },
    player({ info, v }) {
      const p = v.players[dlg.i];
      return `<h2>${esc(info.seats[dlg.i].name)} <small>${E.score(p)} de fulgor</small></h2><div class="wrap">${p.team.map((id) => mini(id)).join('') || '<p class="hint">Sin criaturas todavía.</p>'}</div>
        <h3>Reservas</h3><div class="wrap">${p.reserves.map((r) => (r.card ? mini(r.card) : `<span class="mini back"><b>${ROMAN[r.stage]}</b></span>`)).join('') || '<p class="hint">Ninguna.</p>'}</div>
        ${p.visits.length ? `<h3>Visitas</h3><div class="wrap">${p.visits.map((id) => ancestorTile(id)).join('')}</div>` : ''}
        ${p.mentor ? `<h3>Mentor</h3><div class="mentor own-m"><img src="${Art.person(p.mentor)}" alt=""><span class="m-body"><span class="m-name">${MENTORS[p.mentor].name} <small>${MENTORS[p.mentor].job}</small></span><span class="m-text">${mentorRules(MENTORS[p.mentor])}</span></span></div>` : ''}`;
    },
    visit({ ask }) { return ask && ask.k === 'visit' ? `<h2>¿Quién te visita?</h2><p>Cumples lo que piden varios ancestros. Elige uno; los demás pueden venir en otro turno.</p><div class="wrap">${ask.options.map((id) => ancestorTile(id, 'button', `data-do="visit" data-id="${id}"`)).join('')}</div>` : null; },
    end({ info, v }) {
      if (v.phase !== 'end') return null;
      const { rows, winners } = v.result; const nm = (i) => esc(info.seats[i].name);
      return `<h2>${winners.length > 1 ? `Empate entre ${winners.map(nm).join(' y ')}` : `Gana ${nm(winners[0])}`}</h2><table class="result"><thead><tr><th></th><th>Equipo y visitas</th><th>Mentor</th><th>Total</th></tr></thead><tbody>${rows.map((r) => `<tr class="${winners.includes(r.seat) ? 'win' : ''}"><th>${nm(r.seat)}</th><td>${r.base}</td><td>${r.mentor ? `+${r.mentor}` : '0'}</td><td><b>${r.total}</b></td></tr>`).join('')}</tbody></table>
        <div class="row">${info.owner ? '<button class="btn main" data-do="again">Otra partida</button>' : '<p class="hint">Quien creó la sala puede empezar otra.</p>'}<button class="btn" data-do="close">Ver la mesa</button></div>`;
    },
    exit({ info }) { return `<h2>¿Salir de la partida?</h2><p>${info.mode === 'guest' ? 'Podrás volver con el mismo código y el mismo nombre.' : info.mode === 'host' ? 'Eres quien tiene la sala: los demás se quedarán esperando hasta que la abras otra vez desde este navegador.' : 'Podrás continuarla desde la portada.'}</p><div class="row"><button class="btn main" data-do="leave">Salir</button><button class="btn" data-do="close">Seguir jugando</button></div>`; },
  };

  // ---------- Pintado general ----------
  function render() {
    if (!session) return;
    const x = ctx();
    if (!x.v) { waiting(x.info); return; }
    if (screen !== 'table') { mountTable(); closeDialog(); }
    const { v, me, mine, ask } = x;
    // Al cambiar el momento de la partida se olvida lo que estaba a medio elegir.
    const key = `${v.logCount}|${v.phase}|${v.turn}|${ask ? ask.k : ''}|${me}`;
    if (key !== lastTurnKey) {
      picks = []; spark = null; giveBack = {}; busy = false;
      if (dlg && (dlg.kind === 'card' || dlg.kind === 'deck') && dlg.pay) dlg.pay = null;
      lastTurnKey = key;
      if (mine) notifyTurn(x);
    }
    if (v.phase !== 'end') endShown = false;
    document.title = mine ? `¡Te toca! · ${TITLE}` : TITLE;
    $('.table').dataset.phase = v.phase;
    REGIONS.forEach((r) => paint(r, parts[r](x)));
    lastMarket = v.market;
    if (ask && ask.k === 'visit' && !dlg) showDialog({ kind: 'visit' });
    if (v.phase === 'end' && !endShown) { endShown = true; showDialog({ kind: 'end' }); } else if (dlg) drawDialog();
  }

  let turnSeen = '';
  function notifyTurn({ v, info, me }) {
    const id = `${v.round}-${v.turn}-${me}-${v.phase}`;
    if (id === turnSeen) return;
    turnSeen = id;
    if (info.seats.length > 1 && v.phase === 'turn') chime();
  }
  let audio;
  function chime() {
    if (!sound) return;
    try {
      audio = audio || new AudioContext();
      [[660, 0], [990, 0.12]].forEach(([f, t]) => {
        const o = audio.createOscillator(); const g = audio.createGain(); const at = audio.currentTime + t;
        o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.09, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
        o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.5);
      });
    } catch { /* sin audio */ }
  }
  let toastTimer;
  function toast(text) {
    const el = $('#toast'); el.textContent = text; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
  }
  function act(action) {
    if (busy) return;
    busy = session.mode === 'guest';
    // Si la respuesta se pierde por un corte, no deja la mesa bloqueada.
    if (busy) setTimeout(() => { if (busy) { busy = false; render(); } }, 6000);
    closeDialog();
    session.act(action);
    if (busy) render();
  }

  // ---------- Clics ----------
  const clicks = {
    rules: () => showDialog({ kind: 'rules' }),
    close: () => closeDialog(),
    resume, forget() { S.forget(); home(); },
    host() {
      const name = playerName();
      if (!name) { toast('Escribe tu nombre para crear la sala.'); $('#name').focus(); return; }
      open(() => S.hostRoom({ name, ...handlers })); setHash(session.info().code);
    },
    join() { join(Net.cleanCode($('#code').value)); },
    begin: () => session.start(), again() { closeDialog(); session.start(); },
    bot: () => session.addBot(), kick: (d) => session.removeSeat(Number(d.i)), auto: (d) => session.toggleAuto(Number(d.i)),
    retry: () => session.retry(),
    leave() { setHash(''); home(); },
    exit: () => showDialog({ kind: 'exit' }),
    async copy(d) { try { await navigator.clipboard.writeText(d.text); toast('Copiado.'); } catch { toast(d.text); } },
    sound() { sound = !sound; S.store.set('lumbral-sonido', sound); render(); if (sound) chime(); },
    card: (d) => showDialog({ kind: 'card', id: d.id }),
    mentor: (d) => showDialog({ kind: 'mentor', id: d.id }),
    player: (d) => showDialog({ kind: 'player', i: Number(d.i) }),
    deck: (d) => showDialog({ kind: 'deck', lv: Number(d.lv) }),
    results: () => showDialog({ kind: 'end' }), visits: () => showDialog({ kind: 'visit' }),
    pick(d) {
      const x = ctx(); spark = null;
      if (canPick(x, d.c)) picks.push(d.c); else picks = picks.filter((c) => c !== d.c);
      render();
    },
    clear() { picks = []; spark = null; render(); },
    spark(d) { spark = spark === d.c ? null : d.c; render(); },
    take() { act({ type: ctx().ask ? 'lights' : 'take', colors: [...picks], ...(spark ? { swap: spark } : {}) }); },
    undesign() { S.store.del(Tema.KEY); location.reload(); },
    give(d) {
      const { p, ask } = ctx(); const n = giveBack[d.c] || 0;
      if (n < p.tokens[d.c] && sum(giveBack) < ask.n) giveBack[d.c] = n + 1; else delete giveBack[d.c];
      render();
    },
    ungive() { giveBack = {}; render(); },
    return: () => act({ type: 'discard', tokens: { ...giveBack } }),
    starter: (d) => act({ type: 'starter', card: d.id }),
    blind: (d) => act({ type: 'reserve', level: Number(d.lv) }),
    reserve: (d) => act({ type: 'reserve', card: d.id }),
    evolve: (d) => act({ type: 'evolve', card: d.id, from: d.from }),
    capture(d) { const pay = dlg.pay && Object.fromEntries(COLORS.map((c) => [c, dlg.pay[c] || 0])); act(pay ? { type: 'capture', card: d.id, pay } : { type: 'capture', card: d.id }); },
    less: (d) => swap(d.c, -1), more: (d) => swap(d.c, 1),
    hire: (d) => act({ type: 'hire', mentor: d.id }),
    dismiss: () => act({ type: 'dismiss' }), pass: () => act({ type: 'pass' }),
    visit: (d) => act({ type: 'visit', ancestor: d.id }),
  };
  function swap(c, n) {
    const { v, me } = ctx();
    const base = dlg.pay || E.quote(v, me, dlg.id).pay;
    dlg.pay = { ...base, [c]: base[c] + n };
    drawDialog();
  }
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-do]');
    if (el && !el.disabled) clicks[el.dataset.do](el.dataset);
    else if (ev.target === dialog) closeDialog();
  });
  dialog.addEventListener('close', () => { dlg = null; });
  document.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (ev.target.dataset.form === 'join') { join(Net.cleanCode($('#code').value)); return; }
    const humans = Number($('#humans').value); const bots = Number($('#bots').value);
    if (humans + bots < 2 || humans + bots > 4) { toast('Entre personas y bots tienen que ser de 2 a 4.'); return; }
    const first = playerName();
    const variant = $('#variant').checked;
    open(() => S.local({ names: Array.from({ length: humans }, (_, i) => (i === 0 ? first : '')), bots, variant, ...handlers }));
    session.start();
  });
  document.addEventListener('change', (ev) => { if (ev.target.id === 'room-variant') session.setVariant(ev.target.checked); });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'code') ev.target.value = Net.cleanCode(ev.target.value); });

  if (DEMO) { // muestra dentro del diseñador
    const scene = new URLSearchParams(location.hash.slice(1)).get('escena');
    if (scene === 'portada') { home(); return; }
    open(() => S.demo());
    if (scene === 'carta') showDialog({ kind: 'card', id: session.info().view.market[2].find(Boolean) });
    return;
  }

  // Al recargar la página se vuelve sola a la sala en la que estabas.
  const code = Net.cleanCode(new URLSearchParams(location.hash.slice(1)).get('sala'));
  const saved = S.saved();
  if (code && saved && saved.code === code) resume();
  else if (code && S.store.get('lumbral-nombre') && sessionStorage.getItem('lumbral-dentro') === code) { home(); join(code); } else home();
  window.addEventListener('pagehide', () => {
    const c = session && session.mode === 'guest' ? session.info().code : '';
    if (c) sessionStorage.setItem('lumbral-dentro', c); else sessionStorage.removeItem('lumbral-dentro');
  });
})();
