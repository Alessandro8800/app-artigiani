# Mappa del codice — app-artigiani (7/12/2026)

Dove sta ogni cosa. Non ci sono numeri di riga (cambiano sempre): per trovare una funzione, cercala per nome.
Aggiornare questa mappa quando si aggiunge un file o si sposta un pezzo grande.

## La pagina

- `index.html` — tutte le schermate e i fogli (nascosti finché non servono) e, in fondo, il richiamo degli script.
- `public/css/stili.css` — tutti gli stili. I blocchi più in basso vincono su quelli più in alto (es. "VOCABOLARIO",
  "ANGOLI", "PROPORZIONI"). Regole grafiche: `design/VOCABOLARIO.md`.
- `public/sw-notifiche.js` — cosa succede toccando una notifica, e la sveglia dal server (mostra le notifiche pronte in `prossime-notifiche.json`). Il resto del service worker lo crea `vite-plugin-pwa` (`vite.config.ts`).
- `public/demo-dati.json` — i dati di prova (solo sul computer). `public/reset.html` — pagina per azzerare tutto.

## Gli script, nell'ordine in cui si caricano

L'ordine conta: una funzione definita in un file dopo sostituirebbe quella con lo stesso nome definita prima.

| File | Cosa contiene |
|---|---|
| `00-registro-errori.js` | Annota gli errori sul telefono (ultimi 30) e mostra "Qualcosa non è andato" |
| *Dexie* (da internet) | Il database del telefono |
| `dati/00-data-finta.js` | Data finta per le prove (`?oggi=`), solo su 127.0.0.x |
| `dati/00-archivio.js` | **L'unico punto che parla col database.** Per un server si cambia questo file |
| `logica/01-soldi-e-conti.js` | Calcoli puri: quanto deve un cliente (`conto`), costi, guadagno, conti del periodo (`contiDi`) |
| `dati/01-lavori.js`, `dati/02-pagamenti-e-spese.js` | Aggiungere, togliere e cambiare lavori, pagamenti e spese |
| `logica/02-lavori.js` | Lavori per id, lavori rimasti indietro |
| `01-base-conti-e-clienti.js` | Date, euro, clienti conosciuti, elenchi "3 + Mostra altri" (`elencoEspandibile`) |
| `02-calendario-e-home.js` | **Avvisi** (`calcolaAvvisi`), calendario (tutte le viste), carte dei lavori e dei promemoria, `segnaFatto`, `tutto` (ridisegna), `$` |
| `03-foglio-lavoro-e-inbox.js` | Foglio Nuovo/Modifica lavoro, scelta del giorno, **Conferme** (le carte dopo che hai parlato) |
| `04-nuove-spese-note-pagamenti.js` | Scelte del "Nuovo" (Costo di un lavoro → `apriSceltaCosto`), **Nuova nota** (una sola finestra: Solo nota / cliente / lavoro / giorno), Nuovo pagamento, storico. La spesa della ditta è la finestra dei Conti (`apriSpesa` in `08`) |
| `05-salvataggio-e-note-rapide.js` | Caricare e salvare i dati (`dbSalva`), note rapide, **chiave o codice e chiamate all'assistente** (`chiamaClaude`; con il codice passa dal server, `serverAssistente`) |
| `06-assistente-ai.js` | Cosa capisce l'assistente dalle frasi (istruzioni, `categorizzaVoceAI`), microfono, tasto Parla |
| `07-clienti.js` | Pagina Clienti, rubrica, solleciti, scheda cliente (`apriScheda`) |
| `08-lavori-e-conti.js` | Dettaglio di un lavoro (`apriLavoro`), costi fissi, stima dei costi (`quotaCosti`) |
| `09-zona-inizio-cronometro.js` | Meteo, zona di lavoro (`fetchConTempo`), **Per iniziare** in due passi (clienti, poi "Da incassare": `apriInizio`), **cronometro** e ore dette a voce (`segnaOreDette`) |
| `10-schermo-profilo-impostazioni.js` | Profilo, Impostazioni, aspetto, **copia dei dati e ripristino** (`esportaCopia`) |
| `11-gesti-animazioni-preventivi.js` | Gesti col dito, animazioni, **Preventivi** (`generaPreventivo`), versione e Aggiorna app |
| `12-questionario-prezzi.js` | Le domande sui prezzi per i preventivi (anche cosa fa alzare il prezzo, `Q_SCOMODO`) e le istruzioni per l'assistente che li fa (`promptPreventivo`, con le correzioni `prevCorrezioni`) |
| `13-notifiche.js` | Notifiche: la giornata in fila (mattina, Si parte, promemoria, sera, mese, tempo dimenticato), pausa ferie, sveglie del server |
| `14-guida.js` | Guida della prima volta (`avviaGuida`) |
| `15-manuale.js` + `16/17/18-manuale-*.js` | Guida (`apriManuale`): percorso "Le 10 cose da sapere" (`DIECI_COSE`), argomenti (`ARGOMENTI_MANUALE`), disegnini, gesti per tornare indietro (15); i testi dei 19 capitoli in 16-18 |
| `19-menu-rapido.js` | Menu che compare tenendo premuto |
| `20-conti-calcoli.js` | Tasse e INPS (`stimaTasse`), report |
| `21-conti-pagina.js` | Pagina Conti, Report, Profilo › Tasse e contributi |
| `22-segnala.js` | Segnala un problema, controllo dei dati |
| `23-attrezzi.js` | Nuovo assistente ad attrezzi (`ATTREZZI`, `assistenteConAttrezzi`, `contestoPerAI`, frasi a metà): fa subito con Annulla, se mancano dati "Da confermare"; acceso anche sul telefono (spegnerlo: localStorage assistenteNuovo = 0) |

## Fuori dall'app

- `tests/` — i test (`npm test`). `ambiente.js` carica i veri script in un telefono finto; `voci.json` e
  `voci-registrate.json` sono le frasi dette e le risposte dell'assistente registrate.
- `prove/` — pagine con le proposte grafiche scelte col titolare (`*.html`) e strumenti per le prove nel browser
  (`aiuti.js`, `copione.js`). `prove/prima-pagina.html` serve anche a un vecchio link: non toglierla.
- `server/` — (10/12) il **piccolo server dell'assistente** (Cloudflare Worker + D1): `src/index.js` (codici, tetti, conteggi), `schema.sql`, `pubblico/index.html` (la paginetta del titolare con le statistiche), `test/`. Ha il suo `package.json` (wrangler).
- `scarica/index.html` — (10/12) la pagina per **installare l'app** (proposta C di `prove/pagina-installa.html`): capisce il telefono
  (Android con Chrome: tasto Installa; altro browser Android: "Apri con Chrome"; iPhone: i tre tocchi; computer: QR `public/qr-scarica.svg`).
  In `vite.config.ts` è tra le pagine costruite e fuori dal "fallback" del service worker.
- `design/` — vocabolario grafico, colori e diario del nuovo look.
- `prima-versione/` + `src/` — la prima app (bocciata), ancora online in `/prima-versione/` per i suoi dati. Non toccarla.
- `archivio/` — documenti vecchi (vedi `archivio/LEGGIMI.md`).
- `dist/` — l'app costruita da `npm run build` (non si modifica a mano).
