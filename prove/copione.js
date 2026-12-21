// COPIONE DELLA SIMULAZIONE (4/12/2026) — si usa solo su http://127.0.0.1:5173/?oggi=2026-12-04 con la demo caricata.
// Nella console della pagina (o da Claude):
//   await import('/prove/copione.js')            carica gli strumenti
//   await registraVoci()                          chiede all'assistente vero tutte le frasi di tests/voci.json
//                                                 e restituisce il JSON da salvare in tests/voci-registrate.json
//   await eseguiCopione()                         due mesi simulati con le risposte registrate (niente costo)
//                                                 e restituisce la tabella passato / non passato
const aspetta = ms => new Promise(r => setTimeout(r, ms));
const leggiJson = async p => { const r = await fetch(p + '?t=' + Date.now()); return r.ok ? r.json() : null; };

export async function registraVoci() {
  if (location.hostname !== '127.0.0.1') throw new Error('Solo su 127.0.0.1');
  const { frasi } = await leggiJson('/tests/voci.json');
  const fuori = {};
  for (const { frase } of frasi) {
    fuori[frase] = { errore: 'l\'assistente vecchio è stato tolto il 21/12: le risposte registrate restano quelle di tests/voci-registrate.json' };
  }
  return JSON.stringify({ registrate: new Date().toISOString().slice(0, 10), oggi: tra(0), risposte: fuori }, null, 1);
}

// ---- strumenti per i passi ----
let REG = null;
async function dici(frase) {
  REG ||= (await leggiJson('/tests/voci-registrate.json'))?.risposte || {};
  if (fraseVuota(frase)) { aggiungiVoceInbox(frase, null); return 'vuota'; }
  const ris = REG[frase];   // solo frasi registrate (niente costo); l'assistente vecchio è stato tolto il 21/12
  if (!ris) return 'frase non registrata: ' + frase;
  aggiungiVoceInbox(frase, JSON.parse(JSON.stringify(ris)));
  await aspetta(200);
  return REG[frase] ? 'registrata' : 'assistente vero';
}
const nInbox = () => Object.values(INBOX_ESEMPI).reduce((s, x) => s + x.voci.length, 0);
async function apriConferme() {
  [...document.querySelectorAll('button')].find(b => b.offsetParent && b.textContent.trim().startsWith('Conferme'))?.click();
  await aspetta(500);
}
function chiudiFogli() { document.querySelectorAll('.foglio-sfondo:not([hidden]) .chiudi').forEach(x => x.offsetParent && x.click()); }
const carta = testo => [...document.querySelectorAll('.inbox-card')].find(c => c.offsetParent && !c.classList.contains('exit-ok') && !c.classList.contains('exit-no') && c.textContent.includes(testo));
async function conferma(testo, { scegli, tocchi = 1 } = {}) {
  await apriConferme();
  const c = carta(testo); if (!c) return 'carta non trovata';
  if (scegli) { const b = [...c.querySelectorAll('.per-lavoro .chip')].find(x => x.textContent.includes(scegli)); if (!b) return 'scelta non trovata'; b.click(); }
  const ok = c.querySelector('.inbox-btn-ok'); if (!ok) return 'niente tasto conferma';
  for (let i = 0; i < tocchi; i++) ok.click();
  await aspetta(700);
  return $('avviso-testo').textContent;
}

