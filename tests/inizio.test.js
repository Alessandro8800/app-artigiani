// (9/12) Per iniziare in due passi: prima i clienti, poi i pagamenti da incassare (niente clienti doppi).
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('Per iniziare', () => {
  it('un nome già presente (anche scritto al contrario) non crea un secondo cliente', () => {
    const r = run(`(() => {
      const pl = lavori.splice(0, Infinity);
      lavori.push({ id: 1, nome: 'Mario Rossi', data: tra(-3), fatto: true, prezzo: 50 });
      presiRubrica = []; daIncassare = {};
      const n = prendiClienteInizio('rossi mario', '333 1');
      const conta = clientiConosciuti().filter(c => c.nome === 'Mario Rossi').length;
      lavori.splice(0, Infinity, ...pl); delete extra['Mario Rossi'];
      return [n, conta];
    })()`);
    expect(r).toEqual(['Mario Rossi', 1]);
  });
  it('da incassare: un lavoro "Da prima dell\'app" per chi ha la cifra, nessuno per chi non la ha', () => {
    const r = run(`(() => {
      const pl = lavori.splice(0, Infinity);
      presiRubrica = []; prendiClienteInizio('Luca Bianchi'); prendiClienteInizio('Anna Verdi');
      daIncassare = { 'Luca Bianchi': { importo: '250', da: 'mesi' }, 'Anna Verdi': { importo: '', da: 'poco' } };
      const n = salvaIncassiInizio();
      const fatti = lavori.map(l => [l.nome, l.prezzo, l.iniziale, l.data === tra(-60)]);
      lavori.splice(0, Infinity, ...pl); delete extra['Luca Bianchi']; delete extra['Anna Verdi'];
      return [n, fatti];
    })()`);
    expect(r).toEqual([1, [['Luca Bianchi', 250, true, true]]]);
  });
});

describe('Contatti da file .vcf', () => {
  const leggi = t => run(`JSON.stringify(leggiContatti(${JSON.stringify(t)}))`);
  it('file Samsung: accenti in quoted-printable (anche su due righe) e numero di cellulare', () => {
    const t = 'BEGIN:VCARD\r\nVERSION:2.1\r\nN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;Nicol=C3=\r\n=B2;;;\r\nFN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Nicol=C3=\r\n=B2\r\nTEL;HOME:0438 1111\r\nTEL;CELL:+39 333 1234567\r\nEND:VCARD\r\n';
    expect(JSON.parse(leggi(t))).toEqual([{ nome: 'Nicolò', tel: '+39 333 1234567' }]);
  });
  it('più contatti, senza FN o senza numero; una copia dei dati non è scambiata per contatti', () => {
    const t = 'BEGIN:VCARD\nVERSION:3.0\nN:Rossi;Mario;;;\nitem1.TEL:333 2\nEND:VCARD\nBEGIN:VCARD\nORG:Verde srl;\nEND:VCARD\n';
    expect(JSON.parse(leggi(t))).toEqual([{ nome: 'Mario Rossi', tel: '333 2' }, { nome: 'Verde srl', tel: '' }]);
    expect(run(`eContatti('{"lavori":[]}')`)).toBe(false);
  });
});

describe('Contatto condiviso come testo', () => {
  const da = t => JSON.parse(run(`JSON.stringify(leggiContatti(contattoDaTesto(${JSON.stringify(t)})))`));
  it('nome e numero su due righe, anche con "Nome:" e "Cellulare:" davanti', () => {
    expect(da('Mario Rossi\n+39 333 123 4567')).toEqual([{ nome: 'Mario Rossi', tel: '+39 333 123 4567' }]);
    expect(da('Nome: Nicolò Bianchi\nCellulare: 333-1234567\nmario@esempio.it')).toEqual([{ nome: 'Nicolò Bianchi', tel: '333-1234567' }]);
  });
  it('senza nome non prende niente', () => { expect(da('333 1234567')).toEqual([]); });
});

describe('Ora scritta a mano (sotto le rotelle)', () => {
  it('capisce 6:47, 6.47, 647, 18 e rifiuta le ore impossibili', () => {
    const o = t => run(`oraScritta(${JSON.stringify(t)})`);
    expect([o('6:47'), o('6.47'), o('6 47'), o('647'), o('0647'), o('18'), o('18:5')]).toEqual(['06:47', '06:47', '06:47', '06:47', '06:47', '18:00', '18:05']);
    expect([o('25:00'), o('7:60'), o('ciao'), o('')]).toEqual([null, null, null, null]);
  });
});
