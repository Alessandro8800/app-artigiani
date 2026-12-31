// ======== NOTIFICHE (4/12, scelta A di Ale: prove/notifiche.html) ========
// Quattro momenti: la mattina (la tua giornata), la sera (chiudi la giornata), il 1° del mese (report)
// e "al momento giusto" (promemoria con l'ora, tempo dimenticato acceso).
// I testi li scrive SEMPRE il telefono con i suoi dati. Oggi partono con "Mandami una prova" e quando l'app
// è aperta in sottofondo; all'ora giusta con l'app chiusa arriveranno col piccolo server, che manderà solo
// la sveglia ("sono le 19"): i nomi dei clienti non escono mai dal telefono.
// Le scelte (NOTIFICHE) stanno in 09 e si salvano con le impostazioni del lavoro (05).

const MOMENTI_NOTIFICHE = {
  mattina: { nome: 'La tua giornata', sotto: 'La mattina, prima di partire', icona: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    dentro: { lavori: 'Lavori di oggi', promemoria: 'Promemoria', pioggia: 'Meteo', costi: 'Costi fissi in scadenza' },
    oreVeloci: ['06:00', '06:30', '07:00', '07:30', '08:00'] },
  sera: { nome: 'Chiudi la giornata', sotto: 'La sera, se resta qualcosa', icona: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
    dentro: { nonfatti: 'Lavori non segnati', conferme: 'Da confermare', tempo: 'Tempo acceso', domani: 'Domani', pioggiaDomani: 'Meteo di domani' },
    oreVeloci: ['18:00', '18:30', '19:00', '19:30', '20:00'] },
  mese: { nome: 'Report del mese', sotto: 'Il 1° del mese, sul mese finito', icona: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    dentro: { guadagno: 'Guadagno', confronto: 'Confronto col mese prima', debiti: 'Chi ti deve', preventivi: 'Preventivi senza risposta', copia: 'Copia dei dati' },
    oreVeloci: ['07:00', '08:00', '09:00', '12:00', '18:00'] },
  momento: { nome: 'Al momento giusto', sotto: 'Senza ora da scegliere', icona: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0"/>',
    dentro: { promemoria: "Promemoria con l'ora", tempo: 'Tempo dimenticato acceso' } },
  // (10/12) "Si parte": N minuti prima di ogni lavoro con l'ora, con il tasto per il navigatore (come l'avviso di Google Calendar)
  parti: { nome: 'Si parte', sotto: "Prima di ogni lavoro con l'ora", icona: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', dentro: {} },
};
const MINUTI_PARTI = [15, 30, 45, 60];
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
    if (typeof v.suona === 'boolean') NOTIFICHE[k].suona = v.suona;
    if (MINUTI_PARTI.includes(v.minuti)) NOTIFICHE[k].minuti = v.minuti;
  }
  NOTIFICHE.pausaFino = typeof s.pausaFino === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.pausaFino) ? s.pausaFino : null;
  if (s.inviate && typeof s.inviate === 'object') NOTIFICHE.inviate = s.inviate;
}

