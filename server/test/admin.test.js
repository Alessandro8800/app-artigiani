// (24/12) Il pannello nuovo: persone, piani (Prova / Pro), pagamenti, numeri. Database finto, niente internet.
import { describe, it, expect, beforeEach } from 'vitest';
import server from '../src/index.js';
import { pianoDi } from '../src/account.js';
import { fintoD1 } from './finto-d1.js';

let env, mandate;
const PW = 'password-di-prova';
const chiedi = (strada, corpo, gettone, metodo = 'POST', altre = {}) => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}), ...altre }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const pannello = async (strada, corpo) => { const r = await chiedi('/pannello/api/admin/' + strada, corpo, PW, corpo ? 'POST' : 'GET'); return { stato: r.status, d: await r.json().catch(() => ({})) }; };
const sql = (q, ...v) => env.DB._db.prepare(q).run(...v);
const riga = q => env.DB._db.prepare(q).get();
const entra = async (email = 'marco@esempio.it', dispositivo = 'tel-1') => {
  await chiedi('/account/codice', { email });
  return (await (await chiedi('/account/entra', { email, codice: mandate.at(-1).codice, dispositivo })).json()).gettone;
};
const parla = g => chiedi('/v1/messages', { model: 'claude-haiku-5-5', messages: [{ role: 'user', content: 'ciao' }] }, g, 'POST', { 'X-Dispositivo': 'tel-1', 'X-Tipo': 'frase' });
const oggi = () => new Date().toISOString().slice(0, 10);
const tra = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const primo = async () => (await pannello('utenti')).d.utenti[0];

beforeEach(() => {
  mandate = [];
  env = { DB: fintoD1(), SALE: 'sale-di-prova', PASSWORD_PANNELLO: PW, MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); } };
});

describe('pianoDi', () => {
  it('prova in corso, prova finita, pro, pro scaduto, bloccato', () => {
    expect(pianoDi({ piano: 'prova', prova_fino: '2026-12-31' }, '2026-12-24')).toMatchObject({ tipo: 'prova', giorni: 7 });
    expect(pianoDi({ piano: 'prova', prova_fino: '2026-12-20' }, '2026-12-24').tipo).toBe('finita');
    expect(pianoDi({ piano: 'pro', pro_fino: null }, '2026-12-24')).toMatchObject({ tipo: 'pro', fino: null });
    expect(pianoDi({ piano: 'pro', pro_fino: '2026-12-01', prova_fino: '2026-11-01' }, '2026-12-24').tipo).toBe('finita');
    expect(pianoDi({ piano: 'pro', stato: 'bloccato' }, '2026-12-24').tipo).toBe('bloccato');
  });
  it('chi si era iscritto prima dei piani: la prova conta dal giorno dell\'iscrizione', () => {
    expect(pianoDi({ piano: 'gratis', creato: '2026-12-20T10:00:00Z' }, '2026-12-24', 30)).toMatchObject({ tipo: 'prova', fino: '2027-01-19' });
  });
});

describe('il pannello vuole la password', () => {
  it('senza password: niente', async () => {
    const r = await chiedi('/pannello/api/admin/utenti', null, null, 'GET');
    expect(r.status).toBe(401);
  });
});

