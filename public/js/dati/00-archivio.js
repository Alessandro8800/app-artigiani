// ARCHIVIO: l'unico punto dell'app che parla con il database del telefono.
// Oggi il database è Dexie (IndexedDB). Per passare a un altro database (es. Supabase)
// si cambia solo questo file: il resto dell'app chiama solo le funzioni qui sotto.
// Questo file si carica per primo, prima di tutti gli altri.
const ARCHIVIO = (() => {
  let db = null;       // la connessione al database, quando è aperta
  let prontoPerSalvare = false; // diventa true solo a caricamento finito
  // (19/12, collaudo) L'app aperta in due finestre (es. dall'icona e da Chrome): ogni finestra riscriveva tutto con la sua
  // copia e cancellava quello che avevi fatto nell'altra. Ora vale sempre la finestra che stai usando: quando una salva,
  // le altre lo sanno, smettono di salvare e, appena torni su di loro, si ricaricano con i dati giusti.
  let vecchia = false;
  // (21/12, dati al sicuro) Chi vuole sapere se un salvataggio non è riuscito (memoria piena…): riceve l'errore, o null quando torna a riuscire
  let seNonSalva = null;
  // (21/12, velocità) Ogni tocco chiamava dbSalva, che riscriveva TUTTE le righe (anche due volte di fila). Ora si scrivono solo
  // le righe cambiate dall'ultima volta: con tanti lavori, toccare una nota non riscrive più lavori, pagamenti e spese.
  const scritto = new Map();
  // (28/12) Le righe che non sono entrate: la striscia rossa si toglie solo quando non ce n'è più nessuna.
  // Prima bastava che riuscisse una riga piccola (una nota) per toglierla, coi lavori ancora non salvati.
  const fallite = new Set();
  const esito = e => { try { seNonSalva && seNonSalva(e); } catch (x) { /* niente */ } };
  // (21/12) Prima di rimettere una copia, i dati di adesso restano da parte in questa riga (una sola: l'ultima volta)
  const PRIMA = 'copiaDiPrima';
  const mettiDaParte = async () => {
    const adesso = (await db.stato.toArray()).filter(r => r.chiave !== PRIMA);
    if (adesso.length) await db.stato.put({ chiave: PRIMA, valore: JSON.stringify({ quando: new Date().toISOString(), righe: adesso }) });
  };
  const canale = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('artigiani-dati') : null;
  // avvisa le altre solo per i salvataggi della finestra che stai usando (non per quelli fatti da sola, in sottofondo)
  const avvisaAltre = (sempre) => { if (!sempre && document.hasFocus && !document.hasFocus()) return; try { canale && canale.postMessage('salvato'); } catch (e) { /* niente */ } };
  const ricaricaSeVecchia = () => { if (vecchia && document.visibilityState === 'visible') location.reload(); };
  if (canale) {
    canale.onmessage = () => { vecchia = true; };
    document.addEventListener('visibilitychange', ricaricaSeVecchia);
    addEventListener('focus', ricaricaSeVecchia);
    addEventListener('pointerdown', ricaricaSeVecchia, true);
  }

  return {
    // Apre il database del telefono
    async apri() {
      if (db) return;
      try {
        db = new Dexie('artigiani-app');
        db.version(1).stores({ stato: 'chiave' });
        await db.open();
        if (navigator.storage?.persist) navigator.storage.persist();
      } catch (e) { console.warn('DB non disponibile:', e); db = null; }   // (21/12) senza questo un database aperto a metà sembrava buono
    },
    // true se il database è aperto
    aperto() { return !!db; },
    // true se si può salvare: database aperto e caricamento finito
    pronto() { return !!db && prontoPerSalvare && !vecchia; },
    // Da chiamare quando il caricamento dei dati è finito
    segnaPronto() { prontoPerSalvare = true; },
    // Legge i valori delle chiavi indicate (la chiamata può dare errore: chi la usa lo gestisce)
    leggi(chiavi) { return db.stato.bulkGet(chiavi); },
    // Scrive più coppie { chiave, valore } in una volta. Se il database non c'è, non fa nulla.
    scrivi(righe) {
      if (!db || vecchia) return;
      if (typeof scritturaFerma === 'function' && scritturaFerma(righe)) return;   // (31/12) a prova finita non si salva più niente (05e-piano.js)
      const nuove = righe.filter(r => !scritto.has(r.chiave) || scritto.get(r.chiave) !== r.valore);
      if (!nuove.length) return;
      for (const r of nuove) scritto.set(r.chiave, r.valore);
      const dimentica = () => { for (const r of nuove) scritto.delete(r.chiave); };   // non riuscito: la prossima volta si riprova
      // (21/12) prima l'errore era ignorato: memoria piena e l'app diceva "Salvato" lo stesso
      try { db.stato.bulkPut(nuove).then(() => { for (const r of nuove) fallite.delete(r.chiave); avvisaAltre(); if (!fallite.size) esito(null); }, e => { console.warn('DB salva:', e); dimentica(); for (const r of nuove) fallite.add(r.chiave); esito(e || new Error('non salvato')); }); }
      catch (e) { console.warn('DB salva:', e); dimentica(); for (const r of nuove) fallite.add(r.chiave); esito(e); }
    },
    // (21/12) f(errore) quando un salvataggio non riesce, f(null) quando torna a riuscire
    seNonSalva(f) { seNonSalva = f; },
    // (4/12) Tutte le righe salvate, per la copia dei dati completa
    leggiTutto() { return db ? db.stato.toArray().then(r => r.filter(x => x.chiave !== PRIMA)) : Promise.resolve([]); },
    // (4/12) Rimette tutte le righe di una copia (prima svuota). Da qui niente salvataggi: poi l'app si riapre.
    async sostituisciTutto(righe) {
      if (!db) return;
      const eraPronto = prontoPerSalvare;
      prontoPerSalvare = false; scritto.clear(); fallite.clear();
      // (21/12) i dati di adesso restano da parte: un ripristino sbagliato si può disfare (tornaAPrima)
      try {
        await db.transaction('rw', db.stato, async () => {
          const adesso = (await db.stato.toArray()).filter(r => r.chiave !== PRIMA);
          await db.stato.clear();
          await db.stato.bulkPut(righe.filter(r => r.chiave !== PRIMA));
          if (adesso.length) await db.stato.put({ chiave: PRIMA, valore: JSON.stringify({ quando: new Date().toISOString(), righe: adesso }) });
        });
      } catch (e) { prontoPerSalvare = eraPronto; throw e; }   // (28/12) non riuscito (telefono pieno): i dati sono quelli di prima e l'app continua a salvare
      avvisaAltre(true);
    },
    // (21/12) Mette da parte i dati di adesso senza cambiare altro (per le copie vecchie, che si rimettono a pezzi)
    async tieniPrima() { if (db) await mettiDaParte(); },
    // (21/12) I dati messi da parte all'ultimo ripristino: { quando, righe } o null
    async copiaDiPrima() {
      if (!db) return null;
      try { const r = await db.stato.get(PRIMA); const c = r && JSON.parse(r.valore); return c && Array.isArray(c.righe) && c.righe.length ? c : null; } catch (e) { return null; }
    },
    // (21/12) Rimette i dati di prima del ripristino (e mette da parte quelli di adesso: si può rifare avanti e indietro)
    async tornaAPrima() { const c = await this.copiaDiPrima(); if (!c) return false; await this.sostituisciTutto(c.righe); return true; },
    async buttaPrima() { if (db) try { await db.stato.delete(PRIMA); } catch (e) { /* niente */ } },
    // Cancella il database del telefono e chiude la connessione. Da qui niente più salvataggi.
    async cancellaTutto() {
      prontoPerSalvare = false; scritto.clear(); fallite.clear();
      if (db) { db.close(); await Dexie.delete('artigiani-app'); }
      avvisaAltre(true);
    },
  };
})();
