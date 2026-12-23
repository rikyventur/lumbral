// Conexión directa entre navegadores con PeerJS (WebRTC).
// Los mensajes viajan como texto JSON. Aquí no hay reglas del juego.
const LumbralNet = (() => {
  const PREFIX = 'lumbral-v3-';
  const PING = 4000;
  const LOST = 16000;
  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O, que se confunden con 1 y 0
  const MAX_IN = 4000;

  const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => LETTERS[n % LETTERS.length]).join('');
  const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  const newPeer = (id) => (id ? new Peer(id, { debug: 0, ...LumbralConfig.peer }) : new Peer({ debug: 0, ...LumbralConfig.peer }));

  // Vigila una conexión: avisa si el otro lado deja de responder.
  function wire(conn, { message, gone }) {
    let last = Date.now();
    let over = false;
    const end = () => { if (over) return; over = true; clearInterval(timer); gone(); };
    const timer = setInterval(() => {
      if (Date.now() - last > LOST) { conn.close(); end(); } else if (conn.open) conn.send('{"t":"ping"}');
    }, PING);
    conn.on('data', (raw) => {
      last = Date.now();
      if (typeof raw !== 'string') return;
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (msg && typeof msg === 'object' && msg.t !== 'ping') message(msg, raw.length);
    });
    conn.on('close', end);
    conn.on('error', end);
  }
  const send = (conn, msg) => { if (conn && conn.open) conn.send(JSON.stringify(msg)); };

  // Anfitrión: abre la sala y espera conexiones.
  function host(code, { status, message, gone }) {
    let peer;
    let closed = false;
    let retry;
    const open = () => {
      peer = newPeer(PREFIX + code);
      peer.on('open', () => status('ready'));
      peer.on('connection', (conn) => {
        wire(conn, { message: (m, size) => { if (size <= MAX_IN) message(conn, m); }, gone: () => gone(conn) });
      });
      peer.on('disconnected', () => {
        // Se cae la señalización, pero las partidas abiertas siguen vivas.
        if (closed || peer.destroyed) return;
        status('offline');
        retry = setTimeout(() => { if (!closed && !peer.destroyed) peer.reconnect(); }, 3000);
      });
      peer.on('error', (err) => {
        if (closed || err.type === 'peer-unavailable') return;
        // Tras recargar, el servidor tarda unos segundos en liberar el código.
        if (peer.destroyed || err.type === 'unavailable-id') {
          status(err.type === 'unavailable-id' ? 'busy' : 'offline');
          peer.destroy();
          clearTimeout(retry);
          retry = setTimeout(() => { if (!closed) open(); }, 3000);
        }
      });
    };
    open();
    return { send, close() { closed = true; clearTimeout(retry); peer.destroy(); } };
  }

  // Invitado: entra en la sala y se reconecta solo si se corta.
  function join(code, hello, { status, message }) {
    let peer;
    let conn;
    let closed = false;
    let everIn = false;
    let tries = 0;
    let timer;
    const again = () => {
      if (closed) return;
      clearTimeout(timer);
      if (!everIn && ++tries > 3) { status('failed'); return; }
      status(everIn ? 'reconnecting' : 'connecting');
      timer = setTimeout(open, everIn ? 2500 : 1500);
    };
    function open() {
      if (peer) peer.destroy();
      const mine = peer = newPeer();
      const guard = setTimeout(() => { if (mine === peer && !(conn && conn.open)) again(); }, 14000);
      mine.on('open', () => {
        conn = mine.connect(PREFIX + code, { reliable: true });
        conn.on('open', () => { clearTimeout(guard); everIn = true; tries = 0; status('ready'); send(conn, hello()); });
        wire(conn, { message, gone: () => { clearTimeout(guard); if (mine === peer) again(); } });
      });
      mine.on('error', (err) => {
        if (closed || mine !== peer) return;
        clearTimeout(guard);
        if (err.type === 'peer-unavailable' && !everIn) { status('missing'); return; }
        if (!(conn && conn.open)) again();
      });
    }
    status('connecting');
    open();
    return {
      send: (msg) => send(conn, msg),
      retry() { tries = 0; again(); },
      close() { closed = true; clearTimeout(timer); send(conn, { t: 'bye' }); setTimeout(() => peer && peer.destroy(), 200); },
    };
  }

  return { host, join, randomCode, cleanCode };
})();
