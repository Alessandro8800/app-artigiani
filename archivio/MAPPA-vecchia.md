# Mappa del codice — app-artigiani

Questa mappa dice dove si trova ogni cosa dentro `index.html`.
Non cambia nulla nell'app: serve a leggere il codice più in fretta.
I numeri di riga sono quelli di oggi e cambiano quando si modifica il file.
Aggiornare questa mappa quando si spostano blocchi grandi.

## Novità: il codice è diviso in file

Il codice non sta più tutto in `index.html`. Ora è così:

| File | Cosa contiene |
|---|---|
| `public/js/dati/00-archivio.js` | L'unico punto che parla con il database del telefono (Dexie). Per Supabase si cambia solo questo file |
| `public/js/dati/01-lavori.js` | Aggiungere, togliere e cambiare i lavori |
| `public/js/dati/02-pagamenti-e-spese.js` | Aggiungere, togliere e cambiare pagamenti e spese |
| `public/js/logica/01-soldi-e-conti.js` | Calcoli dei soldi, senza schermo |
| `public/js/logica/02-lavori.js` | Ricerca dei lavori per id, lavori rimasti indietro |
| `index.html` | La struttura della pagina (le schermate, i bottoni) e il richiamo dei file qui sotto |
| `public/css/stili.css` | Tutti gli stili: colori, forme, dimensioni |
| `public/js/01-base-conti-e-clienti.js` | Funzioni di base: date, conti, clienti, avvisi di servizio |
| `public/js/02-calendario-e-home.js` | Calendario (tutte le viste), avvisi, riquadro "Prossimo giorno", pannello di un giorno |
| `public/js/03-foglio-lavoro-e-inbox.js` | Foglio per aggiungere o modificare un lavoro, durate, giorni, inbox |
| `public/js/04-nuove-spese-note-pagamenti.js` | Nuova spesa, nuova nota, nuovo pagamento, storico |
| `public/js/05-salvataggio-e-note-rapide.js` | Caricamento e salvataggio dei dati (diviso per argomento), note rapide |
| `public/js/06-assistente-ai.js` | Assistente che capisce frasi e voce |
| `public/js/07-clienti.js` | Elenco clienti, rubrica, solleciti, scheda cliente |
| `public/js/08-lavori-e-conti.js` | Dettaglio lavoro, lavori ricorrenti, conti, spese |
| `public/js/09-zona-inizio-cronometro.js` | Meteo, zona di lavoro, schermata iniziale, note, cronometro |
| `public/js/10-schermo-profilo-impostazioni.js` | Liste personalizzabili, miniature calendari, schermo, profilo, impostazioni |
| `public/js/11-gesti-animazioni-preventivi.js` | Gesti con il dito, animazioni, preventivi |

I file JavaScript si caricano nell'ordine della lista: l'ordine conta, non cambiarlo senza provare l'app. I file in `dati/` e `logica/` vengono prima degli altri.
Qui sotto la vecchia mappa con i numeri di riga: per ora vale come guida dentro ogni file, ma i numeri sono quelli di prima della divisione.

## Il file in breve

- **Righe 1–18:** primo blocco di script (cose che girano prima di tutto il resto).
- **Righe 19–1806:** stili grafici (CSS): colori, forme, dimensioni.
- **Righe 1429–1806:** stili del "nuovo look" (colori scuri e arancio), in blocchi con titolo.
- **Righe 2544–10119:** tutto il comportamento (JavaScript), con dentro 331 funzioni.
- Il codice è in un unico blocco. Le sezioni sono separate da righe con titolo
  (es. `// ===== PERSISTENZA LOCALE`).

## Dove si trova ogni parte

