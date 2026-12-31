// (30/12) Stripe: la pagina di pagamento, gli avvisi firmati, la disdetta e l'account eliminato. Stripe qui è finto (env.STRIPE_FETCH).
import { describe, it, expect, beforeEach } from 'vitest';
import server, { _rifaiTabelle } from '../src/index.js';
import { firmaStripe } from '../src/stripe.js';
import { fintoD1 } from './finto-d1.js';

let env, mandate, chiamate, abbonamenti, rotto;
const FIRMA = 'whsec_di_prova';
const chiedi = (strada, corpo, gettone, altre = {}) => server.fetch(new Request('https://server.prova' + strada, { method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://dimmelo.app', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}), ...altre }, body: JSON.stringify(corpo || {}) }), env);
const riga = (q, ...v) => env.DB._db.prepare(q).get(...v);
const righe = (q, ...v) => env.DB._db.prepare(q).all(...v);
const utente = () => riga('SELECT * FROM utenti');
const entra = async (email = 'marco@esempio.it') => {
  await chiedi('/account/codice', { email });
  return (await (await chiedi('/account/entra', { email, codice: mandate.at(-1).codice, dispositivo: 'tel-1' })).json()).gettone;
};
const tra = n => new Date(Date.now() + n * 864e5);
const giorno = d => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const avviso = async (tipo, oggetto, { firma = FIRMA, quando = Math.floor(Date.now() / 1000) } = {}) => {
  const testo = JSON.stringify({ id: 'evt_1', type: tipo, data: { object: oggetto } });
  return server.fetch(new Request('https://server.prova/stripe/avviso', { method: 'POST', headers: { 'Stripe-Signature': `t=${quando},v1=${await firmaStripe(firma, quando, testo)}` }, body: testo }), env);
};
const abb = (campi = {}) => ({ id: 'sub_1', status: 'active', cancel_at_period_end: false, current_period_end: Math.floor(tra(30) / 1000), items: { data: [{ price: { recurring: { interval: 'month' } } }] }, ...campi });

beforeEach(() => {
  _rifaiTabelle(); mandate = []; chiamate = []; abbonamenti = []; rotto = false;
  env = { DB: fintoD1(), SALE: 'sale-di-prova', MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); },
    STRIPE_CHIAVE: 'sk_test_finta', STRIPE_FIRMA: FIRMA, STRIPE_PREZZO_MESE: 'price_mese', STRIPE_PREZZO_ANNO: 'price_anno',
    STRIPE_FETCH: async (url, opz) => {
      const strada = url.replace('https://api.stripe.com/v1/', ''), campi = Object.fromEntries(new URLSearchParams(opz.body || ''));
      chiamate.push({ metodo: opz.method, strada, campi, chiave: opz.headers.Authorization });
      const ok = d => new Response(JSON.stringify(d), { status: 200 });
      if (rotto) return new Response(JSON.stringify({ error: { message: 'giù' } }), { status: 500 });
      if (strada === 'customers') return ok({ id: 'cus_1' });
      if (strada === 'checkout/sessions') return ok({ id: 'cs_1', url: 'https://checkout.stripe.com/paga/cs_1' });
      if (strada === 'billing_portal/sessions') return ok({ url: 'https://billing.stripe.com/p/1' });
      if (strada.startsWith('subscriptions?')) return ok({ data: abbonamenti });
      if (strada.startsWith('subscriptions/')) return ok({ id: strada.split('/')[1] });
      return new Response('{}', { status: 404 });
    } };
});

describe('Passa a Pro', () => {
  it('senza la chiave di Stripe risponde 503: l’app fa come prima', async () => {
    const g = await entra(); delete env.STRIPE_CHIAVE;
    expect((await chiedi('/account/paga', { ogni: 'mese' }, g)).status).toBe(503);
  });
  it('chi non è entrato non paga', async () => { expect((await chiedi('/account/paga', { ogni: 'mese' })).status).toBe(401); });
  it('crea il cliente su Stripe, poi la pagina di pagamento col prezzo giusto, e torna nell’app', async () => {
    const g = await entra();
    const r = await chiedi('/account/paga', { ogni: 'anno' }, g);
    expect(r.status).toBe(200);
    expect((await r.json()).url).toBe('https://checkout.stripe.com/paga/cs_1');
    expect(utente().stripe_cliente).toBe('cus_1');
    const pagina = chiamate.find(c => c.strada === 'checkout/sessions').campi;
    expect(pagina['line_items[0][price]']).toBe('price_anno');
    expect(pagina.mode).toBe('subscription'); expect(pagina.customer).toBe('cus_1'); expect(pagina.client_reference_id).toBe(utente().id);
    expect(pagina.success_url).toBe('https://dimmelo.app/?pagato=si'); expect(pagina.cancel_url).toBe('https://dimmelo.app/?pagato=no');
    expect(chiamate.every(c => c.chiave === 'Bearer sk_test_finta')).toBe(true);
    // un indirizzo sconosciuto non decide dove si torna
    await chiedi('/account/paga', { ogni: 'mese' }, g, { Origin: 'https://cattivo.esempio' });
    expect(chiamate.filter(c => c.strada === 'checkout/sessions').at(-1).campi.success_url).toBe('https://dimmelo.app/?pagato=si');
    expect(chiamate.filter(c => c.strada === 'customers').length).toBe(1);   // il cliente non si crea due volte
  });
  it('chi ha già un abbonamento attivo non ne apre un secondo', async () => {
    const g = await entra(); await chiedi('/account/paga', {}, g);
    abbonamenti = [abb()];
    expect((await chiedi('/account/paga', {}, g)).status).toBe(409);
    expect(utente().piano).toBe('pro');   // e intanto si è accorto che aveva già pagato
  });
  it('se Stripe non risponde: 502, niente a metà', async () => {
    const g = await entra(); rotto = true;
    expect((await chiedi('/account/paga', {}, g)).status).toBe(502);
    expect(utente().stripe_cliente).toBeNull();
  });
});

describe('Gli avvisi di Stripe', () => {
  it('firma sbagliata o avviso vecchio: rifiutati, niente cambia', async () => {
    const g = await entra(); await chiedi('/account/paga', {}, g); abbonamenti = [abb()];
    expect((await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 }, { firma: 'whsec_sbagliata' })).status).toBe(400);
    expect((await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 }, { quando: Math.floor(Date.now() / 1000) - 3600 })).status).toBe(400);
    expect(utente().piano).not.toBe('pro');
    expect(righe('SELECT * FROM pagamenti_abb').length).toBe(0);
  });
  it('ha pagato: diventa Pro fino alla fine del periodo (più un giorno), e il pagamento si segna una volta sola', async () => {
    const g = await entra(); await chiedi('/account/paga', {}, g); abbonamenti = [abb()];
    expect((await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 })).status).toBe(200);
    await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 });   // Stripe lo rimanda
    await avviso('customer.subscription.updated', { id: 'sub_1', customer: 'cus_1' });
    const u = utente();
    expect(u.piano).toBe('pro'); expect(u.pro_fino).toBe(giorno(tra(31))); expect(u.stripe_abbonamento).toBe('sub_1'); expect(u.disdetto).toBeNull();
    const p = righe('SELECT * FROM pagamenti_abb');
    expect(p.length).toBe(1); expect(p[0].importo).toBe(10); expect(p[0].fonte).toBe('stripe'); expect(p[0].mesi).toBe(1);
    const piano = (await (await server.fetch(new Request('https://server.prova/account/abbonamento', { headers: { Authorization: 'Bearer ' + g } }), env)).json()).piano;
    expect(piano.tipo).toBe('pro'); expect(piano.stripe).toBe(true);
  });
  it('abbonamento annuale: il pagamento vale 12 mesi', async () => {
    const g = await entra(); await chiedi('/account/paga', { ogni: 'anno' }, g);
    abbonamenti = [abb({ current_period_end: Math.floor(tra(365) / 1000), items: { data: [{ price: { recurring: { interval: 'year' } } }] } })];
    await avviso('invoice.paid', { id: 'in_9', customer: 'cus_1', amount_paid: 9900 });
    expect(righe('SELECT * FROM pagamenti_abb')[0]).toMatchObject({ importo: 99, mesi: 12 });
  });
  it('un cliente che non conosciamo non fa danni', async () => {
    await entra(); abbonamenti = [abb()];
    expect((await avviso('invoice.paid', { id: 'in_1', customer: 'cus_altro', amount_paid: 1000 })).status).toBe(200);
    expect(utente().piano).not.toBe('pro');
  });
  it('pagamento non riuscito: la scadenza non si allunga', async () => {
    const g = await entra(); await chiedi('/account/paga', {}, g); abbonamenti = [abb()];
    await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 });
    env.DB._db.prepare('UPDATE utenti SET pro_fino = ?').run(giorno(tra(1)));   // il rinnovo arriva a fine periodo
    const prima = utente().pro_fino;
    abbonamenti = [abb({ status: 'past_due', current_period_end: Math.floor(tra(60) / 1000) })];
    await avviso('invoice.payment_failed', { id: 'in_2', customer: 'cus_1' });
    expect(utente().pro_fino).toBe(prima);
  });
  it('abbonamento finito: Pro fino a quel giorno, non oltre; i dati non si toccano', async () => {
    const g = await entra(); await chiedi('/account/paga', {}, g); abbonamenti = [abb()];
    await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 });
    abbonamenti = [abb({ status: 'canceled', ended_at: Math.floor(Date.now() / 1000) })];
    await avviso('customer.subscription.deleted', { id: 'sub_1', customer: 'cus_1' });
    const u = utente();
    expect(u.pro_fino).toBe(giorno(new Date())); expect(u.stripe_abbonamento).toBeNull();
  });
});

