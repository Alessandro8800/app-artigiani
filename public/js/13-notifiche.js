// ======== NOTIFICHE (4/12, scelta A di Ale: prove/notifiche.html) ========
// Quattro momenti: la mattina (la tua giornata), la sera (chiudi la giornata), il 1° del mese (report)
// e "al momento giusto" (promemoria con l'ora, tempo dimenticato acceso).
// I testi li scrive SEMPRE il telefono con i suoi dati. Oggi partono con "Mandami una prova" e quando l'app
// è aperta in sottofondo; all'ora giusta con l'app chiusa arriveranno col piccolo server, che manderà solo
// la sveglia ("sono le 19"): i nomi dei clienti non escono mai dal telefono.
// Le scelte (NOTIFICHE) stanno in 09 e si salvano con le impostazioni del lavoro (05).

const MOMENTI_NOTIFICHE = {
  mattina: { nome: 'La tua giornata', sotto: 'La mattina, prima di partire', icona: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    dentro: { lavori: 'Lavori di oggi', promemoria: 'Promemoria', pioggia: 'Pioggia', costi: 'Costi fissi in scadenza' },
    oreVeloci: ['06:00', '06:30', '07:00', '07:30', '08:00'] },
  sera: { nome: 'Chiudi la giornata', sotto: 'La sera, se resta qualcosa', icona: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
    dentro: { nonfatti: 'Lavori non segnati', conferme: 'Da confermare', tempo: 'Tempo acceso', domani: 'Domani', pioggiaDomani: 'Pioggia domani' },
    oreVeloci: ['18:00', '18:30', '19:00', '19:30', '20:00'] },
  mese: { nome: 'Report del mese', sotto: 'Il 1° del mese, sul mese finito', icona: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    dentro: { guadagno: 'Guadagno', confronto: 'Confronto col mese prima', debiti: 'Chi ti deve', preventivi: 'Preventivi senza risposta', copia: 'Copia dei dati' },
    oreVeloci: ['07:00', '08:00', '09:00', '12:00', '18:00'] },
  momento: { nome: 'Al momento giusto', sotto: 'Senza ora da scegliere', icona: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0"/>',
    dentro: { promemoria: "Promemoria con l'ora", tempo: 'Tempo dimenticato acceso' } },
};
const ORE_TEMPO_DIMENTICATO = 9;   // scelto da Ale
const GIORNI_PREVENTIVO_SENZA_RISPOSTA = 7;

// Scelte salvate → dentro NOTIFICHE, senza perdere le voci nuove che il salvataggio vecchio non conosceva
function caricaNotifiche(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return;   // le vecchie (lista di 5 interruttori) si ignorano
  for (const k of Object.keys(MOMENTI_NOTIFICHE)) {
    const v = s[k]; if (!v) continue;
    if (typeof v.attiva === 'boolean') NOTIFICHE[k].attiva = v.attiva;
    if (typeof v.ora === 'string' && /^\d\d:\d\d$/.test(v.ora)) NOTIFICHE[k].ora = v.ora;
    if (Array.isArray(v.giorni) && v.giorni.length === 7) NOTIFICHE[k].giorni = v.giorni.map(Boolean);
    if (v.dentro) for (const d of Object.keys(NOTIFICHE[k].dentro)) if (typeof v.dentro[d] === 'boolean') NOTIFICHE[k].dentro[d] = v.dentro[d];
  }
  if (s.inviate && typeof s.inviate === 'object') NOTIFICHE.inviate = s.inviate;
}

