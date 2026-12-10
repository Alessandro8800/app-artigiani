-- (10/12) Il piccolo server dell'assistente: le tabelle (Cloudflare D1, cioè SQLite).
-- Qui NON ci sono mai frasi dette, nomi di clienti o cifre dei lavori: solo codici e conteggi.

-- I codici che il titolare dà alle persone
CREATE TABLE IF NOT EXISTS codici (
  codice TEXT PRIMARY KEY,          -- es. PANDA42 (sempre maiuscolo)
  nome TEXT NOT NULL DEFAULT '',    -- chi lo usa, scritto dal titolare ("Mario idraulico")
  stato TEXT NOT NULL DEFAULT 'libero',   -- libero | attivo | spento
  dispositivo TEXT,                 -- il telefono su cui è attivo (un numero a caso fatto dall'app)
  creato TEXT, attivato TEXT, ultimo_uso TEXT,
  cambi_telefono INTEGER NOT NULL DEFAULT 0
);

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
  PRIMARY KEY (codice, giorno)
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