// ---- il copione: ogni passo fa qualcosa e controlla il risultato ----
export async function eseguiCopione() {
  if (location.hostname !== '127.0.0.1') throw new Error('Solo su 127.0.0.1');
  const righe = [];
  const passo = async (nome, fai) => {
    try { const r = await fai(); righe.push({ passo: nome, ok: r === true || (r && r.ok === true), dettaglio: r === true ? '' : (r && typeof r === 'object' ? (r.dettaglio || '') : String(r)) }); }
    catch (e) { righe.push({ passo: nome, ok: false, dettaglio: 'ERRORE: ' + e.message }); }
    chiudiFogli(); await aspetta(150);
  };
  const ok = (cond, dettaglio) => ({ ok: !!cond, dettaglio });
  const errori = []; window.addEventListener('error', e => errori.push(e.message));

  // Partenza: demo, profilo completo, venerdì 4 dicembre 2026 alle 8
  dataFinta.vaiA('2026-12-04', '08:00');
  await caricaDatiDemo(); await aspetta(500); tutto();
  Object.assign(datiAttivita, { nome: 'Verde Marco', piva: '04123456789', telefono: '333 9876543', indirizzo: 'Via Roma 12, Conegliano', iva: [22], ivaScelta: true });
  Object.values(INBOX_ESEMPI).forEach(c => c.voci.splice(0, Infinity));
  document.querySelector('.barra button[data-vista="calendario"]').click(); await aspetta(300);

  await passo('Lavoro a voce con ora precisa', async () => {
    await dici('domani alle 9 taglio prato da Rossi, 100 euro'); await conferma('Rossi Marco');
    const l = lavori.find(x => x.nome === 'Rossi Marco' && x.data === '2026-12-05' && x.prezzo === 100);
    return ok(l && l.ora === '09:00', l ? `ora ${l.ora}` : 'lavoro non creato');
  });
  await passo('Doppio tocco su Conferma = un lavoro solo', async () => {
    const prima = lavori.filter(x => x.nome === 'Villa Verdi').length;
    await dici('giovedì pomeriggio potatura siepe a Villa Verdi, 120'); await conferma('Villa Verdi', { tocchi: 3 });
    const dopo = lavori.filter(x => x.nome === 'Villa Verdi').length;
    return ok(dopo === prima + 1, `${dopo - prima} lavori creati`);
  });
  await passo('Frase vuota: non segna niente', async () => {
    const n = nInbox(); await dici('ehm... niente, scusa');
    return ok(nInbox() === n && /niente/i.test($('avviso-testo').textContent), $('avviso-testo').textContent);
  });
  await passo('Acconto: chiede il lavoro e resta messo da parte', async () => {
    const dovPrima = conto('Fabbri Lucia').dovuto;
    await dici('la Fabbri mi ha dato un acconto di 100');
    const senza = await conferma('Fabbri Lucia');
    const con = await conferma('Fabbri Lucia', { scegli: 'Sfalcio' });
    const k = conto('Fabbri Lucia'), id = Object.keys(k.acconti)[0];
    return ok(/Scegli/.test(senza) && k.acconti[id] === 100 && k.dovuto === dovPrima, `senza scelta: "${senza}" · con: "${con}" · dovuto ${dovPrima}→${k.dovuto}`);
  });
  await passo('Pagamento generale: scende il dovuto e si vede cosa ha coperto', async () => {
    const prima = conto('Condominio Aurora').dovuto;
    await dici('il condominio Aurora ha pagato 500'); await conferma('Condominio Aurora');
    const k = conto('Condominio Aurora'), p = pagamenti.filter(x => x.nome === 'Condominio Aurora').at(-1);
    return ok(k.dovuto === prima - 500 && (k.coperture.get(p) || []).length > 0, `${prima} → ${k.dovuto}`);
  });
  await passo('Pagamento molto più alto: chiede due volte', async () => {
    const n = pagamenti.length;
    await dici('Ferrari mi ha pagato 15.000 euro');
    const primo = await conferma('Ferrari Giuseppe'); const dopo1 = pagamenti.length;
    carta('Ferrari Giuseppe')?.querySelector('.inbox-btn-ok')?.click(); await aspetta(700);   // secondo tocco sulla stessa carta, come una persona
    return ok(dopo1 === n && pagamenti.length === n + 1 && conto('Ferrari Giuseppe').inPiu > 0, `primo tocco: "${primo}"`);
  });
  await passo('Costo col lavoro detto: già scelto e messo lì', async () => {
    await dici("per il lavoro di Villa Verdi sull'impianto di irrigazione ho comprato tubi per 40 euro");
    await apriConferme(); const c = carta('tubi'); const scelto = c?.querySelector('.per-lavoro .chip.attivo')?.textContent || '';
    await conferma('tubi');
    const l = lavori.find(x => x.nome === 'Villa Verdi' && (x.costi?.voci || []).some(v => /tubi/i.test(v.tipo)));
    return ok(/irrigazione/i.test(scelto) && l && /irrigazione/i.test(l.cosa), `scelto "${scelto}" · messo su "${l?.cosa}"`);
  });
  await passo('Costo fisso ogni mese', async () => {
    const n = speseRicorrenti.length;
    await dici('ogni mese pago 45 euro di assicurazione del furgone'); await conferma('assicurazione');
    const r = speseRicorrenti.at(-1);
    return ok(speseRicorrenti.length === n + 1 && r.frequenza === 'mensile' && r.importo === 45, JSON.stringify(r));
  });
  await passo('Promemoria con un giorno anche se nomini un cliente', async () => {
    await dici('ricordami venerdì di chiamare il Belvedere per il bilancio'); await conferma('bilancio');
    const m = lavori.find(x => x.memo === true && x.data === '2026-12-11' && /bilancio/i.test(x.nome + x.cosa));
    return ok(m && m.data === '2026-12-11' && /belvedere/i.test(m.nome), m ? `${m.data} "${m.nome}"` : 'non creato');
  });
  await passo('"Lunedì 14" vale il numero', async () => {
    await dici('sposta Rossi a lunedì 14'); await conferma('Rossi Marco');
    return ok(lavori.some(x => x.nome === 'Rossi Marco' && x.data === '2026-12-14' && !x.fatto), lavori.filter(x => x.nome === 'Rossi Marco' && !x.fatto).map(x => x.data).join(','));
  });
  await passo('"Martedì 12" (è sabato): vince il martedì e la carta lo dice', async () => {
    await dici('sposta Ferrari a martedì 12'); await apriConferme();
    const testo = carta('Ferrari Giuseppe')?.textContent || '';
    await conferma('Ferrari Giuseppe');
    return ok(/il 12 è sabato/.test(testo) && lavori.some(x => x.nome === 'Ferrari Giuseppe' && x.data === '2026-12-08'), testo.replace(/\s+/g, ' ').slice(0, 90));
  });
  await passo('Il promemoria si vede sotto il calendario e si spunta', async () => {
    dataFinta.vaiA('2026-12-11', '07:00'); agendaGiornoScelto = null; tutto(); await aspetta(300);
    agendaGiornoScelto = '2026-12-11'; disegnaAgenda();
    const c = document.querySelector('#agenda .memo-carta'); if (!c) return ok(false, 'nessuna carta-nota');
    c.querySelector('.memo-ok').click(); await aspetta(500);
    return ok(lavoroDaId(c.dataset.memo)?.fatto === true, 'spuntato');
  });
  await passo('Cronometro: inizio, pausa, riprendo, finito', async () => {
    dataFinta.vaiA('2026-12-14', '08:00'); await dici('inizio da Rossi');
    dataFinta.vaiA('2026-12-14', '12:00'); await dici('pausa pranzo');
    dataFinta.vaiA('2026-12-14', '13:00'); await dici('riprendo');
    dataFinta.vaiA('2026-12-14', '17:00'); await dici('ho finito da Rossi');
    const l = lavori.find(x => x.nome === 'Rossi Marco' && x.data === '2026-12-14');
    return ok(l && l.fatto && Math.abs((l.oreVere || l.cronoOre || 0) - 8) < 0.3, l ? `fatto=${l.fatto} ore=${l.oreVere ?? l.cronoOre}` : 'lavoro non trovato');
  });
  await passo('Oggi cambia dopo mezzanotte', async () => {
    dataFinta.vaiA('2026-12-15', '06:30');
    return ok(tra(0) === '2026-12-15', 'oggi = ' + tra(0));
  });
  await passo('Copia dei dati completa', async () => {
    let blob = null; const v = URL.createObjectURL; URL.createObjectURL = b => { blob = b; return 'blob:finto'; };
    await esportaCopia(); URL.createObjectURL = v;
    const d = JSON.parse(await blob.text());
    return ok(d.versione === 2 && d.archivio.length >= 20, `versione ${d.versione}, ${d.archivio.length} parti`);
  });
  await passo('Preventivo nel nuovo anno: 2027/001', async () => {
    dataFinta.vaiA('2027-01-04', '08:00');
    return ok(nuovoNumeroPrev() === '2027/001', nuovoNumeroPrev());
  });
  await passo('Nessun errore della pagina durante il copione', async () => ok(!errori.length, errori.slice(0, 3).join(' | ')));

  dataFinta.vaiA('2026-12-04', '08:00');
  return righe;
}
window.registraVoci = registraVoci;
window.eseguiCopione = eseguiCopione;
