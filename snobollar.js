// snobollar.js – Snöbollskriget ❄️
// Värden (den som skapade rummet) räknar ut ALLT som händer: vem som springer var, vart snöbollarna flyger
// och vem som blir träffad. Ungefär 15 gånger i sekunden skickar värden en "bild" av läget till alla mobiler.
// Mobilerna ritar bara upp bilden och skickar tillbaka vart joysticken pekar och när man kastar.
const Snö = (() => {
  const B = 960, H = 600;                      // banans storlek
  const R = 18;                                // spelarnas storlek (radie)
  const FART = 200, BOLLFART = 540, RÄCKVIDD = 470;
  const MAXBOLLAR = 3, LADDTID = 0.75, KASTPAUS = 0.28, FRYSTID = 2, SKYDDTID = 1.2;
  const VÄGGAR = [[180, 110, 28, 150], [752, 340, 28, 150], [400, 282, 160, 30], [110, 450, 140, 26], [710, 124, 140, 26]]; // x, y, bredd, höjd
  const TRÄD = [[480, 100], [480, 500], [340, 520], [600, 90]], TRÄDR = 24; // granarna står så att man alltid får plats mellan dem och väggarna
  const FÄRGER = ['#ff4d6d', '#4dabff', '#3ddc84', '#ffb020', '#b06bff', '#ff7ad9', '#00d1c1', '#ff8a3d'];

  // ===================== Värdens del: räkna ut vad som händer =====================
  function iVägg(x, y, r) {
    for (const [vx, vy, vb, vh] of VÄGGAR) {
      const nx = Math.max(vx, Math.min(x, vx + vb)), ny = Math.max(vy, Math.min(y, vy + vh));
      if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return true;
    }
    for (const [tx, ty] of TRÄD) if ((x - tx) ** 2 + (y - ty) ** 2 < (TRÄDR + r) ** 2) return true;
    return false;
  }
  function knuffaUt(p) { knuffaEnGång(p); knuffaEnGång(p); } // två gånger, ifall man knuffas från ett hinder in i ett annat
  function knuffaEnGång(p) { // om spelaren hamnat i en vägg eller ett träd flyttas den ut
    for (const [vx, vy, vb, vh] of VÄGGAR) {
      const nx = Math.max(vx, Math.min(p.x, vx + vb)), ny = Math.max(vy, Math.min(p.y, vy + vh));
      const dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
      if (d >= R) continue;
      if (d === 0) { // mitt inne i väggen: ut åt närmaste kant
        const val = [[vx - R, p.y, p.x - vx], [vx + vb + R, p.y, vx + vb - p.x], [p.x, vy - R, p.y - vy], [p.x, vy + vh + R, vy + vh - p.y]].sort((a, b) => a[2] - b[2])[0];
        p.x = val[0]; p.y = val[1];
      } else { p.x = nx + dx / d * R; p.y = ny + dy / d * R; }
    }
    for (const [tx, ty] of TRÄD) {
      const dx = p.x - tx, dy = p.y - ty, d = Math.hypot(dx, dy) || 1;
      if (d < TRÄDR + R) { p.x = tx + dx / d * (TRÄDR + R); p.y = ty + dy / d * (TRÄDR + R); }
    }
    p.x = Math.max(R, Math.min(B - R, p.x)); p.y = Math.max(R, Math.min(H - R, p.y));
  }
  function friSikt(x1, y1, x2, y2) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 12);
    for (let i = 1; i < n; i++) if (iVägg(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, 3)) return false;
    return true;
  }
  function friPlats(r) {
    for (let i = 0; i < 50; i++) { const x = 60 + Math.random() * (B - 120), y = 60 + Math.random() * (H - 120); if (!iVägg(x, y, r + 12)) return [x, y]; }
    return [B / 2, H / 2 - 60];
  }

  function nyVärld(antal, tid) {
    const v = { kvar: tid, start: 3, spelare: [], bollar: [], saker: [], händ: [], sakTimer: 6, slut: false };
    for (let i = 0; i < antal; i++) {
      const vinkel = i / antal * Math.PI * 2 + 0.4;
      const p = { x: B / 2 + Math.cos(vinkel) * 390, y: H / 2 + Math.sin(vinkel) * 235, vx: 0, vy: 0, ammo: MAXBOLLAR, ladd: 0, paus: 0,
        fryst: 0, skydd: 0, träffar: 0, träffad: 0, stor: 0, fart: 0, rikt: vinkel + Math.PI };
      knuffaUt(p); v.spelare.push(p);
    }
    return v;
  }

  // Ett steg framåt i tiden. in = joystick för varje spelare, kast = [[spelarnummer, vinkel], …]
  function steg(v, dt, inp, kast) {
    if (v.slut) return;
    if (v.start > 0) { v.start -= dt; if (v.start <= 0) v.händ.push(['kör']); return; }
    v.kvar -= dt;
    if (v.kvar <= 0) { v.kvar = 0; v.slut = true; v.händ.push(['slut']); return; }
    const S = v.spelare;
    S.forEach((p, i) => {
      p.paus = Math.max(0, p.paus - dt); p.skydd = Math.max(0, p.skydd - dt); p.fart = Math.max(0, p.fart - dt);
      if (p.fryst > 0) { p.fryst -= dt; p.vx = p.vy = 0; if (p.fryst <= 0) { p.fryst = 0; p.skydd = SKYDDTID; } return; }
      if (p.ammo < MAXBOLLAR) { p.ladd += dt; if (p.ladd >= LADDTID) { p.ladd = 0; p.ammo++; } } else p.ladd = 0;
      const j = inp[i] || {}; let jx = +j.x || 0, jy = +j.y || 0; const l = Math.hypot(jx, jy);
      if (l > 1) { jx /= l; jy /= l; }
      const f = FART * (p.fart > 0 ? 1.55 : 1);
      p.vx = jx * f; p.vy = jy * f; p.x += p.vx * dt; p.y += p.vy * dt;
      if (l > 0.15) p.rikt = Math.atan2(jy, jx);
      knuffaUt(p);
    });
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { // spelare kan inte gå igenom varandra
      const a = S[i], b = S[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d < 2 * R) { const k = (2 * R - d) / 2; a.x -= dx / d * k; a.y -= dy / d * k; b.x += dx / d * k; b.y += dy / d * k; knuffaUt(a); knuffaUt(b); }
    }
    for (const [i, a] of kast) {
      const p = S[i];
      if (!p || p.fryst > 0 || p.ammo <= 0 || p.paus > 0 || !Number.isFinite(a)) continue;
      p.ammo--; p.paus = KASTPAUS; p.rikt = a; p.skydd = 0;
      const stor = p.stor > 0; if (stor) p.stor--;
      const fart = BOLLFART * (stor ? 0.85 : 1);
      v.bollar.push({ x: p.x + Math.cos(a) * (R + 4), y: p.y + Math.sin(a) * (R + 4), vx: Math.cos(a) * fart, vy: Math.sin(a) * fart,
        r: stor ? 13 : 7, ägare: i, liv: RÄCKVIDD / fart, stor });
      v.händ.push(['kast', Math.round(p.x), Math.round(p.y), i]);
    }
    v.bollar = v.bollar.filter(b => {
      for (let s = 0; s < 3; s++) { // flytta i små steg så att bollen inte flyger rakt igenom någon
        b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
        if (b.x < 0 || b.x > B || b.y < 0 || b.y > H) return false;
        if (iVägg(b.x, b.y, b.r * 0.6)) { v.händ.push(['poff', Math.round(b.x), Math.round(b.y)]); return false; }
        for (let j = 0; j < S.length; j++) {
          const p = S[j];
          if (j === b.ägare || p.fryst > 0 || p.skydd > 0) continue;
          if ((p.x - b.x) ** 2 + (p.y - b.y) ** 2 < (R + b.r) ** 2) {
            p.fryst = b.stor ? FRYSTID * 1.6 : FRYSTID; p.träffad++; S[b.ägare].träffar++;
            v.händ.push(['träff', Math.round(b.x), Math.round(b.y), j, b.ägare]);
            return false;
          }
        }
      }
      b.liv -= dt;
      if (b.liv <= 0) { v.händ.push(['poff', Math.round(b.x), Math.round(b.y)]); return false; }
      return true;
    });
    v.sakTimer -= dt;
    if (v.sakTimer <= 0) {
      v.sakTimer = 9;
      if (v.saker.length < 2) { const [x, y] = friPlats(20); v.saker.push({ x, y, typ: Math.random() < 0.5 ? 'stor' : 'fart' }); }
    }
    v.saker = v.saker.filter(s => {
      for (let i = 0; i < S.length; i++) {
        const p = S[i];
        if (p.fryst <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < R + 16) {
          if (s.typ === 'stor') p.stor = 3; else p.fart = 5;
          v.händ.push(['plock', i, s.typ]); return false;
        }
      }
      return true;
    });
  }

  // En robot bestämmer vad den vill göra
  function robot(v, i, dt) {
    const p = v.spelare[i];
    const m = p.ai || (p.ai = { kast: 1 + Math.random(), sida: Math.random() < 0.5 ? 1 : -1, byt: 1, fast: 0, koll: 0.6, sx: p.x, sy: p.y, fx: 0, fy: 0 });
    if (v.start > 0 || p.fryst > 0 || v.slut) return { in: { x: 0, y: 0 }, kast: null };
    m.kast -= dt; m.byt -= dt;
    if (m.byt <= 0) { m.byt = 1 + Math.random() * 1.5; m.sida *= -1; }
    let mål = null, bästD = 1e9;
    v.spelare.forEach((q, j) => { if (j === i || q.fryst > 0) return; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bästD) { bästD = d; mål = q; } });
    let jx = 0, jy = 0, kast = null;
    const sak = v.saker.find(s => Math.hypot(s.x - p.x, s.y - p.y) < 220);
    if (sak) { jx = sak.x - p.x; jy = sak.y - p.y; }
    else if (mål) {
      const dx = mål.x - p.x, dy = mål.y - p.y, d = bästD || 1;
      const fram = p.ammo === 0 ? -1 : d > 290 ? 1 : d < 170 ? -0.8 : 0;
      jx = dx / d * fram - dy / d * m.sida * 0.8; jy = dy / d * fram + dx / d * m.sida * 0.8;
      if (p.ammo > 0 && m.kast <= 0 && d < 430 && friSikt(p.x, p.y, mål.x, mål.y)) {
        const t = d / BOLLFART, tx = mål.x + mål.vx * t * 0.8, ty = mål.y + mål.vy * t * 0.8;
        kast = Math.atan2(ty - p.y, tx - p.x) + (Math.random() - 0.5) * 0.22;
        m.kast = 0.8 + Math.random() * 1.1;
      }
    } else { jx = B / 2 - p.x; jy = H / 2 - p.y; }
    m.koll -= dt;
    if (m.koll <= 0) { // har roboten fastnat? Då springer den åt ett annat håll en stund
      m.koll = 0.6;
      if (Math.hypot(p.x - m.sx, p.y - m.sy) < 15 && Math.hypot(jx, jy) > 0.3) { m.fast = 0.7; const a = Math.random() * 7; m.fx = Math.cos(a); m.fy = Math.sin(a); }
      m.sx = p.x; m.sy = p.y;
    }
    if (m.fast > 0) { m.fast -= dt; jx = m.fx; jy = m.fy; }
    const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
    return { in: { x: jx, y: jy }, kast };
  }

  // Bilden som skickas till alla mobiler (små tal så att det går snabbt över nätet)
  function bild(v) {
    const d = {
      k: Math.ceil(v.kvar), s: v.start > 0 ? Math.ceil(v.start) : 0,
      p: v.spelare.map(p => [Math.round(p.x), Math.round(p.y), p.ammo, p.fryst > 0 ? 1 : 0, p.skydd > 0 ? 1 : 0, p.träffar, p.stor, p.fart > 0 ? 1 : 0, Math.round(p.rikt * 100) / 100, p.träffad]),
      b: v.bollar.map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), b.r]),
      u: v.saker.map(s => [Math.round(s.x), Math.round(s.y), s.typ]),
      h: v.händ,
    };
    v.händ = [];
    return d;
  }

  // ===================== Mobilens del: rita och styra =====================
  let lager = null, duk, ctx, minIdx = -1, info = [], skickaIn = () => {}, skickaKast = () => {};
  let senaste = null, senastTid = 0, rafId = 0, visas = false, disp = [], partiklar = [], texter = [], körTid = 0, startTid = 0;
  let skala = 1, offX = 0, offY = 0, cw = 0, ch = 0, dpr = 1, mark = null, senastIn = { x: 0, y: 0, t: 0 }, ritadSist = 0;
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, använd: false }, tangent = {};
  const ljud = (f, t) => { if (typeof pip === 'function') pip(f, t); };

  function ritaMark() { // banan (snö, väggar, träd) ritas en gång till en egen bild – det går mycket snabbare
    mark = document.createElement('canvas'); mark.width = B; mark.height = H;
    const c = mark.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f4f9ff'); g.addColorStop(1, '#dfeefc');
    c.fillStyle = g; c.fillRect(0, 0, B, H);
    c.fillStyle = 'rgba(150,190,230,.25)';
    for (let i = 0; i < 260; i++) { c.beginPath(); c.arc((i * 137.5) % B, (i * 89.3 + (i % 7) * 31) % H, 1.5 + (i % 3), 0, 7); c.fill(); }
    for (const [x, y, b, h] of VÄGGAR) {
      c.fillStyle = 'rgba(60,100,150,.18)'; c.beginPath(); c.roundRect(x + 5, y + 7, b, h, 10); c.fill();
      c.fillStyle = '#cfe6ff'; c.strokeStyle = '#8fb9e6'; c.lineWidth = 3; c.beginPath(); c.roundRect(x, y, b, h, 10); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x + 3, y + 3, b - 6, Math.min(10, h / 3), 6); c.fill();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '54px system-ui, "Noto Color Emoji", sans-serif';
    for (const [x, y] of TRÄD) {
      c.fillStyle = 'rgba(60,100,150,.2)'; c.beginPath(); c.ellipse(x + 4, y + 22, 24, 9, 0, 0, 7); c.fill();
      c.fillText('🌲', x, y);
    }
    c.strokeStyle = '#9cc4ee'; c.lineWidth = 6; c.strokeRect(3, 3, B - 6, H - 6);
  }

  function storlek() {
    if (!duk) return;
    dpr = window.devicePixelRatio || 1; cw = lager.clientWidth; ch = lager.clientHeight;
    duk.width = Math.round(cw * dpr); duk.height = Math.round(ch * dpr);
    skala = Math.min(cw / B, ch / H); offX = (cw - B * skala) / 2; offY = (ch - H * skala) / 2;
  }
  const tillBana = (x, y) => [(x - offX) / skala, (y - offY) / skala];

  function ned(e) {
    e.preventDefault();
    if (e.pointerType !== 'mouse' && joy.id === null && e.clientX < cw * 0.38 && e.clientY > ch * 0.42) {
      joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; joy.använd = true;
      try { duk.setPointerCapture(e.pointerId); } catch (x) {}
      return;
    }
    kasta(...tillBana(e.clientX, e.clientY));
  }
  function flytta(e) {
    if (e.pointerId !== joy.id) return;
    const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, l = Math.hypot(dx, dy), max = 55;
    const k = l > max ? max / l : 1; joy.x = dx * k / max; joy.y = dy * k / max;
  }
  function upp(e) { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; } }
  function kasta(ax, ay) {
    if (minIdx < 0 || !senaste || !disp[minIdx]) return;
    const jag = senaste.p[minIdx]; if (jag[3] || jag[2] <= 0 || senaste.s > 0) return;
    const p = disp[minIdx]; skickaKast(Math.round(Math.atan2(ay - p.y, ax - p.x) * 1000) / 1000); ljud(520, 0.06);
  }
  const TANGENTER = { ArrowLeft: 'v', a: 'v', A: 'v', ArrowRight: 'h', d: 'h', D: 'h', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'n', s: 'n', S: 'n' };
  function tNer(e) { const t = TANGENTER[e.key]; if (t) { tangent[t] = true; e.preventDefault(); } }
  function tUpp(e) { const t = TANGENTER[e.key]; if (t) tangent[t] = false; }
  function joystick() {
    let x = joy.x, y = joy.y;
    if (joy.id === null) { x = (tangent.h ? 1 : 0) - (tangent.v ? 1 : 0); y = (tangent.n ? 1 : 0) - (tangent.u ? 1 : 0); }
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  }
  function skickaJoy() {
    if (minIdx < 0) return;
    const j = joystick(), nu = performance.now();
    const ändrad = Math.abs(j.x - senastIn.x) > 0.04 || Math.abs(j.y - senastIn.y) > 0.04;
    if ((ändrad && nu - senastIn.t > 45) || nu - senastIn.t > 1000) { senastIn = { x: j.x, y: j.y, t: nu }; skickaIn(j.x, j.y); }
  }

  function visa(behållare, idx, spelarInfo, inFn, kastFn) {
    if (visas) göm();
    lager = behållare; minIdx = idx; info = spelarInfo; skickaIn = inFn; skickaKast = kastFn;
    lager.innerHTML = `<canvas></canvas><button class="grå liten arena-hel">⛶ Helskärm</button>`;
    lager.classList.remove('dold');
    duk = lager.querySelector('canvas'); ctx = duk.getContext('2d');
    lager.querySelector('.arena-hel').onclick = async () => {
      try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) {}
      setTimeout(storlek, 300);
    };
    if (!mark) ritaMark();
    storlek();
    addEventListener('resize', storlek); addEventListener('keydown', tNer); addEventListener('keyup', tUpp);
    duk.addEventListener('pointerdown', ned); duk.addEventListener('pointermove', flytta);
    duk.addEventListener('pointerup', upp); duk.addEventListener('pointercancel', upp);
    duk.addEventListener('contextmenu', e => e.preventDefault());
    visas = true; senaste = null; disp = []; partiklar = []; texter = []; joy.id = null; joy.använd = false; startTid = performance.now();
    senastIn = { x: 0, y: 0, t: 0 }; for (const k in tangent) tangent[k] = false;
    loopa();
  }
  function göm() {
    if (!visas) return;
    visas = false; cancelAnimationFrame(rafId);
    removeEventListener('resize', storlek); removeEventListener('keydown', tNer); removeEventListener('keyup', tUpp);
    lager.classList.add('dold'); lager.innerHTML = ''; duk = ctx = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function puff(x, y, antal, färg) {
    for (let i = 0; i < antal; i++) { const a = Math.random() * 7, f = 40 + Math.random() * 140; partiklar.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, liv: 0.5 + Math.random() * 0.3, färg }); }
  }
  function ta(d) { // en ny bild har kommit från värden
    senaste = d; senastTid = performance.now();
    if (disp.length !== d.p.length) disp = d.p.map(p => ({ x: p[0], y: p[1] }));
    for (const h of d.h) {
      if (h[0] === 'kast' && h[3] !== minIdx) ljud(420, 0.05);
      else if (h[0] === 'poff') puff(h[1], h[2], 6, '#ffffff');
      else if (h[0] === 'träff') {
        puff(h[1], h[2], 16, '#ffffff');
        const s = d.p[h[4]]; if (s) texter.push({ x: s[0], y: s[1] - 40, text: '+1', liv: 1, färg: '#2a8a3a' });
        if (h[3] === minIdx) { ljud(150, 0.4); if (navigator.vibrate) navigator.vibrate(200); }
        else if (h[4] === minIdx) { ljud(988, 0.12); setTimeout(() => ljud(1319, 0.15), 90); }
        else ljud(300, 0.1);
      }
      else if (h[0] === 'plock') {
        const p = d.p[h[1]]; if (p) texter.push({ x: p[0], y: p[1] - 40, text: h[2] === 'stor' ? '🌨️ Jättebollar!' : '⚡ Fart!', liv: 1.4, färg: '#1a4a8a' });
        ljud(h[1] === minIdx ? 1200 : 700, 0.15);
      }
      else if (h[0] === 'kör') { körTid = performance.now(); ljud(1047, 0.35); }
      else if (h[0] === 'slut') { ljud(660, 0.2); setTimeout(() => ljud(523, 0.4), 200); }
    }
  }

  function loopa() { if (!visas) return; rafId = requestAnimationFrame(loopa); rita(); }
  function rita() {
    if (!ctx) return;
    const nu = performance.now(), dt = Math.min(0.05, (nu - (ritadSist || nu)) / 1000); ritadSist = nu;
    skickaJoy();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0b1e33'; ctx.fillRect(0, 0, cw, ch);
    ctx.save(); ctx.translate(offX, offY); ctx.scale(skala, skala);
    ctx.drawImage(mark, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const d = senaste;
    if (d) {
      for (const [x, y, typ] of d.u) { // sakerna man kan plocka upp
        const gung = Math.sin(nu / 250) * 4;
        ctx.fillStyle = typ === 'stor' ? 'rgba(77,171,255,.3)' : 'rgba(255,210,63,.4)';
        ctx.beginPath(); ctx.arc(x, y + gung, 20, 0, 7); ctx.fill();
        ctx.font = '26px system-ui, "Noto Color Emoji", sans-serif'; ctx.fillText(typ === 'stor' ? '🌨️' : '⚡', x, y + gung);
      }
      const mjuk = 1 - Math.exp(-dt * 16);
      d.p.forEach((p, i) => {
        const dp = disp[i] || (disp[i] = { x: p[0], y: p[1] });
        dp.x += (p[0] - dp.x) * mjuk; dp.y += (p[1] - dp.y) * mjuk;
        const x = dp.x, y = dp.y, fryst = p[3], skydd = p[4], färg = FÄRGER[i % FÄRGER.length], jag = i === minIdx;
        ctx.fillStyle = 'rgba(40,80,130,.22)'; ctx.beginPath(); ctx.ellipse(x + 3, y + R - 2, R, R * 0.4, 0, 0, 7); ctx.fill();
        if (skydd && Math.floor(nu / 120) % 2) ctx.globalAlpha = 0.45;
        if (p[6] > 0) { ctx.strokeStyle = 'rgba(77,171,255,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, R + 7, 0, 7); ctx.stroke(); }
        ctx.fillStyle = fryst ? '#bfe3ff' : färg; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
        ctx.strokeStyle = jag ? '#ffd23f' : '#fff'; ctx.lineWidth = jag ? 4 : 2.5; ctx.stroke();
        if (!fryst) { // en liten pil som visar åt vilket håll man tittar
          const a = p[8]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (R + 5), y + Math.sin(a) * (R + 5), 3.5, 0, 7); ctx.fill();
        }
        ctx.font = (fryst ? 34 : 24) + 'px system-ui, "Noto Color Emoji", sans-serif';
        ctx.fillText(fryst ? '⛄' : (info[i] ? info[i].emoji : '🙂'), x, y + 1);
        ctx.globalAlpha = 1;
        if (p[7]) { ctx.font = '16px system-ui, "Noto Color Emoji", sans-serif'; ctx.fillText('⚡', x + R, y - R); }
        ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = jag ? '#b37a00' : '#234';
        ctx.fillText((jag ? '⭐ ' : '') + (info[i] ? info[i].namn : '?') + ' · ' + p[5], x, y - R - 11);
        for (let k = 0; k < 3; k++) { // snöbollar man har kvar
          ctx.fillStyle = k < p[2] ? '#fff' : 'rgba(255,255,255,.25)'; ctx.strokeStyle = 'rgba(40,80,130,.5)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(x - 10 + k * 10, y + R + 9, 3.5, 0, 7); ctx.fill(); ctx.stroke();
        }
      });
      const sen = Math.min(0.12, (nu - senastTid) / 1000);
      for (const [x, y, vx, vy, r] of d.b) { // snöbollarna flyger vidare lite mellan bilderna så att de rör sig mjukt
        const bx = x + vx * sen, by = y + vy * sen;
        ctx.fillStyle = 'rgba(40,80,130,.2)'; ctx.beginPath(); ctx.arc(bx + 4, by + 8, r * 0.8, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3f74b0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, r + 1, 0, 7); ctx.fill(); ctx.stroke();
      }
    }
    partiklar = partiklar.filter(p => {
      p.liv -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
      ctx.globalAlpha = Math.max(0, p.liv * 1.6); ctx.fillStyle = p.färg; ctx.strokeStyle = '#9cc4ee';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill(); ctx.stroke(); return p.liv > 0;
    });
    ctx.globalAlpha = 1;
    texter = texter.filter(t => {
      t.liv -= dt; t.y -= 30 * dt; ctx.globalAlpha = Math.min(1, t.liv * 2);
      ctx.font = 'bold 20px system-ui, "Noto Color Emoji", sans-serif'; ctx.fillStyle = t.färg; ctx.fillText(t.text, t.x, t.y); return t.liv > 0;
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    // ---- Det som ligger ovanpå: tid, poäng, nedräkning, joystick ----
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (d) {
      const k = d.k;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(cw / 2 - 52, 6, 104, 34, 12); ctx.fill();
      ctx.fillStyle = k <= 10 ? '#ff6b6b' : '#fff'; ctx.font = 'bold 20px system-ui, "Noto Color Emoji", sans-serif';
      ctx.fillText(`⏱️ ${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}`, cw / 2, 24);
      const lista = d.p.map((p, i) => [i, p[5]]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      ctx.textAlign = 'left'; ctx.font = 'bold 14px system-ui, "Noto Color Emoji", sans-serif';
      lista.forEach(([i, t], r) => {
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(6, 6 + r * 26, 116, 22, 8); ctx.fill();
        ctx.fillStyle = i === minIdx ? '#ffd23f' : '#fff';
        ctx.fillText(`${['🥇', '🥈', '🥉', '4.'][r]} ${info[i] ? info[i].emoji + ' ' + info[i].namn.slice(0, 7) : '?'} ${t}`, 12, 17 + r * 26);
      });
      ctx.textAlign = 'center';
      if (d.s > 0 || nu - körTid < 800) {
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, ch / 2 - 60, cw, 120);
        ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 80px system-ui, sans-serif';
        ctx.fillText(d.s > 0 ? String(d.s) : 'KÖR! ❄️', cw / 2, ch / 2 + 4);
      }
      if (minIdx >= 0 && d.p[minIdx] && d.p[minIdx][3]) {
        ctx.fillStyle = '#fff'; ctx.font = 'bold 24px system-ui, "Noto Color Emoji", sans-serif'; ctx.fillText('⛄ Du blev träffad! Vänta…', cw / 2, ch - 30);
      }
    } else { ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.fillText('Laddar snöbollar… ❄️', cw / 2, ch / 2); }
    if (minIdx < 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.fillText('👀 Du tittar på – du är med nästa gång!', cw / 2, ch - 20); }
    if (joy.id !== null) {
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 55, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,210,63,.8)'; ctx.beginPath(); ctx.arc(joy.ox + joy.x * 55, joy.oy + joy.y * 55, 24, 0, 7); ctx.fill();
    } else if (minIdx >= 0 && nu - startTid < 12000) { // tips de första sekunderna
      const tryck = matchMedia('(pointer: coarse)').matches;
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.font = 'bold 15px system-ui, "Noto Color Emoji", sans-serif';
      const text = tryck ? '🕹️ Håll fingret nere till vänster för att gå · 👆 Tryck på banan för att kasta' : '⌨️ WASD eller piltangenterna = gå · 🖱️ Klicka = kasta';
      const b = ctx.measureText(text).width + 24; ctx.beginPath(); ctx.roundRect(cw / 2 - b / 2, ch - 64, b, 28, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(text, cw / 2, ch - 50);
      if (tryck && !joy.använd) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(90, ch - 100, 50, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (ch > cw * 1.1) { ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui, "Noto Color Emoji", sans-serif'; ctx.fillText('📱↔️ Vänd mobilen på sidan – då blir banan större!', cw / 2, offY - 20 > 50 ? offY - 20 : ch - 90); }
  }

  return { nyVärld, steg, robot, bild, visa, göm, ta, FÄRGER, _rita: rita, _iVägg: iVägg };
})();
