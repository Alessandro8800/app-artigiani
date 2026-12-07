// Aiuti per le prove a mano su 127.0.0.x (7/12/2026): await import('/prove/aiuti.js')
// dici(frase)   → mette nelle Conferme la risposta registrata dell'assistente (niente costo)
// conferma(testo) → tocca "Conferma" sulla carta che contiene quel testo e restituisce l'avviso
const aspetta = ms => new Promise(r => setTimeout(r, ms));
if (!/^127\.0\.0\.\d+$/.test(location.hostname)) throw new Error('Solo sul computer (127.0.0.x)');
const REG = (await (await fetch('/tests/voci-registrate.json')).json()).risposte;
window.aspetta = aspetta;
window.dici = async f => {
  if (!REG[f]) return 'frase non registrata: ' + f;
  aggiungiVoceInbox(f, JSON.parse(JSON.stringify(REG[f]))); await aspetta(300); return 'ok';
};
window.apriConferme = async () => {
  [...document.querySelectorAll('button')].find(b => b.offsetParent && b.textContent.trim().startsWith('Conferme'))?.click();
  await aspetta(600);
};
const carta = t => [...document.querySelectorAll('.inbox-card')].find(c => c.offsetParent && !c.classList.contains('exit-ok') && !c.classList.contains('exit-no') && c.textContent.includes(t));
window.conferma = async t => {
  await apriConferme();
  const c = carta(t); if (!c) return 'carta non trovata: ' + t;
  const testo = c.innerText.replace(/\n+/g, ' | ');
  c.querySelector('.inbox-btn-ok')?.click(); await aspetta(800);
  return testo + '  →  ' + $('avviso-testo').textContent;
};
window.chiudiFogli = () => document.querySelectorAll('.foglio-sfondo:not([hidden]) .chiudi').forEach(x => x.offsetParent && x.click());
