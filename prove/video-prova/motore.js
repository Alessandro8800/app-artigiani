// Motore comune dei video di prova. Ogni cosa è un'animazione lunga 15 secondi sullo stesso orologio:
// così si può fermare, far ripartire e saltare a un secondo preciso (vaiA).
const DURA = 15, MORBIDO = 'cubic-bezier(.2, .8, .2, 1)', SCATTO = 'cubic-bezier(.3, 1.4, .5, 1)', DRITTO = 'linear', DENTRO = 'cubic-bezier(.6, 0, .2, 1)';
const el = id => document.getElementById(id);
const palco = () => el('palco');
function an(e, passi) {
  const k = passi.map(([t, stile, curva]) => ({ offset: Math.min(1, Math.max(0, t / DURA)), easing: curva || MORBIDO, ...stile }));
  if (k[0].offset > 0) k.unshift({ ...k[0], offset: 0 });
  if (k[k.length - 1].offset < 1) k.push({ ...k[k.length - 1], offset: 1 });
  return e.animate(k, { duration: DURA * 1000, iterations: Infinity, fill: 'both' });
}
const GIU = { opacity: 0, transform: 'translateY(16px)' }, SU = { opacity: 1, transform: 'none' }, VIA = { opacity: 0, transform: 'translateY(-12px)' };
// una scritta che entra una parola alla volta
function scritta(id, da, a, passo = .11) {
  const p = typeof id === 'string' ? el(id) : id;
  const parole = [...p.childNodes].filter(n => n.nodeType === 3).flatMap(n => { const s = n.textContent.split(' ').filter(Boolean).map((w, i, tutte) => { const b = document.createElement('b'); b.textContent = w + (i < tutte.length - 1 ? ' ' : ''); return b; }); n.replaceWith(...s); return s; });
  parole.forEach((b, i) => an(b, [[da + i * passo, GIU], [da + i * passo + .4, SU], [a, SU], [a + .3, VIA]]));
  return p;
}
// un blocco intero che entra e poi esce
function entra(e, da, a, daDove = GIU, curva) { e = typeof e === 'string' ? el(e) : e; return an(e, [[da, daDove, curva], [da + .45, SU], [a, SU], [a + .3, VIA]]); }
// un ritaglio vero di una schermata. Misure della schermata in punti (larga 410, alta 842); largo = larghezza sul palco.
function ritaglio({ foto, x = 0, y, w = 410, h, largo, sx, su, raggio = 8, ombra = true }) {
  const d = document.createElement('div'), f = largo / w;
  d.className = 'ritaglio' + (ombra ? ' ombra' : '');
  Object.assign(d.style, { width: largo + 'px', height: h * f + 'px', left: sx + 'px', top: su + 'px', borderRadius: raggio + 'px', backgroundImage: `url(../pagina-presentazione/img/${foto}.jpg)`, backgroundSize: 410 * f + 'px auto', backgroundPosition: `${-x * f}px ${-y * f}px` });
  palco().appendChild(d); return d;
}
// un numero che sale (o scende) tra due secondi
const conti = [];
const punti = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
function conta(e, da, a, n0, n1, dopo = ' €') { conti.push({ e: typeof e === 'string' ? el(e) : e, da, a, n0, n1, dopo }); }
// il cartello finale
function finale(frase, da = 13.1) {
  const f = document.createElement('div'); f.className = 'fine';
  f.innerHTML = '<h1><svg viewBox="0 0 24 24" fill="none" stroke="#7fd49a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9M12 9c0-4 3-6 7-6 0 4-3 6-7 6ZM12 14c0-3-2-5-6-5 0 3 2 5 6 5Z"/></svg>Dimmelo</h1><p></p><span>Provala gratis · link nel profilo</span>';
  f.querySelector('p').textContent = frase; palco().appendChild(f);
  an(f, [[da, { opacity: 0 }], [da + .35, { opacity: 1 }], [14.85, { opacity: 1 }], [15, { opacity: 0 }]]);
  [...f.children].forEach((c, i) => an(c, [[da + .25 + i * .18, { opacity: 0, transform: 'translateY(18px) scale(.96)' }, SCATTO], [da + .7 + i * .18, { opacity: 1, transform: 'none' }], [14.85, { opacity: 1, transform: 'none' }]]));
}
// da chiamare per ultima: orologio, comandi, misura del palco
function parti(prossimo) {
  const orologio = an(palco(), [[0, { outlineOffset: '0px' }], [15, { outlineOffset: '0px' }]]);
  (function giro() { const t = ((orologio.currentTime || 0) % (DURA * 1000)) / 1000; for (const c of conti) { const p = Math.max(0, Math.min(1, (t - c.da) / (c.a - c.da))), m = 1 - Math.pow(1 - p, 3); c.e.textContent = punti(c.n0 + (c.n1 - c.n0) * m) + c.dopo; } requestAnimationFrame(giro); })();
  const adatta = () => palco().style.setProperty('--zoom', Math.min((innerHeight - 70) / 640, innerWidth / 360).toFixed(3));
  addEventListener('resize', adatta); adatta();
  const tutte = () => document.getAnimations();
  const c = document.createElement('div'); c.className = 'comandi';
  c.innerHTML = '<a href="index.html">Tutti</a><button type="button" id="capo">Da capo</button><button type="button" id="ferma">Ferma</button>' + (prossimo ? `<a href="${prossimo}">Il prossimo</a>` : '') + '<span>P: nasconde i tasti</span>';
  document.body.appendChild(c);
  el('capo').onclick = () => tutte().forEach(a => { a.currentTime = 0; a.play(); });
  el('ferma').onclick = e => { const ferme = e.target.textContent === 'Riparti'; tutte().forEach(a => ferme ? a.play() : a.pause()); e.target.textContent = ferme ? 'Ferma' : 'Riparti'; };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'p') document.body.classList.toggle('pulito'); });
  window.vaiA = s => tutte().forEach(a => { a.pause(); a.currentTime = s * 1000; });
}
