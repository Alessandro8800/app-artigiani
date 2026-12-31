// 25-piano-mese.js — (20/12, prova prove/piano-mese approvata) Il piano del mese, fatto dall'assistente.
// Uno al mese: all'inizio di un mese (es. gennaio) l'assistente guarda il mese appena chiuso (dicembre), il calendario
// del mese nuovo, le note e il piano di prima, e scrive: la cosa più importante, come stai lavorando (bene / consiglio /
// occhio), 3 cose da fare (con il messaggio WhatsApp già scritto) e una cosa che non sapevi.
// Entra / Esce / Resta li calcola l'app: l'assistente non inventa cifre. Il piano si salva in datiAttivita.piani.

const pianiMese = () => (datiAttivita.piani && typeof datiAttivita.piani === 'object') ? datiAttivita.piani : (datiAttivita.piani = {});
const chiaveMese = d => (typeof d === 'string' ? d : iso(d)).slice(0, 7);                      // '2027-01'
const inizioDi = k => daIso(k + '-01');
const fineDi = k => { const d = inizioDi(k); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const meseSpostato = (k, n) => { const d = inizioDi(k); return chiaveMese(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
const nomeMeseK = k => meseLungo(inizioDi(k));
const PIANO_MIN_FATTI = 3;   // sotto i 3 lavori fatti nel mese chiuso non c'è niente da dire

// Il mese chiuso ha abbastanza lavori per un piano?
const pianoPossibile = k => { const kc = meseSpostato(k, -1); return fattiTra(kc + '-01', fineDi(kc)).length >= PIANO_MIN_FATTI; };

// Entra / Esce / Resta del mese che inizia (li calcola l'app)
function contiPiano(k) {
  const da = k + '-01', a = fineDi(k);
  const segnati = lavori.filter(l => !l.memo && !l.fatto && l.data >= da && l.data <= a);
  const lavoriEuro = arrotonda(segnati.reduce((t, l) => t + Math.max(0, (+l.prezzo || 0) - (conto(l.nome).acconti[l.id] || 0)), 0));   // (30/12) senza gli acconti già presi
  const devono = arrotonda(clientiConosciuti().reduce((t, c) => t + Math.max(0, conto(c.nome).dovuto || 0), 0));
  const esce = fissiAlMese();
  const entra = arrotonda(lavoriEuro + devono);
  return { nLavori: segnati.length, lavoriEuro, devono, entra, esce, resta: arrotonda(entra - esce) };
}

// ---------- i dati per l'assistente (corti: solo quello che serve) ----------
const GG = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const cittaDi = l => { const d = String(l.dove || datiCliente(l.nome).dove || ''); const p = d.split(',').map(s => s.trim()).filter(Boolean); return p.length > 1 ? p[p.length - 1] : ''; };
function datiPerPiano(k) {
  const kc = meseSpostato(k, -1), da = kc + '-01', a = fineDi(kc);
  const C = contiDi(da, a);
  const fatti = fattiTra(da, a).sort((x, y) => x.data.localeCompare(y.data));
  const dovuti = new Set(clientiConosciuti().flatMap(c => conto(c.nome).daPagare || []).map(l => l.id));
  const lavoriMese = fatti.slice(0, 70).map(l => {
    const o = oreDelLavoro(l);
    return { giorno: l.data.slice(8) + ' ' + GG[daIso(l.data).getDay()], cliente: l.nome, cosa: l.cosa || '', euro: +l.prezzo || 0,
      ...(o > 0 ? { ore: Math.round(o * 10) / 10 } : {}), ...(cittaDi(l) ? { dove: cittaDi(l) } : {}),
      ...(dovuti.has(l.id) ? { nonPagato: true } : {}), ...(l.note ? { nota: String(l.note).slice(0, 160) } : {}) };
  });
  const nomiMese = [...new Set(fatti.map(l => l.nome))];
  const noteClienti = nomiMese.map(n => ({ n, nota: prendiExtra(n).note })).filter(x => x.nota).slice(0, 25).map(x => ({ cliente: x.n, nota: String(x.nota).slice(0, 200) }));
  // gli ultimi 4 mesi, per vedere come cambia
  const mesi = Array.from({ length: 4 }, (_, i) => meseSpostato(kc, i - 3)).map(m => {
    const f = fattiTra(m + '-01', fineDi(m)), c = contiDi(m + '-01', fineDi(m));
    const giorni = new Set(f.map(l => l.data));
    return { mese: nomeMeseK(m), lavori: f.length, lavoriFattiEuro: c.ricavi, incassato: c.incassato, guadagno: c.utile, ore: Math.round(f.reduce((t, l) => t + (oreDelLavoro(l) || 0), 0)),
      giorniLavorati: giorni.size, sabatiEDomeniche: [...giorni].filter(g => [0, 6].includes(daIso(g).getDay())).length };
  });
  // i clienti: quando li hai visti l'ultima volta, quanto ti devono
  const clienti = clientiConosciuti().map(c => {
    const suoi = lavori.filter(l => l.nome === c.nome && !l.memo && l.fatto).sort((x, y) => y.data.localeCompare(x.data));
    const K = conto(c.nome);
    return { cliente: c.nome, ...(c.tipo ? { tipo: c.tipo } : {}), ultimoLavoro: suoi[0] ? suoi[0].data : null, lavoriUltimoAnno: suoi.filter(l => l.data >= tra(-365)).length,
      ...(K.dovuto > 0 ? { tiDeve: K.dovuto, daGiorni: K.giorni || 0 } : {}), haTelefono: !!primoTel(c.tel) };
  }).filter(x => x.ultimoLavoro || x.tiDeve).sort((x, y) => String(y.ultimoLavoro).localeCompare(String(x.ultimoLavoro))).slice(0, 45);
  const calendario = lavori.filter(l => !l.memo && !l.fatto && l.data >= k + '-01' && l.data <= fineDi(k)).sort((x, y) => x.data.localeCompare(y.data)).slice(0, 50)
    .map(l => ({ giorno: l.data.slice(8) + ' ' + GG[daIso(l.data).getDay()], cliente: l.nome, cosa: l.cosa || '', euro: +l.prezzo || 0 }));
  const ka = meseSpostato(k, -12);
  const annoPrima = fattiTra(ka + '-01', fineDi(ka)).slice(0, 40).map(l => ({ cliente: l.nome, cosa: l.cosa || '', euro: +l.prezzo || 0 }));
  const prevVicini = (typeof preventivi !== 'undefined' ? preventivi : []).filter(p => (p.inviatoIl || p.data || '') >= tra(-120)).slice(0, 20)
    .map(p => ({ cliente: p.clienteNome || p.cliente || p.nome || '', stato: p.esito || p.stato || '', mandatoIl: p.inviatoIl || null }));
  const prima = pianiMese()[kc];
  return {
    meseChiuso: nomeMeseK(kc), meseCheInizia: nomeMeseK(k), oggi: tra(0),
    numeriMeseChiuso: { lavoriFatti: fatti.length, lavoriFattiEuro: C.ricavi, incassato: C.incassato, spese: arrotonda(C.costi + C.speseAtt), guadagno: C.utile, oreSegnate: Math.round(C.ore || 0) },
    tariffaOraria: tariffaOraria(),
    contiMeseCheInizia: contiPiano(k),
    lavoriMeseChiuso: lavoriMese, noteClienti, ultimiMesi: mesi, clienti, calendarioMeseCheInizia: calendario,
    stessoMeseAnnoPrima: annoPrima.length ? annoPrima : 'nessun dato (l’app si usa da meno di un anno)',
    preventiviUltimi4Mesi: prevVicini,
    ...(prima ? { pianoMesePrima: (prima.fai || []).map((f, i) => ({ cosa: f.testo, fatta: !!(prima.fatti || [])[i] })) } : {}),
  };
}

const PROMPT_PIANO = `Sei il socio esperto di un artigiano che lavora da solo (di solito un giardiniere). È l'inizio del mese: gli prepari il piano del mese.
Ti do in JSON i suoi numeri, i lavori del mese appena chiuso con le note, i clienti, il calendario del mese che inizia, lo stesso mese dell'anno prima e il piano del mese prima (con cosa ha fatto).

Il Report dell'app gli mostra già i numeri del mese (guadagno, spese, euro all'ora): NON ripeterli. Il tuo valore è mettere insieme le cose e accorgerti di quello che i numeri da soli non dicono: abitudini, note che si ripetono, zone, giorni, clienti spariti o che pagano tardi, prezzi bassi rispetto alle ore, stagione (quello che l'anno prima faceva in questo mese), cose del piano di prima non fatte.

Rispondi SOLO con un JSON così:
{"titolo": "...", "come": {"bene": "...", "consiglio": "...", "occhio": "..."}, "fai": [{"testo": "...", "cliente": "...", "messaggio": "..."}], "sapevi": "..."}

Regole:
- titolo: la cosa più importante del mese, una frase sola (massimo 14 parole), che inizia col nome del mese. Usa i conti del mese che inizia.
- come: tre frasi su COME sta lavorando (massimo 25 parole l'una). "bene": una cosa che fa bene, da continuare. "consiglio": un cambiamento concreto. "occhio": un rischio o un'abitudine che gli costa.
- fai: da 1 a 3 cose da fare questo mese, ognuna con un nome e una cifra se possibile (massimo 25 parole). "cliente": il nome esatto di un cliente dell'elenco, oppure null. "messaggio": se la cosa si fa scrivendo al cliente, il messaggio WhatsApp già pronto (dai del lei, gentile, corto, senza firma), altrimenti null.
- Se nel piano di prima una cosa non è stata fatta ed è ancora utile, riproponila in un altro modo.
- sapevi: una sola cosa che non sa e che hai trovato mettendo insieme i dati (massimo 30 parole).
- Usa SOLO i dati che ti do: non inventare clienti, cifre o fatti. Se un dato manca, non parlarne.
- Italiano semplice, frasi corte, dai del tu. Niente parole tecniche. Per mettere in evidenza un nome o una cifra usa **così**.`;

// La risposta: si tiene solo quello che è nel formato giusto
function leggiPiano(raw) {
  const m = String(raw || '').match(/\{[\s\S]*\}/);
  const d = JSON.parse(m ? m[0] : raw);
  const t = x => (typeof x === 'string' ? x.trim() : '');
  const nomi = new Set(clientiConosciuti().map(c => c.nome));
  const fai = (Array.isArray(d.fai) ? d.fai : []).map(f => ({ testo: t(f && f.testo), ...(f && nomi.has(f.cliente) ? { cliente: f.cliente } : {}), ...(t(f && f.messaggio) ? { messaggio: t(f.messaggio) } : {}) }))
    .filter(f => f.testo).slice(0, 3);
  const come = d.come && typeof d.come === 'object' ? { bene: t(d.come.bene), consiglio: t(d.come.consiglio), occhio: t(d.come.occhio) } : {};
  if (!t(d.titolo) || !fai.length) throw new Error('piano vuoto');
  return { titolo: t(d.titolo), come, fai, sapevi: t(d.sapevi) };
}

let _pianoInCorso = false;
async function faiPiano(k, alla) {
  if (_pianoInCorso || pianiMese()[k] || !assistenteAttivo()) return;
  _pianoInCorso = true; alla && alla();
  try {
    const raw = await chiamaClaude({ system: PROMPT_PIANO, testo: JSON.stringify(datiPerPiano(k)), max_tokens: 3000, attesa: 90000, modello: MODELLO_PREVENTIVI, effort: 'medium', tipo: 'piano' });
    const P = leggiPiano(raw);
    pianiMese()[k] = { ...P, conti: contiPiano(k), fatto: tra(0), fatti: P.fai.map(() => false) };
    dbSalva();
  } catch (e) {
    avvisa(e && e.stato ? 'L’assistente non ha risposto: riprova più tardi' : 'Il piano non è venuto bene: riprova');
  } finally { _pianoInCorso = false; alla && alla(); }
}

// ---------- la carta nel Report ----------
const IC_STELLA = '<svg class="ic-linea rq-stella" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>';
const IC_MANDA = '<svg class="ic-linea" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>';
// **cifra** → <b>cifra</b>, il resto protetto
const grassetto = s => sicuro(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
let _pianoAperto = -1;   // la cosa col messaggio aperto
let _pianoCambia = -1;   // la cosa col messaggio da cambiare

// La carta per il mese guardato nel Report (M = reportMese). Vuota se non c'è niente da mostrare.
function rqPiano(M) {
  const k = chiaveMese(M.P.da), P = pianiMese()[k];
  const testa = `<div class="rq-piano-testa">${IC_STELLA}<h4>Il piano di ${nomeMeseK(k)}</h4></div>`;
  if (P) return `<div class="rq-piano" id="rq-piano">${testa}${pianoFatto(k, P)}</div>`;
  if (!M.aperto || !assistenteAttivo()) return '';
  if (_pianoInCorso) return `<div class="rq-piano" id="rq-piano">${testa}<div class="rq-pensa"><i></i><i></i><i></i> Sto guardando il tuo ${nomeMeseK(meseSpostato(k, -1))}…</div></div>`;
  if (pianoPossibile(k)) return `<div class="rq-piano" id="rq-piano">${testa}
    <p class="rq-piano-frase">${maiuscola(nomeMeseK(meseSpostato(k, -1)))} è chiuso. L’assistente guarda il mese, il calendario di ${nomeMeseK(k)} e le tue note, e ti dice cosa fare.</p>
    <button type="button" class="rq-piano-tasto" id="rq-piano-fai">${IC_STELLA}Fammi il piano</button>
    <p class="rq-piano-sotto">Uno al mese</p></div>`;
  // il mese prima non ha abbastanza lavori: il primo piano arriva all'inizio del mese dopo
  const dopo = meseSpostato(k, 1), oggi = daIso(tra(0)), fine = daIso(fineDi(k));
  const mancano = Math.round((fine - oggi) / 864e5) + 1, tot = fine.getDate();
  return `<div class="rq-piano" id="rq-piano"><div class="rq-piano-testa">${IC_STELLA}<h4>Il piano di ${nomeMeseK(dopo)}</h4></div>
    <p class="rq-piano-frase grigia">Si fa dal <b>1° ${nomeMeseK(dopo)}</b>, quando ${nomeMeseK(k)} è chiuso: guarda com’è andato e ti prepara il mese dopo.</p>
    <div class="rq-barretta"><i style="width:${Math.round((tot - mancano) / tot * 100)}%"></i></div>
    <p class="rq-piano-sotto">${mancano === 1 ? 'Manca 1 giorno' : 'Mancano ' + mancano + ' giorni'}</p></div>`;
}
function pianoFatto(k, P) {
  const C = P.conti || contiPiano(k), prima = pianiMese()[meseSpostato(k, -1)];
  const fattePrima = prima ? (prima.fatti || []).filter(Boolean).length : 0;
  const ieri = prima ? `<div class="rq-ieri"><span>${(prima.fai || []).map((_, i) => `<i${(prima.fatti || [])[i] ? ' class="si"' : ''}></i>`).join('')}</span>A ${nomeMeseK(meseSpostato(k, -1))} ne hai fatte <b>${fattePrima} su ${(prima.fai || []).length}</b>.</div>` : '';
  const come = [['bene', 'Stai facendo bene'], ['consiglio', 'Ti consiglio'], ['occhio', 'Occhio a']].filter(([c]) => P.come && P.come[c])
    .map(([c, t]) => `<li class="${c}"><small>${t}</small>${grassetto(P.come[c])}</li>`).join('');
  const fai = P.fai.map((f, i) => {
    const fatta = !!(P.fatti || [])[i];
    const azione = f.messaggio ? `<button type="button" class="rq-fai-wa" data-pmsg="${i}">${IC_MANDA}Manda</button>`
      : f.cliente ? `<button type="button" class="rq-fai-vedi" data-n="${sicuro(f.cliente)}">Apri ${sicuro(f.cliente)}${iconaLinea('avanti')}</button>` : '';
    const msg = f.messaggio && _pianoAperto === i ? `<div class="rq-fai-msg">${_pianoCambia === i
      ? `<textarea id="rq-pmsg-testo" rows="4">${sicuro(f.messaggio)}</textarea><div class="rq-fai-tasti"><button type="button" class="rq-fai-wa" data-pok="${i}">Salva</button></div>`
      : `${sicuro(f.messaggio)}<div class="rq-fai-tasti"><button type="button" class="rq-fai-wa" data-pmanda="${i}">${IC_MANDA}Apri WhatsApp</button><button type="button" class="rq-fai-vedi" data-pcambia="${i}">Cambia</button></div>`}</div>` : '';
    return `<li class="${fatta ? 'fatta' : ''}"><button type="button" class="rq-spunta" data-pfatto="${i}" aria-pressed="${fatta}" aria-label="Fatto">${CF_SEGNO}</button><span class="rq-fai-testo">${grassetto(f.testo)}</span>${azione ? `<div class="rq-fai-azione">${azione}</div>` : ''}${msg}</li>`;
  }).join('');
  return `${ieri}<p class="rq-piano-titolo">${grassetto(P.titolo)}</p>
    <div class="rq-conti3"><div><small>Entra</small><b>${euro(C.entra)}</b><em>${C.nLavori === 1 ? '1 lavoro segnato' : C.nLavori + ' lavori segnati'}${C.devono > 0 ? ' + ' + euro(C.devono) + ' che ti devono' : ''}</em></div>
      <div><small>Esce</small><b>${euro(C.esce)}</b><em>costi fissi</em></div>
      <div class="resta${C.resta < 0 ? ' meno' : ''}"><small>Resta</small><b>${euro(C.resta)}</b><em>se fai solo questi</em></div></div>
    ${come ? `<div class="rq-piano-parte"><h5>Come stai lavorando</h5><ul class="rq-come">${come}</ul></div>` : ''}
    <div class="rq-piano-parte"><h5>Fai questo</h5><ul class="rq-fai3">${fai}</ul></div>
    ${P.sapevi ? `<div class="rq-sapevi"><b>Una cosa che non sapevi</b>${grassetto(P.sapevi)}</div>` : ''}
    <p class="rq-piano-sotto">Fatto il ${fmtGiornoLungo.format(daIso(P.fatto))} · il prossimo dal 1° ${nomeMeseK(meseSpostato(k, 1))}</p>`;
}
// I tocchi sulla carta (la chiama disegnaReport)
function collegaPiano(pop, M) {
  const k = chiaveMese(M.P.da), ridisegna = () => { const y = pop.scrollTop; disegnaReport(); pop.scrollTop = y; };
  const b = pop.querySelector('#rq-piano-fai'); if (b) b.onclick = () => faiPiano(k, ridisegna);
  const P = pianiMese()[k]; if (!P) return;
  const segna = (i, si) => { P.fatti = P.fatti || []; P.fatti[i] = si; dbSalva(); };
  pop.querySelectorAll('[data-pfatto]').forEach(x => x.onclick = () => { const i = +x.dataset.pfatto; segna(i, !(P.fatti || [])[i]); ridisegna(); });
  pop.querySelectorAll('[data-pmsg]').forEach(x => x.onclick = () => { const i = +x.dataset.pmsg; _pianoAperto = _pianoAperto === i ? -1 : i; _pianoCambia = -1; ridisegna(); });
  pop.querySelectorAll('[data-pcambia]').forEach(x => x.onclick = () => { _pianoCambia = +x.dataset.pcambia; ridisegna(); const t = $('rq-pmsg-testo'); if (t) t.focus(); });
  pop.querySelectorAll('[data-pok]').forEach(x => x.onclick = () => { const i = +x.dataset.pok, t = $('rq-pmsg-testo'); if (t && t.value.trim()) { P.fai[i].messaggio = t.value.trim(); dbSalva(); } _pianoCambia = -1; ridisegna(); });
  pop.querySelectorAll('[data-pmanda]').forEach(x => x.onclick = () => {
    const i = +x.dataset.pmanda, f = P.fai[i], c = f.cliente ? datiCliente(f.cliente) : null;
    window.open(c && primoTel(c.tel) ? linkWhatsApp(c, f.messaggio) : 'https://wa.me/?text=' + encodeURIComponent(f.messaggio), '_blank', 'noopener');   // (1/1) noopener, come gli altri
    segna(i, true); _pianoAperto = -1; ridisegna();
  });
}
