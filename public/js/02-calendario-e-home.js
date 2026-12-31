// Parte 02 di 11: calendario e home
// Qui dentro: Calendario (tutte le viste), avvisi, riquadro "Prossimo giorno" in home, pannello di un giorno.

// ======== AVVISI: cose che l'app nota da sola ========
// Diverso dalla campanella (cose dette a voce da confermare). Ogni avviso si sistema toccandolo
// e sparisce da solo quando il problema è risolto.
// (16/12, scelta del titolare) Quanti giorni prima avvisa un costo fisso: ogni mese 3, ogni 3 mesi 7, ogni anno (o non detto) 15
const giorniAvvisoFisso = r => { const n = mesiRic(r); return n === 1 ? 3 : n <= 3 ? 7 : 15; };
function calcolaAvvisi() {
  const avvisi = [];
  // 1. Cronometro dimenticato acceso (resta anche la card in alto: è urgente)
  if (cronometro && cronometro.chiedi)
    avvisi.push({ gruppo: 'Cronometro', chiave: `crono:${cronometro.inizio}`, alto: true, titolo: inPausa(cronometro) ? `${cronometro.nome}: in pausa da un altro giorno` : `${cronometro.nome}: cronometro ancora acceso`, sotto: inPausa(cronometro) ? 'Continui oggi o era finito?' : 'Scegli a che ora hai finito', azione: 'Sistema', fai: () => { chiudiAvvisi(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  // 2. Lavori rimasti in sospeso (giorni passati, non segnati Fatto)
  for (const l of rimastiIndietro()) {
    // (7/12) un promemoria non ripete la sua frase due volte (vedi testoMemo)
    const m = l.memo ? testoMemo(l) : null;
    avvisi.push({ gruppo: 'Lavori da segnare', chiave: `sosp:${l.id}`, titolo: m ? m.titolo : l.nome, sotto: m ? `${nomeGiorno(l.data)}${m.sotto ? ' · ' + m.sotto : ''} · non segnato come fatto` : `${nomeGiorno(l.data)} · ${l.cosa || 'lavoro'} · non segnato come fatto`, azione: 'Sistema', fai: () => { chiudiAvvisi(); apriIndietro(l.id); } });   // (18/12) solo quel lavoro
  }
  // 3. Lavori fatti senza prezzo (non risulterebbero mai da pagare)
  for (const l of lavori.filter(x => x.fatto && !x.memo && !(x.prezzo > 0)))
    avvisi.push({ gruppo: 'Senza prezzo', chiave: `prezzo:${l.id}`, titolo: l.nome, sotto: `${nomeGiorno(l.data)} · ${l.cosa || 'lavoro'} · fatto ma senza prezzo`, azione: 'Metti prezzo', fai: () => { chiudiAvvisi(); apriLavoro(l.id, 'prezzo'); } });
  // (31/12, il titolare) La prova: 5 giorni prima della fine un avviso, e uno fisso quando è finita. Così nessuno lo scopre salvando.
  { const av = typeof avvisoProva === 'function' ? avvisoProva() : null; if (av) avvisi.push(av); }
  // 4. Chi non ti paga: soglie arancione (messaggio) e rosso (telefonata) delle Impostazioni
  const ritardiAttivi = true;   // (4/12) l'interruttore "Pagamenti in ritardo" non c'è più: i ritardi si vedono sempre nell'app
  if (ritardiAttivi) {
    for (const c of clientiConosciuti()) {
      const k = contoDelRidisegno(c.nome);   // (1/1) dentro un ridisegno il conto di un cliente si fa una volta sola
      if (!(k.dovuto > 0) || k.giorni <= soglie.arancio) continue;
      // (16/12, scelta del titolare) Il passo della scaletta: 1° messaggio, 2° messaggio, telefonata.
      // Messaggio già mandato e passo dopo non ancora arrivato: niente avviso (non c'è niente da fare).
      const passo = passoSollecito(c, k);
      if (!passo) continue;
      const rosso = k.giorni > soglie.rosso;
      // (6/12) Un solo tasto, che va dritto: Chiama, o il messaggio giusto su WhatsApp.
      // Il nome apre la scheda (lì ci sono anche la cornetta e WhatsApp accanto al numero)
      const cifre = cifreTel(c.tel);
      // (18/12) Negli Avvisi il tasto è corto ("Manda il 1° messaggio" schiacciava il nome sul telefono stretto):
      // quale messaggio è lo dice già la riga sotto ("è ora del 1° messaggio"). Nella scheda resta il nome lungo
      const az = azioneSollecito(c, k, passo), azioni = [az && az.tipo === 'wa' ? { ...az, etichetta: 'Scrivi' } : az && az.tipo === 'pro' ? { ...az, etichetta: 'Con Pro' } : az];
      const cosa = passo === 'chiama' ? 'è ora di telefonare' : passo === 'ultimo' ? 'è ora dell’ultimo avviso' : passo === 'secondo' ? 'è ora del 2° messaggio' : 'è ora del 1° messaggio';
      avvisi.push({ gruppo: 'Chi deve pagare', chiave: `pag:${c.nome}:${passo === 'ultimo' ? 'ultimo' : rosso ? 'rosso' : passo === 'secondo' ? 'secondo' : 'arancio'}`, alto: rosso, giorno: rosso ? giornoRossoDi(c.nome) : null, titolo: `${c.nome} · ${euro(k.dovuto)}`, sotto: `da ${k.giorni} giorni · ${cosa}${cifre ? '' : ' · manca il numero'}`, giorni: k.giorni, apri: () => { chiudiAvvisi(); apriScheda(c.nome); }, azioni });
    }
  }
  // 5. Costi fissi in scadenza (o già scaduti). (16/12, scelta del titolare) L'avviso arriva prima o dopo secondo ogni quanto
  // si paga: ogni mese 3 giorni prima, ogni 3 mesi 7, ogni anno 15 (prima 30 per tutti: una rata mensile era sempre negli avvisi)
  if (typeof allineaStipendi === 'function') allineaStipendi();
  for (const r of speseRicorrenti) {
    // (16/12) Stipendio del dipendente: "Paga Marco". (19/12 sera, il titolare) arriva il giorno prima; tolta la spunta
    // "Avvisami il giorno prima" nel Profilo arriva il giorno stesso (serve per segnarlo Pagato e farlo entrare nei Conti)
    if (eStipendio(r)) {
      const d = DIPENDENTI.find(x => x.nome === r.chi);
      if (!r.prossima || r.prossima > tra(d && d.avvisoPaga === false ? 0 : 1)) continue;
      const passata = r.prossima < tra(0);
      avvisi.push({
        gruppo: 'Costi fissi',
        chiave: `fisso:${r.id}:${r.prossima}:${passata ? 'scaduto' : 'in-arrivo'}`,
        alto: passata,
        titolo: `Paga ${r.chi}`,
        sotto: `${passata ? 'Era il ' : r.prossima === tra(0) ? 'Oggi, ' : 'Il '}${dataBreve(r.prossima)} · ${r.netto ? 'stipendio ' + euro(r.netto) : euro(r.importo)}`,
        azioni: [{ etichetta: 'Pagato', fai: () => {
          spesaAggiungi({ id: nuovoIdSpesa(), tipo: 'Stipendi', importo: r.importo, data: r.prossima, modo: 'una', nota: r.nome, fisso: r.id });   // (19/12) nel giorno della paga, non in quello del tocco
          r.prossima = pagaDelMeseDopo(r, (d && d.giornoPaga) || +r.prossima.slice(8)); dbSalva();
          chiudiAvvisi();
        } }],
      });
      continue;
    }
    if (!r.prossima || r.prossima > tra(giorniAvvisoFisso(r))) continue;
    const passata = r.prossima < tra(0);
    const diff = Math.round((daIso(r.prossima) - OGGI) / 86400000);
    const sottoData = passata ? `Scaduta il ${dataBreve(r.prossima)}` : diff === 0 ? 'Scade oggi' : `Tra ${diff} giorno${diff === 1 ? '' : 'i'}`;
    avvisi.push({
      gruppo: 'Costi fissi',
      // scadendo cambia chiave: ricompare. (19/12, titolare) Scaduto e non pagato: chiuso con la X torna il giorno dopo, finché non tocchi Pagata
      chiave: `fisso:${r.id}:${r.prossima}:${passata ? 'scaduto:' + tra(0) : 'in-arrivo'}`,
      alto: passata,
      titolo: r.nome,
      // (19/12) stessa cifra già tra le spese ripetute: con Pagata conterebbe due volte
      sotto: `${sottoData} · ${euro(r.importo)}${spese.some(x => (x.modo === 'mese' || x.modo === 'anno') && Math.abs(x.importo - r.importo) < 0.01) ? ' · attento: c’è già una spesa ripetuta uguale' : ''}`,
      azioni: [
        { etichetta: 'Pagata', fai: () => {
          spesaAggiungi({ id: nuovoIdSpesa(), tipo: r.categoria || 'Altro', importo: r.importo, data: r.prossima, modo: 'una', nota: r.nome, fisso: r.id });   // (19/12 sera) fisso: nei Conti va tra i Costi fissi   // (19/12, titolare) conta nel giorno della scadenza
          avanzaRicorrente(r.id);
          chiudiAvvisi();
        }},
        { etichetta: 'Sposta', fai: () => { chiudiAvvisi(); apriRiprogrammaRicorrente(r.id); } }
      ]
    });
  }
  // (7/12) La copia dei dati: tutto sta solo sul telefono. Ogni settimana (dopo i primi lavori) un promemoria.
  // (12/12) Il promemoria della copia ora sta in cima a Oggi (09d), non più qui: nella campanella si vedeva poco
  const daCopiare = false;
  if (daCopiare) avvisi.push({ gruppo: 'Copia dei dati', chiave: `copia:${ultimaCopia || 'mai'}`, titolo: 'Salva una copia dei dati',
    sotto: `${daCopiare.giorni == null ? 'Non l’hai ancora mai fatta' : `L’ultima è di ${daCopiare.giorni} giorni fa`} · se perdi il telefono, la ripristini`,
    azioni: [{ etichetta: 'Salva copia', fai: () => { chiudiAvvisi(); esportaCopia(); } }] });
  // (6/12) Quelli nascosti con la X restano via per 7 giorni (la chiave cambia se la cosa peggiora: allora ricompaiono)
  return avvisi.filter(a => !(a.chiave && AVVISI_NASCOSTI[a.chiave] && AVVISI_NASCOSTI[a.chiave] >= tra(0)));
}
const GIORNI_AVVISO_NASCOSTO = 7;
function nascondiAvviso(a) {
  const vecchio = tra(-1);
  for (const k of Object.keys(AVVISI_NASCOSTI)) if (AVVISI_NASCOSTI[k] < vecchio) delete AVVISI_NASCOSTI[k];   // pulizia
  AVVISI_NASCOSTI[a.chiave] = tra(GIORNI_AVVISO_NASCOSTO - 1);
  vibra(); dbSalva(); disegnaAvvisi(); aggiornaAvvisi();
  if (!calcolaAvvisi().length) chiudiAvvisi();
  avvisa(`Nascosto per ${GIORNI_AVVISO_NASCOSTO} giorni`, { etichetta: 'Annulla', fai: () => { delete AVVISI_NASCOSTI[a.chiave]; dbSalva(); aggiornaAvvisi(); if (!$('avvisi-foglio').hidden) disegnaAvvisi(); } });
}
// La riga degli avvisi sotto Parla dice COSA c'è da fare, non solo quante cose (3/12, versione B).
// Al massimo due voci, le più urgenti; il resto diventa "altri N". Sparisce quando è tutto a posto.
const FRASE_AVVISI = {
  'Cronometro': n => 'cronometro ancora acceso',
  'Chi deve pagare': n => n === 1 ? '1 cliente deve pagare' : `${n} clienti devono pagare`,
  'Costi fissi': n => n === 1 ? '1 costo fisso da pagare' : `${n} costi fissi da pagare`,
  'Lavori da segnare': n => `${n} da segnare`,
  'Senza prezzo': n => `${n} senza prezzo`,
  'La tua prova': () => (typeof provaFinita === 'function' && provaFinita() ? 'la prova è finita' : 'la prova sta finendo'),
  'Copia dei dati': n => 'copia dei dati da salvare',
};
function fraseAvvisi(avvisi) {
  const conta = {};
  for (const a of avvisi) conta[a.gruppo] = (conta[a.gruppo] || 0) + 1;
  const gruppi = Object.keys(FRASE_AVVISI).filter(g => conta[g]);
  const parti = gruppi.slice(0, 2).map(g => FRASE_AVVISI[g](conta[g]));
  const resto = gruppi.slice(2).reduce((s, g) => s + conta[g], 0);
  if (resto) parti.push(`altri ${resto}`);
  const testo = parti.join(' · ');
  return testo.charAt(0).toUpperCase() + testo.slice(1);
}
// Schermate vuote (3/12, versione B di prove/vuoti-avvisi.html): al posto della spiegazione, una frase d'esempio
// da dire. Toccandola parte il microfono (idMic = il tasto Parla di quella schermata).
const MIC_LINEA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ic-linea" aria-hidden="true">' + ICONE['microfono'] + '</svg>';
// L'esempio serve a insegnare che si può parlare: dopo 5 volte che l'assistente ha capito quello che hai detto, sparisce
// e resta solo il titolo ("Giornata libera"). Si conta sul telefono (localStorage), come le aperture per i nomi delle icone.
const VOCI_PER_IMPARARE = 5;
function vociCapite() { try { return Number(localStorage.getItem('vociCapite')) || 0; } catch (e) { return 0; } }
function contaVoceCapita() { try { localStorage.setItem('vociCapite', String(vociCapite() + 1)); } catch (e) {} }
function esempioDaDire(frase, idMic) {
  if (vociCapite() >= VOCI_PER_IMPARARE) return '';
  return `<button type="button" class="esempio-dire" onclick="document.getElementById('${idMic}')?.click()">${MIC_LINEA}<span>Prova a dire <q>${sicuro(frase)}</q></span></button>`;
}
// Giorno senza lavori: oggi e i giorni dopo hanno l'esempio; i giorni passati solo la riga
// (19/12, controllo) fatti = lavori del giorno già fatti: allora non è una giornata libera, è tutto fatto
function vuotoGiorno(s, fatti = 0) {
  if (fatti) return `<p class="pan-vuoto">Tutto fatto: ${fatti === 1 ? '1 lavoro' : fatti + ' lavori'} in questo giorno.</p>`;
  if (s < tra(0)) return '<p class="pan-vuoto">Nessun lavoro in questo giorno.</p>';
  const quando = s === tra(0) ? 'Oggi' : s === tra(1) ? 'Domani' : nomeGiorno(s);
  return `<div class="vuoto-dire"><b>${s === tra(0) ? 'Giornata libera' : 'Nessun lavoro'}</b>${esempioDaDire(quando + ' da Rossi, siepe, 80 euro', 'ai-mic')}</div>`;
}
function aggiornaAvvisi() {
  const b = $('av-btn'), t = $('av-testo');
  if (!b || !t) return;
  let avvisi;
  try { avvisi = calcolaAvvisi(); } catch (e) { return; }   // all'avvio alcune impostazioni non sono ancora pronte
  b.hidden = !avvisi.length;
  if (!avvisi.length) return;
  t.textContent = fraseAvvisi(avvisi);
  b.classList.toggle('urgenti', avvisi.some(a => a.alto));
  b.setAttribute('aria-label', `Avvisi: ${t.textContent}`);
}
function disegnaAvvisi() {
  const avvisi = calcolaAvvisi();
  // Prima i più urgenti: cronometro, poi chi non paga (dal più vecchio), lavori in sospeso, senza prezzo
  const ordine = ['La tua prova', 'Cronometro', 'Chi deve pagare', 'Costi fissi', 'Lavori da segnare', 'Senza prezzo', 'Copia dei dati'];
  avvisi.sort((a, b) => ordine.indexOf(a.gruppo) - ordine.indexOf(b.gruppo) || (b.giorni || 0) - (a.giorni || 0));
  // (6/12) Ogni avviso: il testo (toccandolo si apre la cosa), i suoi tasti (Messaggio e Chiama vanno dritti a
  // WhatsApp e al telefono) e la X per nasconderlo 7 giorni
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['chiudi'] + '</svg>';
  // (6/12) ogni gruppo: 3 avvisi + "Mostra altri N" (con 20 lavori in sospeso il foglio era lunghissimo)
  const perGruppo = new Map();
  avvisi.forEach((a, i) => {
    if (!perGruppo.has(a.gruppo)) perGruppo.set(a.gruppo, []);
    const azioni = a.azioni || [{ etichetta: a.azione, fai: a.fai }];
    const azHtml = azioni.map((az, j) => az.link
      ? `<a class="av-az" href="${sicuro(az.link)}"${az.link.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}${typeof attributiSollecito === 'function' ? attributiSollecito(az) : ''}>${sicuro(az.etichetta)}</a>`
      : `<button type="button" class="av-az" data-i="${i}" data-j="${j}">${sicuro(az.etichetta)}</button>`).join('');
    const apre = a.apri || a.fai;
    perGruppo.get(a.gruppo).push(`<div class="av-voce${a.alto ? ' alto' : ''}"><i class="av-pallino"></i>
      ${apre ? `<button type="button" class="av-testo" data-apri="${i}">` : '<span class="av-testo">'}<strong>${sicuro(a.titolo)}</strong><small>${sicuro(a.sotto)}</small>${apre ? '</button>' : '</span>'}
      <div class="av-az-grp">${azHtml}</div>
      ${a.chiave ? `<button type="button" class="av-x" data-x="${i}" aria-label="Nascondi questo avviso per ${GIORNI_AVVISO_NASCOSTO} giorni">${X}</button>` : ''}</div>`);
  });
  const html = [...perGruppo].map(([g, righe]) => `<p class="av-gruppo">${g}<span>${righe.length}</span></p>${elencoEspandibile('avvisi:' + g, righe)}`).join('');
  $('av-lista').innerHTML = html ||`<p class="av-vuoto">${CF_SEGNO}Nessun avviso: è tutto a posto</p>`;
  $('av-lista').querySelectorAll('[data-apri]').forEach(b => { b.onclick = () => (avvisi[+b.dataset.apri].apri || avvisi[+b.dataset.apri].fai)(); });
  $('av-lista').querySelectorAll('.av-az[data-i]').forEach(b => { b.onclick = e => { e.stopPropagation(); const a = avvisi[+b.dataset.i]; (a.azioni ? a.azioni[+b.dataset.j].fai : a.fai)(); }; });
  $('av-lista').querySelectorAll('[data-x]').forEach(b => { b.onclick = e => { e.stopPropagation(); nascondiAvviso(avvisi[+b.dataset.x]); }; });
}
function apriAvvisi() { disegnaAvvisi(); $('avvisi-foglio').hidden = false; document.body.classList.add('bloccato'); }
function chiudiAvvisi() { $('avvisi-foglio').hidden = true; document.body.classList.remove('bloccato'); }
// (qui $ non esiste ancora: si usa getElementById) Tocco fuori dal riquadro = chiudi
document.getElementById('avvisi-foglio').addEventListener('click', e => { if (e.target.id === 'avvisi-foglio') chiudiAvvisi(); });

// ======== CALENDARIO (testata e viste) ========
function disegnaTestata() {
  aggiornaAvvisi();
  const oggi = (mappaGiorni()[tra(0)] || { lavori: [] }).lavori;
  const restano = oggi.filter(v => !v.l.fatto).length, diOggi = oggi.length;
  document.getElementById('t-data').textContent = maiuscola(fmtSett.format(OGGI)) + ' ' + fmtGiornoLungo.format(OGGI);
  document.getElementById('t-riassunto').textContent =
    diOggi === 0 ? 'Nessun lavoro' : restano === 0 ? 'Tutto fatto' : restano === 1 ? '1 da fare' : `${restano} da fare`;
}

// Calendario della prima pagina: toccando il mese si vedono tutti i mesi, toccando l'anno gli anni
let vistaHome = 'giorni';   // 'giorni' | 'mesi' | 'anni'
function disegnaCalendario() {
  const g = document.getElementById('griglia'), cm = document.getElementById('c-mese'), ca = document.getElementById('c-anno');
  const a = meseVisto.getFullYear(), m = meseVisto.getMonth();
  // Template Anno: navigazione per anno, mostra tutto l'anno
  if (templateCalendario === 'anno' && vistaHome === 'giorni') {
    cm.textContent = 'Anno';
    ca.textContent = a;
    cm.classList.remove('attivo');
    ca.classList.remove('attivo');
    document.getElementById('mese-prima').style.visibility = '';
    document.getElementById('mese-dopo').style.visibility = '';
    document.getElementById('torna-anno')?.remove();
    return riempiAnno(g);
  }
  cm.textContent = maiuscola(new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(meseVisto));
  ca.textContent = a;
  cm.classList.toggle('attivo', vistaHome === 'mesi');
  ca.classList.toggle('attivo', vistaHome === 'anni');
  document.getElementById('mese-prima').style.visibility = document.getElementById('mese-dopo').style.visibility = vistaHome === 'anni' ? 'hidden' : '';
  if (templateCalendario !== 'mensile') tornaAnno = false;
  let bta = document.getElementById('torna-anno');
  if (tornaAnno && vistaHome === 'giorni') {
    if (!bta) {
      bta = document.createElement('button');
      bta.type = 'button';
      bta.id = 'torna-anno';
      bta.className = 'torna-anno';
      bta.textContent = '‹ Anno';
      bta.onclick = () => { tornaAnno = false; templateCalendario = 'anno'; tutto(); };
      document.getElementById('griglia').before(bta);
    }
  } else if (bta) bta.remove();
  g.className = vistaHome === 'giorni' ? 'griglia' : 'q-scelte';
  if (vistaHome === 'giorni') {
    if (templateCalendario === 'per-settimane') return riempiGrigliaSettimane(g);
    if (templateCalendario === 'rotella') return riempiRotella(g);
    if (templateCalendario === 'agenda') return riempiAgenda(g);
    return riempiGriglia(g, meseVisto, scelto, scegli, false);
  }
  if (vistaHome === 'mesi') {
    g.innerHTML = Array.from({ length: 12 }, (_, i) => `<button data-m="${i}" class="${i === m ? 'attivo' : ''}">${maiuscola(new Intl.DateTimeFormat('it-IT', { month: 'short' }).format(new Date(a, i, 1)))}</button>`).join('');
    g.querySelectorAll('button').forEach(b => { b.onclick = () => { meseVisto = new Date(a, +b.dataset.m, 1); vistaHome = 'giorni'; disegnaCalendario(); }; });
  } else {
    // Anche gli anni passati: i lavori vecchi restano salvati
    const primo = OGGI.getFullYear() - 2;
    g.innerHTML = Array.from({ length: 6 }, (_, i) => `<button data-a="${primo + i}" class="${primo + i === a ? 'attivo' : ''}">${primo + i}</button>`).join('');
    g.querySelectorAll('button').forEach(b => { b.onclick = () => { meseVisto = new Date(+b.dataset.a, m, 1); vistaHome = 'mesi'; disegnaCalendario(); }; });
  }
}

function giornoRossoDi(nome) {
  const k = contoDelRidisegno(nome);
  // chi paga a semestri (es. condomini) è in ritardo solo dopo la scadenza di giugno o dicembre
  const d = k.scadenza ? new Date(k.scadenza) : daIso(k.daPagare[0].data);
  d.setDate(d.getDate() + soglie.rosso + 1);
  return iso(d);
}
// Giorno in cui un cliente diventa "rosso" (stessa regola dell'avviso): mappa giorno → nomi clienti
function pagamentiRossiPerGiorno() {
  const m = {};
  for (const c of clientiConosciuti()) {
    const k = contoDelRidisegno(c.nome);
    if (!(k.dovuto > 0) || !k.daPagare.length) continue;
    const g = giornoRossoDi(c.nome);
    (m[g] || (m[g] = [])).push(c.nome);
  }
  return m;
}
// Pallini di un giorno: pagamenti rossi, poi lavori (colore cliente o blu), note (arancione), fatti (grigi). Max 12, poi +N.
function puntiGiorno(lista, nRossi) {
  const tutti = [...Array(nRossi).fill('<i class="pag"></i>'), ...lista.map(l => {
    const c = !l.fatto && !l.memo ? coloreSicuro(prendiExtra(l.nome).colore) : '';
    const classe = l.fatto ? 'fatto' : l.memo ? 'nota' : 'lav';
    return `<i class="${classe}"${c ? ` style="background:${c}"` : ''}></i>`;
  })];
  // Calendario versione A (3/12): al massimo 3 pallini, poi un + (prima arrivavano a 11 e la casella si riempiva)
  return tutti.length > 3 ? tutti.slice(0, 3).join('') + '<em class="piu-n">+</em>' : tutti.join('');
}
// Disegna i giorni di un mese con i pallini dei lavori (usata dal calendario e dal foglio)
function riempiGriglia(g, meseVisto, scelto, alTocco, soloFuturi) {
  g.innerHTML = '';
  for (const n of ['L', 'M', 'M', 'G', 'V', 'S', 'D']) {
    const d = document.createElement('div'); d.className = 'nome-g'; d.textContent = n; g.appendChild(d);
  }
  const a = meseVisto.getFullYear(), m = meseVisto.getMonth();
  const vuoti = (new Date(a, m, 1).getDay() + 6) % 7;
  for (let i = 0; i < vuoti; i++) g.appendChild(document.createElement('div'));
  const quanti = new Date(a, m + 1, 0).getDate();
  const mappa = mappaGiorni();
  const rossi = pagamentiRossiPerGiorno();
  for (let n = 1; n <= quanti; n++) {
    const s = iso(new Date(a, m, n));
    const b = document.createElement('button');
    const riposo = !giorniLavoro[(new Date(a, m, n).getDay() + 6) % 7];   // giorno in cui non lavori (di solito la domenica): numero grigio
    b.className = 'g' + (s < tra(0) ? ' passato' : '') + (s === tra(0) ? ' oggi' : '') + (riposo ? ' riposo' : '') + ((Array.isArray(scelto) ? scelto.includes(s) : s === scelto) ? ' scelto' : '');
    const delGiorno = ((mappa[s] || { lavori: [] }).lavori).map(v => v.l);
    // (12/12) niente segni del meteo nel calendario: il tempo sta nel titolo del giorno, sotto
    b.setAttribute('aria-label', `${n}, ${delGiorno.length === 1 ? "1 lavoro" : delGiorno.length + " lavori"}`);
    const punti = puntiGiorno(delGiorno, (rossi[s] || []).length);
    b.innerHTML = `<span><b class="num">${n}</b></span><span class="pallini">${punti}</span>`;
    if (soloFuturi && s < tra(0)) b.disabled = true;
    b.dataset.s = s;   // (16/12) serve a colorare i giorni da–a
    b.onclick = () => alTocco(s);
    g.appendChild(b);
  }
}

function riempiGrigliaSettimane(g) {
  const a = meseVisto.getFullYear(), m = meseVisto.getMonth();
  const quanti = new Date(a, m + 1, 0).getDate();
  const vuoti = (new Date(a, m, 1).getDay() + 6) % 7;
  const mp = mappaGiorni();
  g.className = 'griglia-sett';
  // La riga L M M G V S D, come nel mese: senza, non si capiva che giorno fosse ogni colonna
  g.innerHTML = `<div class="sett-riga sett-nomi">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(n => `<div class="nome-g">${n}</div>`).join('')}</div>`;
  const days = Array(vuoti).fill(null).concat(Array.from({ length: quanti }, (_, i) => i + 1));
  while (days.length % 7) days.push(null);
  for (let w = 0; w < days.length; w += 7) {
    const riga = document.createElement('div');
    riga.className = 'sett-riga';
    for (let d = 0; d < 7; d++) {
      const n = days[w + d];
      const col = document.createElement('div');
      if (!n) { col.className = 'sett-g vuoto'; riga.appendChild(col); continue; }
      const s = iso(new Date(a, m, n));
      const lavs = (mp[s]?.lavori || []);
      col.className = 'sett-g' + (s === tra(0) ? ' oggi' : '') + (s === scelto ? ' scelto' : '');
      col.innerHTML = `<span>${n}</span>${lavs.slice(0, 2).map(v => {
        const c = coloreSicuro(prendiExtra(v.l.nome).colore);
        const std = v.l.memo ? '#d97706' : '#3b82f6';
        const bg = `${c || std}40`;
        const fg = c || std;
        return `<div class="sett-blocco" style="background:${bg};color:${fg}">${sicuro(v.l.nome.split(' ')[0])}</div>`;
      }).join('')}${lavs.length > 2 ? `<div class="sett-piu">+${lavs.length - 2}</div>` : ''}`;   // (20/12) al massimo 2 nomi, poi +N   // (18/12) come nel mese: si vede che ce ne sono altri
      col.onclick = () => apriGiornoPanel(s);
      riga.appendChild(col);
    }
    g.appendChild(riga);
  }
}

let agendaMeseIntero = false;   // false = una finestra che scorre col dito, true = tutto il mese in pagina
const _agAperti = new Set();   // (20/12) i giorni dell'Agenda con tutti i lavori in vista
// (20/12, il titolare) Agenda: i giorni scorrono su e giù col dito in una finestra alta circa 7 giorni,
// oggi sta al centro (3 giorni prima, 3 dopo); in ogni giorno 2 lavori, poi "+N altri" per vederli tutti.
function riempiAgenda(g) {
  const sel = Array.isArray(scelto) ? scelto[0] : scelto;
  const mp = mappaGiorni();
  const a = meseVisto.getFullYear(), m = meseVisto.getMonth();
  const giorni = [];
  // il mese guardato, con una settimana prima e una dopo: scorrendo si passa al mese vicino senza salti
  for (let d = new Date(a, m, agendaMeseIntero ? 1 : -6); d <= new Date(a, m + 1, agendaMeseIntero ? 0 : 7); d.setDate(d.getDate() + 1)) giorni.push(iso(d));
  g.className = 'agenda-lista' + (agendaMeseIntero ? ' intero' : '');
  const riga = v => { const c = coloreSicuro(prendiExtra(v.l.nome).colore) || 'var(--foglia)'; return `<div class="agenda-lavoro" style="border-color:${c}">${sicuro(v.l.nome)}${v.l.cosa ? ' · ' + sicuro(v.l.cosa) : ''}</div>`; };
  const righe = giorni.map(s => {
    const lavs = (mp[s]?.lavori || []);
    const dt = daIso(s);
    const gg = NOMI_GIORNI[(dt.getDay() + 6) % 7].slice(0, 3);
    const tutti = _agAperti.has(s) || lavs.length <= 2;
    const lavoriHtml = lavs.length > 0
      ? (tutti ? lavs : lavs.slice(0, 2)).map(riga).join('')
        + (lavs.length > 2 ? `<button type="button" class="agenda-altri" data-ag="${s}" aria-expanded="${tutti}">${tutti ? 'Mostra meno' : '+' + (lavs.length - 2) + (lavs.length - 2 === 1 ? ' altro' : ' altri')}${FRECCIA_RIGA}</button>` : '')
      : '<div class="agenda-vuoto">Nessun lavoro</div>';
    const fuori = dt.getMonth() !== m;
    return `<div class="agenda-riga${s === tra(0) ? ' oggi' : ''}${s === sel ? ' scelto' : ''}${fuori ? ' fuori' : ''}" data-s="${s}"><div class="agenda-data"><small>${gg}</small><b>${dt.getDate()}</b></div><div class="agenda-lavori">${lavoriHtml}</div></div>`;
  }).join('');
  g.innerHTML = `<div class="agenda-scorri" id="agenda-scorri">${righe}</div><button type="button" class="agenda-espandi" id="agenda-espandi" aria-expanded="${agendaMeseIntero}">${agendaMeseIntero ? 'Mostra meno' : 'Mostra il mese intero'}${FRECCIA_RIGA}</button>`;
  g.querySelectorAll('.agenda-riga').forEach(r => { r.onclick = () => apriGiornoPanel(r.dataset.s); });
  g.querySelectorAll('.agenda-altri').forEach(bt => { bt.onclick = e => {
    e.stopPropagation();
    const box = g.querySelector('#agenda-scorri'), su = box.scrollTop;
    _agAperti.has(bt.dataset.ag) ? _agAperti.delete(bt.dataset.ag) : _agAperti.add(bt.dataset.ag);
    riempiAgenda(g); const nb = g.querySelector('#agenda-scorri'); if (nb) nb.scrollTop = su;
  }; });
  g.querySelector('#agenda-espandi').onclick = () => { agendaMeseIntero = !agendaMeseIntero; disegnaCalendario(); };
  // oggi al centro della finestra (o, in un altro mese, il giorno 1 in cima)
  const box = g.querySelector('#agenda-scorri');
  const centra = () => {
    if (agendaMeseIntero) return;
    const righe = [...box.querySelectorAll('.agenda-riga')];
    const o = box.querySelector('.agenda-riga.oggi') || box.querySelector(`[data-s="${iso(new Date(a, m, 1))}"]`);
    if (!o || !o.offsetHeight) return;
    // la finestra è alta 7 giorni: oggi, i 3 prima e i 3 dopo
    const i = righe.indexOf(o), vicini = righe.slice(Math.max(0, i - 3), i + 4);
    box.style.maxHeight = (vicini.reduce((t, r) => t + r.offsetHeight + 4, 0) + 6) + 'px';
    box.scrollTop = o.classList.contains('oggi') ? o.offsetTop - (box.clientHeight - o.offsetHeight) / 2 : o.offsetTop;
  };
  centra(); requestAnimationFrame(centra);
}

// (1/1, controllo generale) La Rotella resta sul giorno che stavi guardando: prima ogni ridisegno (aperto e chiuso un giorno, un Fatto)
// la riportava a oggi, e le frecce del mese non facevano niente. Si parte da oggi solo alla prima apertura; se il mese in alto cambia
// (frecce, scelta del mese) si va allo stesso giorno di quel mese, o a oggi se è il mese di oggi.
let _rotGiorno = null;
function rotGiornoDaVedere() {
  if (!_rotGiorno) _rotGiorno = tra(0);
  const d = daIso(_rotGiorno);
  if (d.getFullYear() !== meseVisto.getFullYear() || d.getMonth() !== meseVisto.getMonth())
    _rotGiorno = meseVisto.getFullYear() === OGGI.getFullYear() && meseVisto.getMonth() === OGGI.getMonth() ? tra(0) : iso(piuMesi(new Date(meseVisto), 0, d.getDate()));
  return _rotGiorno;
}
function rotScegli(s) { scelto = _rotGiorno = s; const d = daIso(s); meseVisto = new Date(d.getFullYear(), d.getMonth(), 1); }
function riempiRotella(g) {
  const a = meseVisto.getFullYear();
  const giorniAnno = [];
  // Mostra anno precedente + corrente + prossimo così si può scorrere nel futuro
  for (let d = new Date(a - 1, 0, 1); d.getFullYear() <= a + 1; d.setDate(d.getDate() + 1)) giorniAnno.push(iso(d));
  const mp = mappaGiorni();
  const rossi = pagamentiRossiPerGiorno();
  g.className = 'rotella-cal';
  g.innerHTML = '<div class="rot-striscia" id="rot-striscia"></div><div class="rot-agenda" id="rot-agenda"></div>';
  const strip = g.querySelector('#rot-striscia');
  const agDiv = g.querySelector('#rot-agenda');

  // Larghezza di ogni giorno + spazio per centrare il primo e l'ultimo
  const GW = 50; // px per slot giorno
  const pad = () => Math.round(strip.clientWidth / 2 - GW / 2);

  // Costruisce i giorni
  for (let k = 0; k < giorniAnno.length; k++) {
    const s = giorniAnno[k];
    const n = daIso(s).getDate();
    const dt = daIso(s);
    const gg = NOMI_GIORNI[(dt.getDay() + 6) % 7].slice(0, 3);
    const lavs = (mp[s]?.lavori || []);
    if (k === 0) { // padding iniziale
      const sp = document.createElement('div');
      sp.style.cssText = `flex-shrink:0;width:${pad()}px`;
      strip.appendChild(sp);
    }
    const btn = document.createElement('button');
    btn.className = 'rot-g' + (s === tra(0) ? ' oggi' : '') + (s === scelto ? ' scelto' : '');
    btn.dataset.s = s;
    btn.style.width = GW + 'px';
    btn.innerHTML = `<span class="rot-gg">${gg}</span><span class="rot-num">${n}</span><span class="rot-pallini">${puntiGiorno(lavs.map(v => v.l), (rossi[s] || []).length)}</span>`;
    btn.onclick = () => { rotScegli(btn.dataset.s); _rotScrolla(scelto, true); _rotAggiorna(); };
    strip.appendChild(btn);
    if (k === giorniAnno.length - 1) { // padding finale
      const sp = document.createElement('div');
      sp.style.cssText = `flex-shrink:0;width:${pad()}px`;
      strip.appendChild(sp);
    }
  }

  function _rotScala() {
    const center = strip.scrollLeft + strip.clientWidth / 2;
    strip.querySelectorAll('.rot-g').forEach(el => {
      const dist = Math.abs(el.offsetLeft + el.offsetWidth / 2 - center);
      const t = Math.min(dist / (strip.clientWidth * 0.45), 1);
      // (1/1, controllo generale) la misura sta in una variabile e il rimpicciolimento lo fa il CSS (.rot-g): così i giorni ai lati,
      // che si vedono piccoli come prima, tengono una zona di tocco grande quanto il loro posto (50 × 66) invece di 34
      el.style.setProperty('--s', (1.18 - t * 0.5).toFixed(3));
      el.style.opacity = 1 - t * 0.55;
    });
  }

  let _rotTutti = null;   // (20/12) il giorno della Rotella con tutti i lavori in vista
  function _rotAggiorna() {
    // Il mese e l'anno in alto seguono il giorno al centro, mentre si scorre
    if (templateCalendario === 'rotella') {
      const dm = daIso(scelto);
      document.getElementById('c-mese').textContent = maiuscola(new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(dm));
      document.getElementById('c-anno').textContent = dm.getFullYear();
    }
    strip.querySelectorAll('.rot-g').forEach(b => b.classList.toggle('scelto', b.dataset.s === scelto));
    const lavs = (mp[scelto]?.lavori || []);
    const dt = daIso(scelto);
    const titolo = `${NOMI_GIORNI[(dt.getDay() + 6) % 7]} ${dt.getDate()} ${new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(dt)}`;   // (18/12) "18 dicembre", come in cima
    agDiv.innerHTML = `<div style="font-size:var(--t-s);color:var(--testo-2);padding:0 2px 4px">${titolo}</div>` +
      (lavs.length > 0
        ? (_rotTutti === scelto || lavs.length <= 2 ? lavs : lavs.slice(0, 2)).map(v => { const c = coloreSicuro(prendiExtra(v.l.nome).colore) || 'var(--foglia)'; return `<div class="rot-av" onclick="apriGiornoPanel('${scelto}')"><div class="rot-av-testo" style="border-color:${c}"><b>${sicuro(v.l.nome)}</b>${v.l.cosa ? `<small>${sicuro(v.l.cosa)}</small>` : ''}</div></div>`; }).join('')
          + (lavs.length > 2 ? `<button type="button" class="agenda-altri rot-altri" aria-expanded="${_rotTutti === scelto}">${_rotTutti === scelto ? 'Mostra meno' : 'Mostra altri ' + (lavs.length - 2)}${FRECCIA_RIGA}</button>` : '')
        : '<div class="rot-vuoto">Nessun lavoro</div>');
    const ba = agDiv.querySelector('.rot-altri'); if (ba) ba.onclick = () => { _rotTutti = _rotTutti === scelto ? null : scelto; _rotAggiorna(); };
    _rotScala();
  }

  function _rotScrolla(s, smooth) {
    const el = strip.querySelector(`[data-s="${s}"]`);
    if (!el) return;
    const offset = el.offsetLeft - strip.clientWidth / 2 + el.offsetWidth / 2;
    // (4/12) senza animazione si mette subito al posto giusto: con scrollTo "instant" per un secondo si vedeva gennaio 2025
    if (smooth) strip.scrollTo({ left: Math.max(0, offset), behavior: 'smooth' });
    else { const s = strip.style.scrollBehavior; strip.style.scrollBehavior = 'auto'; strip.scrollLeft = Math.max(0, offset); strip.style.scrollBehavior = s; }
  }

  // Legge il giorno al centro: usa offsetLeft del primo pulsante come padding effettivo
  // (evita errori se il padding spacer è stato costruito quando clientWidth era ancora 0)
  const _firstBtn = strip.querySelector('.rot-g');
  const _idxDaScroll = () => {
    const p = _firstBtn ? _firstBtn.offsetLeft : 0;
    const center = strip.scrollLeft + strip.clientWidth / 2;
    return Math.max(0, Math.min(giorniAnno.length - 1, Math.round((center - p - GW / 2) / GW)));
  };
  const _selezionaFermo = () => {
    const s = giorniAnno[_idxDaScroll()];
    if (s && s !== scelto) { rotScegli(s); _rotAggiorna(); }
  };
  // scrollend: evento nativo (Chrome/Android 114+) — più preciso, si attiva a snap finito
  strip.addEventListener('scrollend', () => { clearTimeout(_scrollTimer); _selezionaFermo(); }, { passive: true });
  let _scrollTimer;
  strip.addEventListener('scroll', () => {
    _rotScala();
    // Aggiorna mese/anno in tempo reale durante lo scroll
    const sLive = giorniAnno[_idxDaScroll()];
    if (sLive && templateCalendario === 'rotella') {
      const dm = daIso(sLive);
      document.getElementById('c-mese').textContent = maiuscola(new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(dm));
      document.getElementById('c-anno').textContent = dm.getFullYear();
    }
    // Fallback timer per iOS Safari (no scrollend): rilegge scrollLeft a riposo
    clearTimeout(_scrollTimer);
    _scrollTimer = setTimeout(_selezionaFermo, 300);
  }, { passive: true });

  // Primo render: scroll al giorno selezionato senza animazione
  if (strip.clientWidth) { scelto = rotGiornoDaVedere(); _rotScrolla(scelto, false); }   // (4/12) subito, senza aspettare il disegno successivo
  requestAnimationFrame(() => {
    // Ricalcola i padding ora che il layout è stabile
    const p = pad();
    const pads = strip.querySelectorAll('div[style*="width"]');
    pads.forEach(el => { el.style.width = p + 'px'; });
    const centra = () => { scelto = rotGiornoDaVedere(); _rotScrolla(scelto, false); _rotScala(); _rotAggiorna(); };
    centra();
    setTimeout(centra, 120);
    setTimeout(centra, 400);
  });
  let _rotLarghezza = 0;
  new ResizeObserver(() => { const w = strip.clientWidth; if (w && !_rotLarghezza) { scelto = rotGiornoDaVedere(); _rotScrolla(scelto, false); _rotScala(); _rotAggiorna(); } _rotLarghezza = w; }).observe(strip);
}

function riempiAnno(g) {
  const a = meseVisto.getFullYear();
  const mp = mappaGiorni();
  g.className = 'anno-griglia';
  g.innerHTML = '';
  for (let mm = 0; mm < 12; mm++) {
    const nt = maiuscola(new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(new Date(a, mm, 1)));
    const qm = new Date(a, mm + 1, 0).getDate();
    const vm = (new Date(a, mm, 1).getDay() + 6) % 7;
    const mDiv = document.createElement('div');
    mDiv.className = 'anno-mese' + (mm === meseVisto.getMonth() ? ' attivo' : '');
    let gh = `<div class="anno-mese-nome">${nt.slice(0, 3)}</div><div class="anno-mese-g">`;
    for (let i = 0; i < vm; i++) gh += '<div class="anno-cella"></div>';
    for (let n = 1; n <= qm; n++) {
      const s = iso(new Date(a, mm, n));
      const cnt = (mp[s]?.lavori || []).length;
      const op = cnt === 0 ? 0.07 : Math.min(0.2 + cnt * 0.25, 1);
      gh += `<div class="anno-cella" style="background:var(--foglia);opacity:${op}"></div>`;
    }
    mDiv.innerHTML = gh + '</div>';
    mDiv.onclick = () => { meseVisto = new Date(a, mm, 1); templateCalendario = 'mensile'; tornaAnno = true; tutto(); };
    g.appendChild(mDiv);
  }
  // (18/12, collaudo) Cosa vogliono dire i quadratini
  g.insertAdjacentHTML('beforeend', '<p class="anno-legenda"><span><i style="opacity:.07"></i>nessun lavoro</span><span><i style="opacity:.45"></i>1 lavoro</span><span><i style="opacity:1"></i>3 o più</span></p>');
}

// ======== HOME: riquadro Prossimo giorno ========
function cartaLavoro(l, parte = 1, di = 1) {
  // Carta "B" (prove/carta-lavoro-2.html): chi e prezzo in alto, poi ora e lavoro, poi indirizzo;
  // sotto un rettangolo diviso in tre: Vai (navigatore fino all'indirizzo), tempo, Fatto.
  const c = coloreSicuro(prendiExtra(l.nome).colore);   // (1/1) solo un colore vero: da una copia dei dati può arrivare di tutto
  const idS = sicuro(String(l.id));
  const giorni = di > 1 ? `<span class="etichetta piu-giorni">giorno ${parte} di ${di}</span>` : '';
  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['posizione'] + '</svg>';
  const OROLOGIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['orario'] + '</svg>';
  const VAI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['vai'] + '</svg>';
  const vai = l.dove
    ? `<a class="ca-maps" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(indirizzoCompleto(l.dove))}&travelmode=driving" target="_blank" rel="noopener" aria-label="Portami da ${sicuro(l.nome)} col navigatore">${VAI}Vai</a>`
    // (4/12) Senza via resta grigio, ma toccandolo si apre il lavoro per scriverla
    : `<button type="button" class="ca-maps spento" aria-disabled="true" aria-label="Manca l'indirizzo: aggiungilo" onclick="event.stopPropagation();apriLavoro(this.closest('.lavoro').dataset.id);avvisa('Manca l\\'indirizzo: scrivilo qui')">${VAI}Vai</button>`;
  return `<article class="lavoro${c ? ' colorato' : ''}${l.memo ? ' memo' : ''}" data-id="${idS}"${c ? ` style="--c:${c}"` : ''}>
    <button class="testo" aria-label="Apri il lavoro di ${sicuro(l.nome)}">
      <span class="nome-riga"><span class="nome">${sicuro(l.nome)}${l.memo ? '<span class="etichetta">Promemoria</span>' : tipoCarta(l) ? `<span class="etichetta">${sicuro(tipoCarta(l))}</span>` : ''}${giorni}</span>${l.prezzo ? `<span class="prezzo">${euro(l.prezzo)}</span>` : ''}</span>
      <span class="cosa">${oraVera(l.ora) ? `${OROLOGIO}<span>${nomeOra(l.ora)} · ${sicuro(l.cosa || 'Lavoro')}</span>` : sicuro(l.cosa || 'Lavoro')}</span>
      ${l.dove ? `<span class="dove">${PIN}<span>${sicuro(l.dove)}</span></span>` : ''}
      ${l.note && !l.memo ? `<span class="nota-lav">${iconaLinea('nota')}<span>${sicuro(l.note.split('\n').pop())}</span></span>` : ''}
      ${l.memo ? '' : rigaCrono(l)}
    </button>
    <div class="card-azioni">
      ${vai}
      ${l.memo ? '' : tastoCrono(l)}
      <button class="ca-fatto spunta" aria-label="Segna come fatto"><svg class="cf-segno" viewBox="0 0 24 24" aria-hidden="true"><circle class="cf-anello" cx="12" cy="12" r="10.5"/><path class="cf-spunta" d="M7.2 12.4l3.2 3.2 6.4-6.6" pathLength="100"/></svg>Fatto</button>
    </div>
    ${!l.memo && cronometroDi(l) && inPausa(cronometroDi(l)) ? '<button type="button" class="ca-domani">Continua domani</button>' : ''}
  </article>`;
}

// Cronometro sulla carta: tasto ▶ (fermo o in pausa) / ⏸ (acceso), e sotto il tempo che scorre
function tastoCrono(l) {
  const c = cronometroDi(l), acceso = c && !inPausa(c);
  const ic = acceso ? '<path d="M9 5v14M15 5v14"/>' : '<path d="M8 5.5v13l11-6.5z"/>';
  const testo = acceso ? 'Pausa (tieni premuto: continua domani)' : c ? 'Riprendi (tieni premuto: continua domani)' : 'Inizia a contare il tempo';
  const scritta = acceso ? `<b data-crono>${fmtCrono(oreCronometro(c))}</b>` : c ? 'Riprendi' : 'Inizia';
  return `<button type="button" class="ca-play${c ? (acceso ? ' acceso' : ' in-pausa') : ''}" aria-label="${testo}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span class="ca-scritta">${scritta}</span></button>`;
}
function rigaCrono(l) {
  const c = cronometroDi(l), gg = (l.sessioni || []).length;
  const prev = oreDaOrari(l) ? ` di ${fmtDurata(oreDaOrari(l))} previste` : '';   // (16/12) dagli orari scelti, non dalla durata pensata
  if (c) {
    const pausa = inPausa(c);
    return `<span class="crono-riga${pausa ? ' in-pausa' : ' acceso'}"><b data-crono>${fmtCrono(oreCronometro(c))}</b>${pausa ? ' · in pausa' : ''}${gg ? ` · giorno ${gg + 1} · finora ${fmtDurata(l.cronoOre || 0)}${prev}` : ''}</span>`;
  }
  if (gg && !l.fatto) return `<span class="crono-riga">${gg === 1 ? '1 giornata' : gg + ' giornate'} · finora ${fmtDurata(l.cronoOre || 0)}${prev}</span>`;
  return '';
}


// Calendario: in cima un giorno alla volta (di partenza il prossimo con lavori); si scorre a destra e sinistra
let agendaGiornoScelto = null, agendaGiornoVisto = null;
// (15/12) L'etichetta sulla carta (Condominio, Azienda…) è il tipo del CLIENTE: cambiato nella scheda, cambia anche qui
function tipoCarta(l) { const t = (datiCliente(l.nome) || {}).tipo || l.tipo; return t && t !== TIPI[0] ? t : ''; }
function disegnaAgenda() {
  const mappa = mappaGiorni();
  const oggi = tra(0);
  // (4/12) anche un promemoria da fare conta: se oggi c'è solo un promemoria, sotto il calendario si vede oggi (prima si saltava al giorno dopo)
  const prossimo = Object.keys(mappa).sort().find(x => x >= oggi && mappa[x].lavori.some(v => !v.l.fatto)) || oggi;
  const s = agendaGiornoScelto || prossimo;
  agendaGiornoVisto = s;
  const att = ((mappa[s] || { lavori: [] }).lavori).filter(v => !v.l.fatto && !v.l.memo).sort((a, b) => minutiOra(a.l.ora) - minutiOra(b.l.ora));
  const avvisiG = calcolaAvvisi().filter(a => a.giorno === s);
  const avvisiHtml = avvisiG.map((a, i) => `<button type="button" class="av-voce alto" data-av="${i}"><i class="av-pallino"></i><span><strong>${sicuro(a.titolo)}</strong><small>${sicuro(a.sotto)}</small></span><em>${a.azione}${iconaLinea('avanti')}</em></button>`).join('');
  // (4/12) I promemoria del giorno (non fatti) prima dei lavori, come carte-nota: prima qui non comparivano mai
  const promem = ((mappa[s] || { lavori: [] }).lavori).filter(v => v.l.memo && !v.l.fatto).map(v => v.l);
  // (12/12) Tolti "1 lavoro · 140 €" dal titolo (scelta del titolare: poco utili e facevano confusione col meteo)
  document.getElementById('agenda').innerHTML = `<article class="pan-card">
      <div class="pan-titolo"><span>${sicuro(nomeGiorno(s))}</span>${bottoneMeteo(s)}</div>
      ${strisciaMeteo(s)}
      ${avvisiHtml}
      ${promem.length ? `<div class="lista-memo">${promem.map(cartaMemo).join('')}</div>` : ''}
      ${att.length ? `<div class="lista">${att.map(v => cartaLavoro(v.l, v.parte, v.di)).join('')}</div>` : (avvisiG.length || promem.length ? '' : vuotoGiorno(s, ((mappa[s] || { lavori: [] }).lavori).filter(v => v.l.fatto && !v.l.memo).length))}
    </article>`;
  collegaCarteMemo(document.getElementById('agenda'));
  collegaMeteo(document.getElementById('agenda'), g => { agendaGiornoScelto = g; disegnaAgenda(); });
  if (meteoAcceso) caricaMeteo();   // se le previsioni hanno più di un'ora le richiede (altrimenti non fa niente)
  document.querySelectorAll('[data-av]').forEach(b => { b.onclick = () => avvisiG[+b.dataset.av].fai(); });
  document.querySelectorAll('.lavoro .spunta').forEach(b => { b.onclick = () => segnaFatto(b.closest('.lavoro')); });
  document.querySelectorAll('.lavoro .testo').forEach(b => { b.onclick = () => apriLavoro(+b.closest('.lavoro').dataset.id); });
}
// ======== PROMEMORIA (4/12, versione A di prove/promemoria.html, senza sfondo giallo) ========
// Carta come quella dei lavori ma con la cornice gialla: icona della nota, la cosa da ricordare, sotto il testo in più,
// a destra il cerchio "fatto". Niente prezzo, Vai o cronometro. Toccandola si apre il foglio piccolo del promemoria.
// (7/12) Titolo tagliato ("Fare il preventivo a Mancini Famiglia:…") e sotto la stessa frase intera: si vedeva due volte.
// Se il testo comincia come il titolo e non è lungo, si mostra una volta sola, intero. Usato dalla carta e dagli avvisi.
function testoMemo(l) {
  const inizio = (l.nome || '').replace(/[:,;.\s]*…$/, '');
  const ripete = !!l.cosa && /…$/.test(l.nome || '') && normalizza(l.cosa).startsWith(normalizza(inizio)) && l.cosa.length <= 90;
  return { titolo: ripete ? l.cosa : l.nome, sotto: !ripete && l.cosa && normalizza(l.cosa) !== normalizza(l.nome) ? l.cosa : '' };
}
function cartaMemo(l) {
  const { titolo, sotto } = testoMemo(l);
  return `<article class="memo-carta" data-memo="${sicuro(String(l.id))}">
    <button type="button" class="memo-apri" aria-label="Apri il promemoria"><span class="memo-ic" aria-hidden="true">${iconaLinea('nota')}</span>
      <span class="memo-tx"><b>${sicuro(titolo || 'Promemoria')}</b>${sotto ? `<small>${sicuro(sotto)}</small>` : ''}</span></button>
    <button type="button" class="memo-ok" aria-label="Fatto: ${sicuro(l.nome || 'promemoria')}"><svg class="cf-segno" viewBox="0 0 24 24" aria-hidden="true"><circle class="cf-anello" cx="12" cy="12" r="10.5"/><path class="cf-spunta" d="M7.2 12.4l3.2 3.2 6.4-6.6" pathLength="100"/></svg></button>
  </article>`;
}
function collegaCarteMemo(dentro) {
  dentro.querySelectorAll('.memo-carta').forEach(c => {
    const l = lavoroDaId(c.dataset.memo); if (!l) return;
    c.querySelector('.memo-apri').onclick = () => apriMemo(l.id);
    c.querySelector('.memo-ok').onclick = () => {
      vibraConferma(); c.classList.add('fatto');
      setTimeout(() => {
        lavoroAggiorna(l, { fatto: true }); tutto(); if (!$('giorno-panel')?.hidden && typeof _gpVistaMain === 'function') _gpVistaMain();
        avvisa(`Fatto: ${l.nome}`, { etichetta: 'Annulla', fai: () => { lavoroAggiorna(l, { fatto: false }); tutto(); } });
      }, 250);
    };
  });
}
// Foglio piccolo del promemoria: cosa ricordare, testo, giorno; si salva da solo. Sposta, Fatto, Elimina (tieni premuto).
function apriMemo(id) {
  const l = lavoroDaId(id); if (!l) return;
  let el = $('memo-pop');
  if (!el) {
    el = document.createElement('div'); el.id = 'memo-pop'; el.className = 'foglio-sfondo';
    el.onclick = e => { if (e.target === el) chiudiMemo(); };
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="foglio memo-foglio" role="dialog" aria-modal="true" aria-labelledby="memo-tit">
    <header class="f-testa gutter"><h2 id="memo-tit">Promemoria</h2><button class="chiudi" id="memo-chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['chiudi']}</svg></button></header>
    <div class="f-corpo gutter">
      <label class="campo"><span>Cosa ricordare</span><input class="imp-input" id="memo-nome" value="${sicuro(l.nome || '')}"></label>
      <label class="campo"><span>Dettagli</span><textarea class="imp-input" id="memo-cosa" rows="3" placeholder="Facoltativo">${sicuro(normalizza(l.cosa || '') !== normalizza(l.nome || '') ? (l.cosa || '') : '')}</textarea></label>
      <button type="button" class="memo-riga" id="memo-giorno"><span>Giorno</span><b>${sicuro(maiuscola(nomeGiorno(l.data)))}</b>${iconaLinea('avanti')}</button>
      <button type="button" class="memo-spunta${l.fatto ? ' si' : ''}" id="memo-fatto" aria-pressed="${!!l.fatto}">${CF_SEGNO}<span><b>${l.fatto ? 'Fatto' : 'Segna come fatto'}</b><small>${l.fatto ? 'tocca per rimetterlo da fare' : 'sparisce dalla home'}</small></span></button>
      <p class="memo-nota">I cambi si salvano da soli.</p>
      <button type="button" class="pericolo memo-elimina" id="memo-elimina">${iconaLinea('cestino')}Elimina promemoria <small>· tieni premuto</small></button>
    </div>
  </div>`;
  el.hidden = false; document.body.classList.add('bloccato');
  const salva = () => { const n = $('memo-nome').value.trim(); if (!n) return; lavoroAggiorna(l, { nome: n, cosa: $('memo-cosa').value.trim() || n }); dbSalva(); };
  $('memo-nome').oninput = salva; $('memo-cosa').oninput = salva;
  $('memo-chiudi').onclick = chiudiMemo;
  $('memo-giorno').onclick = () => scegliGiorno(l.data, d => { spostaLavoro(l, d); tutto(); apriMemo(l.id); avvisa(`Promemoria spostato a ${nomeGiorno(d).toLowerCase()}`); }, { titolo: 'Sposta il promemoria', soloFuturi: true });
  $('memo-fatto').onclick = () => { lavoroAggiorna(l, { fatto: !l.fatto }); const b = $('memo-fatto'); b.classList.toggle('si', !!l.fatto); b.classList.add('ora'); setTimeout(chiudiMemo, l.fatto ? 450 : 0); avvisa(l.fatto ? `Fatto: ${l.nome}` : 'Di nuovo da fare', { etichetta: 'Annulla', fai: () => { lavoroAggiorna(l, { fatto: !l.fatto }); tutto(); } }); };
  tieniPremutoPer($('memo-elimina'), () => { const i = lavori.indexOf(l); lavoroRimuovi(l); chiudiMemo(); avvisa('Promemoria eliminato', { etichetta: 'Annulla', fai: () => { lavoroReinserisci(l, i); tutto(); } }); });
}
function chiudiMemo() { const el = $('memo-pop'); if (el) el.hidden = true; if ($('scheda').hidden && $('lavoro').hidden) document.body.classList.remove('bloccato'); tutto(); if (!$('giorno-panel')?.hidden && typeof _gpVistaMain === 'function') _gpVistaMain(); }

function spostaAgendaGiorno(giorni) {
  const d = daIso(agendaGiornoVisto);
  d.setDate(d.getDate() + giorni);
  agendaGiornoScelto = iso(d);
  disegnaAgenda();
}

// ======== AZIONI SU UN LAVORO ========
function segnaFatto(carta, prezzoChiesto) {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  const l = lavoroDaId(carta.dataset.id);
  if (l.fatto) return;                 // tocchi ripetuti: ignorati
  // (30/12) Finiti i lavori di oggi in home compare Domani: un Fatto toccato per sbaglio su un lavoro di domani prima chiede
  if (l.data > tra(0) && !_fattoPrimaOk && typeof chiediConferma === 'function' && carta.isConnected) {
    chiediConferma({ titolo: 'È un lavoro di ' + (l.data === tra(1) ? 'domani' : nomeGiorno(l.data)), testo: `${l.nome} non è per oggi. Lo segno fatto lo stesso?`, si: 'Segna fatto', no: 'No' })
      .then(ok => { if (!ok) return; _fattoPrimaOk = true; try { segnaFatto(carta, prezzoChiesto); } finally { _fattoPrimaOk = false; } });
    return;
  }
  if (l.prezzo == null && !prezzoChiesto) return chiediPrezzo(carta);   // senza prezzo non risulterebbe mai da pagare
  if (cronometroDi(l)) fermaCronometro('salva', Date.now(), true, false);   // Fatto ferma anche il tempo
  lavoroSegnaFatto(l, true);
  if (_dopoFattoFoglio && !carta.isConnected) { const f = _dopoFattoFoglio; _dopoFattoFoglio = null; setTimeout(f, 0); }   // (30/12) fatto da un foglio, dopo la finestrella del prezzo
  if (contoDopoFatto === 'sempre' && tastoConto(l)) mandaConto(l);   // (24/12) subito, finché vale il tocco: dopo un'attesa il telefono non apre WhatsApp
  dbSalva();                           // (16/12) prima non salvava: chiudendo l'app il lavoro tornava "da fare"
  carta.classList.add('fatto');        // 1. bordo verde + spunta
  vibraConferma();
  disegnaTestata(); disegnaCalendario();
  const voce = carta.closest('.indietro-voce') || carta;
  setTimeout(() => voce.classList.add('via'), 800);   // 2. la carta si chiude
  setTimeout(() => {                                    // 3. sparisce dalla lista
    disegnaAgenda();
    const annulla = { etichetta: 'Annulla', fai: () => { lavoroSegnaFatto(l, false); tutto(); } };
    // (16/12, scelta del titolare) Se non si sa quanto ci ha messo (niente cronometro, ore o fine), glielo ricorda
    // (24/12) "Chiedo io": accanto ad Annulla c'è "Manda il conto". Lo tocchi se a questo cliente lo vuoi mandare.
    const contoB = contoDopoFatto === 'chiedo' ? tastoConto(l) : null;
    if (contoB) avvisa(`${l.nome}: fatto`, annulla, contoB);
    else if (oreDelLavoro(l) == null) avvisa(`${l.nome}: fatto. Quanto ci hai messo?`, annulla, { etichetta: 'Metti le ore', fai: () => apriLavoro(l.id, 'ore') });
    else avvisa(`${l.nome}: fatto`, annulla);
  }, 1250);
}

// (30/12, scelta del titolare) "Segna fatto" anche dal foglio del lavoro e dal foglio del giorno: stessa strada della carta.
// La carta qui è finta (serve solo a portare il numero del lavoro); "dopo" ridisegna il foglio da cui si è partiti.
function segnaFattoDaFoglio(id, dopo) {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  const finta = document.createElement('div'); finta.dataset.id = id;
  _dopoFattoFoglio = dopo || null;
  segnaFatto(finta);
  const l = lavoroDaId(id);
  if (l && l.fatto && _dopoFattoFoglio) { const f = _dopoFattoFoglio; _dopoFattoFoglio = null; f(); }   // se manca il prezzo si aspetta la finestrella
}
let _dopoFattoFoglio = null;
let _fattoPrimaOk = false;

// ---- Pannello giorno calendario ----
let _gpGiorno = null;

// ======== PANNELLO DI UN GIORNO ========
function apriGiornoPanel(s) {
  _gpGiorno = s;
  scelto = s;
  const d = daIso(s);
  if (meseVisto.getFullYear() !== d.getFullYear() || meseVisto.getMonth() !== d.getMonth()) {
    meseVisto = new Date(d.getFullYear(), d.getMonth(), 1);
    disegnaCalendario();
  }
  // (18/12, prova prove/vecchie-1) il titolo dice il giorno: "Venerdì 18" (col mese se non è questo)
  $('gp-titolo').textContent = maiuscola(fmtSett.format(d)) + ' ' + d.getDate() + (d.getMonth() !== OGGI.getMonth() || d.getFullYear() !== OGGI.getFullYear() ? ' ' + fmtMeseNome.format(d) : '');
  _gpVistaMain();
  $('giorno-panel').hidden = false;
  document.body.classList.add('bloccato');
}

function chiudiGiornoPanel() {
  scelto = iso(OGGI);
  $('giorno-panel').hidden = true;
  document.body.classList.remove('bloccato');
}

function _gpVistaMain() {
  const mp = mappaGiorni();
  const entrie = mp[_gpGiorno]?.lavori || [];
  let html = '';
  if (entrie.length === 0) {
    html = vuotoGiorno(_gpGiorno);   // come sotto il calendario: frase d'esempio da dire (versione B, 3/12)
  } else {
    // (4/12) prima i promemoria come carte-nota (quelli fatti in grigio), poi i lavori
    const promem = entrie.filter(e => e.l.memo).sort((a, b) => a.l.fatto - b.l.fatto);
    // (13/12) a sinistra della riga colorata l'ora di inizio (in alto) e di fine (in basso), se il lavoro ha un'ora
    const conOre = entrie.some(e => !e.l.memo && oraVera(e.l.ora));
    const hm = o => o.replace(/^0(?=\d:)/, '');
    // (18/12, prova prove/vecchie-1) due gruppi col numero: Da ricordare (i promemoria, a righe) e Lavori
    const nLav = entrie.length - promem.length;
    const gruppo = (t, n) => `<div class="gp-gruppo"><span>${t}</span><span>${n}</span></div>`;
    html = (promem.length ? gruppo('Da ricordare', promem.length) : '') + promem.map(e => cartaMemo(e.l).replace('class="memo-carta"', `class="memo-carta${e.l.fatto ? ' fatto' : ''}"`)).join('')
      + (nLav && promem.length ? gruppo('Lavori', nLav) : '')
      + entrie.filter(e => !e.l.memo).sort((a, b) => minutiOra(a.l.ora) - minutiOra(b.l.ora)).map(({l, parte, di}) => {
      const c = coloreSicuro(prendiExtra(l.nome).colore);
      const fatto = l.fatto;
      const inizio = oraVera(l.ora), fine = di > 1 ? '' : oraFineLavoro(l);
      return `<article class="gp-card${fatto ? ' gp-fatto' : ''}${c ? ' colorato' : ''}${conOre ? ' con-ore' : ''}"${c ? ` style="--c:${c}"` : ''} data-id="${sicuro(String(l.id))}">
        ${conOre ? `<span class="gp-ore" aria-label="${inizio ? 'dalle ' + inizio + (fine ? ' alle ' + fine : '') : 'senza ora'}"><b>${inizio ? hm(inizio) : ''}</b><small>${fine ? hm(fine) : ''}</small></span>` : ''}
        <button class="gp-card-btn">
          <span class="gp-nome">${sicuro(l.nome)}${l.memo ? ' <span class="etichetta">Promemoria</span>' : ''}${di > 1 ? ` <span class="etichetta piu-giorni">giorno ${parte} di ${di}</span>` : ''}</span>
          <span class="gp-cosa">${[l.cosa ? sicuro(l.cosa) : '', l.prezzo ? euro(l.prezzo) : ''].filter(Boolean).join(' · ')}</span>
        </button>
        ${!fatto && !l.memo && _gpGiorno <= tra(0) ? `<button type="button" class="gp-segna" aria-label="Segna come fatto: ${sicuro(l.nome)}">${CF_SEGNO}</button>` : `<span class="gp-freccia" aria-hidden="true">${iconaLinea('avanti')}</span>`}
        ${fatto ? `<span class="gp-spunta-fatto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONE['ok']}</svg></span>` : ''}
      </article>`;
    }).join('');
  }
  $('gp-corpo').innerHTML = html;
  collegaCarteMemo($('gp-corpo'));
  $('gp-corpo').querySelectorAll('.gp-card').forEach(card => {
    // (19/12, controllo) il giorno resta aperto sotto il lavoro: l'indietro torna al giorno (prima chiudeva tutto)
    card.onclick = () => apriLavoro(+card.dataset.id);   // tutta la riga, freccia compresa
    const sp = card.querySelector('.gp-segna');
    if (sp) sp.onclick = e => { e.stopPropagation(); segnaFattoDaFoglio(+card.dataset.id, () => { card.classList.add('fatto'); setTimeout(() => { if (!$('giorno-panel').hidden) _gpVistaMain(); }, 800); }); };
  });
  $('gp-azioni').innerHTML = `
    <button onclick="gpNuovoLavoro()">${iconaLinea('piu')}Nuovo lavoro</button>
    <button onclick="gpNuovaNota()">${iconaLinea('nota')}Nuova nota</button>
    <button class="gp-ripr" onclick="_gpVistaRiprogramma()">${icona('sposta', 'ic-linea')}Sposta</button>`;
}

function gpNuovoLavoro() { chiudiGiornoPanel(); apriFoglio(_gpGiorno); }
function gpNuovaNota() {
  // Dal giorno: la nota nasce già legata a quel giorno
  const g = _gpGiorno;
  chiudiGiornoPanel();
  apriNuovaNota(g);
}

// (1/1, controllo generale) I lavori che si possono portare in un giorno vuoto. "Da programmare" = rimasti indietro (conta l'ultimo
// giorno, come negli Avvisi). Un cantiere in corso (iniziato prima di oggi, finisce oggi o dopo) non è in nessuno dei due elenchi:
// "Metti qui" lo sposterebbe tutto, anche i giorni già lavorati. Si sposta dal suo foglio.
function lavoriDaMettereQui(s) {
  const oggi = tra(0);
  return { senzaFuturo: rimastiIndietro(), giaProg: lavori.filter(l => !l.fatto && !l.iniziale && l.data >= oggi && l.data !== s) };
}
function _gpVistaRiprogramma() {
  const s = _gpGiorno;
  const mp = mappaGiorni();
  const entrie = (mp[s]?.lavori || []).filter(e => !e.l.fatto);
  let html = '';

  if (entrie.length > 0) {
    // Giorno con lavori: mostra i lavori da spostare altrove
    html = entrie.map(({l}) =>
      `<div class="gp-ripr-card">
        <div class="gp-ripr-info">
          <span class="gp-nome">${sicuro(l.nome)}</span>
          <span class="gp-cosa">${sicuro(l.cosa || '')}</span>
        </div>
        <button class="gp-sposta-btn" data-id="${sicuro(String(l.id))}">Sposta${iconaLinea('avanti')}</button>
      </div>`).join('');
  } else {
    // Giorno vuoto: mostra lavori da assegnare a questo giorno
    const { senzaFuturo, giaProg } = lavoriDaMettereQui(s);
    if (senzaFuturo.length) {
      html += `<div class="gp-sezione">Da programmare</div>`;
      html += senzaFuturo.map(l =>
        `<div class="gp-ripr-card">
          <div class="gp-ripr-info">
            <span class="gp-nome">${sicuro(l.nome)}</span>
            <span class="gp-cosa">${sicuro(l.cosa || '')}</span>
          </div>
          <button class="gp-sposta-btn" data-id="${sicuro(String(l.id))}" data-modo="qui">Metti qui</button>
        </div>`).join('');
    }
    if (giaProg.length) {
      html += `<div class="gp-sezione">Già programmati</div>`;
      html += giaProg.map(l =>
        `<div class="gp-ripr-card">
          <div class="gp-ripr-info">
            <span class="gp-nome">${sicuro(l.nome)}</span>
            <span class="gp-cosa">${nomeGiorno(l.data).toLowerCase()} · ${sicuro(l.cosa || '')}</span>
          </div>
          <button class="gp-sposta-btn" data-id="${sicuro(String(l.id))}" data-modo="qui">Sposta qui</button>
        </div>`).join('');
    }
    if (!html) html = '<p class="gp-vuoto">Nessun lavoro da riprogrammare.</p>';
  }

  $('gp-corpo').innerHTML = html;
  $('gp-corpo').querySelectorAll('.gp-sposta-btn').forEach(btn => {
    const l = lavori.find(x => x.id === +btn.dataset.id);
    if (!l) return;
    if (btn.dataset.modo === 'qui') {
      btn.onclick = () => { spostaLavoro(l, s); chiudiGiornoPanel(); };
    } else {
      // Sposta altrove: apri calendario
      btn.onclick = () => { chiudiGiornoPanel(); apriCalSposta(l.id); };
    }
  });
  $('gp-azioni').innerHTML = `<button class="gp-torna" onclick="_gpVistaMain()">${iconaLinea('indietro')}Indietro</button>`;
}

function scegli(s) {
  apriGiornoPanel(s);
}

// (4/12) Promemoria salvati nel formato vecchio (nome vuoto e testo in "memo", come nella demo): diventano come i nuovi
// (nome = la cosa da ricordare, memo = true). Prima nel giorno si vedeva solo la pillola "Promemoria".
function normalizzaPromemoria() {
  for (const l of lavori) {
    if (typeof l.memo === 'string') {
      const t = l.memo.trim();
      // ATTENZIONE: nei lavori normali della demo "memo" è una stringa VUOTA: quelli restano lavori (memo tolto)
      if (!t) { delete l.memo; continue; }
      // ATTENZIONE: un LAVORO con un cliente e un testo in "memo" ("Pagherà insieme al prossimo lavoro") è un lavoro con
      // una nota, NON un promemoria: il testo va nelle note del lavoro (4/12, errore della prima versione)
      if (l.nome && l.nome.trim()) { l.note = l.note ? (l.note.includes(t) ? l.note : l.note + '\n' + t) : t; delete l.memo; continue; }
      const [titolo, ...resto] = t.split(/\s+[—–-]\s+/);
      l.nome = titolo || t; l.cosa = l.cosa || resto.join(' — '); l.memo = true;
      continue;
    }
    // Riparazione (4/12): lavori veri trasformati per errore in promemoria dalla prima versione: hanno un prezzo.
    // (1/1, controllo generale) Tolta la parte "il nome è quello di un cliente": un promemoria intitolato "Rossi" (o "ricordami Rossi
    // venerdì") diventava un lavoro di Rossi a ogni ridisegno. Un promemoria non è mai un lavoro.
    if (l.memo === true && l.prezzo > 0) delete l.memo;
  }
}
// (1/1) I disegni girano dentro la "memoria di un ridisegno" (01-base-conti-e-clienti.js): i conti dei clienti non si rifanno a ogni pezzo
function tutto() { normalizzaPromemoria(); conMemoriaDelRidisegno(() => { if (typeof disegnaAvvisiHome === 'function') disegnaAvvisiHome(); disegnaTestata(); disegnaCalendario(); disegnaAgenda(); if (typeof disegnaClienti === 'function') disegnaClienti(); if (typeof aggiornaBadgeNote === 'function') aggiornaBadgeNote(); if (!$('note-rapide')?.hidden && typeof disegnaNoteRapide === 'function') disegnaNoteRapide(); }); dbSalva(); }

// (9/12) Regole dei tempi (design/VOCABOLARIO.md, "Attese e tempi"): il messaggio resta il tempo per leggerlo.
// Con un tasto (Annulla): da 5 a 10 secondi secondo la lunghezza; senza tasti: da 2,5 a 6 secondi.
const durataAvviso = (testo, conTasti) => conTasti
  ? Math.max(5000, Math.min(10000, 3000 + String(testo).length * 70))
  : Math.max(2500, Math.min(6000, 1500 + String(testo).length * 50));
let timer, _avvisoResta = 0, _avvisoDal = 0;
function avvisa(testo, azione, azione2) {
  const a = document.getElementById('avviso');
  const b = document.getElementById('avviso-azione'), b2 = document.getElementById('avviso-azione2');
  document.getElementById('avviso-testo').textContent = testo;
  b.hidden = !azione;
  if (azione) { b.textContent = azione.etichetta; b.onclick = () => { if (azione.etichetta === 'Annulla' && typeof contaTocco === 'function') contaTocco('annulla'); azione.fai(); a.hidden = true; }; }
  b2.hidden = !azione2;   // secondo tasto, es. "Costi" dopo "Fatto"
  if (azione2) { b2.textContent = azione2.etichetta; b2.onclick = () => { a.hidden = true; azione2.fai(); }; }
  // Con un tasto, la linea in basso si riempie nel tempo che resta (piena = il messaggio sparisce)
  const t = document.getElementById('avviso-tempo'), conTasti = azione || azione2, durata = durataAvviso(testo, conTasti);
  t.hidden = !conTasti;
  t.style.animationDuration = durata + 'ms'; t.style.animationPlayState = 'running';
  t.classList.remove('corre'); void t.offsetWidth; if (conTasti) t.classList.add('corre');
  a.hidden = false;
  clearTimeout(timer); _avvisoResta = durata; _avvisoDal = Date.now();
  timer = setTimeout(() => (a.hidden = true), durata);
}
// (16/12) Toccando "Nuovo" si passa a un'altra cosa: il messaggio di prima sparisce (sennò copre il Salva del foglio che si apre)
(() => { const n = document.getElementById('ai-nuovo'), a = document.getElementById('avviso'); if (n && n.addEventListener && a) n.addEventListener('click', () => { a.hidden = true; }, true); })();
// Col dito sopra il messaggio il tempo si ferma (per leggerlo con calma); lasciandolo riparte da dove era
(() => {
  const a = document.getElementById('avviso'), t = document.getElementById('avviso-tempo');
  if (!a || !a.addEventListener) return;
  const ferma = () => { if (a.hidden || !_avvisoDal) return; clearTimeout(timer); _avvisoResta = Math.max(800, _avvisoResta - (Date.now() - _avvisoDal)); _avvisoDal = 0; t.style.animationPlayState = 'paused'; };
  const riparti = () => { if (a.hidden || _avvisoDal) return; _avvisoDal = Date.now(); t.style.animationPlayState = 'running'; timer = setTimeout(() => (a.hidden = true), _avvisoResta); };
  a.addEventListener('pointerdown', ferma);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => a.addEventListener(ev, riparti));
})();

// ---- Foglio "Nuovo cliente" ----
const $ = id => document.getElementById(id);
let clienteScelto = null;   // cliente già esistente scelto dall'elenco
let quando = tra(0);
let quandoFisso = false;
let dateScelte = [];       // lavoro di più giorni: le date scelte
let rangeStart = null;     // selezione a intervallo: null = aspetta "da", stringa ISO = aspetta "a"
let salvando = false;
// Tipi di cliente: in futuro modificabili dalle Impostazioni
// Tipi di cliente: il primo è quello già scelto. Si cambiano dalle Impostazioni.
const TIPI = ['Privato', 'Condominio', 'Azienda'];
let tipo = TIPI[0];
// Tipo di cliente capito dal nome: "Condominio Girasoli" → Condominio, "Ditta Rossi srl" → Azienda
function tipoDaNome(nome) {
  const n = ' ' + normalizza(nome || '') + ' ';
  if (/\bcondomin/.test(n) && TIPI.includes('Condominio')) return 'Condominio';
  if (/\b(fabbric|aziend|ditta|srl|s\.r\.l|spa|s\.p\.a|snc|sas|capannon|stabiliment|industri|magazzin|pizzeri|ristorant|trattori|osteri|hotel|albergo|agriturism|negozi|supermercat|bar |caffe|parrocchi|scuola|asilo|comune di)/.test(n) && TIPI.includes('Azienda')) return 'Azienda';   // (4/12) anche locali e attività
  return null;
}

function disegnaTipo() {
  $('f-tipo').innerHTML = TIPI.map(t => `<button class="chip${t === tipo ? ' attivo' : ''}" role="radio" aria-checked="${t === tipo}" data-t="${sicuro(t)}">${sicuro(t)}</button>`).join('');   // (1/1) il tipo scritto a mano nel Profilo va ripulito
  $('f-tipo').querySelectorAll('.chip').forEach(b => { b.onclick = () => {
    tipo = b.dataset.t;
    if (modoFoglio === 'nuovo') semestraleDaTipo();
    disegnaTipo();
  }; });
  $('campo-semestrale').hidden = tipo !== 'Condominio' || !!clienteScelto;
}

// Lo stesso foglio serve per "Nuovo cliente" e per "Modifica cliente"
let modoFoglio = 'nuovo';       // 'nuovo' oppure 'modifica'
let nomeInModifica = null;
let colore = '', ripeti = 'no', ripetiFino = '';   // (7/12) ripetiFino: fino a quando si ripete (AAAA-MM-GG)

// ===== VOCABOLARIO (02/12): icone sotto "Parla" =====
// Di regola solo icone. Nelle prime 10 aperture dell'app hanno il nome sotto, per impararle.
// Tenendo il dito su un'icona compare il suo nome per un attimo, senza aprirla.
document.addEventListener('DOMContentLoaded', () => {
  let aperture = 0;
  try { aperture = (Number(localStorage.getItem('apertureApp')) || 0) + 1; localStorage.setItem('apertureApp', String(aperture)); } catch (e) {}
  if (aperture <= 10) document.body.classList.add('aiuto-icone');

  let timer = null, lungo = false;
  document.querySelectorAll('.ai-ic-row-btn').forEach(b => {
    b.addEventListener('pointerdown', () => {
      lungo = false; clearTimeout(timer);
      timer = setTimeout(() => {
        lungo = true; b.classList.add('mostra-nome');
        if (typeof vibra === 'function') vibra();
        setTimeout(() => b.classList.remove('mostra-nome'), 1500);
      }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => clearTimeout(timer)));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  // dopo una pressione lunga il tocco non apre niente
  document.addEventListener('click', e => {
    if (lungo && e.target.closest('.ai-ic-row-btn')) { e.preventDefault(); e.stopImmediatePropagation(); }
    lungo = false;
  }, true);
});