// ---- Piccoli aiuti ----
const giornoDopo = (g, n = 1) => { const d = daIso(g); d.setDate(d.getDate() + n); return iso(d); };
const oraBella = o => o && /^\d/.test(o) ? o.replace(/^0(\d)/, '$1') : '';
// "Rossi Mario" → Rossi, "Condominio Belvedere" → Belvedere, "Villa Verdi" → Verdi
const PAROLE_GENERICHE = /^(condominio|cond\.?|villa|ditta|azienda|studio|residenza|signor[ae]?|sig\.?(ra)?|dott\.?(ssa)?|famiglia|fam\.?)$/i;
const nomeCorto = n => { const p = String(n || '').split(/\s+/).filter(Boolean); return p.find(x => !PAROLE_GENERICHE.test(x)) || p[0] || ''; };
const lavoriNotifica = g => lavori.filter(l => l.data === g && !l.memo).sort((a, b) => minutiOra(a.ora) - minutiOra(b.ora));
const promemoriaNotifica = g => lavori.filter(l => l.data === g && l.memo && !l.fatto);
const elenco = nomi => nomi.length <= 1 ? (nomi[0] || '') : nomi.slice(0, -1).join(', ') + ' e ' + nomi[nomi.length - 1];
const pluraleLavori = n => n === 1 ? '1 lavoro' : `${n} lavori`;
function testoPioggiaNotifica(g) {
  const liv = livelloPioggia(g); if (!liv) return '';
  const mm = String(Math.round(meteo[g] * 10) / 10).replace('.', ',');
  return liv === 2 ? `Pioggia prevista (${mm} mm)` : `Possibile pioggia (${mm} mm)`;
}
const totaleConferme = () => Object.values(INBOX_ESEMPI).reduce((t, c) => t + (c.voci ? c.voci.length : 0), 0);
// Giorni in cui arriva un momento: quelli scelti, altrimenti i tuoi giorni di lavoro
const giornoDelMomento = (k, g) => { const i = (daIso(g).getDay() + 6) % 7; return (NOTIFICHE[k].giorni || giorniLavoro)[i]; };

