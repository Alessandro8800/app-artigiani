// GARA tra l'assistente vecchio (categorizzaVoceAI) e quello nuovo ad attrezzi (assistenteConAttrezzi), 7/12/2026.
// Si usa solo su http://127.0.0.1:5173/?oggi=2026-12-04 con la demo caricata e la chiave messa in Impostazioni.
// COSTA (poco): ogni frase va all'assistente vero due volte. Nella console della pagina:
//   const { gara } = await import('/prove/gara.js'); const r = await gara();
// Le cose fatte dal nuovo assistente vengono subito annullate (Annulla), le domande "quale?" scelgono la prima risposta.
const leggiJson = async p => { const r = await fetch(p + '?t=' + Date.now()); return r.ok ? r.json() : null; };

// Frasi in più, per le cose che il vecchio non sapeva fare (nessun "atteso" da confrontare: si guarda a occhio)
const NUOVE = [
  'metti Rossi blu',
  'cosa ho domani?',
  'ho finito dai Verdi, segnalo fatto',
  'il lavoro di domani di Rossi mettilo alle 8',
  'quanto mi deve Bruni?',
  'domani taglio prato',
  'chi mi deve ancora dei soldi?',
  'quanto ho guadagnato a novembre?',
  'cancella il promemoria di chiamare il Belvedere',
];

// Prezzi Haiku 5.5 in dollari per milione di token (scrittura cache = 1,25 volte, lettura cache = 0,1 volte)
const PREZZO = { in: 0.10, out: 0.50 };
const dollari = u => ((u.input_tokens || 0) * PREZZO.in + (u.cache_creation_input_tokens || 0) * PREZZO.in * 1.25 +
  (u.cache_read_input_tokens || 0) * PREZZO.in * 0.1 + (u.output_tokens || 0) * PREZZO.out) / 1e6;

// Stessi controlli di tests/voci.test.js; restituisce '' se va bene, altrimenti cosa non torna
function controlla(frase, ops, atteso) {
  if (!atteso.length) return ops.length ? `doveva non fare niente, ha fatto ${ops.length} cose` : '';
  const v = ops.map(op => { const o = validaOperazione(op, frase); o._cliente = o.nome ? (trovaCliente(o.nome)?.nome || null) : null; return o; });
  if (v.length !== atteso.length) return `${v.length} operazioni invece di ${atteso.length}`;
  const err = [];
  atteso.forEach((a, i) => {
    const o = v[i];
    if (o.tipo !== a.tipo) err.push(`tipo ${o.tipo} invece di ${a.tipo}`);
    if (a.nome && o._cliente !== a.nome) err.push(`cliente ${o._cliente} invece di ${a.nome}`);
    if (a.importo !== undefined && o.importo !== a.importo) err.push(`importo ${o.importo} invece di ${a.importo}`);
    if (a.senzaImporto && o.importo != null) err.push(`importo ${o.importo} invece di nessuno`);
    if (a.ora && o.ora !== a.ora) err.push(`ora ${o.ora} invece di ${a.ora}`);
    if (a.data && !normalizza(o.data || '').includes(normalizza(a.data))) err.push(`giorno "${o.data}" invece di ${a.data}`);
    if (a.oreGiornata && o.ore !== a.oreGiornata * oreGiornata) err.push(`ore ${o.ore} invece di ${a.oreGiornata * oreGiornata}`);
    if (a.ore && o.ore !== a.ore) err.push(`ore ${o.ore} invece di ${a.ore}`);
    if (a.ripeti && o.ripeti !== a.ripeti) err.push(`ripeti ${o.ripeti} invece di ${a.ripeti}`);
    if (a.frequenza !== undefined && (o.frequenza ?? null) !== a.frequenza) err.push(`frequenza ${o.frequenza} invece di ${a.frequenza}`);
    if (a.azione && o.azione !== a.azione) err.push(`azione ${o.azione} invece di ${a.azione}`);
    if (a.sottotipo && o.sottotipo !== a.sottotipo) err.push(`sottotipo ${o.sottotipo} invece di ${a.sottotipo}`);
    if (a.lavoro && !normalizza(o.lavoro || '').includes(a.lavoro)) err.push(`lavoro "${o.lavoro}"`);
    if (a.testo && !normalizza(o.testo || '').includes(a.testo)) err.push(`testo "${o.testo}"`);
  });
  return err.join('; ');
}