| Parte | Righe circa | Funzioni principali |
|---|---|---|
| Avvisi ("cose che l'app nota da sola") | 2723–2805 | `calcolaAvvisi`, `disegnaAvvisi` |
| Calendario (testata e viste) | 2806–3125 | `disegnaCalendario`, `riempiGriglia`, `riempiRotella`, `riempiAgenda`, `riempiAnno` |
| Riquadro "Prossimo giorno" in home | 3106–3150 | `cartaLavoro`, `disegnaAgenda`, `spostaAgendaGiorno` |
| Azioni su un lavoro ("Fatto") | 3150–3177 | `segnaFatto`, `annullaLavoro` |
| Pannello di un giorno | 3177–3300 | `apriGiornoPanel`, `gpNuovoLavoro`, `scegli`, `tutto` |
| Avvisi a schermo (messaggi brevi) | 3300 | `avvisa` |
| Foglio nuovo lavoro / modifica | 3329–4290 | `apriFoglio`, `apriModifica`, `salva`, `salvaModifica` |
| Durate e rotelle di scelta | 3623–3930 | `htmlRotella`, `creaRotella`, `montaDurataPicker`, `nomeDurata` |
| Quando fare il lavoro (suggerimenti giorni) | 3930–4080 | `giorniDel`, `mappaGiorni`, `giorniMigliori`, `disegnaQuando` |
| Foglio calendario (ripetizioni, spostamenti) | 4081–4190 | `apriCalFoglio`, `disegnaCalFoglio` |
| Dettatura e testo intelligente | 4321–4448 | `ascolta`, `leggiFrase`, `compila` |
| Inbox (cose da confermare) | 4448–5120 | `inbox_cardHtml`, `confermaCarta`, `apriInbox`, `aggiornaBadge` |
| Nuova spesa | 5151–5252 | `apriNuovaSpesa`, `salvaNuovaSpesa` |
| Nuova nota | 5267–5378 | `apriNuovaNota`, `salvaNuovaNota` |
| Nuovo pagamento | 5392–5420 | `apriNuovoPagamento`, `salvaNuovoPagamento` |
| Storico | 5447–5545 | `apriStorico`, `confermaSt`, `scartaSt` |
| **Salvataggio dati** | (ora in `05-salvataggio-e-note-rapide.js` e `dati/00-archivio.js`) | `dbSalva`, `dbSalvaLavori`, `dbCarica` |
| Note rapide | 5644–5775 | `disegnaNoteRapide`, `aggiungiNota`, `eliminaNota` |
| Assistente AI (chiave, comandi) | 5775–6390 | `contestoAI`, `validaOperazione`, `aggiungiVoceInbox`, `avviaMicrofono` |
| Comuni e telefoni | 6571–6641 | `disegnaComuni`, `leggiTelefoni` |
| Elenco clienti | 6642–6722 | `disegnaClienti`, `iniziali` |
| Rubrica (contatti del telefono) | 6724–6774 | `apriRubrica`, `disegnaRubrica` |
| Solleciti e pagamenti | 6774–6815 | `testoSollecito`, `registraPagamento`, `segnaPagato` |
| Scheda cliente | 6816–6966 | `apriScheda`, `disegnaScheda`, `pagaTutto`, `eliminaCliente` |
| Dettaglio lavoro | 6967–7196 | `apriLavoro`, `disegnaLavoro` |
| Lavori ricorrenti | 7196–7260 | `nuovaRicorrente`, `avanzaRicorrente` |
| Conti (grafici e totali) | 7261–7596 | `contiDi`, `disegnaConti`, `disegnaGraficoConti` |
| Spese | 7597–7651 | `apriSpesa`, `disegnaSpesa` |
| Zona di lavoro | 7652–7736 | `impostaZona`, `indirizzoCompleto` |
| Inizio (prima configurazione) | 7737–7788 | `apriInizio`, `disegnaInizio` |
| Note | 7789–7851 | `apriNota`, `disegnaNote` |
| Cronometro dei lavori | 7852–8019 | `avviaCronometro`, `pausaCronometro`, `fermaCronometro` |
| Avvisi in home (lavori indietro) | 8020–8115 | `disegnaAvvisiHome`, `rimastiIndietro`, `spostaLavoro` |
| Elenco modificabile (personalizza) | 8116–8151 | `listaModificabile` |
| Miniature dei calendari (impostazioni) | 8252–8340 | `miniMensile`, `miniAgenda`, `miniRotella` |
| **Disegno dello schermo** | **8341–8711** | `render`, `disegnaCorrente` |
| Profilo | 8712–8803 | `disegnaProfilo`, `apriProfilo` |
| Impostazioni | 8804–9077 | `disegnaImpostazioni`, `esportaCopia` |
| Gesti (scorrimento, pressione lunga) | 9078–9225 | `vibra`, `tieniPremutoPer`, `sincronizzaStoria` |
| Animazioni | 9226–9378 | `animaCard`, `contaNumero` |
| Preventivi | 9379–10096 | `disegnaPreventivi`, `salvaPrevForm`, `condividiPrevWhatsApp` |
| Adattamento alla tastiera | 10097–10118 | `adattaFoglioTastiera` |

## Dati salvati

- Tutto quello che l'app ricorda sta nel database del telefono. Lo legge e lo scrive solo `public/js/dati/00-archivio.js`. Il salvataggio è in `dbSalva` (file 05), diviso per argomento.
- Le variabili principali sono `lavori` (i lavori, con dentro i dati del cliente) e `datiAttivita` (i dati dell'artigiano).
- Durate, ore della giornata, costi rapidi e costo orario sono salvati con la chiave `impostazioniLavoro`.

## Come leggere il file

1. Cerca il titolo della parte in questa tabella.
2. Vai alla riga indicata e cerca le funzioni elencate.
3. Prima di cambiare una cosa, leggi le regole in `HANDOFF.md` (sezione "Trappole").

Il nome `$` (una scorciatoia per trovare un elemento) esiste solo dopo la riga 3317 del file: questo è scritto in `HANDOFF.md`.
