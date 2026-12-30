// (30/12) I pagamenti con Stripe. Il server NON vede mai la carta: manda la persona sulla pagina di pagamento di Stripe,
// e Stripe ci avvisa quando ha pagato, rinnovato, disdetto o smesso di pagare. Il piano lo decide sempre questo server.
//
// Cosa serve (lo mette il titolare, mai nel codice):
//   STRIPE_CHIAVE        la chiave segreta di Stripe            → npx wrangler secret put STRIPE_CHIAVE
//   STRIPE_FIRMA         il segreto dell'avviso (whsec_…)       → npx wrangler secret put STRIPE_FIRMA
//   STRIPE_PREZZO_MESE / STRIPE_PREZZO_ANNO  i due prezzi (price_…): non sono segreti, stanno in wrangler.toml
// Finché manca la chiave, /account/paga risponde 503 "stripe_spento" e l'app fa come prima (WhatsApp al titolare).
//
// Le strade:
//   POST /account/paga { ogni: 'mese' | 'anno' }  → { url } della pagina di pagamento
//   POST /account/portale                          → { url } della pagina di Stripe con carta e ricevute
//   POST /stripe/avviso                            → gli avvisi di Stripe (firmati)
// Regola: a ogni avviso NON ci si fida di cosa c'è scritto dentro: si richiede a Stripe lo stato dell'abbonamento (sincronizza).
// Così l'ordine degli avvisi e i doppioni non contano.
import { utenteDi, preparaAccount, impostazioniAdmin, pianoDi, pianoPerApp, segnaStoria, oggi, piuGiorniIso } from './account.js';

const API = 'https://api.stripe.com/v1/';
// La forma delle risposte di Stripe è fissata qui: non cambia se Stripe aggiorna. (30/12) Serve almeno questa: con una più vecchia
// Stripe rifiuta la pagina di pagamento quando sull'account è acceso Managed Payments (lo è di suo). Da questa versione la fine
// del periodo sta dentro items (fineDi legge tutti e due i posti).
const VERSIONE = '2025-03-31.basil';
const TOLLERANZA_FIRMA = 300;       // secondi: un avviso più vecchio di 5 minuti non vale
const GIORNI_DI_GRAZIA = 1;         // il rinnovo può arrivare qualche ora dopo la scadenza: non si toglie Pro per questo
const APP = /^https:\/\/dimmelo\.app$|^http:\/\/127\.0\.0\.\d+(:\d+)?$/;

export const stripeAcceso = env => !!(env.STRIPE_CHIAVE && env.STRIPE_PREZZO_MESE && env.STRIPE_PREZZO_ANNO);