// ---- I testi: ognuno restituisce null quando non c'è niente da dire (niente notifica) ----
function notificaMattina(g) {
  const d = NOTIFICHE.mattina.dentro;
  const lav = d.lavori ? lavoriNotifica(g).filter(l => !l.fatto) : [];
  const memo = d.promemoria ? promemoriaNotifica(g) : [];
  const costi = d.costi ? speseRicorrenti.filter(r => r.prossima === g) : [];
  if (!lav.length && !memo.length && !costi.length) return null;   // la sola pioggia non vale una notifica
  const primo = lav[0], righe = [];
  let titolo;
  if (primo) {
    titolo = `Oggi ${pluraleLavori(lav.length)}${oraBella(primo.ora) ? ' · primo alle ' + oraBella(primo.ora) : ''}`;
    righe.push(`${primo.nome}${primo.dove ? ', ' + indirizzoCompleto(primo.dove) : ''} — ${primo.cosa || 'lavoro'}.`);
    const altri = [...new Set(lav.slice(1).map(l => l.nome))];
    if (altri.length) righe.push(`Poi ${altri.length > 3 ? altri.slice(0, 3).join(', ') + ` e altri ${altri.length - 3}` : elenco(altri)}.`);
  } else titolo = memo.length ? (memo.length === 1 ? `Oggi: ${memo[0].nome}` : `Oggi ${memo.length} promemoria`) : `Oggi scade: ${costi[0].nome}`;
  if (memo.length && (primo || memo.length > 1)) righe.push(`Ricorda: ${elenco(memo.map(m => m.nome))}.`);
  else if (memo.length && memo[0].cosa) righe.push(memo[0].cosa);
  if (costi.length && (primo || memo.length || costi.length > 1)) righe.push(`Scade: ${elenco(costi.map(r => `${r.nome} ${euro(r.importo)}`))}.`);
  else if (costi.length) righe.push(euro(costi[0].importo));
  const pioggia = d.pioggia ? testoPioggiaNotifica(g) : '';
  if (pioggia) righe.push(pioggia + '.');
  const azioni = [{ azione: 'apri', titolo: 'Apri il giorno' }];
  if (primo && primo.dove) azioni.push({ azione: 'vai', titolo: `Portami da ${nomeCorto(primo.nome)}`, url: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(indirizzoCompleto(primo.dove))}&travelmode=driving` });
  return { momento: 'mattina', giorno: g, titolo, corpo: righe.join('\n'), azioni };
}

function notificaSera(g) {
  const d = NOTIFICHE.sera.dentro;
  const nonFatti = d.nonfatti ? lavoriNotifica(g).filter(l => !l.fatto) : [];
  const conferme = d.conferme ? totaleConferme() : 0;
  const tempo = d.tempo && cronometro ? cronometro : null;
  const cose = nonFatti.length + conferme + (tempo ? 1 : 0);
  if (!cose) return null;   // hai chiuso tutto: niente notifica
  const parti = [];
  if (nonFatti.length) { const nomi = [...new Set(nonFatti.map(l => l.nome))]; parti.push(`${elenco(nomi.slice(0, 3))}${nomi.length > 3 ? ` e altri ${nomi.length - 3}` : ''} ${nonFatti.length === 1 ? 'non è segnato fatto' : 'non sono segnati fatti'}`); }
  if (conferme) parti.push(`${conferme} ${conferme === 1 ? 'voce' : 'voci'} da confermare`);
  if (tempo) parti.push(`il tempo da ${tempo.nome} corre ancora`);
  const righe = [maiuscola(parti.join(' · ')) + '.'];
  if (d.domani) {
    const dom = lavoriNotifica(giornoDopo(g)).filter(l => !l.fatto);
    if (dom.length) righe.push(`Domani: ${pluraleLavori(dom.length)}${oraBella(dom[0].ora) ? `, primo alle ${oraBella(dom[0].ora)}` : ''} da ${dom[0].nome}.`);
  }
  if (d.pioggiaDomani) { const p = testoPioggiaNotifica(giornoDopo(g)); if (p) righe.push(`Domani: ${p.charAt(0).toLowerCase() + p.slice(1)}.`); }
  const azioni = [{ azione: 'apri', titolo: 'Sistema ora' }];
  if (nonFatti.length) azioni.push({ azione: 'tuttofatto', titolo: 'Tutto fatto' });
  return { momento: 'sera', giorno: g, titolo: cose === 1 ? '1 cosa da chiudere' : `${cose} cose da chiudere`, corpo: righe.join('\n'), azioni, conferme: !nonFatti.length && conferme > 0 };
}

// Report del mese finito (g = un giorno del mese nuovo, di solito il 1°)
function notificaMese(g) {
  const d = NOTIFICHE.mese.dentro, oggi = daIso(g);
  const da = new Date(oggi.getFullYear(), oggi.getMonth() - 1, 1), a = new Date(oggi.getFullYear(), oggi.getMonth(), 0);
  const da2 = new Date(oggi.getFullYear(), oggi.getMonth() - 2, 1), a2 = new Date(oggi.getFullYear(), oggi.getMonth() - 1, 0);
  const k = contiDi(iso(da), iso(a));
  if (!k.fatti.length && !k.speseAtt) return null;
  const mese = maiuscola(da.toLocaleDateString('it-IT', { month: 'long' }));
  const meseprima = a2.toLocaleDateString('it-IT', { month: 'long' });
  const titolo = d.guadagno ? (k.utile >= 0 ? `${mese}: hai guadagnato ${euro(k.utile)}` : `${mese}: in perdita di ${euro(-k.utile)}`) : `${mese} è finito`;
  const righe = [];
  let prima = `${pluraleLavori(k.fatti.length)} per ${euro(k.ricavi)}, spese ${euro(k.speseAtt)}.`;
  if (d.confronto) {
    const k2 = contiDi(iso(da2), iso(a2));
    if (k2.utile > 0) {
      const pct = Math.round((k.utile - k2.utile) / k2.utile * 100);
      prima += pct === 0 ? ` Come ${meseprima}.` : ` ${Math.abs(pct)}% ${pct > 0 ? 'in più' : 'in meno'} di ${meseprima}.`;
    }
  }
  righe.push(prima);
  const extra = [];
  if (d.debiti) {
    const devono = clientiConosciuti().map(c => conto(c.nome)).filter(x => x.dovuto > 0);
    const tot = arrotonda(devono.reduce((t, x) => t + x.dovuto, 0));
    const solleciti = devono.filter(x => x.giorni > soglie.arancio).length;
    if (tot > 0) extra.push(`Ti devono ancora ${euro(tot)}${solleciti ? ` (${solleciti === 1 ? '1 cliente' : solleciti + ' clienti'} da sollecitare)` : ''}`);
  }
  if (d.preventivi) {
    const limite = giornoDopo(g, -GIORNI_PREVENTIVO_SENZA_RISPOSTA);
    const n = preventivi.filter(p => p.stato === 'inviato' && (p.inviatoIl || p.data || '') <= limite).length;
    if (n) extra.push(`${n} ${n === 1 ? 'preventivo' : 'preventivi'} senza risposta`);
  }
  if (extra.length) righe.push(extra.join(' · ') + '.');
  if (d.copia && (!ultimaCopia || ultimaCopia < giornoDopo(g, -30))) righe.push('Ricordati di salvare una copia dei dati.');
  return { momento: 'mese', giorno: g, titolo, corpo: righe.join('\n'), azioni: [{ azione: 'apri', titolo: 'Vedi il mese' }] };
}

function notificaPromemoria(m) {
  const tel = extra[m.nome] && primoTel(extra[m.nome].tel);
  const azioni = [];
  if (tel) azioni.push({ azione: 'chiama', titolo: 'Chiama', url: 'tel:' + String(tel).replace(/[^\d+]/g, '') });
  azioni.push({ azione: 'memofatto', titolo: 'Fatto' });
  return { momento: 'promemoria', giorno: m.data, id: m.id, titolo: `Promemoria: ${m.nome}`, corpo: m.cosa || `Alle ${oraBella(m.ora)}`, azioni };
}

function notificaTempo(adesso = Date.now()) {
  if (!cronometro) return null;
  const ore = oreCronometro(cronometro, adesso);
  if (ore < ORE_TEMPO_DIMENTICATO) return null;
  const tot = Math.round(ore * 60), h = Math.floor(tot / 60), min = tot % 60;
  return { momento: 'tempo', giorno: iso(new Date(adesso)), titolo: `Il tempo da ${cronometro.nome} corre ancora`, corpo: `Acceso da ${h} ore${min ? ` e ${min} minuti` : ''}. Hai finito?`,
    azioni: [{ azione: 'fermatempo', titolo: 'Ferma ora' }, { azione: 'chiudi', titolo: 'Continua' }] };
}

// Le notifiche dei prossimi giorni, con l'ora in cui devono partire (millisecondi).
// Servono al controllo dell'app aperta in sottofondo e, domani, al server (che le legge dal telefono stesso).
function prossimeNotifiche(adesso = new Date(), giorni = 2) {
  const out = [], oggi = iso(adesso);
  const alle = (g, ora) => { const d = daIso(g); d.setHours(+ora.slice(0, 2), +ora.slice(3, 5), 0, 0); return d.getTime(); };
  for (let i = 0; i <= giorni; i++) {
    const g = giornoDopo(oggi, i);
    if (NOTIFICHE.mattina.attiva && giornoDelMomento('mattina', g)) { const n = notificaMattina(g); if (n) out.push({ ...n, chiave: 'mattina-' + g, quando: alle(g, NOTIFICHE.mattina.ora) }); }
    if (NOTIFICHE.sera.attiva && giornoDelMomento('sera', g)) { const n = notificaSera(g); if (n) out.push({ ...n, chiave: 'sera-' + g, quando: alle(g, NOTIFICHE.sera.ora) }); }
    if (NOTIFICHE.mese.attiva && g.endsWith('-01')) { const n = notificaMese(g); if (n) out.push({ ...n, chiave: 'mese-' + g, quando: alle(g, NOTIFICHE.mese.ora) }); }
    if (NOTIFICHE.momento.attiva && NOTIFICHE.momento.dentro.promemoria)
      for (const m of promemoriaNotifica(g).filter(m => /^\d\d:\d\d$/.test(m.ora || ''))) out.push({ ...notificaPromemoria(m), chiave: `promemoria-${m.id}-${g}-${m.ora}`, quando: alle(g, m.ora) });
  }
  if (NOTIFICHE.momento.attiva && NOTIFICHE.momento.dentro.tempo && cronometro) {
    // quando il tempo arriva a 9 ore (le pause spostano l'ora in avanti)
    const manca = (ORE_TEMPO_DIMENTICATO - oreCronometro(cronometro, adesso.getTime())) * 3600000;
    const quando = adesso.getTime() + Math.max(0, manca);
    const n = notificaTempo(quando);
    if (n) out.push({ ...n, chiave: `tempo-${cronometro.lavoroId}-${cronometro.inizio}`, quando });
  }
  return out.sort((a, b) => a.quando - b.quando);
}

// ---- Far partire una notifica sul telefono ----
const ICONA_NOTIFICA = './pwa-192x192.png';
async function mostraNotifica(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const dati = { momento: n.momento, giorno: n.giorno, id: n.id ?? null, conferme: !!n.conferme, azioni: Object.fromEntries((n.azioni || []).map(a => [a.azione, a.url || ''])) };
  const opzioni = { body: n.corpo, icon: ICONA_NOTIFICA, badge: ICONA_NOTIFICA, tag: n.chiave || n.momento, data: dati,
    actions: (n.azioni || []).slice(0, 2).map(a => ({ action: a.azione, title: a.titolo })) };
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg && reg.active) { await reg.showNotification(n.titolo, opzioni); return true; }
  } catch (e) {}
  try {   // senza service worker (computer, prove in locale): notifica semplice, senza tasti
    const { actions, ...semplici } = opzioni;
    const x = new Notification(n.titolo, semplici);
    x.onclick = () => { window.focus(); eseguiAzioneNotifica('apri', dati); x.close(); };
    return true;
  } catch (e) { return false; }
}

// "Mandami una prova": la prima notifica vera che c'è da mandare (oggi, stasera, domani); se non c'è niente, un esempio
async function provaNotifica() {
  if (!('Notification' in window)) { avvisa(notificheSuIphone() ? "Su iPhone: prima aggiungi l'app alla schermata Home" : 'Questo telefono non riceve notifiche dal browser'); return; }
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission !== 'granted') { disegnaImpostazioni(); avvisa('Le notifiche sono bloccate: vedi le istruzioni in alto'); return; }
  const oggi = tra(0), domani = tra(1);
  const n = notificaMattina(oggi) || notificaSera(oggi) || notificaMattina(domani) || notificaMese(iso(new Date(OGGI.getFullYear(), OGGI.getMonth(), 1)))
    || { momento: 'mattina', giorno: oggi, titolo: 'Così arrivano le notifiche', corpo: 'La mattina i lavori del giorno, la sera quello che resta da chiudere.', azioni: [{ azione: 'apri', titolo: 'Apri' }] };
  const ok = await mostraNotifica({ ...n, chiave: 'prova' });
  avvisa(ok ? 'Notifica mandata: guarda in alto sul telefono' : 'Non sono riuscito a mandarla');
  disegnaImpostazioni();
}

// ---- Tocco sulla notifica (o su un suo tasto): arriva qui dall'indirizzo ?notifica=… o dal service worker ----
function eseguiAzioneNotifica(azione, d) {
  if (!d) return;
  const vista = v => document.querySelector(`.barra button[data-vista="${v}"]`)?.click();
  if (azione === 'chiudi') return;
  if (azione === 'vai' || azione === 'chiama') { const u = d.azioni && d.azioni[azione]; if (u) window.open(u, '_blank'); return; }
  if (azione === 'tuttofatto') {
    const da = lavoriNotifica(d.giorno).filter(l => !l.fatto);
    if (!da.length) return;
    da.forEach(l => { l.fatto = true; });
    tutto(); vibraConferma();
    avvisa(`${pluraleLavori(da.length)} ${da.length === 1 ? 'segnato fatto' : 'segnati fatti'}`, { etichetta: 'Annulla', fai: () => { da.forEach(l => { l.fatto = false; }); tutto(); } });
    vista('calendario'); return;
  }
  if (azione === 'memofatto') {
    const m = lavori.find(l => String(l.id) === String(d.id));
    if (m && !m.fatto) { m.fatto = true; tutto(); avvisa(`Fatto: ${m.nome}`, { etichetta: 'Annulla', fai: () => { m.fatto = false; tutto(); } }); }
    vista('calendario'); return;
  }
  if (azione === 'fermatempo') { if (cronometro) fermaCronometro('stacco'); vista('calendario'); return; }
  // "apri": il posto giusto per ogni momento
  if (d.momento === 'mese') { kTipo = 'mese'; kSpost = -1; vista('conti'); if (typeof disegnaConti === 'function') disegnaConti(); return; }
  if (d.momento === 'sera' && d.conferme) { vista('calendario'); apriInbox('tutto'); return; }
  vista('calendario');
  if (d.giorno) { agendaGiornoScelto = d.giorno; tutto(); }
}
function leggiNotificaDaIndirizzo() {
  try {
    const q = new URLSearchParams(location.search);
    if (!q.get('notifica')) return;
    const d = JSON.parse(q.get('notifica'));
    eseguiAzioneNotifica(q.get('azione') || 'apri', d);
    q.delete('notifica'); q.delete('azione');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  } catch (e) {}
}
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => {
  if (e.data && e.data.tipo === 'notifica') eseguiAzioneNotifica(e.data.azione || 'apri', e.data.dati);
});

// ---- Con l'app aperta in sottofondo: controllo ogni minuto se è l'ora di una notifica ----
// Se sei dentro l'app non ti disturbo: la segno come già vista (il promemoria con l'ora diventa un avviso in basso).
function controllaNotifiche(adesso = Date.now()) {
  if (!ARCHIVIO.pronto()) return;
  let cambiato = false;
  for (const n of prossimeNotifiche(new Date(adesso - 3600000), 1)) {
    if (n.quando > adesso || adesso - n.quando > 3600000 || NOTIFICHE.inviate[n.chiave]) continue;
    NOTIFICHE.inviate[n.chiave] = tra(0); cambiato = true;
    if (document.hidden) mostraNotifica(n);
    else if (n.momento === 'promemoria' || n.momento === 'tempo') avvisa(n.titolo);
  }
  if (cambiato) {   // tengo solo le ultime due settimane
    const vecchio = tra(-14);
    for (const k of Object.keys(NOTIFICHE.inviate)) if (NOTIFICHE.inviate[k] < vecchio) delete NOTIFICHE.inviate[k];
    dbSalva();
  }
}
// Le prossime notifiche, pronte per il service worker (servirà col server: legge da qui, il server non sa niente)
async function preparaNotificheSW() {
  try {
    if (!('caches' in window)) return;
    const c = await caches.open('notifiche');
    await c.put('./prossime-notifiche.json', new Response(JSON.stringify(prossimeNotifiche()), { headers: { 'Content-Type': 'application/json' } }));
  } catch (e) {}
}
setInterval(() => controllaNotifiche(), 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { controllaNotifiche(); preparaNotificheSW(); } });

// ---- Impostazioni → Notifiche ----
const notificheSuIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
function riassuntoNotifiche() {
  const accese = Object.keys(MOMENTI_NOTIFICHE).filter(k => NOTIFICHE[k].attiva).length;
  const stato = !('Notification' in window) ? ' · non disponibili qui' : Notification.permission === 'denied' ? ' · bloccate dal telefono' : Notification.permission === 'default' ? ' · da attivare' : '';
  return `${accese} momenti su 4${stato}`;
}
const nomiGiorniBrevi = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
function giorniBrevi(g) {
  const si = g.map((v, i) => v ? i : -1).filter(i => i >= 0);
  if (si.length === 7) return 'tutti i giorni';
  if (!si.length) return 'nessun giorno';
  const NOMI = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
  if (si.length > 2 && si[si.length - 1] - si[0] === si.length - 1) return `${NOMI[si[0]]}–${NOMI[si[si.length - 1]]}`;
  return si.map(i => NOMI[i]).join(', ');
}
function statoPermessoNotifiche() {
  if (!('Notification' in window)) return notificheSuIphone()
    ? `<div class="nt-stato male">${iconaLinea('avviso')}<span><b>Su iPhone serve un passo in più</b><small>Apri l'app da Safari, tocca Condividi → "Aggiungi alla schermata Home", poi apri l'app dall'icona.</small></span></div>`
    : `<div class="nt-stato male">${iconaLinea('avviso')}<span><b>Qui le notifiche non arrivano</b><small>Questo browser non le permette.</small></span></div>`;
  if (Notification.permission === 'denied') return `<div class="nt-stato male">${iconaLinea('avviso')}<span><b>Il telefono blocca le notifiche</b><small>Impostazioni del telefono → App → Lavori e Pagamenti (o Chrome) → Notifiche → Consenti.</small></span></div>`;
  if (Notification.permission === 'default') return `<div class="nt-stato">${iconaLinea('avviso')}<span><b>Notifiche da attivare</b><small>Tocca "Mandami una prova": il telefono ti chiede il permesso.</small></span></div>`;
  return `<div class="nt-stato bene">${iconaLinea('ok')}<span><b>Notifiche attive su questo telefono</b><small>Per ora arrivano con l'app aperta in sottofondo. Ad app chiusa, all'ora giusta, con un prossimo aggiornamento.</small></span></div>`;
}
function disegnaNotificheImp(el) {
  const carta = k => {
    const M = MOMENTI_NOTIFICHE[k], N = NOTIFICHE[k];
    const ora = N.ora ? `<button type="button" class="nt-ora" data-ora="${k}" aria-label="Cambia l'ora di ${M.nome}">${oraBella(N.ora)}${k !== 'mese' ? ` · ${giorniBrevi(N.giorni || giorniLavoro)}` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg></button>` : '';
    return `<div class="nt-mom${N.attiva ? '' : ' spento'}">
      <div class="nt-testa"><span class="nt-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${M.icona}</svg></span>
        <span class="nt-nome"><b>${M.nome}</b><small>${M.sotto}</small>${ora}</span>
        <button type="button" class="interruttore${N.attiva ? ' acceso' : ''}" data-mom="${k}" role="switch" aria-checked="${N.attiva}" aria-label="${M.nome}"><i></i></button></div>
      ${N.attiva ? `<div class="nt-dentro">${Object.entries(M.dentro).map(([d, t]) => `<button type="button" class="${N.dentro[d] ? 'si' : ''}" data-mom="${k}" data-d="${d}" aria-pressed="${N.dentro[d]}">${t}</button>`).join('')}</div>` : ''}
    </div>`;
  };
  el.innerHTML = `${statoPermessoNotifiche()}${Object.keys(MOMENTI_NOTIFICHE).map(carta).join('')}
    <button type="button" class="salva nt-prova" id="nt-prova"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0"/></svg>Mandami una prova</button>`;
  el.querySelectorAll('.interruttore[data-mom]').forEach(b => { b.onclick = () => { const N = NOTIFICHE[b.dataset.mom]; N.attiva = !N.attiva; vibra(); dbSalva(); disegnaImpostazioni(); }; });
  el.querySelectorAll('.nt-dentro button').forEach(b => { b.onclick = () => { const N = NOTIFICHE[b.dataset.mom]; N.dentro[b.dataset.d] = !N.dentro[b.dataset.d]; b.classList.toggle('si'); b.setAttribute('aria-pressed', N.dentro[b.dataset.d]); vibra(); dbSalva(); }; });
  el.querySelectorAll('.nt-ora').forEach(b => { b.onclick = () => apriOraNotifica(b.dataset.ora); });
  el.querySelector('#nt-prova').onclick = provaNotifica;
}

// Foglio "A che ora?": − e + di un quarto d'ora, ore veloci, giorni della settimana
function apriOraNotifica(k) {
  const M = MOMENTI_NOTIFICHE[k], N = NOTIFICHE[k];
  let ora = N.ora, giorni = (N.giorni || giorniLavoro).slice();
  let el = $('nt-pop');
  if (!el) { el = document.createElement('div'); el.id = 'nt-pop'; el.className = 'foglio-sfondo'; el.onclick = e => { if (e.target === el) el.hidden = true; }; document.body.appendChild(el); }
  const sposta = (o, min) => { let t = (+o.slice(0, 2)) * 60 + (+o.slice(3, 5)) + min; t = (t + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  const disegna = () => {
    el.innerHTML = `<div class="foglio nt-foglio" role="dialog" aria-modal="true" aria-labelledby="nt-tit">
      <header class="f-testa gutter"><h2 id="nt-tit">A che ora "${M.nome}"?</h2><button class="chiudi" id="nt-chiudi" aria-label="Chiudi"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></header>
      <div class="f-corpo gutter">
        <div class="nt-ore-grandi"><button type="button" data-min="-15" aria-label="Un quarto d'ora prima">−</button><b>${oraBella(ora)}</b><button type="button" data-min="15" aria-label="Un quarto d'ora dopo">+</button></div>
        <div class="nt-ore-veloci">${M.oreVeloci.map(o => `<button type="button" class="${o === ora ? 'si' : ''}" data-o="${o}">${oraBella(o)}</button>`).join('')}</div>
        ${k !== 'mese' ? `<div class="nt-giorni-tit">Solo in questi giorni</div><div class="nt-giorni">${nomiGiorniBrevi.map((g, i) => `<button type="button" class="${giorni[i] ? 'si' : ''}" data-g="${i}" aria-pressed="${giorni[i]}">${g}</button>`).join('')}</div>` : ''}
        <button type="button" class="salva" id="nt-salva">Salva</button>
      </div></div>`;
    el.querySelector('#nt-chiudi').onclick = () => { el.hidden = true; };
    el.querySelectorAll('[data-min]').forEach(b => { b.onclick = () => { ora = sposta(ora, +b.dataset.min); vibra(); disegna(); }; });
    el.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { ora = b.dataset.o; vibra(); disegna(); }; });
    el.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { giorni[+b.dataset.g] = !giorni[+b.dataset.g]; vibra(); disegna(); }; });
    el.querySelector('#nt-salva').onclick = () => {
      if (k !== 'mese' && !giorni.some(Boolean)) { avvisa('Scegli almeno un giorno'); return; }
      N.ora = ora;
      if (k !== 'mese') N.giorni = giorni.every((v, i) => v === giorniLavoro[i]) ? null : giorni;   // uguali ai giorni di lavoro: seguono quelli
      el.hidden = true; vibraConferma(); dbSalva(); disegnaImpostazioni();
      avvisa(`${M.nome}: alle ${oraBella(ora)}`);
    };
  };
  disegna(); el.hidden = false;
}