// vecchio: false = salta il vecchio; modi: { nome: impostazione di MODO_AI_ATTREZZI } per provare più versioni del nuovo
export async function gara({ solo, vecchio = true, modi = { nuovo: null } } = {}) {
  if (location.hostname !== '127.0.0.1') throw new Error('Solo su 127.0.0.1');
  if (!assistenteAttivo()) throw new Error('Serve essere entrati con l’account (i codici e le chiavi non ci sono più)');
  const { frasi } = await leggiJson('/tests/voci.json');
  const elenco = [...frasi, ...NUOVE.map(frase => ({ frase, atteso: null }))].filter((_, i) => !solo || solo.includes(i));

  // Conta i token di ogni chiamata e tiene gli attrezzi usati
  const vera = chiamaClaudeMessaggi;
  let uso = [], usati = [];
  chiamaClaudeMessaggi = async b => {
    const r = await vera(b);
    uso.push(r.usage || {});
    for (const x of r.content || []) if (x.type === 'tool_use') usati.push({ nome: x.name, input: x.input });
    return r;
  };
  const sceltaVera = chiediSceltaTra;
  let domande = [];
  chiediSceltaTra = async d => { domande.push(d.titolo); return d.scelte?.[0]?.valore ?? null; };
  const misura = () => { const u = uso; uso = []; return { chiamate: u.length, dollari: u.reduce((s, x) => s + dollari(x), 0),
    token_in: u.reduce((s, x) => s + (x.input_tokens || 0) + (x.cache_creation_input_tokens || 0) + (x.cache_read_input_tokens || 0), 0) }; };

  const righe = [];
  try {
    for (const { frase, atteso } of elenco) {
      const riga = { frase, atteso: !!atteso };
      if (vecchio) try {
        const t0 = performance.now();
        const ris = fraseVuota(frase) ? { operations: [] } : (typeof categorizzaVoceAI === 'function' ? await categorizzaVoceAI(frase) : { operations: [] });   // (21/12) il vecchio non c'è più
        riga.vecchio = { ops: ris.operations || [], secondi: +((performance.now() - t0) / 1000).toFixed(1), ...misura() };
        if (atteso) riga.vecchio.errore = controlla(frase, riga.vecchio.ops, atteso);
      } catch (e) { riga.vecchio = { rotto: String(e), ...misura() }; }
      const modoPrima = MODO_AI_ATTREZZI;
      for (const [chi, modo] of Object.entries(modi)) {
      if (modo) MODO_AI_ATTREZZI = modo;
      usati = []; domande = [];
      try {
        const t0 = performance.now();
        const g = fraseVuota(frase) ? { risposta: '', fatti: [], annulla: [], fatte: [], comePrima: [], inConferma: [] } : await assistenteConAttrezzi(frase);
        // le cose fatte subito (giro.fatte) e quelle in Da confermare (comePrima) si confrontano con l'atteso; poi si annulla tutto
        [...g.annulla].reverse().forEach(f => { try { f(); } catch (e) { /* niente */ } });
        const ops = [...g.comePrima, ...g.fatte];
        riga[chi] = { ops, fatti: g.fatti, inConferma: g.inConferma, risposta: g.risposta, attrezzi: usati.map(u => u.nome), domande: [...domande],
          secondi: +((performance.now() - t0) / 1000).toFixed(1), ...misura() };
        if (atteso) riga[chi].errore = controlla(frase, ops, atteso);
      } catch (e) { riga[chi] = { rotto: String(e), ...misura() }; }
      MODO_AI_ATTREZZI = modoPrima;
      }
      righe.push(riga);
      console.log(righe.length, frase, ...['vecchio', ...Object.keys(modi)].filter(k => riga[k]).map(k => `| ${k}: ${riga[k].errore ?? riga[k].rotto ?? '-'}`));
    }
  } finally {
    chiamaClaudeMessaggi = vera; chiediSceltaTra = sceltaVera; tutto();
  }
  const somma = (k, chi) => righe.reduce((s, r) => s + (r[chi]?.[k] || 0), 0);
  const conAtteso = righe.filter(r => r.atteso);
  const totale = { frasi: righe.length, su: conAtteso.length };
  for (const chi of [...(vecchio ? ['vecchio'] : []), ...Object.keys(modi)]) totale[chi] = {
    giuste: conAtteso.filter(r => r[chi]?.errore === '').length,
    dollari: +somma('dollari', chi).toFixed(4), secondi: +somma('secondi', chi).toFixed(1),
    una_chiamata: righe.filter(r => r[chi]?.chiamate === 1).length, piu_lenta: Math.max(...righe.map(r => r[chi]?.secondi || 0)),
  };
  return { fatta: new Date().toISOString().slice(0, 10), oggi: tra(0), totale, righe };
}
window.gara = gara;