describe('le persone nel pannello', () => {
  it('chi si iscrive parte in prova di 30 giorni, e si vede con la sua storia', async () => {
    await entra();
    const u = await primo();
    expect(u).toMatchObject({ email: 'marco@esempio.it', piano: 'prova', piano_fino: tra(30), piano_giorni: 30 });
    const s = (await pannello('utente?id=' + u.id)).d;
    expect(s.storia.map(x => x.cosa)).toEqual(expect.arrayContaining(['iscritto', 'entrato']));
  });
  it('il profilo mandato dall\'app si vede; i dati della copia no', async () => {
    const g = await entra();
    await chiedi('/account/profilo', { attivita: 'Giardini Marco', telefono: '333 1234567', citta: 'Treviso', versione: '2026-12-24 10:00', piattaforma: 'Android · Chrome', installata: true, passi: { lavoro: true } }, g);
    await chiedi('/account/copia', { dati: 'segreto-dei-clienti', lavori: 12, clienti: 5, dispositivo: 'tel-1' }, g);
    const u = await primo();
    expect(u).toMatchObject({ attivita: 'Giardini Marco', telefono: '333 1234567', citta: 'Treviso', installata: true, copia: { lavori: 12, clienti: 5 } });
    const r = await chiedi('/pannello/api/admin/utente?id=' + u.id, null, PW, 'GET'), testo = await r.text();
    expect(testo).not.toContain('segreto-dei-clienti');
    expect(JSON.parse(testo).passi).toEqual({ lavoro: true });
  });
  it('uso e tocchi diventano frasi, giorni attivi e costo', async () => {
    await entra();
    const u = await primo();
    sql('INSERT INTO uso (codice, giorno, frasi, costo_usd) VALUES (?, ?, 7, 0.5)', 'u:' + u.id, oggi());
    sql('INSERT INTO tocchi (codice, giorno, evento, n) VALUES (?, ?, ?, 4)', 'u:' + u.id, tra(-1), 'fatto');
    const d = await primo();
    expect(d).toMatchObject({ frasi30: 7, giorni30: 2, tocchi30: 4 });
    expect(d.euro30).toBeCloseTo(0.43, 2);
    const p = (await pannello('panoramica')).d;
    expect(p.numeri).toMatchObject({ iscritti: 1, attivi1: 1, attivi7: 1, prova: 1, pro: 0 });
    expect(p.giorni).toHaveLength(90);
    expect(p.giorni.at(-1)).toMatchObject({ nuovi: 1, attivi: 1, frasi: 7 });
    expect(p.funzioni[0]).toMatchObject({ evento: 'fatto', n: 4, persone: 1 });
  });
  it('il CSV ha una riga per persona', async () => {
    await entra(); await entra('luca@esempio.it', 'tel-2');
    const t = await (await chiedi('/pannello/api/admin/csv', null, PW, 'GET')).text();
    expect(t.trim().split('\r\n')).toHaveLength(3);
    expect(t).toContain('"luca@esempio.it"');
  });
});

