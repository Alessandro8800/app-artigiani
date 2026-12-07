# Piano: separare i dati dalle schermate

Questo è il passo 6 di `ARCHITETTURA.md`. Serve a due cose:
- passare da salvataggio sul telefono a database (Supabase), senza riscrivere l'app;
- rendere il codice più facile da leggere e da cambiare.

## Stato (aggiornato 02/12)

- **Passo A** (calcoli in `logica/`): fatto. Commit `c4dce92`.
- **Passo B** (un solo punto di accesso ai dati): fatto per lavori, pagamenti e spese. Restano da fare: i costi dentro un lavoro e la divisione di `calcolaAvvisi` (calcolo e disegno).
- **Passo C** (salvataggio diviso per argomento): fatto. Commit `c02294f`.
- **Passo D** (un solo punto di accesso al database): fatto. Commit `3886ea2`. Il database sta in `public/js/dati/00-archivio.js`.
- **Passo E** (Supabase): non ancora iniziato. È un piano a parte.

Prima di E si prova l'app sul telefono (vedi `TEST-TELEFONO.md`).

## Situazione di partenza (numeri di oggi)

- Il codice è in 11 file in `public/js/`, più `public/css/stili.css`.
- Le schermate leggono e scrivono direttamente le liste (`lavori`, `pagamenti`, `spese`, ...):
  ci sono circa **78 accessi diretti a `lavori`** e **13 a `pagamenti`**.
- Il salvataggio è in `dbSalva()`, chiamata **45 volte**. Salva **21 chiavi** in una sola tabella del telefono.
- Ci sono **63 test** che coprono i calcoli dei soldi, gli avvisi, i lavori rimasti indietro e la ricerca per id.

## Idea di fondo

Tre strati, con regole chiare:

1. **Dati** (`dati/`): tutto ciò che salva e legge. Oggi il telefono (Dexie); domani Supabase.
2. **Logica** (`logica/`): calcoli puri, senza schermo. Conti, costi, avvisi, lavori rimasti indietro.
3. **Schermate** (`schermate/`): solo disegno e pulsanti. Chiedono i dati alla logica e ai dati, non li toccano direttamente.

Regola: una schermata **non** scrive mai in `lavori` o `pagamenti` direttamente, ma chiama una funzione del livello dati (es. `dati.lavori.aggiungi(...)`).

## Passi

Ogni passo: piccolo, con test e controllo nel browser, un commit locale. Nessun push senza richiesta.

**Passo A — Mettere in ordine i calcoli (solo spostamenti).**
Spostare in `logica/` le funzioni che calcolano senza disegnare: `conto`, `costiDi`, `contiDi`, `rimastiIndietro`, la parte di `calcolaAvvisi` che calcola (non quella che disegna), `lavoroDaId`.
Nessuna riga cambiata. Controllo: test verdi, build, app identica nel browser.

**Passo B — Un solo punto di accesso ai dati, ancora sul telefono.**
Creare `dati/` con funzioni tipo `lavoriTutti()`, `lavoroDaId(id)`, `lavoroAggiungi(l)`, `lavoroAggiorna(id, campi)`, `lavoroRimuovi(id)`.
Sostituire gli accessi diretti, un gruppo alla volta (prima `lavori`, poi `pagamenti`, poi `spese`).
`dbSalva()` resta come facciata: dentro chiama i dati, non cambia comportamento.

**Passo C — Dividere il salvataggio per argomento.**
`dbSalva()` oggi salva tutto insieme. Si divide in una funzione per argomento (lavori, clienti, impostazioni, preventivi...), così ogni modifica salva solo ciò che serve.
Controllo: ricaricare la pagina dopo ogni modifica, i valori restano.

**Passo D — Interfaccia unica per il database.**
Il livello `dati/` parla con una sola "interfaccia" (cosa si può fare: leggi, scrivi, cancella). Dexie diventa una delle implementazioni.
Nessun cambiamento per l'utente.

**Passo E — Supabase (fuori da questo piano).**
Solo dopo A–D: aggiungere l'implementazione Supabase, l'accesso con account e la sincronizzazione. È un piano a parte.

## Come si verifica

- Test: `npm test` deve passare dopo ogni passo (oggi 63).
- Build: `npm run build` prima di ogni commit.
- Browser: aprire l'app, aggiungere un lavoro, segnarlo fatto, scartarlo, ricaricare: deve restare tutto uguale.
- Prima di ogni passo si scrive nel commit cosa cambia e cosa no.

## Rischi

- **Ordine di caricamento:** i file si caricano in ordine. Spostando funzioni tra file, un errore è facile. Per questo i passi sono piccoli.
- **Dati esistenti:** il formato salvato sul telefono non deve cambiare nei passi A–D. Una modifica al formato richiede una migrazione a parte.
- **Tempo:** i passi A–D sono da fare in più sessioni. Il ritmo lo decide il titolare.

## Da decidere

Decisioni prese: l'ordine A → B → C → D è stato seguito. Restano da decidere: quando provare sul telefono, e quando partire con il passo E.
