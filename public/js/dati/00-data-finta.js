// DATA FINTA, solo per le prove su 127.0.0.x (4/12/2026).
// http://127.0.0.1:5173/?oggi=2027-01-08  → l'app parte come se oggi fosse l'8 gennaio 2027 (alle 8:00, o &ora=14:30).
// Durante una prova: dataFinta.vaiA('2027-01-09', '18:00') sposta l'orologio e aggiorna "oggi" senza ricaricare.
// Su qualsiasi altro indirizzo (il telefono, localhost) questo file non fa niente.
(() => {
  if (!/^127\.0\.0\.\d+$/.test(location.hostname)) return;   // 127.0.0.1, 127.0.0.2 ...: solo il computer
  const Vera = Date;
  let scarto = 0;
  class DataFinta extends Vera {
    constructor(...a) { if (a.length) super(...a); else super(Vera.now() + scarto); }
    static now() { return Vera.now() + scarto; }
  }
  window.Date = DataFinta;
  const metti = (giorno, ora = '08:00') => { scarto = new Vera(`${giorno}T${ora}:00`).getTime() - Vera.now(); };
  const q = new URLSearchParams(location.search);
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('oggi') || '')) metti(q.get('oggi'), /^\d{2}:\d{2}$/.test(q.get('ora') || '') ? q.get('ora') : '08:00');
  window.dataFinta = {
    vaiA(giorno, ora) {
      metti(giorno, ora);
      if (typeof aggiornaOggi === 'function') aggiornaOggi();   // "oggi" giusto, come al rientro nell'app
      return new Date().toISOString().slice(0, 16);
    },
    vera: () => scarto === 0,
  };
})();
