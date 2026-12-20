# Handoff — app-artigiani (v2, dal 20/12/2026)

Leggi questo file prima di toccare il codice. Regole di lavoro: `CLAUDE.md`. Dove sta ogni cosa: `MAPPA.md`.
Regole grafiche: `design/VOCABOLARIO.md`. La storia fino alla v1 (perché le cose sono fatte così): `archivio/HANDOFF-v1.md`
e `archivio/HANDOFF-storia.md`. Questo file tiene **solo quello che serve oggi**: se una cosa diventa vecchia, toglila.

## Dove siamo

- **Un solo utente vero**: il fratello del titolare, giardiniere, con i suoi dati sul telefono (app data il 7/12/2026).
- **Pubblicato il 20/12 sera: `main` = `43162f8`.** È la fine della v1: tutta l'app rifatta col nuovo stile, controllata
  da 0 a 100 (robot, foto, tre agenti), pulita (circa 760 righe in meno), poi le modifiche del titolare fino al Piano del mese.
- **Si lavora sul ramo `meno-roba`.** `main` è la versione sul telefono del fratello.
- **Pubblicare solo quando lo dice il titolare:** `git branch -f main meno-roba && git push origin main`
  (remote `origin` = `github.com/Alessandro8800/app-artigiani`; il titolare ha anche un altro account GitHub: non confondere).
  GitHub rifà test, percorsi e build (`.github/workflows/pubblica.yml`): se non passano non pubblica.
  Sul telefono l'app si aggiorna da sola alla prima apertura; i dati restano (provato il 19/12).

## Da fare (v2)

1. **Prova sul telefono vero** (sul computer non si può): PDF del preventivo col logo, gesti col dito (mesi, Rotella, Agenda che scorre
   con oggi al centro), microfono di Parla, app aperta due volte, "Apri WhatsApp" del Piano del mese, notifiche ad app chiusa.
2. **Primo Piano del mese vero (1° gennaio 2027)**: il titolare lo legge e dice cosa manca o è inutile → si cambia `PROMPT_PIANO`
   in `25-piano-mese.js` (non la grafica).
3. **Impressioni del fratello** dopo qualche giorno: cosa non trova, cosa lo rallenta, cosa scrive ancora su carta.
4. Da decidere quando serve:
   - il Piano conta come **1 dei 10 preventivi al mese** sul server (il server conta così ogni chiamata Sonnet); per separarlo va cambiato
     `server/src/index.js` e pubblicato il server (`cd server; npx wrangler deploy`, lo fa il titolare);
   - chi aveva il Report aperto con la soglia vecchia (10 lavori) lo rivede chiuso fino a 20 lavori e un mese di app.
5. Più avanti, prima di darla ad altri: informativa privacy (Impostazioni › Privacy dice "presto disponibili"), nome dell'app
   (tenuto "Annotalo", niente rinomina finché il titolare non lo chiede), Play Store, copia automatica online, consulente marchi/privacy.

## Com'è l'app oggi (in breve)

- **Barra in basso**: Calendario, Clienti, Parla, Conti, Preventivi. Profilo e Impostazioni dalle icone in alto nel Calendario.
- **Calendario**: viste Mensile, Con i nomi (2 nomi + "+N"), Rotella (2 lavori + Mostra altri), Agenda (scorre su e giù, oggi al centro,
  2 lavori + "+N altri"), Anno. Il giorno scelto: nome a sinistra, meteo a destra. Spostare un giorno: un solo calendario con conferma.
