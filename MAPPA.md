# Mappa del codice — app-artigiani (v2, 20/12/2026)

Dove sta ogni cosa. Non ci sono numeri di riga (cambiano sempre): per trovare una funzione, cercala per nome.
Aggiornare questa mappa quando si aggiunge un file o si sposta un pezzo grande.

## La pagina

- `index.html` — tutte le schermate e i fogli (nascosti finché non servono) e, in fondo, il richiamo degli script.
- `public/css/01-base.css` … `08-ultime-regole.css` — gli stili, divisi il 19/12 in 8 file nell'ordine in cui sono stati scritti
  (01 le prime regole, 02 il nuovo look e il vocabolario, 03 tasti, angoli, testi, proporzioni, 04 le schermate di dicembre,
  05 i pezzi, 06 le schermate coi pezzi, 07 tasti uguali e pagine vecchie, 08 caselle a linea e tendine). `index.html` li carica in ordine
  e i blocchi più in basso vincono: **non cambiare l'ordine** (lo controlla `tests/stili-divisi.test.js`). `stili.css` li richiama
  solo per le pagine di prova. Per trovare uno stile: cerca il nome della classe in `public/css/`. Regole grafiche: `design/VOCABOLARIO.md`.
- `public/sw-notifiche.js` — cosa succede toccando una notifica, e la sveglia dal server (mostra le notifiche pronte in `prossime-notifiche.json`). Il resto del service worker lo crea `vite-plugin-pwa` (`vite.config.ts`).
- `public/demo-dati.json` — i dati di prova (solo sul computer). (21/12) `public/reset.html` è stata tolta: chi apriva quel link cancellava tutto senza una domanda.

## Gli script, nell'ordine in cui si caricano

L'ordine conta: una funzione definita in un file dopo sostituirebbe quella con lo stesso nome definita prima.
Ogni file deve stare in piedi da solo (una funzione non può cominciare in un file e finire nel successivo): lo controlla `tests/file-separati.test.js`.

