-- (10/12) Il piccolo server dell'assistente: le tabelle (Cloudflare D1, cioè SQLite).
-- Niente nomi di clienti o cifre dei lavori. Le frasi dette solo di chi ha acceso "Aiutami a migliorare" (tabella frasi, 60 giorni).

-- I codici che il titolare dà alle persone
CREATE TABLE IF NOT EXISTS codici (
  codice TEXT PRIMARY KEY,          -- es. PANDA42 (sempre maiuscolo)
  nome TEXT NOT NULL DEFAULT '',    -- chi lo usa, scritto dal titolare ("Mario idraulico")
  stato TEXT NOT NULL DEFAULT 'libero',   -- libero | attivo | spento
  dispositivo TEXT,                 -- il telefono su cui è attivo (un numero a caso fatto dall'app)
  creato TEXT, attivato TEXT, ultimo_uso TEXT,
  cambi_telefono INTEGER NOT NULL DEFAULT 0,
  -- (16/12) La persona, non solo il codice: li scrive il titolare nella paginetta
  mestiere TEXT NOT NULL DEFAULT '', telefono TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  frasi_giorno INTEGER, preventivi_mese INTEGER,   -- limiti suoi (vuoto = quelli di tutti)
  frasi_ok INTEGER NOT NULL DEFAULT 0,             -- il titolare ha il suo sì: l'app parte con "Aiutami a migliorare" acceso
  -- (16/12) Li manda l'app con i conteggi: versione, primi passi (JSON di sì/no), quando
  versione TEXT, passi TEXT, misure_il TEXT
);
-- Le stesse colonne per i database già creati: le aggiunge il server da solo (preparaTabelle in src/index.js)

-- Conteggi di ogni codice, giorno per giorno
CREATE TABLE IF NOT EXISTS uso (
  codice TEXT NOT NULL, giorno TEXT NOT NULL,
  frasi INTEGER NOT NULL DEFAULT 0,       -- frasi dette (o scritte) all'assistente
  chiamate INTEGER NOT NULL DEFAULT 0,    -- giri con l'AI (una frase può farne più di uno)
  preventivi INTEGER NOT NULL DEFAULT 0,
  annullate INTEGER NOT NULL DEFAULT 0,   -- tocchi su "Annulla" dopo l'assistente
  conferme INTEGER NOT NULL DEFAULT 0,    -- cose finite in "Da confermare"
  errori INTEGER NOT NULL DEFAULT 0,
  ms INTEGER NOT NULL DEFAULT 0,          -- tempo totale di risposta (per la media)
  token_in INTEGER NOT NULL DEFAULT 0, token_out INTEGER NOT NULL DEFAULT 0,
  costo_usd REAL NOT NULL DEFAULT 0,
  costo_prev_usd REAL NOT NULL DEFAULT 0, -- (16/12) di cui per i preventivi (il resto sono le frasi)
  PRIMARY KEY (codice, giorno)
);

-- (16/12) Per migliorare l'app (scelte del titolare in prove/dashboard-miglioramenti.html)
-- Le frasi dette a Parla, SOLO di chi ha acceso "Aiutami a migliorare l'assistente". Si cancellano dopo 60 giorni.
CREATE TABLE IF NOT EXISTS frasi (
  codice TEXT NOT NULL, id TEXT NOT NULL, giorno TEXT NOT NULL, quando TEXT,
  testo TEXT NOT NULL DEFAULT '',     -- quello che ha detto
  capito TEXT NOT NULL DEFAULT '',    -- cosa ha fatto l'assistente (es. "Nuovo lavoro: Rossi, oggi")
  esito TEXT NOT NULL DEFAULT '',     -- fatta | annullata | da_confermare | confermata | scartata | risposta | non_capita | errore
  sistemata INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (codice, id)
);
-- Quante volte un tasto, giorno per giorno (mai nomi, cifre o testi)
CREATE TABLE IF NOT EXISTS tocchi (
  codice TEXT NOT NULL, giorno TEXT NOT NULL, evento TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (codice, giorno, evento)
);
-- Errori dell'app (il messaggio tecnico, corto), giorno per giorno
CREATE TABLE IF NOT EXISTS errori_app (
  codice TEXT NOT NULL, giorno TEXT NOT NULL, messaggio TEXT NOT NULL, versione TEXT,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (codice, giorno, messaggio)
);
-- "Segnala un problema": quello che scrivono, con la versione dell'app
CREATE TABLE IF NOT EXISTS segnalazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codice TEXT NOT NULL, quando TEXT NOT NULL, testo TEXT NOT NULL, versione TEXT,
  stato TEXT NOT NULL DEFAULT 'nuova'   -- nuova | risolta
);

-- Cosa chiedono all'assistente (il nome dell'attrezzo usato: nuovo_lavoro, pagamento, sposta_lavoro...)
CREATE TABLE IF NOT EXISTS azioni (
  codice TEXT NOT NULL, giorno TEXT NOT NULL, azione TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (codice, giorno, azione)
);

-- Codici sbagliati provati (per bloccare chi tira a indovinare). "chi" è un'impronta, non l'indirizzo vero.
CREATE TABLE IF NOT EXISTS tentativi (
  chi TEXT NOT NULL, ora TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (chi, ora)
);

-- (10/12) Notifiche ad app chiusa: le "sveglie". Il server sa SOLO a che ora svegliare un telefono:
-- la notifica la scrive il telefono con i suoi dati (public/sw-notifiche.js). Niente nomi, niente lavori.
CREATE TABLE IF NOT EXISTS iscritti (
  endpoint TEXT PRIMARY KEY,        -- l'indirizzo del servizio push del telefono (Google, Apple, Mozilla, Microsoft)
  dispositivo TEXT, aggiornato TEXT
);
CREATE TABLE IF NOT EXISTS sveglie (
  endpoint TEXT NOT NULL, quando INTEGER NOT NULL,   -- millisecondi
  PRIMARY KEY (endpoint, quando)
);

-- (24/12) Gli account (entrare con l'email e un codice): le tabelle utenti, codici_email e sessioni
-- le crea il server da solo la prima volta (preparaAccount in src/account.js). Qui non ci sono i dati dei lavori.
