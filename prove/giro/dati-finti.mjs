// Dati finti "scomodi" condivisi dal giro dei telefoni (giro.mjs) e dalle foto delle schermate (foto.mjs).
// Si possono fissare a un giorno (oggi) perché le foto vengano sempre uguali.
// ---------- Dati finti, apposta "scomodi": nomi lunghi, cifre grandi, tanti lavori lo stesso giorno ----------
export function datiFinti(oggi = new Date()) {
  const g = n => { const d = new Date(oggi); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const clienti = ['Rossi Mario', 'Condominio Villa Bianca dei Giardini Fioriti', 'Bianchi', 'Ferrari Giuseppe e Anna Maria', 'Ditta Neri Costruzioni S.r.l.', 'Gialli', 'Verdi Luca', 'Hotel Bellavista sul Lago'];
  const lavori = [];
  let id = 1;
  const cose = ['taglio prato', 'potatura siepe di lauro lungo tutto il confine nord', 'pulizia giardino', 'trattamento antiparassitario agli olivi', 'semina'];
  for (let i = -20; i <= 25; i++) {
    const quanti = i === 0 ? 4 : i === 3 ? 6 : (i % 3 === 0 ? 1 : 0);
    for (let k = 0; k < quanti; k++) {
      const nome = clienti[(i + 20 + k) % clienti.length];
      lavori.push({ id: id++, nome, data: g(i), ora: `${String(7 + k * 2).padStart(2, '0')}:${k % 2 ? '30' : '00'}`, fatto: i < 0, prezzo: [80, 1250, 45, 15500, 320][k % 5],
        cosa: cose[k % cose.length], dove: k % 2 ? 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto' : 'Via Roma 12' });
    }
  }
  lavori.push({ id: id++, nome: 'Comprare il concime per gli olivi al consorzio agrario', data: g(0), fatto: false, prezzo: 0, memo: true, cosa: 'dal consorzio' });
  lavori.push({ id: id++, nome: 'Chiamare il Belvedere', data: g(1), fatto: false, prezzo: 0, memo: true });
  const pagamenti = [{ nome: 'Rossi Mario', importo: 80, data: g(-15) }, { nome: 'Condominio Villa Bianca dei Giardini Fioriti', importo: 1000, data: g(-10) }];
  const extra = {};
  clienti.forEach((c, i) => { extra[c] = { tel: i % 2 ? '333 1234567' : '', dove: 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto', tipo: i === 4 ? 'Fabbrica' : undefined }; });
  const spese = [{ id: 1, tipo: 'Carburante', importo: 230, data: g(-3) }, { id: 2, tipo: 'Attrezzi', importo: 1890.5, data: g(-8), nota: 'decespugliatore nuovo con lama di ricambio' }];
  const preventivi = [{ id: 1, numero: 1, data: g(-2), clienteNome: 'Hotel Bellavista sul Lago', clienteIndirizzo: 'Lungolago 1', validita: 30, voci: [
    { descrizione: 'Taglio prato 500 m²', importo: 110 }, { descrizione: 'Potatura siepe di lauro lungo tutto il confine con smaltimento del verde', importo: 1350 }], note: '', totale: 1460, iva: 0, stato: 'inviato', inviatoIl: g(-2) }];
  const noteRapide = [{ id: 1, titolo: 'Ricordarsi il concime', testo: 'Comprare il concime per gli olivi e chiedere il prezzo del gasolio agricolo', fatta: false }];
  return { lavori, pagamenti, extra, spese, preventivi, noteRapide };
}