// ---- Piccoli aiuti ----
const giornoDopo = (g, n = 1) => { const d = daIso(g); d.setDate(d.getDate() + n); return iso(d); };
const oraBella = o => o && /^\d/.test(o) ? o.replace(/^0(\d)/, '$1') : '';
// "Rossi Mario" → Rossi, "Condominio Belvedere" → Belvedere, "Villa Verdi" → Verdi
const PAROLE_GENERICHE = /^(condominio|cond\.?|villa|ditta|azienda|studio|residenza|signor[ae]?|sig\.?(ra)?|dott\.?(ssa)?|famiglia|fam\.?)$/i;
const nomeCorto = n => { const p = String(n || '').split(/\s+/).filter(Boolean); return p.find(x => !PAROLE_GENERICHE.test(x)) || p[0] || ''; };
// (1/1, controllo generale) Un lavoro di più giorni conta in OGNI suo giorno (come nel calendario): prima avvisava solo il primo.
const lavoraIl = (l, g) => l.data === g || (l.data < g && giorniDel(l).some(x => x[0] === g));
const lavoriNotifica = g => lavori.filter(l => !l.memo && lavoraIl(l, g)).sort((a, b) => minutiOra(a.ora) - minutiOra(b.ora));
// "Non è segnato fatto" (la sera, e il tasto "Tutto fatto") vale solo nell'ULTIMO giorno del lavoro: a metà cantiere non è una dimenticanza
const finisceIl = (l, g) => giorniDel(l).slice(-1)[0][0] === g;
const promemoriaNotifica = g => lavori.filter(l => l.data === g && l.memo && !l.fatto);
const elenco = nomi => nomi.length <= 1 ? (nomi[0] || '') : nomi.slice(0, -1).join(', ') + ' e ' + nomi[nomi.length - 1];
const pluraleLavori = n => n === 1 ? '1 lavoro' : `${n} lavori`;
// (12/12) Col meteo nuovo: dice l'ora ("Pioggia dalle 13 alle 18 (6 mm)"); gelo e vento solo se accesi
function testoPioggiaNotifica(g) {
  const t = tempoDelGiorno(g); if (!t || !t.brutto) return '';
  if (t.tipo === 'pioggia' || t.tipo === 'neve') return t.lungo.replace(/ · ([\d,]+) mm$/, ' ($1 mm)');
  return t.lungo.split(' · ')[0];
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
  const fermo = cronometro && inPausa(cronometro) ? cronometro : null;   // (30/12) in pausa: lo riprende domani, non è una dimenticanza
  const nonFatti = d.nonfatti ? lavoriNotifica(g).filter(l => !l.fatto && finisceIl(l, g) && !(fermo && fermo.lavoroId === l.id)) : [];
  const conferme = d.conferme ? totaleConferme() : 0;
  const tempo = d.tempo && cronometro && !fermo ? cronometro : null;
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
  let prima = `${pluraleLavori(k.fatti.length)} per ${euro(k.ricavi)}, spese ${euro(arrotonda(k.speseAtt + k.costi))}.`;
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
    if (tot > 0) extra.push(`Ti devono ancora ${euro(tot)}${solleciti ? ` (${solleciti === 1 ? '1 cliente' : solleciti + ' clienti'} in ritardo)` : ''}`);
  }
  if (d.preventivi) {
    const limite = giornoDopo(g, -GIORNI_PREVENTIVO_SENZA_RISPOSTA);
    const n = preventivi.filter(p => p.stato === 'inviato' && !p.esito && (p.inviatoIl || p.data || '') <= limite).length;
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
  if (!cronometro || inPausa(cronometro)) return null;
  const ore = oreCronometro(cronometro, adesso);
  if (ore < ORE_TEMPO_DIMENTICATO) return null;
  const tot = Math.round(ore * 60), h = Math.floor(tot / 60), min = tot % 60;
  return { momento: 'tempo', giorno: iso(new Date(adesso)), titolo: `Il tempo da ${cronometro.nome} corre ancora`, corpo: `Acceso da ${h} ore${min ? ` e ${min} minuti` : ''}. Hai finito?`,
    azioni: [{ azione: 'fermatempo', titolo: 'Ferma ora' }, { azione: 'chiudi', titolo: 'Continua' }] };
}

