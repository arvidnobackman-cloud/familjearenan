// grenar.js – alla grenar (minispel) i Familjens OS 🏆
// Varje gren har:
//   namn, emoji, hur  – vad den heter och hur man gör
//   max               – hur många sekunder den tar som mest
//   bättre(v)         – gör om resultatet till ett tal där HÖGRE är bättre (så man kan jämföra alla)
//   visa(v)           – hur resultatet skrivs ut
//   bot()             – vilket resultat en robot får
//   spela(ruta, klar, live) – startar grenen i "ruta". Den anropar klar(resultat) när den är slut,
//                       och live(tal) för att visa de andra hur det går just nu.
//                       Den lämnar tillbaka en funktion som stänger av grenen om man måste avbryta.
const GRENAR = (() => {
  const komma = (t, d = 2) => t.toFixed(d).replace('.', ',');
  const mellan = (a, b) => a + Math.random() * (b - a);
  const heltal = (a, b) => Math.floor(mellan(a, b + 1));
  const ljud = (f, t) => { if (typeof pip === 'function') pip(f, t); };
  const skaka = () => { if (navigator.vibrate) navigator.vibrate(60); };
  const G = {};

  // ⏱️ Stoppa klockan på exakt 10 sekunder
  G.tio = {
    namn: 'Exakt 10 sekunder', emoji: '⏱️', max: 25,
    hur: 'Tryck STOPP när du tror att exakt 10 sekunder har gått. Klockan försvinner efter 3 sekunder – sen får du räkna i huvudet!',
    bättre: v => -Math.round(Math.abs(v - 10) * 100),
    visa: v => `${komma(v)} s (${komma(Math.abs(v - 10))} ifrån)`,
    bot: () => Math.round((10 + (Math.random() - 0.5) * 2.4) * 100) / 100,
    spela(r, klar) {
      r.innerHTML = `<div class="jättetext" data-g="tid">0,0</div><div class="text" data-g="tips">Räkna tyst i huvudet…</div>
        <button class="jätteknapp" data-g="knapp">✋ STOPP!</button>`;
      const q = s => r.querySelector(`[data-g="${s}"]`);
      const t0 = performance.now(); let slut = false;
      const id = setInterval(() => {
        const t = (performance.now() - t0) / 1000;
        q('tid').textContent = t < 3 ? komma(t, 1) : '🤫 ?';
        if (t > 20) stopp();
      }, 50);
      function stopp() {
        if (slut) return; slut = true; clearInterval(id);
        const t = Math.round((performance.now() - t0) / 10) / 100, fel = Math.abs(t - 10);
        q('tid').textContent = komma(t) + ' s'; q('knapp').disabled = true;
        q('tips').textContent = fel < 0.1 ? 'WOW! Nästan perfekt! 🤯' : fel < 0.5 ? 'Riktigt nära! 👏' : fel < 1.5 ? 'Inte illa! 🙂' : 'Hoppsan! 😅';
        ljud(fel < 0.5 ? 1047 : 440, 0.2);
        klar(t);
      }
      q('knapp').addEventListener('pointerdown', e => { e.preventDefault(); stopp(); });
      return () => { slut = true; clearInterval(id); };
    },
  };

  // 👆 Tryck så många gånger du kan
  G.snabb = {
    namn: 'Snabbaste fingret', emoji: '👆', max: 8,
    hur: 'Tryck på den stora knappen så många gånger du bara kan på 6 sekunder!',
    bättre: v => v, visa: v => `${v} tryck`, bot: () => heltal(28, 48),
    spela(r, klar, live) {
      r.innerHTML = `<div class="jättetext" data-g="antal">0</div><div class="text" data-g="tid">6,0 s kvar</div>
        <button class="jätteknapp rund" data-g="knapp">👆</button>`;
      const q = s => r.querySelector(`[data-g="${s}"]`);
      let n = 0, slut = false; const t0 = performance.now();
      q('knapp').addEventListener('pointerdown', e => {
        e.preventDefault(); if (slut) return;
        n++; q('antal').textContent = n; live(n); if (n % 5 === 0) ljud(500 + n * 8, 0.05);
      });
      const id = setInterval(() => {
        const kvar = 6 - (performance.now() - t0) / 1000;
        if (kvar > 0) { q('tid').textContent = komma(kvar, 1) + ' s kvar'; return; }
        slut = true; clearInterval(id); q('tid').textContent = 'Tiden är slut! ⏰'; q('knapp').disabled = true; ljud(880, 0.3); klar(n);
      }, 50);
      return () => { slut = true; clearInterval(id); };
    },
  };

  // ⚡ Reaktion – tryck när det blir grönt
  G.reaktion = {
    namn: 'Blixtsnabb reaktion', emoji: '⚡', max: 25,
    hur: 'Vänta tills rutan blir GRÖN – tryck då så snabbt du kan! Du får 3 försök och det bästa räknas. Trycker du för tidigt blir det tjuvstart!',
    bättre: v => -v, visa: v => `${v} ms`, bot: () => heltal(260, 430),
    spela(r, klar, live) {
      r.innerHTML = `<div class="text" data-g="info">Försök 1 av 3</div><div class="reaktionsruta" data-g="ruta">Vänta…</div><div class="text" data-g="tider" style="margin-top:8px"></div>`;
      const q = s => r.querySelector(`[data-g="${s}"]`), ruta = q('ruta');
      let försök = 0, läge = 'paus', grönTid = 0, timer = null, slut = false; const tider = [];
      function nytt() {
        if (slut) return;
        if (försök >= 3) {
          slut = true; const bäst = Math.min(...tider);
          ruta.className = 'reaktionsruta'; ruta.textContent = `Bästa: ${bäst} ms`; klar(bäst); return;
        }
        försök++; q('info').textContent = `Försök ${försök} av 3`;
        läge = 'vänta'; ruta.className = 'reaktionsruta röd'; ruta.textContent = 'Vänta… 🔴';
        timer = setTimeout(() => { läge = 'grön'; grönTid = performance.now(); ruta.className = 'reaktionsruta grön'; ruta.textContent = 'TRYCK! 🟢'; }, mellan(1300, 3800));
      }
      ruta.addEventListener('pointerdown', e => {
        e.preventDefault(); if (slut) return;
        if (läge === 'vänta') { clearTimeout(timer); tider.push(999); ljud(180, 0.3); skaka(); ruta.textContent = 'Tjuvstart! 😬'; }
        else if (läge === 'grön') { const ms = Math.round(performance.now() - grönTid); tider.push(ms); ljud(880, 0.1); ruta.textContent = ms + ' ms'; }
        else return;
        läge = 'paus'; ruta.className = 'reaktionsruta'; live(Math.min(...tider));
        q('tider').textContent = tider.map(t => t === 999 ? 'tjuvstart' : t + ' ms').join(' · ');
        timer = setTimeout(nytt, 1200);
      });
      nytt();
      return () => { slut = true; clearTimeout(timer); };
    },
  };

  // 🥤 Skaka mobilen (eller gnugga på skärmen)
  G.skaka = {
    namn: 'Skakmästaren', emoji: '🥤', max: 9,
    hur: 'Skaka mobilen så mycket du kan i 6 sekunder! (Håll i den ordentligt! 😅) Har du ingen skakmätare, t.ex. på en dator, gnuggar du fingret eller musen fram och tillbaka på rutan.',
    bättre: v => v, visa: v => `${v} skak`, bot: () => heltal(18, 34),
    förbered() { // iPhone vill att man frågar om lov innan man får läsa skakmätaren
      try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {}); } catch (e) {}
    },
    spela(r, klar, live) {
      r.innerHTML = `<div class="jättetext" data-g="antal">0</div><div class="text" data-g="tid">6,0 s kvar</div>
        <div class="gnuggruta" data-g="ruta"><span data-g="burk" class="burk">🥤</span><div class="text">Skaka! (eller gnugga här)</div></div>`;
      const q = s => r.querySelector(`[data-g="${s}"]`);
      let n = 0, slut = false, uppe = false, senX = null, riktn = 0, sträcka = 0; const t0 = performance.now();
      const räkna = () => {
        if (slut) return; n++; q('antal').textContent = n; live(n);
        q('burk').style.transform = `rotate(${n % 2 ? 28 : -28}deg)`; if (n % 4 === 0) ljud(300 + (n % 12) * 30, 0.04);
      };
      const rörelse = e => { // skakmätaren: räkna varje gång rycket blir riktigt stort
        const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
        const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
        if (!uppe && m > 22) { uppe = true; räkna(); } else if (uppe && m < 14) uppe = false;
      };
      addEventListener('devicemotion', rörelse);
      const ruta = q('ruta');
      ruta.addEventListener('pointermove', e => { // gnugga: räkna varje gång man byter håll
        if (e.pointerType === 'mouse' && e.buttons === 0 && senX === null) { senX = e.clientX; return; }
        if (senX === null) { senX = e.clientX; return; }
        const dx = e.clientX - senX; senX = e.clientX;
        const håll = Math.sign(dx);
        if (håll && håll !== riktn) { if (sträcka > 30) räkna(); riktn = håll; sträcka = 0; }
        sträcka += Math.abs(dx);
      });
      ruta.addEventListener('pointerup', () => { senX = null; });
      const id = setInterval(() => {
        const kvar = 6 - (performance.now() - t0) / 1000;
        if (kvar > 0) { q('tid').textContent = komma(kvar, 1) + ' s kvar'; return; }
        stäng(); q('tid').textContent = 'Tiden är slut! ⏰'; ljud(880, 0.3); klar(n);
      }, 50);
      function stäng() { slut = true; clearInterval(id); removeEventListener('devicemotion', rörelse); }
      return stäng;
    },
  };

  // ⭕ Rita en så rund cirkel som möjligt
  function rundhet(pts) { // 0–100: hur rund är cirkeln?
    if (pts.length < 15) return 0;
    let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x; cy += y; } cx /= pts.length; cy /= pts.length;
    const radier = pts.map(([x, y]) => Math.hypot(x - cx, y - cy));
    const R = radier.reduce((a, b) => a + b, 0) / radier.length;
    if (R < 25) return 0;
    const sd = Math.sqrt(radier.reduce((a, r) => a + (r - R) ** 2, 0) / radier.length);
    let varv = 0; // hur många varv gick man runt mitten?
    for (let i = 1; i < pts.length; i++) {
      let d = Math.atan2(pts[i][1] - cy, pts[i][0] - cx) - Math.atan2(pts[i - 1][1] - cy, pts[i - 1][0] - cx);
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; varv += d;
    }
    varv = Math.abs(varv) / (2 * Math.PI);
    const glapp = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) / R;
    const s = 100 * (1 - (sd / R) * 2.8) * Math.min(1, varv) ** 3 - Math.max(0, glapp - 0.15) * 15 - Math.max(0, varv - 1.15) * 40;
    return Math.round(Math.max(0, Math.min(99.9, s)) * 10) / 10;
  }
  G.cirkel = {
    namn: 'Rundaste cirkeln', emoji: '⭕', max: 27,
    hur: 'Rita en så perfekt cirkel du kan med fingret (eller musen) – i ett enda drag! Du har 3 försök på 20 sekunder, det bästa räknas.',
    bättre: v => v, visa: v => `${komma(v, 1)} % rund`, bot: () => Math.round(mellan(62, 93) * 10) / 10,
    spela(r, klar, live) {
      const S = Math.max(200, Math.min(340, innerWidth - 60)), dpr = window.devicePixelRatio || 1;
      r.innerHTML = `<div class="text" data-g="info">Försök 1 av 3</div>
        <canvas data-g="duk" class="ritduk" width="${S * dpr}" height="${S * dpr}" style="width:${S}px;height:${S}px"></canvas>
        <div class="jättetext" data-g="res" style="font-size:32px">&nbsp;</div>`;
      const q = s => r.querySelector(`[data-g="${s}"]`), duk = q('duk'), c = duk.getContext('2d');
      c.scale(dpr, dpr);
      let pts = [], ritar = false, försök = 0, bäst = 0, slut = false; const t0 = performance.now();
      const pos = e => { const b = duk.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      const töm = () => { c.clearRect(0, 0, S, S); c.fillStyle = '#ccc'; c.beginPath(); c.arc(S / 2, S / 2, 4, 0, 7); c.fill(); };
      töm();
      duk.addEventListener('pointerdown', e => {
        e.preventDefault(); if (slut || försök >= 3) return;
        ritar = true; pts = [pos(e)]; töm(); try { duk.setPointerCapture(e.pointerId); } catch (x) {}
      });
      duk.addEventListener('pointermove', e => {
        if (!ritar) return; const p = pos(e), f = pts.at(-1); pts.push(p);
        c.strokeStyle = '#6a2fb0'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(f[0], f[1]); c.lineTo(p[0], p[1]); c.stroke();
      });
      const släpp = () => {
        if (!ritar) return; ritar = false; försök++;
        const v = rundhet(pts); bäst = Math.max(bäst, v); live(bäst);
        q('res').textContent = v ? `${komma(v, 1)} % rund ${v > 90 ? '🤩' : v > 75 ? '😃' : '😅'}` : 'Det där var ingen cirkel! 😜';
        ljud(v > 85 ? 1047 : 600, 0.15);
        if (v) { // visa den perfekta cirkeln som jämförelse
          let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x; cy += y; } cx /= pts.length; cy /= pts.length;
          const R = pts.reduce((a, [x, y]) => a + Math.hypot(x - cx, y - cy), 0) / pts.length;
          c.strokeStyle = 'rgba(46,204,113,.6)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.setLineDash([]);
        }
        if (försök >= 3) avsluta(); else q('info').textContent = `Försök ${försök + 1} av 3 · bästa hittills ${komma(bäst, 1)} %`;
      };
      duk.addEventListener('pointerup', släpp); duk.addEventListener('pointercancel', släpp);
      const id = setInterval(() => {
        const kvar = 20 - (performance.now() - t0) / 1000;
        if (kvar <= 0 && !ritar) avsluta();
        else if (försök < 3 && !slut) q('info').textContent = q('info').textContent.replace(/ · \d+ s$/, '') + ` · ${Math.max(0, Math.ceil(kvar))} s`;
      }, 250);
      function avsluta() { if (slut) return; slut = true; clearInterval(id); q('info').textContent = `Ditt bästa: ${komma(bäst, 1)} %`; klar(bäst); }
      return () => { slut = true; clearInterval(id); };
    },
  };

  // 🧮 Snabbräkning
  G.räkna = {
    namn: 'Snabbräkning', emoji: '🧮', max: 23,
    hur: 'Svara rätt på så många tal du hinner på 20 sekunder! Svarar du fel måste du vänta en sekund.',
    bättre: v => v, visa: v => `${v} rätt`, bot: () => heltal(6, 15),
    spela(r, klar, live) {
      r.innerHTML = `<div class="text" data-g="tid">20 s kvar</div><div class="tal" data-g="tal"></div>
        <div class="rad" data-g="svar"></div><div class="jättetext" data-g="antal" style="font-size:30px">0 rätt</div>`;
      const q = s => r.querySelector(`[data-g="${s}"]`);
      let rätt = 0, svar = 0, låst = false, slut = false; const t0 = performance.now();
      function nytt() {
        const typ = heltal(0, 2); let a, b, t;
        if (typ === 0) { a = heltal(2, 20); b = heltal(2, 20); svar = a + b; t = `${a} + ${b}`; }
        else if (typ === 1) { a = heltal(6, 25); b = heltal(1, a - 1); svar = a - b; t = `${a} − ${b}`; }
        else { a = heltal(2, 9); b = heltal(2, 9); svar = a * b; t = `${a} × ${b}`; }
        const alt = new Set([svar]);
        while (alt.size < 3) { const f = svar + heltal(1, 5) * (Math.random() < 0.5 ? -1 : 1); if (f >= 0) alt.add(f); }
        q('tal').textContent = t + ' = ?';
        q('svar').innerHTML = [...alt].sort(() => Math.random() - 0.5).map(x => `<button class="talknapp" data-v="${x}">${x}</button>`).join('');
      }
      q('svar').addEventListener('pointerdown', e => {
        const k = e.target.closest('[data-v]'); if (!k || låst || slut) return; e.preventDefault();
        if (+k.dataset.v === svar) { rätt++; q('antal').textContent = rätt + ' rätt'; live(rätt); ljud(700 + rätt * 20, 0.08); nytt(); }
        else { låst = true; k.classList.add('fel'); ljud(160, 0.3); skaka(); setTimeout(() => { låst = false; if (!slut) nytt(); }, 1000); }
      });
      nytt();
      const id = setInterval(() => {
        const kvar = 20 - (performance.now() - t0) / 1000;
        if (kvar > 0) { q('tid').textContent = Math.ceil(kvar) + ' s kvar'; return; }
        slut = true; clearInterval(id); q('tid').textContent = 'Tiden är slut! ⏰'; q('svar').innerHTML = ''; ljud(880, 0.3); klar(rätt);
      }, 100);
      return () => { slut = true; clearInterval(id); };
    },
  };

  // ❄️ Tryck på snöflingorna (men inte bomberna!)
  G.prick = {
    namn: 'Snöflingejakten', emoji: '❄️', max: 18,
    hur: 'Snöflingor dyker upp överallt – tryck på så många du hinner på 15 sekunder! Men akta dig för 💣 – den tar bort 2 poäng!',
    bättre: v => v, visa: v => `${v} snöflingor`, bot: () => heltal(9, 18),
    spela(r, klar, live) {
      r.innerHTML = `<div class="rad" style="margin:4px 0"><b data-g="antal">0 ❄️</b><span class="text" data-g="tid">15 s</span></div><div class="prickyta" data-g="yta"></div>`;
      const q = s => r.querySelector(`[data-g="${s}"]`), yta = q('yta');
      let n = 0, slut = false, nästa = 0; const t0 = performance.now(), timers = new Set();
      const sen = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
      function ny() {
        if (slut || yta.children.length >= 4) return;
        const bomb = Math.random() < 0.15, el = document.createElement('div');
        el.className = 'prick'; el.textContent = bomb ? '💣' : '❄️';
        el.style.left = mellan(10, 90) + '%'; el.style.top = mellan(10, 88) + '%';
        el.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation(); if (slut || !el.isConnected) return;
          if (bomb) { n = Math.max(0, n - 2); ljud(110, 0.4); skaka(); } else { n++; ljud(900 + Math.random() * 300, 0.06); }
          q('antal').textContent = n + ' ❄️'; live(n); el.remove();
        });
        yta.appendChild(el);
        sen(() => el.remove(), mellan(1100, 1700));
      }
      const id = setInterval(() => {
        const t = performance.now() - t0, kvar = 15 - t / 1000;
        if (t > nästa) { ny(); nästa = t + mellan(420, 720); }
        if (kvar > 0) { q('tid').textContent = Math.ceil(kvar) + ' s'; return; }
        stäng(); yta.innerHTML = ''; q('tid').textContent = 'Slut! ⏰'; ljud(880, 0.3); klar(n);
      }, 50);
      function stäng() { slut = true; clearInterval(id); for (const t of timers) clearTimeout(t); timers.clear(); }
      return stäng;
    },
  };

  // 🧠 Minnesspel med färger
  G.minne = {
    namn: 'Minnesmästaren', emoji: '🧠', max: 75,
    hur: 'Titta noga på vilka färger som blinkar – och tryck på dem i samma ordning! Varje gång blir det en till. Ett fel så är det slut!',
    bättre: v => v, visa: v => `${v} i rad`, bot: () => heltal(4, 10),
    spela(r, klar, live) {
      const TON = [330, 440, 554, 659];
      r.innerHTML = `<div class="text" data-g="info">Titta noga…</div>
        <div class="minnesplattor">${['röd', 'blå', 'grön', 'gul'].map((f, i) => `<button class="platta ${f}" data-i="${i}"></button>`).join('')}</div>
        <div class="jättetext" data-g="antal" style="font-size:30px">0 i rad</div>`;
      const q = s => r.querySelector(`[data-g="${s}"]`), plattor = [...r.querySelectorAll('.platta')];
      const följd = []; let pos = 0, visar = true, slut = false, klarade = 0; const t0 = performance.now(), timers = new Set();
      const sen = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!slut) f(); }, ms); timers.add(t); };
      const lys = (i, ms) => { plattor[i].classList.add('lyser'); ljud(TON[i], ms / 1000); sen(() => plattor[i].classList.remove('lyser'), ms); };
      function nyRunda() {
        följd.push(heltal(0, 3)); pos = 0; visar = true; q('info').textContent = 'Titta noga… 👀';
        const på = Math.max(240, 520 - följd.length * 25);
        följd.forEach((i, k) => sen(() => lys(i, på), 500 + k * (på + 160)));
        sen(() => { visar = false; q('info').textContent = 'Din tur! 👆'; }, 500 + följd.length * (på + 160));
      }
      r.querySelector('.minnesplattor').addEventListener('pointerdown', e => {
        const k = e.target.closest('[data-i]'); if (!k || visar || slut) return; e.preventDefault();
        const i = +k.dataset.i; lys(i, 200);
        if (i !== följd[pos]) { q('info').textContent = 'Oj, fel! 💥'; ljud(140, 0.5); skaka(); avsluta(); return; }
        pos++;
        if (pos === följd.length) { klarade = följd.length; q('antal').textContent = klarade + ' i rad'; live(klarade); visar = true; sen(nyRunda, 700); }
      });
      nyRunda();
      const id = setInterval(() => { if ((performance.now() - t0) / 1000 > 70) { q('info').textContent = 'Tiden är slut! ⏰'; avsluta(); } }, 500);
      function avsluta() { if (slut) return; slut = true; clearInterval(id); for (const t of timers) clearTimeout(t); timers.clear(); plattor.forEach(p => p.classList.remove('lyser')); klar(klarade); }
      return () => { slut = true; clearInterval(id); for (const t of timers) clearTimeout(t); };
    },
  };

  // 3-2-1 och sen startar grenen
  function starta(nyckel, ruta, klar, live) {
    const g = G[nyckel]; let stopp = null, avbruten = false, n = 3;
    ruta.innerHTML = `<div class="nedräkning">3</div>`; ljud(523, 0.15);
    const id = setInterval(() => {
      n--;
      if (n > 0) { ruta.firstChild.textContent = n; ljud(523, 0.15); return; }
      clearInterval(id); ljud(1047, 0.3);
      if (!avbruten) stopp = g.spela(ruta, v => { if (!avbruten) klar(v); }, v => { if (!avbruten) live(v); });
    }, 800);
    return () => { avbruten = true; clearInterval(id); if (stopp) stopp(); };
  }

  return { G, LISTA: Object.keys(G), starta, rundhet };
})();
