// natet.js – kopplar ihop mobilerna med varandra.
// Värden (den som skapar rummet) är "chefen". Alla andra skickar sina val till värden,
// och värden skickar tillbaka hur spelet ser ut till alla.
// Det använder PeerJS (WebRTC). Med ?lokal i adressen körs allt i samma webbläsare (bra för att testa).
const Nät = (() => {
  const LOKAL = new URLSearchParams(location.search).has('lokal');
  const FÖRE = 'familjearenan-v1-';

  function värd(kod, h) { // h = { öppen(), meddelande(anslId, data), stängd(anslId), fel(typ) }
    if (LOKAL) {
      const bc = new BroadcastChannel(FÖRE + kod);
      bc.onmessage = e => { if (e.data.till === 'värd') h.meddelande(e.data.från, e.data.data); };
      setTimeout(h.öppen, 20);
      return { skicka: (id, data) => bc.postMessage({ till: id, data }), stäng: () => bc.close() };
    }
    const peer = new Peer(FÖRE + kod), anslutna = new Map();
    peer.on('open', () => h.öppen());
    peer.on('error', e => h.fel(e.type));
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    peer.on('connection', c => {
      c.on('open', () => anslutna.set(c.peer, c));
      c.on('data', d => { anslutna.set(c.peer, c); h.meddelande(c.peer, d); });
      c.on('close', () => { if (anslutna.get(c.peer) === c) anslutna.delete(c.peer); h.stängd(c.peer); });
    });
    return {
      skicka: (id, data) => { const c = anslutna.get(id); if (c && c.open) try { c.send(data); } catch (e) {} },
      stäng: () => peer.destroy(),
    };
  }

  function gäst(kod, h) { // h = { öppen(), meddelande(data), stängd(), fel(typ) }
    if (LOKAL) {
      const bc = new BroadcastChannel(FÖRE + kod), jag = 'g' + Math.random().toString(36).slice(2);
      bc.onmessage = e => { if (e.data.till === jag) h.meddelande(e.data.data); };
      setTimeout(h.öppen, 20);
      return { skicka: data => bc.postMessage({ till: 'värd', från: jag, data }), stäng: () => bc.close() };
    }
    const peer = new Peer();
    let c = null, öppnad = false;
    const vakt = setTimeout(() => { if (!öppnad) h.fel('timeout'); }, 15000);
    peer.on('open', () => {
      c = peer.connect(FÖRE + kod, { reliable: true, serialization: 'json' });
      c.on('open', () => { öppnad = true; clearTimeout(vakt); h.öppen(); });
      c.on('data', d => h.meddelande(d));
      c.on('close', () => h.stängd());
    });
    peer.on('error', e => { clearTimeout(vakt); h.fel(e.type); });
    return {
      skicka: data => { if (c && c.open) try { c.send(data); } catch (e) {} },
      stäng: () => { clearTimeout(vakt); peer.destroy(); },
    };
  }
  return { värd, gäst, LOKAL };
})();
