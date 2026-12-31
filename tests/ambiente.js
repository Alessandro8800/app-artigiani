// Ambiente di prova: carica l'app (public/js/) in un ambiente finto, per i test dei calcoli.
// Lo usano tutti i file di test in questa cartella.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// ---------- ambiente finto ----------
function elementoFinto() {
  const f = function () {};
  const p = new Proxy(f, {
    get: (t, k) => {
      if (typeof k === 'symbol') return undefined;
      if (k === 'toString' || k === 'valueOf') return () => '';
      if (k === 'then') return undefined;
      return p;
    },
    set: () => true,
    apply: () => p,
  });
  return p;
}
const documentoFinto = {
  getElementById: () => elementoFinto(),
  querySelector: () => elementoFinto(),
  querySelectorAll: () => [],
  createElement: () => elementoFinto(),
  addEventListener() {},
  removeEventListener() {},
  body: elementoFinto(),
  documentElement: elementoFinto(),
  lastModified: '',
};
// L'ordine di caricamento è quello di index.html (le righe <script src=...> in ordine)
const indice = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
const file = [...indice.matchAll(/<script src="\.\/(js\/[^"]+)"><\/script>/g)].map(m => m[1]);
const codice = file.map(f => fs.readFileSync(path.join(process.cwd(), 'public', f), 'utf8')).join('\n');

let ctx;
export const run = (expr) => vm.runInContext(expr, ctx);

export function avviaAmbiente() {
  ctx = {
    console: { log() {}, warn() {}, error() {}, info() {} },
    TextEncoder, TextDecoder,
    document: documentoFinto,
    navigator: { userAgent: 'test', webdriver: true },   // come le prove dei percorsi: chi non è entrato può segnare (vedi soloLettura)
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { hostname: 'test.local', href: 'http://test.local/' },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    performance: { now: () => Date.now() },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Dexie: class { constructor() {} },
    fetch: () => Promise.reject(new Error('rete spenta nei test')),
    // (24/12) per la copia online: le stesse funzioni che ha il browser
    btoa, atob, TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, Uint8Array,
    history: { replaceState() {}, pushState() {} },
    screen: { width: 390, height: 844 },
    innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {},
    visualViewport: undefined,
    getComputedStyle: () => elementoFinto(),
    speechSynthesis: undefined,
    MutationObserver: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    ResizeObserver: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    IntersectionObserver: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    SpeechRecognition: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    webkitSpeechRecognition: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Image: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Audio: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    FileReader: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Worker: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    AudioContext: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Blob: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    URL: { createObjectURL: () => "", revokeObjectURL() {} },
    Notification: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(codice, ctx, { filename: 'app-artigiani/public/js (concatenati)' });
  // (24/12) Nei test non si è entrati: varrebbero i limiti del gratis (20 clienti, 2 preventivi). Si parte da Pro;
  // i test dei piani (tests/piano.test.js) scelgono loro il piano.
  vm.runInContext("_pianoFinto = 'pro'", ctx);
}

