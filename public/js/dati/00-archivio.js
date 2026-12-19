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
      } catch (e) { console.warn('DB non disponibile:', e); }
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
      try { db.stato.bulkPut(righe).then(() => avvisaAltre(), () => {}); } catch (e) { console.warn('DB salva:', e); }
    },
    // (4/12) Tutte le righe salvate, per la copia dei dati completa
    leggiTutto() { return db ? db.stato.toArray() : Promise.resolve([]); },
    // (4/12) Rimette tutte le righe di una copia (prima svuota). Da qui niente salvataggi: poi l'app si riapre.
    async sostituisciTutto(righe) {
      if (!db) return;
      prontoPerSalvare = false;
      await db.transaction('rw', db.stato, async () => { await db.stato.clear(); await db.stato.bulkPut(righe); });
      avvisaAltre(true);
    },
    // Cancella il database del telefono e chiude la connessione. Da qui niente più salvataggi.
    async cancellaTutto() {
      prontoPerSalvare = false;
      if (db) { db.close(); await Dexie.delete('artigiani-app'); }
      avvisaAltre(true);
    },
  };
})();
