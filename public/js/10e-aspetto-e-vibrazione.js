// 10e-aspetto-e-vibrazione.js — Tema e colore ricordati, vibrazione, colore della barra del telefono.


// Estrae un indirizzo da testo libero (note vocali) — usata dall'AI quando elabora nuovi clienti
// Tema, colore e grandezza del testo scelti nelle Impostazioni: ora si ricordano (prima si perdevano a ogni apertura)
function ricordaAspetto() { try { localStorage.setItem('aspetto', JSON.stringify({ tema, accento, accentoMio, testo, vibrazione: vibrazioneAttiva, voce: voceRisposte })); } catch (e) {} }
// (7/12) Colore "Altro": dal colore della tavolozza ("hsl(h, s%, l%)" o un grigio "#rrggbb") teniamo tinta, vivacità
// e luce, ma la luce resta tra 28 e 45: le scritte bianche sui tasti si leggono sempre (nel tema scuro la decide l'app)
function accentoDaColore(c) {
  let h = 0, s = 0, l = 30;
  const m = String(c).match(/hsl\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/);
  if (m) { h = +m[1]; s = +m[2]; l = +m[3]; }
  else if (/^#[0-9a-f]{6}$/i.test(c)) {
    const n = parseInt(c.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    l = (max + min) / 2 * 100;
    if (d) { s = d / (1 - Math.abs(max + min - 1)) * 100; h = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
  }
  return [Math.round(h), Math.round(s), Math.round(Math.min(45, Math.max(28, l)))];
}
// Vibrazione leggera e breve (Fatto, Pagato, Elimina, pressione lunga). Si spegne da Impostazioni → Vibrazione.
function vibra(ms = 12) { if (vibrazioneAttiva && navigator.vibrate) navigator.vibrate(ms); }
// Due colpi brevi = fatto, pagato (come la conferma dei telefoni). Uno più lungo = stai eliminando.
function vibraConferma() { vibra([18, 60, 28]); }
function vibraElimina() { vibra(40); }
try {
  const a = JSON.parse(localStorage.getItem('aspetto') || '{}');
  if (typeof a.vibrazione === 'boolean') vibrazioneAttiva = a.vibrazione;
  if (typeof a.voce === 'boolean') voceRisposte = a.voce;
  if (Array.isArray(a.accentoMio) && a.accentoMio.length === 3) accentoMio = a.accentoMio;
  if (ACCENTI[a.accento] || (a.accento === 'mio' && accentoMio)) accento = a.accento;
  // (7/12) Terracotta e Ottanio tolti: chi li aveva li ritrova come colore "Altro", identici
  else if (a.accento === 'terracotta') { accento = 'mio'; accentoMio = [16, 50, 30]; }
  else if (a.accento === 'ottanio') { accento = 'mio'; accentoMio = [186, 45, 30]; }
  tema = a.tema === 'light' ? 'light' : 'dark';   // (17/12 sera) "Automatico" non c'è più: diventa Scuro
  if (TESTI[a.testo]) { testo = a.testo; document.documentElement.style.fontSize = (TESTI[testo][1] * 100) + '%'; }
} catch (e) {}
document.documentElement.dataset.theme = tema;   // anche se il telefono è in chiaro: si parte da Scuro
applicaAccento();
// (7/12) La barra in alto del telefono prende il colore dello sfondo dell'app (prima era il verde della prima versione)
function coloreBarraTelefono() {
  const m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
  const c = getComputedStyle(document.documentElement).getPropertyValue('--sfondo').trim();
  if (c) m.setAttribute('content', c);
}
coloreBarraTelefono();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', coloreBarraTelefono);
// Tasto Salva: al tocco manda un'onda di luce (solo un effetto, non cambia cosa fa il tasto)
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.salva');
  if (!b || b.disabled) return;
  b.classList.remove('premuto'); void b.offsetWidth; b.classList.add('premuto');
});