// Una richiesta a Stripe. env.STRIPE_FETCH serve solo ai test.
export async function stripe(env, metodo, strada, campi) {
  const coppie = new URLSearchParams(Object.entries(campi || {}).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString();
  const r = await (env.STRIPE_FETCH || fetch)(API + strada + (metodo === 'GET' && coppie ? '?' + coppie : ''), {
    method: metodo,
    headers: { Authorization: 'Bearer ' + env.STRIPE_CHIAVE, 'Stripe-Version': VERSIONE, ...(metodo === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: metodo === 'POST' ? coppie : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('stripe ' + r.status + ' ' + (d && d.error && d.error.message || ''));
  return d;
}

const giornoDi = secondi => oggi(new Date(secondi * 1000));
const fineDi = s => s.current_period_end || (s.items && s.items.data && s.items.data[0] && s.items.data[0].current_period_end) || 0;
const ogniDi = s => { const v = s.items && s.items.data && s.items.data[0]; const r = v && (v.price && v.price.recurring || v.plan); return r && r.interval === 'year' ? 12 : 1; };

// Chiede a Stripe com'è messo l'abbonamento di questa persona e mette a posto il suo piano. Restituisce { u, viva }.
export async function sincronizza(env, db, u) {
  if (!u.stripe_cliente) return { u, viva: null };
  const lista = (await stripe(env, 'GET', 'subscriptions', { customer: u.stripe_cliente, status: 'all', limit: 10 })).data || [];
  const viva = lista.find(s => s.status === 'active' || s.status === 'trialing') || null;
  const inRitardo = lista.find(s => s.status === 'past_due' || s.status === 'unpaid' || s.status === 'incomplete');
  if (viva) {
    const fino = piuGiorniIso(giornoDi(fineDi(viva)), GIORNI_DI_GRAZIA);
    const disdetto = viva.cancel_at_period_end ? (u.disdetto || new Date().toISOString()) : null;
    // Stripe manda più avvisi nello stesso secondo: 'Pro con Stripe' si scrive nella Storia una volta sola, da chi per primo segna l'abbonamento
    const primo = await db.prepare('UPDATE utenti SET stripe_abbonamento = ? WHERE id = ? AND (stripe_abbonamento IS NULL OR stripe_abbonamento != ?)').bind(viva.id, u.id, viva.id).run();
    const nuovo = primo && primo.meta && typeof primo.meta.changes === 'number' ? primo.meta.changes > 0 : u.stripe_abbonamento !== viva.id;
    await db.prepare("UPDATE utenti SET piano = 'pro', pro_fino = ?, pro_dal = COALESCE(pro_dal, ?), disdetto = ?, stripe_abbonamento = ? WHERE id = ?")
      .bind(fino, oggi(), disdetto, viva.id, u.id).run();
    if (nuovo) await segnaStoria(db, u.id, 'piano', 'Pro con Stripe');
    if (!!disdetto !== !!u.disdetto) await segnaStoria(db, u.id, disdetto ? 'disdetta' : 'riattivato', disdetto ? `Su Stripe: resta Pro fino al ${fino.split('-').reverse().join('/')}` : 'Su Stripe: ha tolto la disdetta');
    Object.assign(u, { piano: 'pro', pro_fino: fino, pro_dal: u.pro_dal || oggi(), disdetto, stripe_abbonamento: viva.id });
  } else if (inRitardo) {
    // Il pagamento non è (ancora) passato: Stripe riprova da solo. Non si allunga niente: resta la scadenza di prima.
    if (u.stripe_abbonamento !== inRitardo.id) { await db.prepare('UPDATE utenti SET stripe_abbonamento = ? WHERE id = ?').bind(inRitardo.id, u.id).run(); u.stripe_abbonamento = inRitardo.id; }
  } else if (u.stripe_abbonamento) {
    // L'abbonamento è finito (disdetta arrivata a scadenza, o pagamenti falliti): Pro vale fino al giorno in cui è finito, non oltre
    const ultimo = lista.find(s => s.id === u.stripe_abbonamento) || lista[0];
    const finito = ultimo && (ultimo.ended_at || ultimo.canceled_at) ? giornoDi(ultimo.ended_at || ultimo.canceled_at) : oggi();
    const fino = u.pro_fino && u.pro_fino < finito ? u.pro_fino : finito;
    await db.prepare('UPDATE utenti SET pro_fino = ?, stripe_abbonamento = NULL WHERE id = ?').bind(fino, u.id).run();
    await segnaStoria(db, u.id, 'piano', 'Abbonamento Stripe finito');
    Object.assign(u, { pro_fino: fino, stripe_abbonamento: null });
  }
  return { u, viva };
}

// POST /account/paga e /account/portale
export async function pagamento(request, env, strada, { json, no }) {
  const db = env.DB;
  await preparaAccount(db);
  const u = await utenteDi(request, env);
  if (!u) return no(401, 'non_entrato', 'Devi entrare');
  if (!stripeAcceso(env)) return no(503, 'stripe_spento', 'I pagamenti non sono ancora attivi');
  const origine = request.headers.get('Origin') || '', app = (APP.test(origine) ? origine : 'https://dimmelo.app') + '/';
  try {
    if (strada === 'portale') {
      if (!u.stripe_cliente) return no(400, 'niente_stripe', 'Non c’è un abbonamento pagato con carta');
      const p = await stripe(env, 'POST', 'billing_portal/sessions', { customer: u.stripe_cliente, return_url: app });
      return json({ ok: true, url: p.url });
    }
    const corpo = await request.json().catch(() => ({})), ogni = corpo.ogni === 'anno' ? 'anno' : 'mese';
    const imp = await impostazioniAdmin(db), piano = pianoDi(u, oggi(), imp.giorni_prova || 30);
    if (piano.tipo === 'bloccato') return no(403, 'bloccato', 'Account bloccato');
    if (u.stripe_cliente) await sincronizza(env, db, u);   // magari ha già pagato e l'avviso deve ancora arrivare: niente doppio abbonamento
    if (u.stripe_abbonamento && pianoDi(u, oggi()).tipo === 'pro') return no(409, 'gia_pro', 'Sei già in Pro');
    if (!u.stripe_cliente) {
      // Il cliente su Stripe si crea PRIMA della pagina di pagamento: così ogni avviso che arriva sa già di chi è
      const c = await stripe(env, 'POST', 'customers', { email: u.email, name: u.nome, 'metadata[utente]': u.id });
      await db.prepare('UPDATE utenti SET stripe_cliente = ? WHERE id = ?').bind(c.id, u.id).run();
      u.stripe_cliente = c.id;
    }
    const s = await stripe(env, 'POST', 'checkout/sessions', {
      mode: 'subscription', customer: u.stripe_cliente, client_reference_id: u.id, locale: 'it',
      'line_items[0][price]': ogni === 'anno' ? env.STRIPE_PREZZO_ANNO : env.STRIPE_PREZZO_MESE, 'line_items[0][quantity]': 1,
      'subscription_data[metadata][utente]': u.id,
      success_url: app + '?pagato=si', cancel_url: app + '?pagato=no',
    });
    await segnaStoria(db, u.id, 'pagamento', `Ha aperto la pagina di pagamento (${ogni})`);
    return json({ ok: true, url: s.url });
  } catch (e) {
    console.error('stripe', strada, e && e.message || e);
    // il motivo resta nella Storia della persona (si legge dal pannello): il messaggio di Stripe non contiene chiavi
    try { await segnaStoria(db, u.id, 'pagamento', 'Stripe ha detto no (' + strada + '): ' + String(e && e.message || e).slice(0, 220)); } catch (x) { /* pazienza */ }
    return no(502, 'stripe', 'Non riesco a parlare con Stripe: riprova tra poco');
  }
}

// Disdire o riprendere dall'app: lo si dice a Stripe (non rinnovare / rinnova). true = fatto, o non c'era niente da dire.
export async function disdiciStripe(env, u, via) {
  if (!u.stripe_abbonamento || !stripeAcceso(env)) return true;
  await stripe(env, 'POST', 'subscriptions/' + u.stripe_abbonamento, { cancel_at_period_end: via ? 'true' : 'false' });
  return true;
}
// Elimina account: l'abbonamento su Stripe si chiude subito, sennò continuerebbe a far pagare un account che non c'è più
export async function chiudiStripe(env, u) {
  if (!u.stripe_abbonamento || !stripeAcceso(env)) return true;
  await stripe(env, 'DELETE', 'subscriptions/' + u.stripe_abbonamento);
  return true;
}

const esa = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export async function firmaStripe(segreto, quando, testo) {
  const chiave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return esa(await crypto.subtle.sign('HMAC', chiave, new TextEncoder().encode(quando + '.' + testo)));
}
async function firmaBuona(segreto, intestazione, testo) {
  const parti = String(intestazione || '').split(',').map(p => p.trim().split('='));
  const quando = (parti.find(p => p[0] === 't') || [])[1], firme = parti.filter(p => p[0] === 'v1').map(p => p[1]);
  if (!quando || !firme.length || Math.abs(Date.now() / 1000 - +quando) > TOLLERANZA_FIRMA) return false;
  const giusta = await firmaStripe(segreto, quando, testo);
  // confronto a tempo fisso: non si capisce da quanto ci mette quanti caratteri erano giusti
  return firme.some(f => { if (!f || f.length !== giusta.length) return false; let d = 0; for (let i = 0; i < f.length; i++) d |= f.charCodeAt(i) ^ giusta.charCodeAt(i); return d === 0; });
}

// POST /stripe/avviso: Stripe ci dice che è successo qualcosa. Risposta 200 = "ricevuto" (sennò Stripe riprova per giorni).
export async function avvisoStripe(request, env, { json, no }) {
  if (!env.STRIPE_FIRMA || !env.STRIPE_CHIAVE) return no(503, 'stripe_spento', 'Stripe non è configurato');
  const testo = await request.text();
  if (!(await firmaBuona(env.STRIPE_FIRMA, request.headers.get('Stripe-Signature'), testo))) return no(400, 'firma', 'Firma non valida');
  let ev; try { ev = JSON.parse(testo); } catch (e) { return no(400, 'avviso', 'Avviso illeggibile'); }
  const o = ev && ev.data && ev.data.object || {}, tipo = String(ev && ev.type || '');
  if (!/^(checkout\.session\.completed|invoice\.(paid|payment_failed)|customer\.subscription\.(created|updated|deleted))$/.test(tipo)) return json({ ok: true, ignorato: tipo });
  const db = env.DB;
  await preparaAccount(db);
  const cliente = typeof o.customer === 'string' ? o.customer : o.customer && o.customer.id || null;
  if (!cliente) return json({ ok: true, ignorato: 'senza cliente' });
  const u = await db.prepare('SELECT * FROM utenti WHERE stripe_cliente = ?').bind(cliente).first();
  if (!u) return json({ ok: true, ignorato: 'cliente sconosciuto' });   // account eliminato, o un cliente creato a mano su Stripe
  const { viva } = await sincronizza(env, db, u);
  // Il pagamento si segna una volta sola (la ricevuta di Stripe è nella nota): se l'avviso arriva due volte non raddoppia
  if (tipo === 'invoice.paid' && o.amount_paid > 0 && o.id) {
    const nota = 'Stripe ' + o.id;
    if (!(await db.prepare('SELECT 1 AS c FROM pagamenti_abb WHERE utente = ? AND nota = ?').bind(u.id, nota).first())) {
      const euro = Math.round(o.amount_paid) / 100, mesi = viva ? ogniDi(viva) : 1;
      await db.prepare("INSERT INTO pagamenti_abb (utente, quando, importo, mesi, fino, fonte, nota) VALUES (?, ?, ?, ?, ?, 'stripe', ?)")
        .bind(u.id, new Date().toISOString(), euro, mesi, u.pro_fino || null, nota).run();
      await segnaStoria(db, u.id, 'pagamento', `${euro} € con Stripe (${mesi === 12 ? 'un anno' : 'un mese'})`);
    }
  }
  if (tipo === 'invoice.payment_failed') await segnaStoria(db, u.id, 'pagamento', 'Pagamento non riuscito su Stripe (Stripe riprova da solo)');
  return json({ ok: true });
}