describe('i piani', () => {
  it('in prova: 5 frasi al giorno; a prova finita Parla è fermo, la copia online no', async () => {
    const g = await entra(), u = await primo();
    // (31/12) solo Prova e Pro: i limiti ci sono dal primo giorno di prova
    env.ANTHROPIC_KEY = 'finta'; const fetchVero = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 100, output_tokens: 10 } }), { status: 200 });
    for (let i = 0; i < 5; i++) expect((await parla(g)).status).toBe(200);
    const r = await parla(g);
    expect(r.status).toBe(403);
    expect((await r.json()).motivo).toBe('frasi_gratis');
    expect(env.DB._db.prepare('SELECT SUM(frasi) AS n FROM uso').get().n).toBe(5);   // la sesta non resta contata
    sql('DELETE FROM uso');
    await pannello('utente', { id: u.id, prova_fino: tra(-1) });
    expect((await primo()).piano).toBe('finita');
    const f = await parla(g);
    expect(f.status).toBe(403);
    expect((await f.json()).motivo).toBe('prova_finita');
    globalThis.fetch = fetchVero;
    expect((await chiedi('/account/copia', { dati: 'x', lavori: 1, dispositivo: 'tel-1' }, g)).status).toBe(200);
  });
  it('l\'app sa il suo piano, i prezzi del pannello e i limiti del gratis', async () => {
    const g = await entra();
    await pannello('impostazioni', { prezzo_mese: 12, prezzo_anno: 120 });
    const io = await (await chiedi('/account/io', null, g, 'GET')).json();
    expect(io.piano).toMatchObject({ tipo: 'prova', giorni: 30 });
    expect(io.prezzi).toEqual({ mese: 12, anno: 120 });
    expect(io.gratis).toEqual({ frasi_giorno: 5, preventivi_mese: 2, clienti: 25, comuni: 3, collaboratori: 1, dipendenti: 1 });
    const pr = await (await chiedi('/account/profilo', { attivita: 'Giardini Marco' }, g)).json();
    expect(pr.piano.tipo).toBe('prova');
    expect(pr.prezzi.mese).toBe(12);
  });
  it('in prova: passano 2 preventivi al mese, il terzo no; a prova finita nessuno', async () => {
    const g = await entra(), u = await primo();
    env.PROVA = '1';   // risposta finta: nessuna chiamata vera
    const preventivo = () => chiedi('/v1/messages', { model: 'claude-sonnet-5-5', messages: [{ role: 'user', content: 'siepe 20 metri' }] }, g, 'POST', { 'X-Dispositivo': 'tel-1', 'X-Tipo': 'preventivo' });
    expect((await preventivo()).status).toBe(200);
    expect((await preventivo()).status).toBe(200);
    const r = await preventivo();
    expect(r.status).toBe(403);
    expect((await r.json()).motivo).toBe('preventivi_gratis');
    expect((await parla(g)).status).toBe(200);   // (30/12) le 5 frasi al giorno ci sono anche coi preventivi finiti
    sql('DELETE FROM uso');
    await pannello('utente', { id: u.id, prova_fino: tra(-1) });
    expect((await (await preventivo()).json()).motivo).toBe('prova_finita');
  });
  it('segnare un pagamento mette in Pro e allunga la scadenza; il secondo si somma', async () => {
    await entra(); const u = await primo();
    const a = await pannello('pagamento', { utente: u.id, importo: 10, mesi: 1, nota: 'contanti' });
    expect(a.stato).toBe(200);
    let d = await primo();
    expect(d.piano).toBe('pro');
    const prima = d.piano_fino;
    await pannello('pagamento', { utente: u.id, importo: 30, mesi: 3 });
    d = await primo();
    expect(d.piano_fino > prima).toBe(true);
    const s = (await pannello('utente?id=' + u.id)).d;
    expect(s.pagamenti).toHaveLength(2);
    expect(s.totalePagato).toBe(40);
    expect((await pannello('panoramica')).d.numeri).toMatchObject({ pro: 1, incassoMese: 10 });
  });
  it('bloccato: Parla risponde di no; sbloccato torna com\'era', async () => {
    const g = await entra(), u = await primo();
    await pannello('utente', { id: u.id, stato: 'bloccato' });
    expect((await (await parla(g)).json()).motivo).toBe('bloccato');
    await pannello('utente', { id: u.id, stato: 'attivo' });
    expect((await primo()).piano).toBe('prova');
  });
  it('il limite di frasi al mese ferma le frasi', async () => {
    const g = await entra(), u = await primo();
    await pannello('impostazioni', { frasi_mese_prova: 5 });
    sql('INSERT INTO uso (codice, giorno, frasi) VALUES (?, ?, 5)', 'u:' + u.id, oggi());
    expect((await (await parla(g)).json()).motivo).toBe('limite_mese');
  });
  it('le regole si salvano e i giorni di prova valgono per i nuovi', async () => {
    const r = await pannello('impostazioni', { giorni_prova: 14, prezzo_mese: 12 });
    expect(r.d.impostazioni).toMatchObject({ giorni_prova: 14, prezzo_mese: 12, frasi_mese_pro: 4500 });
    await entra();
    expect((await primo()).piano_fino).toBe(tra(14));
  });
  it('date sbagliate: no', async () => {
    await entra(); const u = await primo();
    expect((await pannello('utente', { id: u.id, prova_fino: 'domani' })).stato).toBe(400);
  });
});

describe('azioni pesanti', () => {
  it('farlo uscire toglie le sessioni; eliminare toglie tutto', async () => {
    const g = await entra(), u = await primo();
    await chiedi('/account/copia', { dati: 'x', lavori: 1, dispositivo: 'tel-1' }, g);
    await pannello('esci', { id: u.id });
    expect((await chiedi('/account/io', null, g, 'GET')).status).toBe(401);
    await pannello('elimina', { id: u.id });
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(0);
    expect(riga('SELECT COUNT(*) AS n FROM copie').n).toBe(0);
    expect(riga('SELECT COUNT(*) AS n FROM storia').n).toBe(0);
  });
});