- **Lavoro**: tendine Orario, Con chi? (solo se in Profilo c'è qualcuno in "Chi lavora con te"), Prezzo, Costi, Cosa c'è da fare, Note.
  Il collaboratore scelto in Con chi? va da solo nei Costi col prezzo all'ora **di quel giorno** (cambiare il prezzo dopo non cambia i lavori vecchi).
- **Spesa** in tre: Di un lavoro (più spese insieme, tasti rapidi), Dell'attività (categorie, nome), Costo fisso (ogni 1–12 mesi).
  Niente costi stimati: il guadagno toglie solo i costi segnati. Un costo fisso conta quando tocchi "Pagata", alla data della scadenza.
- **Conti**: mese/anno, Tasse (solo dal regime: Forfettario 5% o 15%, Ordinario a scaglioni, senza nominare IRPEF; avviso degli 85.000 €),
  spese in tre tendine (lavori, attività, costi fissi; dentro, le categorie con la freccia ‹), **Report avanzato** (si apre dopo 20 lavori
  fatti e un mese di app): risposta in cima, Piano del mese, 6 tappe, Il tuo anno (anno vero, si apre dopo un anno di app).
- **Piano del mese** (`25-piano-mese.js`): dal 1° del mese, se il mese chiuso ha almeno 3 lavori fatti, "Fammi il piano", uno al mese.
  Sonnet scrive titolo, Come stai lavorando (bene / consiglio / occhio), 3 cose da fare con messaggio WhatsApp, una cosa che non sapevi.
  Entra / Esce / Resta li calcola l'app. Salvato in `datiAttivita.piani['AAAA-MM']`, con le spunte in `fatti`.
- **Preventivi**: regime scelto prima; nel forfettario niente IVA e bollo 2 € sopra 77,47 €; nell'ordinario IVA 4/10/22% (parte dalla più alta).
- **Clienti**: scheda con Lavori (fino a oggi) e Pagamenti; solleciti a scaletta (1° messaggio, 2° messaggio, Telefona, Ultimo avviso) col Lei.
- **Profilo**: La tua attività (regime qui), Chi lavora con te (dipendenti con stipendio + tasse e giorno di paga; collaboratori a ore),
  Lavori e spese (Lavori più comuni, Spese dell'attività, Spese dei lavori, Costi fissi: elenchi con 5 stelle, il resto dietro "···").
- **Assistente** (Parla): attrezzi in `23-attrezzi.js`, fa subito con Annulla, se mancano dati va in Conferme. Haiku per le frasi,
  Sonnet per preventivi e Piano. Con il **codice** passa dal server Cloudflare (`dettalo-assistente…workers.dev`), che tiene la chiave.

## Regole decise (non cambiarle senza il titolare)

- Prima la prova in `prove/`, poi la scelta, poi il codice. Modifiche passo passo come le detta il titolare.
- Stile: tendine con la linea luminosa che sfuma, caselle a linea, frecce › e ↗, **spunta di Fatto** (`CF_SEGNO`) mai cerchi vuoti,
  5 tipi di tasto, un solo pacchetto di icone, arancio solo per ciò che è aperto o si tocca. Dettagli in `design/VOCABOLARIO.md`.
- Avvisi in basso solo per: Annulla, cose dette a voce, errori, cose finite dove non si vedono.
- Niente frasi o consigli senza abbastanza dati (Report: ogni tappa ha la sua soglia).
- Nel Piano del mese nessuna frase su quali dati vanno all'assistente (scelta del titolare).

## Trappole

- **Ordine degli script** (`index.html`): una funzione definita dopo sostituisce quella con lo stesso nome. Non crearne di doppie.
  Un file nuovo va aggiunto a `index.html` (i test leggono l'elenco da lì) e a `MAPPA.md`.
- **`$`** nasce in `02-calendario-e-home.js`: il codice che gira al caricamento prima non può usarla.
- **Stili**: 8 file `public/css/01…08`, quelli dopo vincono. Le regole nuove vanno in fondo a `08-ultime-regole.css`.
  Se una modifica non si vede, cerca un'altra regola dello stesso elemento.
- **Anti-flash**: non chiamare `disegnaCorrente()` da `oninput`/`onchange`/`onclick`.
- **Giorni**: `NOMI_GIORNI` parte da lunedì → indice `(getDay() + 6) % 7`.
- **Liste in grid** senza `grid-template-columns: minmax(0, 1fr)` si allargano col nome più lungo (le prove dei percorsi lo controllano).
- **Modifiche con node/sed**: apostrofi e `\` si rompono; dopo, sempre `node --check public/js/<file>.js`.
- **Date nelle frasi**: "il 16 dic" ma "l’8 dic": usare `ilGiorno` (in `07`). Mesi per nome: `meseLungo(Date)`.
- **Costi fissi**: ogni quanto è `ogniMesi` (1–12; i vecchi `frequenza` mensile/trimestrale/annuale valgono ancora): usare `mesiRic(r)`.
- **Worktree**: mai `node_modules` collegato dentro un worktree (`git worktree remove` cancella i pacchetti veri).

## Dati salvati

- Solo sul telefono: IndexedDB con Dexie, solo da `public/js/dati/00-archivio.js`. Salvataggio in `05-salvataggio.js` (`dbSalva()`).
- **Non cambiare i nomi delle 21 chiavi**: i campi nuovi vanno dentro chiavi esistenti (es. `piani`, `fisco`, `categorieFissi`,
  `fissiStelle`, `costiStelle` dentro `datiAttivita`; `guida`, `ultimaCopia` dentro `impostazioniLavoro`).
- I dati vecchi si sistemano da soli all'apertura (INPS/INAIL ignorati, stipendi → costo fisso "Stipendi", spese ripetute vecchie contate
  come allora). Una copia fatta con una versione vecchia si rimette nella nuova (Impostazioni › Copia dei dati).
- Fuori dal database (`localStorage`): `anthropic_key`, `uso-ai`, `registro-errori`, `aspetto`, `bozza-lavoro` e poco altro.
- Importi in euro coi decimali (`arrotonda`), date come testo `AAAA-MM-GG`.

## Come provare

- **Mai su `localhost`** (è la scheda del titolare). Server di prova: `http://127.0.0.9:5174/` (altro: 127.0.0.5:5173).
  Ogni indirizzo ha i suoi dati. `127.0.0.2` = app vuota. Data finta: `?oggi=AAAA-MM-GG&ora=HH:MM`.
- Prima di salvare con git: `npx vitest run` (584 test al 20/12) e `npm run build`.
- Prima del push anche: `npm run percorsi` (10 passi). Con `GIRO_URL=http://127.0.0.9:5174/`:
  `npm run foto` (confronta con `prove/giro/foto-giuste/`; se il cambio è voluto, copiare da `foto-nuove`), `npm run giro` (robot dei tasti, ~25 min),
  `npm run gatto`, `npm run dati`, `npm run telefono`.
- **Cambi piccoli** (una scritta, un colore): test + la foto di quella schermata. Il giro completo solo prima del push.
- Frasi all'assistente senza spendere: `await import('/prove/aiuti.js')`, poi `dici('…')`.
- Il Piano del mese con l'assistente vero si prova solo con un codice o una chiave nella scheda di prova: chiederli al titolare, mai prenderli da localhost.
- Non salvare con git: `PUBBLICA-CONTATTI.bat`, `prove/foto-solleciti/`, `prove/revisione-occhi-nuovi/`, `prove/collaudo-esempi/`, `*.png` sparsi nella cartella principale.
