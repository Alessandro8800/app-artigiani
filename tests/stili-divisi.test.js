// (19/12) Gli stili sono divisi in 8 file: l'ordine conta (vince la regola scritta più in basso).
// index.html (l'app) e stili.css (le pagine di prova) devono caricarli tutti, nello stesso ordine.
import { it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const leggi = f => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
const dallApp = [...leggi('index.html').matchAll(/<link rel="stylesheet" href="\.\/css\/([^"]+)">/g)].map(m => m[1]);
const dalleProve = [...leggi('public/css/stili.css').matchAll(/@import "\.\/([^"]+)";/g)].map(m => m[1]);
const suDisco = fs.readdirSync(path.join(process.cwd(), 'public/css')).filter(f => /^\d\d-.*\.css$/.test(f)).sort();

it('l\'app carica tutti i file di stile, in ordine', () => {
  expect(dallApp).toEqual(suDisco);
});
it('stili.css (per le prove) li carica nello stesso ordine', () => {
  expect(dalleProve).toEqual(suDisco);
});
