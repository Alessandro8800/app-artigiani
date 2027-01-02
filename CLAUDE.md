# Dimmelo (cartella app-artigiani) — Regole del progetto

Web app installabile (PWA) per giardinieri che lavorano da soli: si chiama **Dimmelo**, sta su `dimmelo.app`.
Primo utente: il fratello del titolare, giardiniere (app consegnata il 7/12/2026).

**Prima di toccare il codice leggi `HANDOFF.md`** (stato, cose da fare, trappole) e `MAPPA.md` (dove sta ogni cosa).
Prima di cambiare un bottone, un'icona o un colore leggi `design/VOCABOLARIO.md`.

## Regole di lavoro

1. **Spiegazioni in italiano semplice.** Il titolare non sa programmare: frasi brevi, niente gergo.
   Tutto quello che legge è in italiano, anche i riassunti finali.
2. **Più veloce del foglio di carta.** Testo e tasti grandi, pochi colori, massimo 3 tocchi per le azioni principali.
   Tutta l'interfaccia è in italiano.
3. **Prima si decide insieme, poi il codice.** Per cambiamenti grandi: proposte (pagine in `prove/`), poi la scelta, poi il codice.
4. **I dati di lavoro stanno sul telefono** (IndexedDB tramite Dexie, solo da `public/js/dati/00-archivio.js`): l'app funziona senza campo.
   Sul nostro server (`server/`, Cloudflare) ci sono solo l'account, il piano e una **copia** dei dati di chi è entrato con Google.
5. **Tutto modificabile nel tempo**: cliente, descrizione, prezzo, data, pagamenti.
6. **Salvare con git** solo con `npm test` e `npm run build` che passano.
   Prima di `git push`: anche `npm run percorsi` (prove fisse dei percorsi principali, serve `npm run dev` acceso).
   Dal 12/12 le rifà anche GitHub a ogni push (`.github/workflows/pubblica.yml`), ma dal 2/1/2027 è solo un controllo:
   l'app la pubblica Cloudflare su dimmelo.app a ogni push su `main`, anche se quel controllo non passa. Per questo si prova PRIMA, qui.
   **Mai `git push`** se il titolare non lo chiede (e non proporlo a fine lavoro): il push pubblica sul telefono di chi la usa.
   Il server lo pubblica solo il titolare (`npx wrangler deploy` dentro `server/`), prima dell'app.
7. **Prove solo sugli indirizzi 127.0.0.x**, mai su `localhost` (è la scheda del titolare, con i suoi dati).
8. **La chiave Anthropic non va mai nel codice.** Chiavi e limiti di spesa li gestisce il titolare.

## Struttura in breve

- `index.html` — la pagina dell'app (schermate e richiamo degli script).
- `public/js/` — il comportamento, in file numerati che si caricano in ordine; `public/css/` — gli stili, in 8 file numerati (le regole nuove in fondo a `08-ultime-regole.css`).
- `server/` — il server (assistente, account, piani, copia online, pannello del titolare), coi suoi test in `server/test/`.
- `tests/` — i test (`npm test`), che caricano i veri file di `public/js/` in un ambiente finto.
- `prove/` — pagine di scelta grafica e strumenti per le prove nel browser.
- `prima-versione/` + `src/` — la prima app (bocciata). Resta online in `/prima-versione/` per non perdere i suoi dati: non toccarla.
- `archivio/` — documenti vecchi.
- Importi in **euro** con i decimali (arrotondati con `arrotonda`). Date come testo `AAAA-MM-GG`.