// (10/12) "Si parte: Rossi alle 8", con il tasto per il navigatore
function notificaParti(l, g = l.data) {
  const azioni = [];
  if (l.dove) azioni.push({ azione: 'vai', titolo: `Portami da ${nomeCorto(l.nome)}`, url: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(indirizzoCompleto(l.dove))}&travelmode=driving` });
  azioni.push({ azione: 'apri', titolo: 'Apri il lavoro' });
  const righe = [l.dove ? indirizzoCompleto(l.dove) : '', l.cosa || ''].filter(Boolean);
  return { momento: 'parti', giorno: g, id: l.id, titolo: `Si parte: ${l.nome} alle ${oraBella(l.ora)}`, corpo: righe.join(' · ') || 'Tra poco il lavoro', azioni };
}
const notifichePausa = g => !!NOTIFICHE.pausaFino && g <= NOTIFICHE.pausaFino;

// Le notifiche dei prossimi giorni, con l'ora in cui devono partire (millisecondi).
// Servono al controllo dell'app aperta in sottofondo e al service worker: il server sa solo le ore (sincronizzaSveglie).
// silenzio = arriva senza suonare (i riassunti); in pausa (ferie) niente, tranne il tempo dimenticato acceso.
function prossimeNotifiche(adesso = new Date(), giorni = 2) {
  const out = [], oggi = iso(adesso);
  const alle = (g, ora) => { const d = daIso(g); d.setHours(+ora.slice(0, 2), +ora.slice(3, 5), 0, 0); return d.getTime(); };
  const metti = (k, n, chiave, quando) => out.push({ ...n, chiave, quando, silenzio: !NOTIFICHE[k].suona });
  for (let i = 0; i <= giorni; i++) {
    const g = giornoDopo(oggi, i);
    if (notifichePausa(g)) continue;
    if (NOTIFICHE.mattina.attiva && giornoDelMomento('mattina', g)) { const n = notificaMattina(g); if (n) metti('mattina', n, 'mattina-' + g, alle(g, NOTIFICHE.mattina.ora)); }
    if (NOTIFICHE.parti.attiva)
      for (const l of lavoriNotifica(g).filter(l => !l.fatto && oraVera(l.ora))) metti('parti', notificaParti(l, g), `parti-${l.id}-${g}-${l.ora}`, alle(g, l.ora) - NOTIFICHE.parti.minuti * 60000);
    if (NOTIFICHE.sera.attiva && giornoDelMomento('sera', g)) { const n = notificaSera(g); if (n) metti('sera', n, 'sera-' + g, alle(g, NOTIFICHE.sera.ora)); }
    if (NOTIFICHE.mese.attiva && g.endsWith('-01')) { const n = notificaMese(g); if (n) metti('mese', n, 'mese-' + g, alle(g, NOTIFICHE.mese.ora)); }
    if (NOTIFICHE.momento.attiva && NOTIFICHE.momento.dentro.promemoria)
      for (const m of promemoriaNotifica(g).filter(m => /^\d\d:\d\d$/.test(m.ora || ''))) metti('momento', notificaPromemoria(m), `promemoria-${m.id}-${g}-${m.ora}`, alle(g, m.ora));
  }
  if (NOTIFICHE.momento.attiva && NOTIFICHE.momento.dentro.tempo && cronometro) {
    // quando il tempo arriva a 9 ore (le pause spostano l'ora in avanti)
    const manca = (ORE_TEMPO_DIMENTICATO - oreCronometro(cronometro, adesso.getTime())) * 3600000;
    const quando = adesso.getTime() + Math.max(0, manca);
    const n = notificaTempo(quando);
    if (n) metti('momento', n, `tempo-${cronometro.lavoroId}-${cronometro.inizio}`, quando);
  }
  return out.sort((a, b) => a.quando - b.quando);
}

// ---- Far partire una notifica sul telefono ----
const ICONA_NOTIFICA = './pwa-192x192.png';
async function mostraNotifica(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const dati = { momento: n.momento, giorno: n.giorno, id: n.id ?? null, conferme: !!n.conferme, chiave: chiaveNotifiche(), azioni: Object.fromEntries((n.azioni || []).map(a => [a.azione, a.url || ''])) };
  const opzioni = { body: n.corpo, icon: ICONA_NOTIFICA, badge: './badge-96x96.png', tag: n.chiave || n.momento, data: dati, silent: !!n.silenzio,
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
  if (!('Notification' in window)) { avvisa(notificheSuIphone() ? "Su iPhone: prima aggiungi l'app alla schermata Home" : 'Questo telefono non riceve le notifiche'); return; }
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission !== 'granted') { disegnaImpostazioni(); avvisa('Le notifiche sono bloccate: vedi le istruzioni in alto'); return; }
  const oggi = tra(0), domani = tra(1);
  const n = notificaMattina(oggi) || notificaSera(oggi) || notificaMattina(domani) || notificaMese(iso(new Date(OGGI.getFullYear(), OGGI.getMonth(), 1)))
    || { momento: 'mattina', giorno: oggi, titolo: 'Così arrivano le notifiche', corpo: 'La mattina i lavori del giorno, la sera quello che resta da chiudere.', azioni: [{ azione: 'apri', titolo: 'Apri' }] };
  const ok = await mostraNotifica({ ...n, chiave: 'prova' });
  preparaNotificheTraPoco();   // (10/12) col permesso appena dato si accendono anche le sveglie ad app chiusa
  avvisa(ok ? 'Notifica mandata: guarda in alto sul telefono' : 'Non sono riuscito a mandarla');
  disegnaImpostazioni();
}

// ---- Tocco sulla notifica (o su un suo tasto): arriva qui dall'indirizzo ?notifica=… o dal service worker ----
// (1/1, controllo generale) Un indirizzo ?notifica=… lo può preparare chiunque e mandarlo come link. Quindi:
// si aprono solo telefonate e pagine https (mai un pezzo di codice), e dall'indirizzo i tasti che CAMBIANO i dati valgono
// solo se portano la chiave che questo telefono ha messo nelle sue notifiche; senza, il link apre l'app e basta.
const INDIRIZZO_NOTIFICA = /^(tel:[+\d][\d\s().-]*$|https:\/\/)/i;
function chiaveNotifiche() {
  try {
    let k = localStorage.getItem('chiave-notifiche');
    if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('chiave-notifiche', k); }
    return k;
  } catch (e) { return ''; }
}
function eseguiAzioneNotifica(azione, d) {
  if (!d) return;
  const vista = v => document.querySelector(`.barra button[data-vista="${v}"]`)?.click();
  if (azione === 'chiudi') return;
  if (azione === 'vai' || azione === 'chiama') { const u = d.azioni && d.azioni[azione]; if (u && INDIRIZZO_NOTIFICA.test(u)) window.open(u, '_blank', 'noopener'); return; }
  // (1/1, controllo generale) A prova finita (sola lettura) i tasti che segnano non fanno e non dicono "fatto": sale il foglio "La prova è finita"
  if (['tuttofatto', 'memofatto', 'fermatempo'].includes(azione) && typeof fermaSegnare === 'function' && fermaSegnare()) { vista('calendario'); return; }
  if (azione === 'tuttofatto') {
    const da = lavoriNotifica(d.giorno).filter(l => !l.fatto && finisceIl(l, d.giorno));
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
  if (azione === 'fermatempo') {   // (1/1) cronometro dimenticato da un altro giorno: non si salvano 73 ore, si chiede l'ora in cima al calendario
    if (cronometro) { controllaCronometro(); if (!cronometro.chiedi) fermaCronometro('salva'); }
    vista('calendario'); return;
  }   // (30/12) "Ferma ora" ferma e basta: non aggiunge un giorno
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
    let azione = q.get('azione') || 'apri';
    const k = chiaveNotifiche();
    if (!d || typeof d !== 'object' || azione === 'vai' || azione === 'chiama' || !k || d.chiave !== k) azione = 'apri';
    if (d && !/^\d{4}-\d{2}-\d{2}$/.test(String(d.giorno || ''))) d.giorno = null;
    eseguiAzioneNotifica(azione, d);
    q.delete('notifica'); q.delete('azione');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  } catch (e) {}
}
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => {
  if (e.data && e.data.tipo === 'notifica') eseguiAzioneNotifica(e.data.azione || 'apri', e.data.dati);
});

// ---- Con l'app aperta in sottofondo: controllo ogni minuto se è l'ora di una notifica ----
// Se sei dentro l'app non ti disturbo: la segno come già vista (il promemoria con l'ora diventa un avviso in basso).
// (10/12) Con le sveglie del server attive, ad app chiusa la mostra il service worker: qui non la rimando (niente doppioni).
const sveglieAttive = () => { try { return !!localStorage.getItem('sveglie-inviate'); } catch (e) { return false; } };
function controllaNotifiche(adesso = Date.now()) {
  if (!ARCHIVIO.pronto()) return;
  let cambiato = false;
  for (const n of prossimeNotifiche(new Date(adesso - 3600000), 1)) {
    if (n.quando > adesso || adesso - n.quando > 3600000 || NOTIFICHE.inviate[n.chiave]) continue;
    NOTIFICHE.inviate[n.chiave] = tra(0); cambiato = true;
    if (document.hidden) { if (!sveglieAttive()) mostraNotifica(n); }
    else if (n.momento === 'promemoria' || n.momento === 'tempo' || n.momento === 'parti') avvisa(n.titolo);
  }
  if (cambiato) {   // tengo solo le ultime due settimane
    const vecchio = tra(-14);
    for (const k of Object.keys(NOTIFICHE.inviate)) if (NOTIFICHE.inviate[k] < vecchio) delete NOTIFICHE.inviate[k];
    dbSalva();
  }
}

// ======== NOTIFICHE AD APP CHIUSA (10/12): le sveglie del piccolo server ========
// Il telefono scrive le notifiche dei prossimi 3 mesi (28/12: prima 7 giorni, e dopo una settimana senza aprire l'app si fermavano) e le lascia al service worker (prossime-notifiche.json);
// al server manda SOLO le ore. All'ora giusta il server manda una sveglia vuota e il service worker mostra quelle dovute.
const VAPID_PUBBLICA = 'BLox--OrzhWJ22CJuJZJ3VG1G4YX2Ux7zT3KB3j-_OgB6C9Z8YFpsuc-FGxOBTyWhwIrgTnpl-cKvmsTlnbD8-Q';   // = server/wrangler.toml
const GIORNI_SVEGLIE = 90;
const b64uInByte = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function iscrizionePush() {
  if (typeof serverAssistente !== 'function' || !serverAssistente() || !('PushManager' in window) || !navigator.serviceWorker) return null;
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg || !reg.active || !reg.pushManager) return null;
  let sub = await reg.pushManager.getSubscription();
  if (sub && localStorage.getItem('push-chiave') !== VAPID_PUBBLICA) { await sub.unsubscribe().catch(() => {}); sub = null; }   // chiave cambiata
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uInByte(VAPID_PUBBLICA) });
    localStorage.setItem('push-chiave', VAPID_PUBBLICA);
  }
  return sub;
}
// Manda al server le ore (solo se sono cambiate dall'ultima volta)
async function sincronizzaSveglie(lista) {
  try {
    const sub = await iscrizionePush();
    if (!sub) return false;
    const adesso = Date.now();
    const quando = [...new Set(lista.filter(n => n.quando > adesso).map(n => n.quando))];
    const firma = sub.endpoint + '|' + quando.join(',');
    if (localStorage.getItem('sveglie-inviate') === firma) return true;
    const r = await fetch(serverAssistente() + '/sveglie', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint, dispositivo: dispositivoAssistente(), quando }) });
    if (r.ok) localStorage.setItem('sveglie-inviate', firma);
    return r.ok;
  } catch (e) { return false; }
}
// Le prossime notifiche, pronte per il service worker, e le ore al server
let _preparaTimer = null;
async function preparaNotificheSW() {
  try {
    if (!ARCHIVIO.pronto()) return;
    const lista = prossimeNotifiche(new Date(), GIORNI_SVEGLIE);
    if ('caches' in window) {
      const c = await caches.open('notifiche');
      await c.put('./prossime-notifiche.json', new Response(JSON.stringify(lista), { headers: { 'Content-Type': 'application/json' } }));
    }
    await sincronizzaSveglie(lista);
  } catch (e) {}
}
// Dopo un cambio (scelte delle notifiche, lavori): un attimo dopo, una volta sola
const preparaNotificheTraPoco = () => { clearTimeout(_preparaTimer); _preparaTimer = setTimeout(preparaNotificheSW, 1500); };
setInterval(() => controllaNotifiche(), 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { controllaNotifiche(); preparaNotificheSW(); } });

// ---- Impostazioni → Notifiche (10/12, scelta B: la giornata in fila) ----
const notificheSuIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
// Le tappe della giornata, nell'ordine in cui arrivano
const TAPPE_NOTIFICHE = ['mattina', 'parti', 'promemoria', 'sera', 'mese', 'tempo'];
const tappaAccesa = t => t === 'promemoria' || t === 'tempo' ? NOTIFICHE.momento.attiva && NOTIFICHE.momento.dentro[t] : NOTIFICHE[t].attiva;
const momentoDiTappa = t => t === 'promemoria' || t === 'tempo' ? 'momento' : t;
function tappaNotifica(t) {
  const N = NOTIFICHE[momentoDiTappa(t)];
  const suona = N.suona ? 'suona' : 'in silenzio';
  const cosa = k => Object.entries(MOMENTI_NOTIFICHE[k].dentro).filter(([d]) => NOTIFICHE[k].dentro[d]).map(([, n]) => n.toLowerCase()).join(', ');
  if (t === 'mattina') return { quando: oraBella(N.ora), nome: 'Cosa c\'è oggi', sotto: `${giorniBrevi(N.giorni || giorniLavoro)} · ${cosa('mattina') || 'niente'}` };
  if (t === 'parti') return { quando: `${N.minuti} min prima`, nome: 'Si parte', sotto: `Prima di ogni lavoro con l'ora · ${suona}` };
  if (t === 'promemoria') return { quando: 'all\'ora', nome: 'Promemoria', sotto: `Quelli con l'ora · ${suona}` };
  if (t === 'sera') return { quando: oraBella(N.ora), nome: 'Chiudi la giornata', sotto: `Solo se resta qualcosa · ${giorniBrevi(N.giorni || giorniLavoro)}` };
  if (t === 'mese') return { quando: `1° del mese`, nome: 'Com\'è andato il mese', sotto: `alle ${oraBella(N.ora)} · ${suona}` };
  return { quando: `dopo ${ORE_TEMPO_DIMENTICATO} ore`, nome: 'Tempo dimenticato acceso', sotto: `Se il cronometro corre ancora · ${suona}` };
}
function riassuntoNotifiche() {
  const stato = !('Notification' in window) ? ' · non disponibili qui' : Notification.permission === 'denied' ? ' · bloccate dal telefono' : Notification.permission === 'default' ? ' · da attivare' : '';
  // (18/12) Se il telefono le blocca conta solo quello (prima: "6 su 6 accese · bloccate dal te…", tagliato e contraddittorio)
  if (NOTIFICHE.pausaFino && NOTIFICHE.pausaFino >= tra(0)) return `In pausa fino a ${nomeGiornoBreve(NOTIFICHE.pausaFino)}`;
  if (stato) return stato.slice(3).charAt(0).toUpperCase() + stato.slice(4);
  return `${TAPPE_NOTIFICHE.filter(tappaAccesa).length} su ${TAPPE_NOTIFICHE.length} accese${stato}`;
}
const nomeGiornoBreve = g => daIso(g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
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
    : `<div class="nt-stato male">${iconaLinea('avviso')}<span><b>Qui le notifiche non arrivano</b><small>Questo telefono non le permette.</small></span></div>`;
  if (Notification.permission === 'denied') return `<div class="nt-stato male">${iconaLinea('avviso')}<span><b>Il telefono blocca le notifiche</b><small>Apri le Impostazioni del telefono, poi App, poi Dimmelo (o Chrome), poi Notifiche, e tocca Consenti.</small></span></div>`;
  if (Notification.permission === 'default') return `<div class="nt-stato">${iconaLinea('avviso')}<span><b>Notifiche da attivare</b><small>Tocca "Mandami una prova": il telefono ti chiede il permesso.</small></span></div>`;
  return sveglieAttive()
    ? `<div class="nt-stato bene">${iconaLinea('ok')}<span><b>Notifiche attive, anche ad app chiusa</b><small>Arrivano all'ora giusta. I tuoi lavori restano sul telefono: al server va solo l'ora.</small></span></div>`
    : `<div class="nt-stato bene">${iconaLinea('ok')}<span><b>Notifiche attive su questo telefono</b><small>Ad app chiusa arrivano se l'app è installata sulla schermata Home.</small></span></div>`;
}
function disegnaNotificheImp(el) {
  const pausa = NOTIFICHE.pausaFino && NOTIFICHE.pausaFino >= tra(0);
  const tappa = t => {
    const x = tappaNotifica(t), acc = tappaAccesa(t);
    return `<button type="button" class="nt-tappa${acc ? '' : ' spenta'}" data-tappa="${t}"><em>${x.quando}</em><b>${x.nome}</b><small>${acc ? x.sotto : 'spenta'}</small></button>`;
  };
  // L'anteprima vera: cosa arriverà domani, con i lavori veri
  const domani = tra(1);
  const ant = prossimeNotifiche(new Date(), 1).filter(n => n.giorno === domani && n.momento !== 'tempo');
  const anteprima = notifichePausa(domani) ? '<p class="nt-vuoto">Domani sei in pausa: niente notifiche.</p>'
    : ant.length ? ant.map(n => `<div class="nt-anteprima"><i>${new Date(n.quando).toTimeString().slice(0, 5).replace(/^0/, '')}${n.silenzio ? ' · in silenzio' : ''}</i><b>${sicuro(n.titolo)}</b><span>${sicuro(String(n.corpo || '').split('\n')[0])}</span></div>`).join('')
    : '<p class="nt-vuoto">Domani per ora niente: nessun lavoro né promemoria.</p>';
  el.innerHTML = `${statoPermessoNotifiche()}
    <div class="nt-linea">${TAPPE_NOTIFICHE.map(tappa).join('')}</div>
    <div class="nt-pausa${pausa ? ' attiva' : ''}">${pausa
      ? `<span><b>In pausa fino a ${nomeGiornoBreve(NOTIFICHE.pausaFino)}</b><small>Niente notifiche fino ad allora.</small></span><button type="button" class="p-link" id="nt-pausa-togli">Togli la pausa</button>`
      : `<span><b>In ferie?</b><small>Fermi tutte le notifiche fino al giorno che scegli.</small></span><button type="button" class="p-link" id="nt-pausa">Metti in pausa</button>`}</div>
    <div class="nt-giorni-tit">Ecco cosa ti arriverà domani</div>
    ${anteprima}
    <button type="button" class="p-tasto pieno nt-prova" id="nt-prova"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['notifica']}</svg>Mandami una prova</button>`;
  el.querySelectorAll('[data-tappa]').forEach(b => { b.onclick = () => apriTappaNotifica(b.dataset.tappa); });
  if ($('nt-pausa')) $('nt-pausa').onclick = apriPausaNotifiche;
  if ($('nt-pausa-togli')) $('nt-pausa-togli').onclick = () => { NOTIFICHE.pausaFino = null; vibra(); salvaNotifiche(); avvisa('Notifiche ripartite'); };
  el.querySelector('#nt-prova').onclick = provaNotifica;
}
// Ogni cambio si salva subito (regola 19), si ridisegna e le sveglie si aggiornano
function salvaNotifiche() { dbSalva(); disegnaImpostazioni(); preparaNotificheTraPoco(); }
function foglioNotifiche() {
  let el = $('nt-pop');
  if (!el) { el = document.createElement('div'); el.id = 'nt-pop'; el.className = 'foglio-sfondo'; el.onclick = e => { if (e.target === el) el.hidden = true; }; document.body.appendChild(el); }
  return el;
}
const X_FOGLIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">' + ICONE['chiudi'] + '</svg>';

// Il foglio di una tappa: accesa/spenta, l'ora (o quanti minuti prima), i giorni, cosa dice, se suona
function apriTappaNotifica(t) {
  const k = momentoDiTappa(t), M = MOMENTI_NOTIFICHE[k], N = NOTIFICHE[k], el = foglioNotifiche();
  const sposta = (o, min) => { let x = (+o.slice(0, 2)) * 60 + (+o.slice(3, 5)) + min; x = (x + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const cambia = f => { f(); vibra(); salvaNotifiche(); disegna(); };
  const disegna = () => {
    const x = tappaNotifica(t), acc = tappaAccesa(t), giorni = (N.giorni || giorniLavoro);
    // (13/12) Il foglio si costruisce una volta sola: dopo un tocco cambia solo il contenuto (prima ripartiva l'animazione
    // d'apertura a ogni tocco, sembrava che l'app si ricaricasse, e si tornava in cima)
    const corpo = `
        <div class="nt-riga-acc"><span><b>${acc ? 'Accesa' : 'Spenta'}</b><small>${M.sotto && t !== 'promemoria' && t !== 'tempo' ? M.sotto : x.sotto.split(' · ')[0]}</small></span>
          <button type="button" class="interruttore${acc ? ' acceso' : ''}" id="nt-acc" role="switch" aria-checked="${acc}" aria-label="${x.nome}"><i></i></button></div>
        ${acc && N.ora && t !== 'tempo' && t !== 'promemoria' ? `<div class="nt-giorni-tit">A che ora</div>
          <div class="nt-ore-grandi"><button type="button" data-min="-15" aria-label="Un quarto d'ora prima">−</button><button type="button" class="nt-ora" id="nt-ora" aria-label="Scegli o scrivi l'ora: ${oraBella(N.ora)}">${oraBella(N.ora)}</button><button type="button" data-min="15" aria-label="Un quarto d'ora dopo">+</button></div>
          <p class="nt-vuoto">Tocca l'ora per sceglierla o scriverla al minuto.</p>
          <div class="nt-ore-veloci">${M.oreVeloci.map(o => `<button type="button" class="${o === N.ora ? 'si' : ''}" data-o="${o}">${oraBella(o)}</button>`).join('')}</div>` : ''}
        ${acc && t === 'parti' ? `<div class="nt-giorni-tit">Quanto prima del lavoro</div>
          <div class="nt-ore-veloci">${MINUTI_PARTI.map(m => `<button type="button" class="${m === N.minuti ? 'si' : ''}" data-minuti="${m}">${m === 60 ? '1 ora' : m + ' min'}</button>`).join('')}</div>` : ''}
        ${acc && (t === 'mattina' || t === 'sera') ? `<div class="nt-giorni-tit">In questi giorni</div><div class="nt-giorni">${nomiGiorniBrevi.map((g, i) => `<button type="button" class="${giorni[i] ? 'si' : ''}" data-g="${i}" aria-pressed="${!!giorni[i]}">${g}</button>`).join('')}</div>` : ''}
        ${acc && Object.keys(M.dentro).length && t !== 'promemoria' && t !== 'tempo' ? `<div class="nt-giorni-tit">Cosa ti dico</div><div class="nt-dentro nt-dentro-righe">${Object.entries(M.dentro).map(([d, n]) => `<button type="button" class="${N.dentro[d] ? 'si' : ''}" data-d="${d}" aria-pressed="${N.dentro[d]}"><span>${n}</span>${CF_SEGNO.replace('class="cf-segno"', `class="cf-segno${N.dentro[d] ? ' si' : ''}"`)}</button>`).join('')}</div>` : ''}
        ${acc ? `<div class="nt-giorni-tit">Come arriva</div><div class="segmenti" id="nt-suona"></div>
          ${t === 'promemoria' || t === 'tempo' ? '<p class="nt-vuoto">Vale per i promemoria e per il tempo dimenticato acceso.</p>' : ''}` : ''}`;
    const gia = el.querySelector(`.nt-foglio[data-tappa="${t}"]`);
    if (gia && !el.hidden) { const c = gia.querySelector('.f-corpo'), su = c.scrollTop; c.innerHTML = corpo; c.scrollTop = su; }
    else el.innerHTML = `<div class="foglio nt-foglio" role="dialog" aria-modal="true" aria-labelledby="nt-tit" data-autosalva data-tappa="${t}">
      <header class="f-testa gutter"><h2 id="nt-tit">${x.nome}</h2><button class="chiudi" id="nt-chiudi" aria-label="Chiudi">${X_FOGLIO}</button></header>
      <div class="f-corpo gutter">${corpo}</div></div>`;
    el.querySelector('#nt-chiudi').onclick = () => { el.hidden = true; };
    if ($('nt-ora')) $('nt-ora').onclick = () => chiediOra(N.ora, { titolo: `${x.nome}: a che ora?` }).then(v => { if (v && v !== N.ora) cambia(() => { N.ora = v; }); });
    el.querySelector('#nt-acc').onclick = () => cambia(() => {
      if (k === 'momento') { N.dentro[t] = !acc; if (N.dentro[t]) N.attiva = true; } else N.attiva = !acc;
    });
    el.querySelectorAll('[data-min]').forEach(b => { b.onclick = () => cambia(() => { N.ora = sposta(N.ora, +b.dataset.min); }); });
    el.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => cambia(() => { N.ora = b.dataset.o; }); });
    el.querySelectorAll('[data-minuti]').forEach(b => { b.onclick = () => cambia(() => { N.minuti = +b.dataset.minuti; }); });
    el.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => {
      const g = giorni.slice(); g[+b.dataset.g] = !g[+b.dataset.g];
      if (!g.some(Boolean)) { avvisa('Lascia almeno un giorno, o spegnila'); return; }
      cambia(() => { N.giorni = g.every((v, i) => v === giorniLavoro[i]) ? null : g; });   // uguali ai giorni di lavoro: seguono quelli
    }; });
    el.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => cambia(() => { N.dentro[b.dataset.d] = !N.dentro[b.dataset.d]; }); });
    if ($('nt-suona')) segmenti($('nt-suona'), { si: 'Suona', no: 'In silenzio' }, N.suona ? 'si' : 'no', v => cambia(() => { N.suona = v === 'si'; }));
  };
  disegna(); el.hidden = false;
}
// "In ferie?": fino a quale giorno niente notifiche
// (18/12, prova prove/vecchie-4) righe con la spunta di Fatto: si sceglie, poi il tasto dice fino a quando.
// "Scegli il giorno" ha sopra un campo data invisibile: toccando la riga si apre il calendario del telefono.
function apriPausaNotifiche() {
  const el = foglioNotifiche(), oggi = OGGI;
  const domenica = iso(new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + ((7 - oggi.getDay()) % 7 || 7)));
  const scelte = [['Fino a domenica', domenica], ['Una settimana', tra(7)], ['Due settimane', tra(14)]];
  let scelto = 0, giorno = '';   // 0-2: una delle scelte; 3: il giorno scelto a mano
  const fino = () => scelto < 3 ? scelte[scelto][1] : giorno;
  el.innerHTML = `<div class="foglio nt-foglio" role="dialog" aria-modal="true" aria-labelledby="nt-tit">
    <header class="f-testa gutter"><h2 id="nt-tit">Pausa delle notifiche</h2><button class="chiudi" id="nt-chiudi" aria-label="Chiudi">${X_FOGLIO}</button></header>
    <div class="f-corpo gutter">
      <p class="imp-testo">Niente notifiche fino al giorno compreso. Poi ripartono da sole.</p>
      <div class="nt-pausa-scelte" role="radiogroup" aria-label="Fino a quando">
        ${scelte.map(([n, g], i) => `<button type="button" class="nt-scelta" data-i="${i}" role="radio">${CF_SEGNO}<span>${n}<small>${maiuscola(nomeGiornoBreve(g))}</small></span></button>`).join('')}
        <label class="nt-scelta nt-scelta-giorno" data-i="3">${CF_SEGNO}<span>Scegli il giorno<small id="nt-giorno-sotto" hidden></small></span>${icona('calendario')}<input type="date" id="nt-fino" min="${tra(0)}" aria-label="Scegli il giorno"></label>
      </div>
      <button type="button" class="salva" id="nt-fino-ok"></button>
    </div></div>`;
  // si cambiano solo spunte, scritta sotto "Scegli il giorno" e tasto: niente ridisegno della finestra
  const aggiorna = () => {
    el.querySelectorAll('.nt-scelta').forEach(r => { const su = +r.dataset.i === scelto; r.querySelector('.cf-segno').classList.toggle('si', su); r.setAttribute('aria-checked', su); });
    const sotto = $('nt-giorno-sotto'); sotto.hidden = !giorno; sotto.textContent = giorno ? maiuscola(nomeGiornoBreve(giorno)) : '';
    $('nt-fino-ok').textContent = scelto === 3 && !giorno ? 'Metti in pausa' : `Metti in pausa fino a ${scelto === 0 ? 'domenica' : nomeGiornoBreve(fino()).replace(/^\S+ /, '')}`;
  };
  const metti = g => { if (!/^\d{4}-\d{2}-\d{2}$/.test(g || '') || g < tra(0)) { avvisa('Scegli un giorno da oggi in poi'); return; }
    NOTIFICHE.pausaFino = g; el.hidden = true; vibraConferma(); salvaNotifiche(); avvisa(`Notifiche in pausa fino a ${nomeGiornoBreve(g)}`); };
  el.querySelector('#nt-chiudi').onclick = () => { el.hidden = true; };
  el.querySelectorAll('button.nt-scelta').forEach(x => { x.onclick = () => { scelto = +x.dataset.i; aggiorna(); }; });
  const d = $('nt-fino');
  // (19/12, controllo) il calendario lo apre già quello dell'app (03c): prima si apriva anche quello del telefono
  d.onclick = () => { scelto = 3; aggiorna(); };
  d.onchange = () => { giorno = d.value; scelto = 3; aggiorna(); };
  el.querySelector('#nt-fino-ok').onclick = () => metti(fino());
  aggiorna();
  el.hidden = false;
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
    const testo = await file.text();
    if (eContatti(testo)) importaContatti(testo);   // (13/12) Contatti → Condividi → l'app
    else if (file.name === 'testo-condiviso.txt') importaContatti(contattoDaTesto(testo));   // contatto condiviso come testo
    else await ripristinaDaFile(file);
  } catch (e) {
    registraErrore({ messaggio: `Copia condivisa: ${e && e.message || e}`, dove: 'ripristino' });
    avvisa('La copia non si è aperta: riprova da Impostazioni › Copia dei dati');
  }
}
(function aspettaDati(n = 0) { if (ARCHIVIO.pronto()) { leggiNotificaDaIndirizzo(); leggiCopiaCondivisa(); preparaNotificheTraPoco(); } else if (n < 100) setTimeout(() => aspettaDati(n + 1), 100); })();