describe('Disdire, e togliere l’account', () => {
  const pro = async () => { const g = await entra(); await chiedi('/account/paga', {}, g); abbonamenti = [abb()]; await avviso('invoice.paid', { id: 'in_1', customer: 'cus_1', amount_paid: 1000 }); chiamate.length = 0; return g; };
  it('disdire dall’app lo dice a Stripe (non rinnovare); riattivare lo toglie', async () => {
    const g = await pro();
    expect((await chiedi('/account/disdici', {}, g)).status).toBe(200);
    expect(chiamate.at(-1)).toMatchObject({ metodo: 'POST', strada: 'subscriptions/sub_1', campi: { cancel_at_period_end: 'true' } });
    expect(utente().disdetto).toBeTruthy(); expect(utente().piano).toBe('pro');   // resta Pro fino alla data pagata
    await chiedi('/account/riattiva', {}, g);
    expect(chiamate.at(-1).campi.cancel_at_period_end).toBe('false'); expect(utente().disdetto).toBeNull();
  });
  it('se Stripe non risponde la disdetta NON si segna (sennò pagherebbe ancora credendo di aver disdetto)', async () => {
    const g = await pro(); rotto = true;
    expect((await chiedi('/account/disdici', {}, g)).status).toBe(502);
    expect(utente().disdetto).toBeNull();
  });
  it('disdetta fatta dalla pagina di Stripe: l’app la vede', async () => {
    await pro(); abbonamenti = [abb({ cancel_at_period_end: true })];
    await avviso('customer.subscription.updated', { id: 'sub_1', customer: 'cus_1' });
    expect(utente().disdetto).toBeTruthy();
  });
  it('Elimina account chiude l’abbonamento su Stripe; se non ci riesce, l’account resta', async () => {
    const g = await pro(); rotto = true;
    expect((await chiedi('/account/elimina', {}, g)).status).toBe(502);
    expect(utente()).toBeTruthy();
    rotto = false;
    expect((await chiedi('/account/elimina', {}, g)).status).toBe(200);
    expect(chiamate.at(-2)).toMatchObject({ metodo: 'DELETE', strada: 'subscriptions/sub_1' });
    expect(chiamate.at(-1)).toMatchObject({ metodo: 'DELETE', strada: 'customers/cus_1' });   // (1/1) poi via anche il cliente: nome ed email non restano su Stripe
    expect(utente()).toBeFalsy();
  });
  it('Carta e ricevute: apre la pagina di Stripe solo a chi ha pagato con carta', async () => {
    const g = await entra();
    expect((await chiedi('/account/portale', {}, g)).status).toBe(400);
    await chiedi('/account/paga', {}, g);
    expect((await (await chiedi('/account/portale', {}, g)).json()).url).toBe('https://billing.stripe.com/p/1');
  });
});