| File | Cosa contiene |
|---|---|
| `00-registro-errori.js` | Annota gli errori sul telefono (ultimi 30) e mostra "Qualcosa non è andato" |
| `00b-icone.js` | **Il pacchetto di icone** (`ICONE`, `icona(nome)`): nuove icone solo da qui |
| *Dexie* (`public/vendor/dexie.min.js`) | Il database del telefono |
| `dati/00-data-finta.js` | Data finta per le prove (`?oggi=`), solo su 127.0.0.x |
| `dati/00-archivio.js` | **L'unico punto che parla col database.** Per un server si cambia questo file |
| `logica/01-soldi-e-conti.js` | Calcoli puri: quanto deve un cliente (`conto`), costi, guadagno, conti del periodo (`contiDi`) |
| `dati/01-lavori.js`, `dati/02-pagamenti-e-spese.js` | Aggiungere, togliere e cambiare lavori, pagamenti e spese |
| `logica/02-lavori.js` | Lavori per id, lavori rimasti indietro |
| `01-base-conti-e-clienti.js` | Date, euro, clienti conosciuti, elenchi "3 + Mostra altri" (`elencoEspandibile`), la spunta di Fatto `CF_SEGNO` |
| `01b-pezzi.js` | **I pezzi fissi** delle pagine (vetrina `prove/pezzi/`): `pTesta`, `pGruppo`/`pRiga`, `pDomanda`, `pScelte`, `pTasti`, `pSpunte`, `pNumero`, `pCampo`, `pParola`/`pNuovaParola`, `pMessaggio`, `pNota`, `pTasto`/`pLink`, `pMini`; i tocchi con `pAttiva` |
| `02-calendario-e-home.js` | **Avvisi** (`calcolaAvvisi`), calendario (tutte le viste), carte dei lavori e dei promemoria, `segnaFatto`, `tutto` (ridisegna), `$` |
| `03-foglio-lavoro.js` | Foglio Nuovo/Modifica lavoro: cliente, tipo, colore, ripetizioni, ora, durata (`apriFoglio`) |
| `03b-rotelle-durate-e-giorni.js` | Rotelle delle cifre (prezzi, importi: `creaRotella`), durate, giorni consigliati, lavori di più giorni, sposta un lavoro (`apriCalSposta`) |
| `03c-calendario-del-foglio.js` | Foglio calendario: ripetizioni, spostamenti, scegliere un giorno (`scegliGiorno`) e il Salva del lavoro (`salva`) |
| `03d-frase-dettata-e-conferme.js` | Frase dettata letta senza assistente, **Conferme** (le carte dopo che hai parlato: `apriInbox`) |
| `04-nuove-spese-note-pagamenti.js` | Scelte del "Nuovo" (Costo di un lavoro → `apriSceltaCosto`), **Nuova nota** (una sola finestra: Solo nota / cliente / lavoro / giorno), Nuovo pagamento, storico. La spesa della ditta è la finestra dei Conti (`apriSpesa` in `08`) |
| `05-salvataggio.js` | Caricare e salvare i dati (`dbSalva`), la scritta "Salvato" (`segnaSalvato`) |
| `05b-note-rapide.js` | Note rapide |
| `05c-chiamate-assistente.js` | **Le chiamate all'assistente** (`chiamaClaude`: sempre dal nostro server `serverAssistente`, con il gettone dell'account), limiti e conteggi |
| `05d-account.js` | Entrare con Google (`apriEntra`, `entraConGoogle`), "Prima la provo", Esci; (28/12) `INDIRIZZO_VECCHIO`: sull'indirizzo di prima (github.io) la schermata Entra dice che ci siamo spostati |
| `05e-piano.js` | (24/12) **I piani**: Prova gratis / Dimmelo Pro. Il piano in memoria (`pianoAdesso`, `aggiornaPiano`, `ricordaPiano`), i limiti del gratis (`fermaParla`, `fermaClienteNuovo`, `fermaPreventivoNuovo`, `fermaReport`), il foglio (`apriFoglioPiano`), la pagina "Passa a Pro" (`apriPaginaPro`) e **il punto unico del pagamento** (`vaiAPagare`: oggi WhatsApp, domani Stripe) (25/12) La voce **Abbonamento** delle Impostazioni (`apriAbbonamento`, `disegnaAbbonamento`) e la disdetta (`cambiaDisdetta`, punto unico). |
| `06-assistente-ai.js` | Microfono, tasto Parla, casella Scrivi, controlli sulle operazioni (`validaOperazione`), Conferme (`aggiungiVoceInbox`), cronometro e preventivo a voce. (21/12) L'assistente vecchio è stato tolto: le frasi le capisce solo `23-attrezzi.js` |
| `07-clienti.js` | Pagina Clienti (`disegnaClienti`), rubrica, solleciti (`passoSollecito`), scheda cliente (`apriScheda`/`disegnaScheda`), pagamento da cambiare (`apriPagamento`), `linkWhatsApp`, `ilGiorno` |
| `08-lavori-e-conti.js` | Scheda di un lavoro (`apriLavoro`: tendine Orario, Con chi?, Prezzo, Costi, Cosa c'è da fare, Note), Spesa in tre (`apriSpesa`: di un lavoro, dell'attività, costo fisso), costi fissi (`mesiRic`, `scadenzaDopo`) |
| `09-meteo-e-zona.js` | Meteo (riga del tempo nel titolo del giorno + striscia di 6 giorni, `tempoDelGiorno`), zona di lavoro (`fetchConTempo`) |
| `09b-per-iniziare.js` | **Per iniziare** in due passi (clienti, poi "Da incassare": `apriInizio`), dati al sicuro, lavori rimasti indietro |
| `09c-cronometro.js` | **Cronometro** e ore dette a voce (`segnaOreDette`) |
| `09d-avvisi-home.js` | Avvisi in cima alla prima pagina, "Fatto" su un lavoro senza prezzo |
| `09e-impostazioni-di-base.js` | Le scelte salvate e i loro valori di partenza (`giorniLavoro`, `soglie`, `NOTIFICHE`, tema…) |
| `10-voci-impostazioni.js` | Tutte le voci del Profilo e delle Impostazioni (`GRUPPI_IMP`), rifatte coi pezzi; `paroleModificabili` = gli elenchi di parole (tipi, lavori comuni, costi, spese) con stella, rinomina, × con Annulla. La persona di "Chi lavora con te" usa `sottoPagina()` (10b la apre e l'indietro la chiude prima) |
| `10b-profilo-e-impostazioni.js` | Pagine Profilo e Impostazioni: elenco a righe e una pagina per voce (`apriPaginaProfilo`, `apriPaginaImp`/`chiudiPaginaImp`, `disegnaImpostazioni`) |
| `10c-copia-dei-dati.js` | **Copia dei dati e ripristino** (`esportaCopia`), domande Sì/No e "A che ora?" (`chiediConferma`, `chiediOra`) |
| `10d-indirizzi-e-date.js` | Indirizzi suggeriti (OpenStreetMap), date dette a parole (`parsaDataOra`) |
| `10f-copia-online.js` | (24/12) **La copia online dei dati** di chi è entrato: sale da sola (`mandaCopiaOnline`), si ritrova cambiando telefono (`guardaCopiaOnline`, `rimettiCopiaOnline`), avviso se è ferma (`copiaFerma`), copia dell'altro telefono tenuta 30 giorni, Elimina account, trasloco da github.io (`avvisaSpostamento`) |
| `10e-aspetto-e-vibrazione.js` | Tema e colore ricordati, vibrazione, colore della barra del telefono |
| `11-gesti-e-animazioni.js` | Gesti col dito, animazioni |
| `11b-preventivi.js` | **Preventivi** (`generaPreventivo`, PDF, Stampa, WhatsApp; bollo del forfettario, IVA dell'ordinario); il menu tenendo premuta la riga è in `19-menu-rapido.js` |
| `11c-tastiera-e-versione.js` | Foglio sopra la tastiera, versione e Aggiorna app |
| `12-questionario-prezzi.js` | Le domande sui prezzi per i preventivi (anche cosa fa alzare il prezzo, `Q_SCOMODO`) e le istruzioni per l'assistente che li fa (`promptPreventivo`, con le correzioni `prevCorrezioni`) |
| `13-notifiche.js` | Notifiche: la giornata in fila (mattina, Si parte, promemoria, sera, mese, tempo dimenticato), pausa ferie, sveglie del server |
| `14-guida.js` | Guida della prima volta (`avviaGuida`) |
| `15-manuale.js` + `16/17/18-manuale-*.js` | Guida (`apriManuale`): percorso "Le 10 cose da sapere" (`DIECI_COSE`), argomenti (`ARGOMENTI_MANUALE`), disegnini, gesti per tornare indietro (15); i testi dei 19 capitoli in 16-18 |
| `19-menu-rapido.js` | Menu che compare tenendo premuto (dal 17/12 l'unico anche per la carta del lavoro: in cima Segna come fatto e Sposta) |
| `20-conti-calcoli.js` | Tasse dal solo regime (forfettario 5/15%, ordinario a scaglioni, tetto 85.000 €) e i calcoli del **Report**: `reportMese`, `guidaReport`, `soldiFermi`, `reportAnno`, `inizioUso`, `annoAperto` |
| `21-conti-pagina.js` | Pagina Conti (spese in tre tendine con le categorie), apertura del Report (`reportAperto`: 20 lavori e un mese), disegno del Report (`disegnaReport`, le tappe `rq*`) |
| `22-segnala.js` | Segnala un problema, controllo dei dati |
| `23-attrezzi.js` | Nuovo assistente ad attrezzi (`ATTREZZI`, `assistenteConAttrezzi`, `contestoPerAI`, frasi a metà): fa subito con Annulla, se mancano dati "Da confermare"; (21/12) regole fisse e dati separati per pagare meno (`REGOLE_ATTREZZI`, `sistemaAttrezzi`), Parla è passivo: a una domanda risponde solo la frase fissa (`eDomanda`), parole da dire (`PAROLE_PARLA`, `apriParoleParla`) |
| `24-misure.js` | Misure per migliorare (tocchi, primi passi, versione, errori) mandate al server solo se chi è entrato dice sì ("Mi aiuti a migliorare l'assistente?"); `mandaProfilo` manda attività, telefono e città per il pannello |
| `25-piano-mese.js` | (20/12) Il piano del mese nel Report avanzato: lo fa l’assistente (Sonnet) una volta al mese, dal mese chiuso; Entra/Esce/Resta li calcola l’app; si salva in `datiAttivita.piani` |

## Fuori dall'app

- `tests/` — i test (`npm test`). `ambiente.js` carica i veri script in un telefono finto; `voci.json` e
  `voci-registrate.json` sono le frasi dette e le risposte dell'assistente registrate.
- `prove/` — pagine con le proposte grafiche scelte col titolare (`*.html`) e strumenti per le prove nel browser
  (`aiuti.js`, `copione.js`). `prove/prima-pagina.html` serve anche a un vecchio link: non toglierla.
  `prove/giro/giro.mjs` (12/12) — **giro automatico dei telefoni** (Playwright): con `npm run dev` acceso, `node prove/giro/giro.mjs`
  (`--veloce` = un telefono solo, ~10 min; completo = 4 telefoni × scuro/chiaro/testo grande, ~75 min). Usa 127.0.0.5 e dati finti;
  scrive in `prove/giro/risultati/` (non salvato in git) l'elenco `problemi.json` e le foto dei problemi. Molti "tasto coperto" dentro
  sezioni chiuse (<details>) sono falsi allarmi.
  `prove/giro/percorsi.mjs` (12/12, `npm run percorsi`) — **prove fisse dei percorsi principali**: tocca i tasti veri (nuovo lavoro, fatto,
  pagamento, spesa, chiudi e riapri, Conti, Clienti, preventivo con un assistente finto che non costa) e controlla i conti. Si ferma al primo passo che non va, con la foto. ~15 s.
  `node prove/giro/giro.mjs --leggibilita` — controllo di leggibilità (axe) su un telefono, chiaro e scuro (~4 min).
  `prove/giro/dati.mjs` (12/12, `npm run dati`, ~1 min) — **i dati nel tempo**: un anno di dati (2000 lavori, 300 clienti, nomi
  scomodi) con velocità e conti; date difficili (capodanno, 29 febbraio, cambio d'ora, app aperta a mezzanotte); copia e ripristino uguali.
  `prove/giro/gatto.mjs` (12/12, `npm run gatto [minuti] [telefoni]`) — **il gatto sulla tastiera**: tocchi e scritte a caso, indietro,
  ricarica; annota ogni errore con gli ultimi passi e controlla che i dati restino sani. Risultati in `prove/giro/risultati-gatto/`.
  `prove/giro/telefono.mjs` (12/12, `npm run telefono`) — **cose da telefono vero**: tasto indietro, app chiusa a metà (cronometro,
  pagamento); con `--nuova <build> --vecchia <build>` anche aggiornamento da una versione vecchia e app senza internet (Parla compreso).
- `server/` — (10/12) il **piccolo server dell'assistente** (Cloudflare Worker + D1): `src/index.js` (assistente, tetti, conteggi, sveglie delle notifiche; chi chiama lo dice il gettone dell'account), `src/account.js` (entrata con Google, piano Prova/Pro, copia online, profilo, disdetta), `src/admin.js` (le strade del pannello), `schema.sql`, `pubblico/index.html` (**il pannello del titolare**: utenti, abbonamenti, costi, analisi), `test/` (`prova-pannello.mjs` lo fa girare sul computer con persone finte). Ha il suo `package.json` (wrangler).
- `scarica/index.html` — (10/12) la pagina per **installare l'app** (proposta C di `prove/pagina-installa.html`): capisce il telefono
  (Android con Chrome: tasto Installa; altro browser Android: "Apri con Chrome"; iPhone: i tre tocchi; computer: QR `public/qr-scarica.svg`).
  In `vite.config.ts` è tra le pagine costruite e fuori dal "fallback" del service worker.
- `documenti/` — la revisione generale (`revisione-24-12/`: chiusa il 28/12, serve solo per i dettagli; quello che resta da fare è tutto in `HANDOFF.md`) e la bozza dell'informativa privacy.
- `public/vendor/` (Dexie, html2pdf) e `public/fonts/` (i caratteri, dentro l'app: niente da internet).
- `design/` — vocabolario grafico, colori e diario del nuovo look.
- `prima-versione/` + `src/` — la prima app (bocciata), ancora online in `/prima-versione/` per i suoi dati. Non toccarla.
- `archivio/` — documenti vecchi (vedi `archivio/LEGGIMI.md`).
- `dist/` — l'app costruita da `npm run build` (non si modifica a mano).