describe('correggere i dati di una persona', () => {
  it('nome, email, telefono, attività, città e da dove arriva', async () => {
    await entra(); const u = await primo();
    expect((await pannello('utente', { id: u.id, nome: 'Marco Z.', email: ' Marco.Nuova@Esempio.it ', telefono: '333 111', attivita: 'Verde Marco', citta: 'Padova', origine: 'TikTok' })).stato).toBe(200);
    expect(await primo()).toMatchObject({ nome: 'Marco Z.', email: 'marco.nuova@esempio.it', telefono: '333 111', attivita: 'Verde Marco', citta: 'Padova', origine: 'TikTok' });
  });
  it('email non valida o già di un altro: no', async () => {
    await entra(); await entra('luca@esempio.it', 'tel-2');
    const u = (await pannello('utenti')).d.utenti.find(x => x.email === 'marco@esempio.it');
    expect((await pannello('utente', { id: u.id, email: 'non-una-email' })).stato).toBe(400);
    expect((await pannello('utente', { id: u.id, email: 'luca@esempio.it' })).stato).toBe(409);
  });
  it('quello che correggo a mano non viene coperto dal Profilo dell\'app; il resto sì', async () => {
    const g = await entra(), u = await primo();
    await pannello('utente', { id: u.id, telefono: '333 999' });
    await chiedi('/account/profilo', { attivita: 'Giardini Marco', telefono: '000', citta: 'Treviso' }, g);
    expect(await primo()).toMatchObject({ telefono: '333 999', attivita: 'Giardini Marco', citta: 'Treviso' });
  });
});

describe('analisi', () => {
  it('il percorso, i gruppi con attrito e chi torna', async () => {
    const g = await entra(); await entra('luca@esempio.it', 'tel-2');
    const marco = (await pannello('utenti')).d.utenti.find(x => x.email === 'marco@esempio.it');
    await chiedi('/account/profilo', { piattaforma: 'Android · Chrome', installata: false, passi: { lavoro: true, frase: true } }, g);
    sql("UPDATE utenti SET creato = ? WHERE id = ?", tra(-10) + 'T09:00:00.000Z', marco.id);
    sql('INSERT INTO uso (codice, giorno, frasi, annullate) VALUES (?, ?, 10, 2)', 'u:' + marco.id, tra(-1));
    const a = (await pannello('analisi')).d;
    expect(a.totale).toBe(2);
    expect(a.imbuto.map(p => p.n)).toEqual([2, 1, 1, 0, 0, 1, 0]);
    const gruppo = k => a.attrito.find(x => x.chiave === k);
    expect(gruppo('senza_copia').persone.map(p => p.email)).toEqual(['marco@esempio.it']);
    expect(gruppo('non_installata').n).toBe(1);
    expect(a.parla).toMatchObject({ frasi: 10, annullate: 2, persone: 1 });
    expect(a.telefoni[0]).toMatchObject({ n: 1 });
    expect(a.coorti.reduce((s, c) => s + c.iscritti, 0)).toBe(2);
  });
  it('prova oltre i 25 clienti: chi è in prova (o l\'ha finita) e ha la copia con più di 25 clienti; chi è Pro no; la copia sale lo stesso', async () => {
    const g = await entra(), g2 = await entra('luca@esempio.it', 'tel-2'), g3 = await entra('anna@esempio.it', 'tel-3');
    const tutti = (await pannello('utenti')).d.utenti, id = e => tutti.find(x => x.email === e).id;
    await pannello('utente', { id: id('marco@esempio.it'), prova_fino: tra(-1) });   // finita, 40 clienti
    await pannello('utente', { id: id('anna@esempio.it'), piano: 'pro' });           // Pro: nessun limite
    expect((await chiedi('/account/copia', { dati: 'x', lavori: 40, clienti: 40, dispositivo: 'tel-1' }, g)).status).toBe(200);
    await chiedi('/account/copia', { dati: 'x', lavori: 40, clienti: 10, dispositivo: 'tel-2' }, g2);
    await chiedi('/account/copia', { dati: 'x', lavori: 90, clienti: 60, dispositivo: 'tel-3' }, g3);
    const gr = (await pannello('analisi')).d.attrito.find(x => x.chiave === 'gratis_oltre');
    expect(gr.titolo).toBe('Prova oltre i 25 clienti');
    expect(gr.persone.map(p => p.email)).toEqual(['marco@esempio.it']);
  });
});

