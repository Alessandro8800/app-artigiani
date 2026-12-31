// (24/12) Il pannello nuovo del titolare: le persone, i piani, i pagamenti, i numeri.
// Tutte le strade stanno sotto /pannello/api/admin/… e passano dalla stessa password della paginetta di prima.
// Regola che non si tocca: qui si vedono i NUMERI di una persona (quanti lavori, quanto usa l'app), mai i dati dei suoi clienti.
import { chiudiStripe } from './stripe.js';
import { preparaAccount, impostazioniAdmin, pianoDi, segnaStoria, piuGiorniIso, IMPOSTAZIONI_BASE, pulisciEmail, emailValida, GRATIS, ricordaPassato, leggiCorpo } from './account.js';

const tutte = async (p) => (await p.all()).results;
// (1/1) un giorno VERO: niente mese 13 né 30 febbraio (qui può essere nel futuro: sono le scadenze scritte dal titolare)
const giornoValido = g => { if (typeof g !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(g)) return false; const d = new Date(g + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === g; };
const it = g => g ? g.slice(8, 10) + '/' + g.slice(5, 7) + '/' + g.slice(0, 4) : '';   // 2027-01-24 → 24/01/2027
const idDi = codice => String(codice || '').slice(2);   // "u:<id>" → id
// (30/12) Un giorno più N mesi, fermandosi all'ultimo giorno del mese giusto: 31/01 + 1 mese = 28/02 (prima dava il 3 marzo)
export const piuMesiIso = (giorno, mesi) => {
  const d = new Date(giorno + 'T12:00:00Z'), g = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + mesi);
  d.setUTCDate(Math.min(g, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString().slice(0, 10);
};
const euro = n => (+n || 0).toFixed(2).replace('.', ',') + ' €';
const perMesi = m => `${m} ${m === 1 ? 'mese' : 'mesi'}`;

// Quanto ha usato l'app ogni persona da un certo giorno: frasi, spesa, giorni in cui c'era
async function usoPerPersona(db, da) {
  const [uso, tocchi] = await Promise.all([
    tutte(db.prepare("SELECT codice, giorno, frasi, preventivi, costo_usd, errori FROM uso WHERE codice LIKE 'u:%' AND giorno >= ?").bind(da)),
    tutte(db.prepare("SELECT codice, giorno, SUM(n) AS n FROM tocchi WHERE codice LIKE 'u:%' AND giorno >= ? GROUP BY codice, giorno").bind(da)),
  ]);
  const m = new Map();
  const di = c => { const id = idDi(c); if (!m.has(id)) m.set(id, { frasi: 0, preventivi: 0, usd: 0, tocchi: 0, giorni: new Set() }); return m.get(id); };
  for (const r of uso) { const x = di(r.codice); x.frasi += r.frasi || 0; x.preventivi += r.preventivi || 0; x.usd += r.costo_usd || 0; if (r.frasi) x.giorni.add(r.giorno); }
  for (const r of tocchi) { const x = di(r.codice); x.tocchi += r.n || 0; x.giorni.add(r.giorno); }
  return { m, uso, tocchi };
}

// Una persona come la vede il pannello (senza niente di riservato)
function personaPubblica(u, oggi, imp, copia, usoSuo, L) {
  const p = pianoDi(u, oggi, imp.giorni_prova || 30);
  return {
    id: u.id, email: u.email, nome: u.nome || '', attivita: u.attivita || '', telefono: u.telefono || '', citta: u.citta || '',
    creato: u.creato, visto: u.visto || u.ultimo_accesso || u.creato, versione: u.versione || '', piattaforma: u.piattaforma || '', installata: !!u.installata,
    piano: p.tipo, piano_fino: p.fino, piano_giorni: p.giorni, pro_dal: u.pro_dal || null, note: u.note || '', frasi_mese: u.frasi_mese ?? null, origine: u.origine || '',
    google: !!u.google, disdetto: p.tipo === 'pro' && u.disdetto ? u.disdetto : null,
    copia: copia ? { quando: copia.quando, lavori: copia.lavori, clienti: copia.clienti } : null,
    frasi30: usoSuo ? usoSuo.frasi : 0, preventivi30: usoSuo ? usoSuo.preventivi : 0, tocchi30: usoSuo ? usoSuo.tocchi : 0,
    giorni30: usoSuo ? usoSuo.giorni.size : 0, euro30: usoSuo ? +(usoSuo.usd * L.euroPerDollaro).toFixed(4) : 0,
  };
}

export async function admin(request, env, url, strada, { json, no, oggi, L }) {
  const db = env.DB, ogg = oggi();
  await preparaAccount(db);
  const imp = await impostazioniAdmin(db);
  const da30 = piuGiorniIso(ogg, -29);
  const corpo = request.method === 'POST' ? await leggiCorpo(request) : {};
  const trova = id => db.prepare('SELECT * FROM utenti WHERE id = ?').bind(String(id || '')).first();

  // ---------- GET admin/utenti → tutte le persone, con i numeri degli ultimi 30 giorni ----------
  if (request.method === 'GET' && (strada === 'utenti' || strada === 'csv' || strada === 'panoramica')) {
    const [utenti, copie, { m, uso, tocchi }] = await Promise.all([
      tutte(db.prepare('SELECT * FROM utenti ORDER BY creato DESC LIMIT 5000')),
      tutte(db.prepare("SELECT utente, quando, lavori, clienti FROM copie WHERE quale = 'ultima'")),
      usoPerPersona(db, strada === 'panoramica' ? piuGiorniIso(ogg, -89) : da30),
    ]);
    const copiaDi = new Map(copie.map(c => [c.utente, c]));
    // per la panoramica i numeri "30 giorni" si rifanno sugli ultimi 30 (la serie ne prende 90)
    let m30 = m;
    if (strada === 'panoramica') {
      m30 = new Map();
      const di = c => { const id = idDi(c); if (!m30.has(id)) m30.set(id, { frasi: 0, preventivi: 0, usd: 0, tocchi: 0, giorni: new Set() }); return m30.get(id); };
      for (const r of uso) if (r.giorno >= da30) { const x = di(r.codice); x.frasi += r.frasi || 0; x.preventivi += r.preventivi || 0; x.usd += r.costo_usd || 0; if (r.frasi) x.giorni.add(r.giorno); }
      for (const r of tocchi) if (r.giorno >= da30) { const x = di(r.codice); x.tocchi += r.n || 0; x.giorni.add(r.giorno); }
    }
    const persone = utenti.map(u => personaPubblica(u, ogg, imp, copiaDi.get(u.id), m30.get(u.id), L));

    if (strada === 'utenti') return json({ oggi: ogg, impostazioni: imp, utenti: persone });

    if (strada === 'csv') {
      const col = ['email', 'nome', 'attivita', 'telefono', 'citta', 'piano', 'piano_fino', 'creato', 'visto', 'versione', 'installata', 'frasi30', 'giorni30', 'euro30', 'note'];
      // (31/12, collaudo) un testo che comincia con = + - @ in Excel diventerebbe una formula: gli si mette davanti un apostrofo
      const c = v => { const s = String(v ?? ''); return '"' + (/^[=@\t\r]/.test(s) || (/^[+\-]/.test(s) && !/^[+\-][\d\s.,]*$/.test(s)) ? "'" : '') + s.replace(/"/g, '""') + '"'; };
      const righe = [col.join(';'), ...persone.map(p => col.map(k => c(k === 'installata' ? (p[k] ? 'sì' : 'no') : p[k])).join(';'))];
      return new Response('\ufeff' + righe.join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="dimmelo-utenti-${ogg}.csv"` } });
    }

    // ---------- panoramica: i numeri che contano, e l'andamento di 90 giorni ----------
    const conta = f => persone.filter(f).length;
    const attiviDa = g => { const s = new Set(); for (const r of uso) if (r.giorno >= g && r.frasi) s.add(r.codice); for (const r of tocchi) if (r.giorno >= g) s.add(r.codice); return s.size; };
    const pro = conta(p => p.piano === 'pro'), mese = ogg.slice(0, 7);
    const usdMese = uso.filter(r => r.giorno.startsWith(mese)).reduce((s, r) => s + (r.costo_usd || 0), 0);
    const giorni = [];
    for (let i = 89; i >= 0; i--) {
      const g = piuGiorniIso(ogg, -i), att = new Set();
      let frasi = 0, usd = 0;
      for (const r of uso) if (r.giorno === g) { frasi += r.frasi || 0; usd += r.costo_usd || 0; if (r.frasi) att.add(r.codice); }
      for (const r of tocchi) if (r.giorno === g) att.add(r.codice);
      giorni.push({ giorno: g, nuovi: utenti.filter(u => String(u.creato || '').slice(0, 10) === g).length, attivi: att.size, frasi, euro: +(usd * L.euroPerDollaro).toFixed(4) });
    }
    // Chi è arrivato almeno 7 (o 30) giorni fa: quanti c'erano ancora dopo
    const tornati = quanti => {
      const vecchi = utenti.filter(u => String(u.creato || '').slice(0, 10) <= piuGiorniIso(ogg, -quanti));
      if (!vecchi.length) return null;
      const ok = vecchi.filter(u => { const dal = piuGiorniIso(String(u.creato).slice(0, 10), quanti), c = 'u:' + u.id;
        return uso.some(r => r.codice === c && r.giorno >= dal && r.frasi) || tocchi.some(r => r.codice === c && r.giorno >= dal); });
      return { su: vecchi.length, tornati: ok.length };
    };
    const [funzioni, azioni, segnalazioni, incassi] = await Promise.all([
      tutte(db.prepare("SELECT evento, SUM(n) AS n, COUNT(DISTINCT codice) AS persone FROM tocchi WHERE codice LIKE 'u:%' AND giorno >= ? GROUP BY evento ORDER BY n DESC LIMIT 40").bind(da30)),
      tutte(db.prepare("SELECT azione, SUM(n) AS n, COUNT(DISTINCT codice) AS persone FROM azioni WHERE codice LIKE 'u:%' AND giorno >= ? GROUP BY azione ORDER BY n DESC LIMIT 40").bind(da30)),
      db.prepare("SELECT COUNT(*) AS n FROM segnalazioni WHERE stato = 'nuova'").first(),
      tutte(db.prepare('SELECT substr(quando, 1, 7) AS mese, SUM(importo) AS euro, COUNT(*) AS n FROM pagamenti_abb GROUP BY mese ORDER BY mese DESC LIMIT 12')),
    ]);
    return json({
      oggi: ogg, impostazioni: imp, limiti: { tettoPersonaEuro: L.tettoPersonaEuro, tettoMeseEuro: L.tettoMeseEuro },
      numeri: {
        iscritti: persone.length, nuovi7: conta(p => String(p.creato).slice(0, 10) >= piuGiorniIso(ogg, -6)), nuovi30: conta(p => String(p.creato).slice(0, 10) >= da30),
        attivi1: attiviDa(ogg), attivi7: attiviDa(piuGiorniIso(ogg, -6)), attivi30: attiviDa(da30),
        prova: conta(p => p.piano === 'prova'), pro, finita: conta(p => p.piano === 'finita'), bloccati: conta(p => p.piano === 'bloccato'),
        conCopia: conta(p => !!p.copia), installata: conta(p => p.installata),
        incassoMese: +(pro * (imp.prezzo_mese || 0)).toFixed(2), spesaMese: +(usdMese * L.euroPerDollaro).toFixed(2),
        tornati7: tornati(7), tornati30: tornati(30), segnalazioni: segnalazioni ? segnalazioni.n : 0,
      },
      giorni, funzioni, azioni, incassi,
      inScadenza: persone.filter(p => p.piano !== 'bloccato' && p.piano !== 'finita' && p.piano_giorni != null && p.piano_giorni <= 7).sort((a, b) => a.piano_giorni - b.piano_giorni).slice(0, 50),
    });
  }

  // ---------- GET admin/analisi → come sta andando con tutti: dove si fermano, chi torna, cosa non va ----------
  if (request.method === 'GET' && strada === 'analisi') {
    const da90 = piuGiorniIso(ogg, -89), da14 = piuGiorniIso(ogg, -13);
    const [utenti, copie, uso, tocchi, errori] = await Promise.all([
      tutte(db.prepare('SELECT * FROM utenti ORDER BY creato')),
      tutte(db.prepare("SELECT utente, clienti FROM copie WHERE quale = 'ultima'")),
      tutte(db.prepare("SELECT codice, giorno, frasi, annullate, conferme, errori, preventivi FROM uso WHERE codice LIKE 'u:%' AND giorno >= ?").bind(da90)),
      tutte(db.prepare("SELECT codice, giorno, evento, n FROM tocchi WHERE codice LIKE 'u:%' AND giorno >= ?").bind(da90)),
      tutte(db.prepare("SELECT messaggio, SUM(n) AS n, COUNT(DISTINCT codice) AS persone, MAX(giorno) AS ultimo FROM errori_app WHERE codice LIKE 'u:%' AND giorno >= ? GROUP BY messaggio ORDER BY persone DESC, n DESC LIMIT 15").bind(da30)),
    ]);
    const tot = utenti.length, conCopia = new Set(copie.map(c => c.utente)), clientiDi = new Map(copie.map(c => [c.utente, c.clienti || 0]));
    const giorniDi = new Map();   // persona → i giorni in cui c'era
    const segna = (c, g) => { const id = idDi(c); if (!giorniDi.has(id)) giorniDi.set(id, new Set()); giorniDi.get(id).add(g); };
    for (const r of uso) if (r.frasi) segna(r.codice, r.giorno);
    for (const r of tocchi) segna(r.codice, r.giorno);
    const passiDi = u => { try { return JSON.parse(u.passi || '{}') || {}; } catch (e) { return {}; } };
    const breve = u => ({ id: u.id, nome: u.nome || u.email, email: u.email, telefono: u.telefono || '', creato: u.creato, visto: u.visto || u.creato, piano: pianoDi(u, ogg, imp.giorni_prova || 30).tipo });

    // L'imbuto: quanti arrivano a ogni passo. La differenza tra un passo e il successivo è dove si perdono.
    const fatto = k => utenti.filter(u => passiDi(u)[k]).length;
    const tornati = utenti.filter(u => { const dal = piuGiorniIso(String(u.creato).slice(0, 10), 7); return [...(giorniDi.get(u.id) || [])].some(g => g >= dal); }).length;
    const imbuto = [['Si iscrive', tot], ['Crea il primo lavoro', fatto('lavoro')], ['Dice la prima frase a Parla', fatto('frase')], ['Segna un lavoro fatto', fatto('fatto')],
      ['Segna un pagamento', fatto('pagamento')], ['Torna dopo la prima settimana', tornati], ['Diventa Pro', utenti.filter(u => pianoDi(u, ogg).tipo === 'pro').length]].map(([nome, n]) => ({ nome, n }));

    // Dove c'è attrito: gruppi di persone da guardare (e magari da chiamare)
    const giorniDa = u => Math.round((new Date(ogg + 'T12:00:00Z') - new Date(String(u.creato).slice(0, 10) + 'T12:00:00Z')) / 86400000);
    const attivoDa = (u, g) => [...(giorniDi.get(u.id) || [])].some(x => x >= g);
    const gruppo = (chiave, titolo, perche, f) => { const l = utenti.filter(f); return { chiave, titolo, perche, n: l.length, persone: l.slice(-40).reverse().map(breve) }; };
    const attrito = [
      gruppo('mai_lavoro', 'Iscritti da più di 2 giorni, nessun lavoro', 'Non hanno capito da dove si comincia, o hanno solo guardato.', u => giorniDa(u) > 2 && !passiDi(u).lavoro),
      gruppo('mai_frase', 'Hanno dei lavori, ma non hanno mai parlato all’app', 'Parla è il motivo per pagare: se non lo provano, non pagano.', u => giorniDa(u) > 2 && passiDi(u).lavoro && !passiDi(u).frase),
      gruppo('spariti', 'Usavano l’app, fermi da 14 giorni', 'Erano attivi e hanno smesso: vale la pena chiedere perché.', u => (giorniDi.get(u.id) || new Set()).size >= 3 && !attivoDa(u, da14)),
      gruppo('senza_copia', 'Senza copia online', 'Se perdono il telefono perdono tutto.', u => giorniDa(u) > 1 && !conCopia.has(u.id)),
      gruppo('non_installata', 'Usano l’app dal browser, non installata', 'Chi non la installa la dimentica: niente icona, niente notifiche.', u => u.piattaforma && !u.installata),
      gruppo('prova_attivi', 'Prova che finisce entro 7 giorni, e la usano', 'Sono quelli da far passare a Pro adesso.', u => { const p = pianoDi(u, ogg, imp.giorni_prova || 30); return p.tipo === 'prova' && p.giorni <= 7 && attivoDa(u, piuGiorniIso(ogg, -6)); }),
      gruppo('finita_attivi', 'Prova finita, ma aprono ancora l’app', 'La usano a mano senza Parla: sono vicini a pagare.', u => pianoDi(u, ogg, imp.giorni_prova || 30).tipo === 'finita' && attivoDa(u, piuGiorniIso(ogg, -6))),
      // (24/12 sera) I 20 clienti li ferma il telefono; qui si vede chi è andato oltre lo stesso (la copia online non si rifiuta mai)
      gruppo('gratis_oltre', `Prova oltre i ${GRATIS.clienti} clienti`, 'In prova (o a prova finita) con più clienti di quanti la prova ne permette: li avevano già, o il telefono non li ha fermati. Sono da far passare a Pro.',
        u => ['prova', 'finita'].includes(pianoDi(u, ogg, imp.giorni_prova || 30).tipo) && (clientiDi.get(u.id) || 0) > GRATIS.clienti),
    ];

    // Chi torna: per settimana di iscrizione, quanti c'erano nelle settimane dopo
    const lunedi = g => { const d = new Date(g + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
    const perSett = new Map();
    for (const u of utenti) { const s = lunedi(String(u.creato).slice(0, 10)); if (s >= lunedi(da90)) { if (!perSett.has(s)) perSett.set(s, []); perSett.get(s).push(u); } }
    const coorti = [...perSett.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-10).map(([sett, lista]) => ({ sett, iscritti: lista.length,
      dopo: [1, 2, 3, 4].map(k => { const dal = piuGiorniIso(sett, 7 * k), al = piuGiorniIso(sett, 7 * k + 6); return dal > ogg ? null : lista.filter(u => [...(giorniDi.get(u.id) || [])].some(g => g >= dal && g <= al)).length; }) }));

    // Quante persone usano ogni funzione (30 giorni), e com'è messo Parla
    const chiUsa = new Map(), volte = new Map();
    for (const r of tocchi) if (r.giorno >= da30) { if (!chiUsa.has(r.evento)) chiUsa.set(r.evento, new Set()); chiUsa.get(r.evento).add(r.codice); volte.set(r.evento, (volte.get(r.evento) || 0) + (r.n || 0)); }
    const attivi30 = utenti.filter(u => attivoDa(u, da30)).length;
    const funzioni = [...chiUsa.entries()].map(([evento, s]) => ({ evento, persone: s.size, volte: volte.get(evento) })).sort((a, b) => b.persone - a.persone);
    const u30 = uso.filter(r => r.giorno >= da30), s = k => u30.reduce((x, r) => x + (r[k] || 0), 0);
    const conta = k => { const m = new Map(); for (const u of utenti) { const v = (typeof k === 'function' ? k(u) : u[k]) || 'Non si sa'; m.set(v, (m.get(v) || 0) + 1); } return [...m.entries()].map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n).slice(0, 12); };
    return json({ oggi: ogg, totale: tot, attivi30, imbuto, attrito, coorti, funzioni, errori,
      parla: { frasi: s('frasi'), annullate: s('annullate'), conferme: s('conferme'), errori: s('errori'), persone: new Set(u30.filter(r => r.frasi).map(r => r.codice)).size },
      telefoni: conta('piattaforma'), citta: conta('citta'), origini: conta('origine'), installata: utenti.filter(u => u.installata).length,
      versioni: conta(u => String(u.versione || '').slice(0, 10)) });
  }

  // ---------- GET admin/utente?id= → tutto di una persona ----------
  if (request.method === 'GET' && strada === 'utente') {
    const u = await trova(url.searchParams.get('id'));
    if (!u) return no(404, 'utente', 'Persona non trovata');
    const c = 'u:' + u.id, da60 = piuGiorniIso(ogg, -59);
    const [copia, sessioni, uso, tocchi, azioni, errori, segnalazioni, storia, pagamenti] = await Promise.all([
      db.prepare("SELECT quando, lavori, clienti, dispositivo, length(dati) AS peso FROM copie WHERE utente = ? AND quale = 'ultima'").bind(u.id).first(),
      tutte(db.prepare('SELECT dispositivo, creata, ultimo_uso FROM sessioni WHERE utente = ?').bind(u.id)),
      tutte(db.prepare('SELECT giorno, frasi, chiamate, preventivi, annullate, conferme, errori, costo_usd FROM uso WHERE codice = ? AND giorno >= ? ORDER BY giorno').bind(c, da60)),
      tutte(db.prepare('SELECT evento, SUM(n) AS n, COUNT(DISTINCT giorno) AS giorni, MAX(giorno) AS ultimo FROM tocchi WHERE codice = ? AND giorno >= ? GROUP BY evento ORDER BY n DESC').bind(c, da60)),
      tutte(db.prepare('SELECT azione, SUM(n) AS n FROM azioni WHERE codice = ? AND giorno >= ? GROUP BY azione ORDER BY n DESC').bind(c, da60)),
      tutte(db.prepare('SELECT giorno, messaggio, versione, n FROM errori_app WHERE codice = ? ORDER BY giorno DESC LIMIT 50').bind(c)),
      tutte(db.prepare('SELECT id, quando, testo, versione, stato FROM segnalazioni WHERE codice = ? ORDER BY quando DESC LIMIT 50').bind(c)),
      tutte(db.prepare('SELECT quando, cosa, dettaglio FROM storia WHERE utente = ? ORDER BY id DESC LIMIT 200').bind(u.id)),
      tutte(db.prepare('SELECT id, quando, importo, mesi, fino, fonte, nota FROM pagamenti_abb WHERE utente = ? ORDER BY id DESC').bind(u.id)),
    ]);
    const giorniTocchi = await tutte(db.prepare('SELECT giorno, SUM(n) AS n FROM tocchi WHERE codice = ? AND giorno >= ? GROUP BY giorno').bind(c, da60));
    const { m } = await usoPerPersona(db, da30);
    let passi = {}; try { passi = JSON.parse(u.passi || '{}'); } catch (e) { /* niente */ }
    return json({ oggi: ogg, impostazioni: imp, utente: personaPubblica(u, ogg, imp, copia, m.get(u.id), L), copia, sessioni, uso: uso.map(r => ({ ...r, euro: +(r.costo_usd * L.euroPerDollaro).toFixed(4) })),
      giorniTocchi, tocchi, azioni, errori, segnalazioni, storia, pagamenti, passi, totalePagato: pagamenti.reduce((s, p) => s + (p.importo || 0), 0) });
  }

  if (request.method !== 'POST') return no(404, 'strada', 'Strada sconosciuta');

  // ---------- POST admin/utente { id, piano, prova_fino, pro_fino, stato, note, frasi_mese } ----------
  if (strada === 'utente') {
    const u = await trova(corpo.id);
    if (!u) return no(404, 'utente', 'Persona non trovata');
    const set = [], val = [], fatti = [];
    const metti = (col, v) => { set.push(col + ' = ?'); val.push(v); };
    // (31/12, collaudo) Bloccare, o rimettere in Prova, chi paga con la carta: prima si chiude l'abbonamento su Stripe, sennò continua a pagare
    if (u.stripe_cliente && (corpo.stato === 'bloccato' || corpo.piano === 'prova')) {
      try { await chiudiStripe(env, u); } catch (e) { return no(502, 'stripe', 'Non riesco a chiudere il suo abbonamento su Stripe: riprova tra poco' ); }
      if (u.stripe_abbonamento) { metti('stripe_abbonamento', null); fatti.push(['pagamento', 'Abbonamento Stripe chiuso dal pannello']); }
    }
    if (corpo.piano === 'pro' || corpo.piano === 'prova') {
      metti('piano', corpo.piano); metti('disdetto', null);
      if (corpo.piano === 'pro' && u.piano !== 'pro') metti('pro_dal', ogg);
      fatti.push(['piano', corpo.piano === 'pro' ? 'Pro' : 'Prova']);
    }
    for (const k of ['prova_fino', 'pro_fino']) if (k in corpo) {
      if (corpo[k] && !giornoValido(corpo[k])) return no(400, 'data', 'Data non valida');
      metti(k, corpo[k] || null); fatti.push(['piano', (k === 'pro_fino' ? 'Pro ' : 'Prova ') + (corpo[k] ? 'fino al ' + it(corpo[k]) : 'senza scadenza')]);
    }
    if (corpo.stato === 'attivo' || corpo.stato === 'bloccato') { metti('stato', corpo.stato); if (corpo.stato !== (u.stato || 'attivo')) fatti.push([corpo.stato === 'bloccato' ? 'bloccato' : 'sbloccato', '']); }
    if ('note' in corpo) metti('note', String(corpo.note || '').slice(0, 2000));
    // (24/12) I dati della persona si correggono a mano. L'email è quella a cui scriverle: per entrare l'app la riconosce
    // dall'account Google, quindi cambiarla qui non le toglie l'accesso. Attività, telefono e città corretti a mano restano fermi.
    if ('email' in corpo) {
      const email = pulisciEmail(corpo.email);
      if (!emailValida(email)) return no(400, 'email', 'Email non valida');
      if (email !== u.email) {
        if (await db.prepare('SELECT id FROM utenti WHERE email = ? AND id <> ?').bind(email, u.id).first()) return no(409, 'email_usata', 'Questa email è già di un’altra persona');
        metti('email', email); fatti.push(['nota', `Email cambiata dal pannello: ${u.email} → ${email}`]);
      }
    }
    const pulito = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    if ('nome' in corpo) metti('nome', pulito(corpo.nome, 60));
    if ('origine' in corpo) metti('origine', pulito(corpo.origine, 60));
    const fissi = new Set(String(u.fissi || '').split(',').filter(Boolean));
    for (const [k, max] of [['attivita', 80], ['telefono', 30], ['citta', 80]]) if (k in corpo) { const v = pulito(corpo[k], max); if (v !== (u[k] || '')) { metti(k, v); fissi.add(k); } }
    if (fissi.size !== String(u.fissi || '').split(',').filter(Boolean).length) metti('fissi', [...fissi].join(','));
    if (!set.length && ['email', 'nome', 'origine', 'attivita', 'telefono', 'citta'].some(k => k in corpo)) return json({ ok: true });
    if ('frasi_mese' in corpo) metti('frasi_mese', corpo.frasi_mese === '' || corpo.frasi_mese == null ? null : Math.max(0, Math.round(+corpo.frasi_mese) || 0));
    if (!set.length) return no(400, 'niente', 'Niente da cambiare');
    await db.prepare(`UPDATE utenti SET ${set.join(', ')} WHERE id = ?`).bind(...val, u.id).run();
    for (const [cosa, d] of fatti) await segnaStoria(db, u.id, cosa, d);
    return json({ ok: true });
  }

  // ---------- POST admin/pagamento { utente, importo, mesi, nota } → segna un pagamento e allunga il Pro ----------
  if (strada === 'pagamento') {
    const u = await trova(corpo.utente);
    if (!u) return no(404, 'utente', 'Persona non trovata');
    const importo = Math.max(0, +corpo.importo || 0), mesi = Math.min(36, Math.max(1, Math.round(+corpo.mesi) || 1));
    const da = u.piano === 'pro' && u.pro_fino && u.pro_fino > ogg ? u.pro_fino : ogg;
    const fino = piuMesiIso(da, mesi);
    // com'era il piano un attimo prima: se il pagamento viene tolto, si torna lì
    const prima = JSON.stringify({ piano: u.piano || 'prova', pro_fino: u.pro_fino || null, pro_dal: u.pro_dal || null, disdetto: u.disdetto || null });
    await db.batch([
      db.prepare("INSERT INTO pagamenti_abb (utente, quando, importo, mesi, fino, fonte, nota, prima) VALUES (?, ?, ?, ?, ?, 'manuale', ?, ?)").bind(u.id, new Date().toISOString(), importo, mesi, fino, String(corpo.nota || '').slice(0, 200), prima),
      db.prepare("UPDATE utenti SET piano = 'pro', pro_fino = ?, pro_dal = COALESCE(pro_dal, ?), stato = 'attivo', disdetto = NULL WHERE id = ?").bind(fino, ogg, u.id),
    ]);
    await segnaStoria(db, u.id, 'pagamento', `${euro(importo)} per ${perMesi(mesi)}: Pro fino al ${it(fino)}`);
    return json({ ok: true, fino });
  }
  // ---------- POST admin/togli-pagamento { id } → via il pagamento; il piano torna com'era prima di quel pagamento ----------
  // (30/12) Prima il pagamento spariva ma la persona restava Pro fino a quella data, e in Storia non restava niente.
  // Il piano si riporta indietro solo se è ancora quello lasciato da QUESTO pagamento (è l'ultimo, e la scadenza è la sua):
  // se dopo ci sono altri pagamenti o la data è stata cambiata a mano non si tocca, e la Storia lo dice.
  if (strada === 'togli-pagamento') {
    const p = await db.prepare('SELECT * FROM pagamenti_abb WHERE id = ?').bind(+corpo.id || 0).first();
    if (!p) return json({ ok: true });
    const u = await trova(p.utente), via = db.prepare('DELETE FROM pagamenti_abb WHERE id = ?').bind(p.id);
    if (!u) { await via.run(); return json({ ok: true }); }
    // (31/12, collaudo) Un pagamento arrivato da Stripe si toglie solo dall'elenco: il piano lo decide Stripe, non questa riga
    if (p.fonte === 'stripe') { await via.run(); await segnaStoria(db, u.id, 'pagamento', `Tolto dall’elenco un pagamento Stripe (${euro(p.importo)}): il piano non cambia`); return json({ ok: true, cambiata: false }); }
    const dopo = await db.prepare('SELECT 1 AS c FROM pagamenti_abb WHERE utente = ? AND id > ?').bind(u.id, p.id).first();
    let nuovo = null, esito = 'la scadenza del Pro non è cambiata (sistemala a mano se serve)';
    if (!dopo && u.piano === 'pro' && u.pro_fino === p.fino) {
      try { nuovo = JSON.parse(p.prima); } catch (e) { /* niente */ }
      if (!nuovo || typeof nuovo !== 'object') {
        // i pagamenti segnati prima del 30/12 non ricordano com'era: si torna alla scadenza del pagamento di prima; se non c'è, alla prova
        const prec = await db.prepare('SELECT fino FROM pagamenti_abb WHERE utente = ? AND id < ? ORDER BY id DESC LIMIT 1').bind(u.id, p.id).first();
        nuovo = prec && prec.fino ? { piano: 'pro', pro_fino: prec.fino, pro_dal: u.pro_dal || null, disdetto: null } : { piano: 'prova', pro_fino: null, pro_dal: null, disdetto: null };
      }
      nuovo = { piano: nuovo.piano === 'pro' ? 'pro' : nuovo.piano === 'gratis' ? 'gratis' : 'prova', pro_fino: giornoValido(nuovo.pro_fino) ? nuovo.pro_fino : null, pro_dal: nuovo.pro_dal || null, disdetto: nuovo.disdetto || null };
      esito = nuovo.piano !== 'pro' ? 'non è più Pro' : nuovo.pro_fino ? 'torna Pro fino al ' + it(nuovo.pro_fino) : 'torna Pro senza scadenza';
    }
    await db.batch([via, ...(nuovo ? [db.prepare('UPDATE utenti SET piano = ?, pro_fino = ?, pro_dal = ?, disdetto = ? WHERE id = ?').bind(nuovo.piano, nuovo.pro_fino, nuovo.pro_dal, nuovo.disdetto, u.id)] : [])]);
    await segnaStoria(db, u.id, 'pagamento', `Tolto il pagamento di ${perMesi(p.mesi)} (${euro(p.importo)}): ${esito}`);
    return json({ ok: true, cambiata: !!nuovo, ...(nuovo ? { piano: nuovo.piano, pro_fino: nuovo.pro_fino } : {}) });
  }

  // ---------- POST admin/impostazioni { giorni_prova, prezzo_mese, prezzo_anno, frasi_mese_prova, frasi_mese_pro } ----------
  if (strada === 'impostazioni') {
    const lista = [];
    for (const k of Object.keys(IMPOSTAZIONI_BASE)) if (k in corpo) {
      const v = corpo[k] === '' || corpo[k] == null ? '' : String(Math.max(0, +corpo[k] || 0));
      lista.push(db.prepare('INSERT INTO impostazioni_admin (chiave, valore) VALUES (?, ?) ON CONFLICT (chiave) DO UPDATE SET valore = excluded.valore').bind(k, v));
    }
    if (lista.length) await db.batch(lista);
    return json({ ok: true, impostazioni: await impostazioniAdmin(db) });
  }

  // ---------- POST admin/esci { id } → lo fa uscire da tutti i telefoni; admin/elimina { id } → via tutto ----------
  if (strada === 'esci') {
    const u = await trova(corpo.id);
    if (!u) return no(404, 'utente', 'Persona non trovata');
    await db.prepare('DELETE FROM sessioni WHERE utente = ?').bind(u.id).run();
    await segnaStoria(db, u.id, 'uscito', 'dal pannello');
    return json({ ok: true });
  }
  if (strada === 'elimina') {
    const u = await trova(corpo.id);
    if (!u) return no(404, 'utente', 'Persona non trovata');
    const chi = 'u:' + u.id;
    // (31/12, collaudo) come dall'app: prima si chiude l'abbonamento su Stripe, sennò continua a pagare un account che non c'è più
    try { await chiudiStripe(env, u, true); } catch (e) { return no(502, 'stripe', 'Non riesco a chiudere il suo abbonamento su Stripe: riprova tra poco'); }
    await db.batch([
      ...await ricordaPassato(env, db, u),   // (28/12) se rientra, la prova non riparte e la spesa del mese resta contata
      ...['copie', 'sessioni', 'storia', 'pagamenti_abb'].map(t => db.prepare(`DELETE FROM ${t} WHERE utente = ?`).bind(u.id)),
      ...['uso', 'frasi', 'tocchi', 'errori_app', 'segnalazioni', 'azioni'].map(t => db.prepare(`DELETE FROM ${t} WHERE codice = ?`).bind(chi)),
      db.prepare('DELETE FROM utenti WHERE id = ?').bind(u.id),
    ]);
    return json({ ok: true });
  }
  return no(404, 'strada', 'Strada sconosciuta');
}
