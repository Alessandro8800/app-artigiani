# Architettura — app-artigiani

Questo documento dice dove vuole andare l'app e in che ordine ci arriviamo.
Serve a chi legge il codice dopo (un programmatore o un altro agente).
Non descrive il codice di oggi nel dettaglio: quello sta in `HANDOFF.md`.

## Situazione di partenza

- L'app è una pagina web installabile (PWA) in un unico file: `index.html`.
- I dati stanno solo nel telefono (IndexedDB, tramite Dexie).
- Non ci sono account, server né pagamenti.

## Scelte già prese

| Tema | Scelta | Perché |
|---|---|---|
| Backend (database + accesso) | **Supabase** | Database, accesso con email e regole di sicurezza già pronti. Non serve costruire un server da zero. |
| Piano Supabase | **Gratuito all'inizio**, poi **Pro (25 $/mese)** quando ci sono clienti che pagano | Il gratuito va in pausa dopo circa una settimana di inattività: non va bene per clienti paganti. |
| Regione dei dati | **Europa** | Dati di persone e aziende italiane: vale il GDPR. |
| Pagamenti abbonamenti | **Stripe**, gestito dal server | Le chiavi segrete di Stripe non devono mai stare nell'app. |
| Pacchettizzazione per store | **Capacitor** (da confermare al momento) | Porta lo stesso codice web su Android e iOS. |
| Dati offline | Il telefono tiene una copia per lavorare senza rete | Il giardiniere può lavorare anche in cantiere senza linea. |

## Regole sui dati

- Ogni tabella ha una colonna `user_id`: ogni artigiano vede solo i suoi dati.
- Le regole di sicurezza di Supabase (Row Level Security) sono attive su tutte le tabelle.
- Quando c'è un account, il server è la fonte definitiva; il telefono è una copia.
- Le chiavi (Supabase, Stripe) stanno solo nel file `.env` o nelle impostazioni del server, mai nel codice (vedi `CLAUDE.md`).

## Pagamenti (da fare dopo l'account)

1. L'artigiano sceglie un abbonamento.
2. Stripe incassa; un "webhook" (avviso automatico di Stripe) arriva al server.
3. Il server aggiorna nel database lo stato dell'abbonamento (attivo, scaduto).
4. L'app legge quello stato e mostra o nasconde le funzioni a pagamento.

**Da verificare prima di costruire questa parte:** le regole di Google Play e Apple.
Possono obbligare a usare il loro sistema di pagamento per gli abbonamenti dentro l'app.
Non si decide nulla finché non è verificato.

## Privacy

- Prima di avere clienti reali: informativa privacy e consenso per i dati dei clienti dell'artigiano.
- Il contratto con Supabase (accordo per il trattamento dei dati) va accettato dal titolare.

## Fasi

Ogni fase è un passo piccolo, con prova e commit locale. Non si passa alla successiva con codice rotto.

0. **Mappa del codice:** documento `MAPPA.md` (dove sta ogni cosa). Nessun cambio all'app.
1. **Ordine nel codice:** sezioni chiare, funzioni raggruppate, parti morte tolte.
2. **Separare i dati dalla grafica:** una sola parte che legge e scrive i dati.
3. **Account e database:** accesso con email, tabelle su Supabase, regole di sicurezza.
4. **Sincronizzazione:** telefono e server allineati.
5. **Stripe:** abbonamenti e webhook.
6. **Android:** pacchetto per il Play Store.
7. **iOS:** pacchetto per l'App Store.

## Da decidere più avanti

- Nome definitivo dell'app e dominio.
- Quando passare dal piano gratuito a Pro.
- Modello di pagamento per store (dipende dalle regole di Google e Apple).

## Regole di lavoro (come `HANDOFF.md`)

- Un passo alla volta. Build (`npm run build`) prima di ogni commit.
- Nessun `git push` finché il titolare non lo chiede.
- Cambiamenti grandi: prima la proposta, poi il codice.