// (25/12) La voce "Abbonamento" dell'app: i propri pagamenti e la disdetta
describe('abbonamento visto dall\'app', () => {
  const app = async (strada, g, metodo = 'GET') => { const r = await chiedi('/account/' + strada, metodo === 'POST' ? {} : undefined, g, metodo); return { stato: r.status, d: await r.json().catch(() => ({})) }; };
  it('senza entrare non si vede e non si disdice niente', async () => {
    expect((await app('abbonamento')).stato).toBe(401);
    expect((await app('disdici', null, 'POST')).stato).toBe(401);
  });
  it('vedo i miei pagamenti, e non quelli degli altri', async () => {
    const g = await entra(), g2 = await entra('luca@esempio.it', 'tel-2');
    const u = (await pannello('utenti')).d.utenti.find(x => x.email === 'marco@esempio.it');
    await pannello('pagamento', { utente: u.id, importo: 10, mesi: 1, nota: 'contanti' });
    const mio = (await app('abbonamento', g)).d;
    expect(mio.piano.tipo).toBe('pro');
    expect(mio.pagamenti).toHaveLength(1);
    expect(mio.pagamenti[0]).toMatchObject({ importo: 10, mesi: 1 });
    expect(mio.pagamenti[0].nota).toBeUndefined();   // la nota è del titolare
    const suo = (await app('abbonamento', g2)).d;
    expect(suo.piano.tipo).toBe('prova');
    expect(suo.pagamenti).toHaveLength(0);
  });
  it('in prova non c\'è niente da disdire', async () => {
    const g = await entra();
    const r = await app('disdici', g, 'POST');
    expect(r.stato).toBe(400);
    expect(r.d.motivo).toBe('niente_da_disdire');
  });
  it('disdico: resto Pro fino alla data pagata, il pannello lo vede, e posso ripensarci', async () => {
    const g = await entra(); const u = await primo();
    await pannello('pagamento', { utente: u.id, importo: 10, mesi: 1 });
    const fino = (await primo()).piano_fino;
    const r = await app('disdici', g, 'POST');
    expect(r.stato).toBe(200);
    expect(r.d.piano).toMatchObject({ tipo: 'pro', fino, disdetto: true });
    expect((await parla(g)).status).not.toBe(402);
    expect((await app('abbonamento', g)).d.piano.disdetto).toBe(true);
    expect((await primo()).disdetto).toBeTruthy();
    const s = (await pannello('utente?id=' + u.id)).d;
    expect(s.storia.some(x => x.cosa === 'disdetta')).toBe(true);
    await app('disdici', g, 'POST');   // due volte: una riga sola nella storia
    expect((await pannello('utente?id=' + u.id)).d.storia.filter(x => x.cosa === 'disdetta')).toHaveLength(1);
    const t = await app('riattiva', g, 'POST');
    expect(t.d.piano.disdetto).toBe(false);
    expect((await primo()).disdetto).toBe(null);
  });
  it('un pagamento nuovo toglie la disdetta', async () => {
    const g = await entra(); const u = await primo();
    await pannello('pagamento', { utente: u.id, importo: 10, mesi: 1 });
    await app('disdici', g, 'POST');
    await pannello('pagamento', { utente: u.id, importo: 10, mesi: 1 });
    expect((await app('abbonamento', g)).d.piano.disdetto).toBe(false);
  });
  it('Pro regalato senza scadenza: niente da disdire', async () => {
    const g = await entra(); const u = await primo();
    await pannello('utente', { id: u.id, piano: 'pro', pro_fino: '' });
    expect((await app('disdici', g, 'POST')).stato).toBe(400);
  });
});