// Se le scelte sono state lette dal telefono prima che questo file fosse pronto (05 le ha messe da parte)
if (window._notificheSalvate) { caricaNotifiche(window._notificheSalvate); delete window._notificheSalvate; }
// L'app aperta dal tocco su una notifica (indirizzo ?notifica=…): aspetto che i dati siano caricati
// (10/12) Ripristino diretto da WhatsApp: con l'app installata, "Condividi" sulla copia dei dati → l'app.
// Il service worker (sw-notifiche.js) mette il file nella cache "condivisi" e apre l'app con ?ripristina=1:
// qui lo si riprende e si fa la stessa domanda di "Ripristina da una copia".
async function leggiCopiaCondivisa() {
  const q = new URLSearchParams(location.search);
  if (!q.has('ripristina')) return;
  q.delete('ripristina');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  try {
    const c = await caches.open('condivisi');
    const r = await c.match('./copia-condivisa');
    if (!r) return avvisa('La copia non è arrivata: riprova con Condividi, o da Impostazioni › Copia dei dati');
    const file = new File([await r.blob()], decodeURIComponent(r.headers.get('X-Nome') || 'copia.txt'));
    await c.delete('./copia-condivisa');
    await ripristinaDaFile(file);
  } catch (e) {
    registraErrore({ messaggio: `Copia condivisa: ${e && e.message || e}`, dove: 'ripristino' });
    avvisa('La copia non si è aperta: riprova da Impostazioni › Copia dei dati');
  }
}
(function aspettaDati(n = 0) { if (ARCHIVIO.pronto()) { leggiNotificaDaIndirizzo(); leggiCopiaCondivisa(); } else if (n < 100) setTimeout(() => aspettaDati(n + 1), 100); })();
