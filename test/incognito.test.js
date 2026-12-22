'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/incognito.js');

const schoon = (t, o) => I.analyseer(t, o).tekst;
const gelijk = (gevallen) => { for (const [invoer, uit] of gevallen) assert.equal(schoon(invoer), uit, invoer); };

test('contactgegevens', () => gelijk([
  ['Mail s.devries@example.nl.', 'Mail [EMAIL_1].'],
  ['Bel 06-12345678 of +31 6 1234 5678.', 'Bel [TELEFOON_1] of [TELEFOON_1].'],
  ['Kantoor: (040) 123 45 67', 'Kantoor: [TELEFOON_1]'],
  ['Kantoor: +31 (0)40 123 45 67', 'Kantoor: [TELEFOON_1]'],
  ['bel +32 470 12 34 56 even', 'bel [TELEFOON_1] even'],
  ['zie https://www.linkedin.com/in/iemand.', 'zie [LINK_1].'],
  ['volg @sannedv vandaag', 'volg [GEBRUIKER_1] vandaag'],
  ['vanaf 192.168.1.20 ingelogd', 'vanaf [IP_1] ingelogd'],
]));

test('nummers', () => gelijk([
  ['bsn 111222333 graag', 'bsn [BSN_1] graag'],
  ['het getal 111222333 los', 'het getal [BSN_1] los'],
  ['BSN: 123456789', 'BSN: [BSN_1]'],
  ['naar NL91 ABNA 0417 1643 00 t.n.v. J. Bakker', 'naar [REKENING_1] t.n.v. [PERSOON_1]'],
  ['kaart 4111 1111 1111 1111 geldig', 'kaart [KAART_1] geldig'],
  ['auto met G-123-BB erop', 'auto met [KENTEKEN_1] erop'],
  ['kenteken 12abc3 staat er', 'kenteken [KENTEKEN_1] staat er'],
  ['Klantnummer: 4471-A en polisnr. 99812', 'Klantnummer: [NUMMER_1] en polisnr. [NUMMER_2]'],
  ['geboren op 12 maart 1984 in', 'geboren op [GEBOORTEDATUM_1] in'],
  ['Geboortedatum: 12-03-1984', 'Geboortedatum: [GEBOORTEDATUM_1]'],
]));

test('adressen', () => gelijk([
  ['Kerkstraat 12a, 5611 AB Eindhoven', '[ADRES_1], [WOONPLAATS_1]'],
  ['Ik woon in de Kerkstraat.', 'Ik woon in de [ADRES_1].'],
  ['Op Jan van Galenstraat 5-2 is het', 'Op [ADRES_1] is het'],
  ['Laan van Meerdervoort 100 dus', '[ADRES_1] dus'],
  ["5211AB 's-Hertogenbosch", '[WOONPLAATS_1]'],
  ['Postbus 90', '[ADRES_1]'],
]));

test('namen en verwijzingen naar dezelfde persoon', () => gelijk([
  ['Sanne de Vries belde. Later mailde Sanne. Mevrouw De Vries wacht.', '[PERSOON_1] belde. Later mailde [PERSOON_1_VOORNAAM]. Mevrouw [PERSOON_1_ACHTERNAAM] wacht.'],
  ['Beste Xiu,\n\ntekst', 'Beste [PERSOON_1],\n\ntekst'],
  ['Geachte heer/mevrouw Jansen,', 'Geachte heer/mevrouw [PERSOON_1],'],
  ['Met vriendelijke groet,\n\nXiomara Quist', 'Met vriendelijke groet,\n\n[PERSOON_1]'],
  ['prof. dr. A.B. van den Heuvel sprak', 'prof. dr. [PERSOON_1] sprak'],
  ['hoi sanne, alles goed? groetjes, piet', 'hoi [PERSOON_1], alles goed? groetjes, [PERSOON_2]'],
  ["Dat is Kees' fiets en Sanne's jas", "Dat is [PERSOON_1]' fiets en [PERSOON_2]'s jas"],
  ['Naam: Ngozi Okafor', 'Naam: [PERSOON_1]'],
  ['Ik sprak Jan Willem de Boer en Fatima El Amrani.', 'Ik sprak [PERSOON_1] en [PERSOON_2].'],
  ['Jan Smit en Piet Smit; Smit belde.', '[PERSOON_1] en [PERSOON_2]; [PERSOON_3] belde.'],
  ['Klant Van den Broek is boos.', 'Klant [PERSOON_1] is boos.'],
  ['Van Dijk was ziek.', '[PERSOON_1] was ziek.'],
  ['mw. A.M. Verhagen-de Wit; mevrouw Verhagen', 'mw. [PERSOON_1]; mevrouw [PERSOON_1_ACHTERNAAM]'],
  ['de burgemeester van Den Haag', 'de burgemeester van Den Haag'],
  ['S. de Vries is Sanne de Vries', '[PERSOON_1] is [PERSOON_1]'],
]));

test('laat gewone tekst met rust', () => {
  for (const t of [
    'In 2025 AI gebruiken kost € 12.500,00 per jaar.',
    'Beste collega’s,\n\nMorgen om 14:30 overleg. Wil je versie 2.10.3 testen?',
    'Geachte heer, mevrouw,',
    'Mark de datum niet. Wil je dat doen? Max 20 stuks.',
    'Neem vitamine C. Daarna rust. Zie artikel 5.1.2.',
    'De factuur is betaald en het dossier is gesloten.',
    'Met vriendelijke groet,\nTeam',
  ]) assert.equal(schoon(t), t);
});

test('overige datums staan standaard uit', () => {
  assert.equal(schoon('op 3 mei 2024 dus'), 'op 3 mei 2024 dus');
  assert.equal(schoon('op 3 mei 2024 dus', { categorieen: { DATUM: true } }), 'op [DATUM_1] dus');
});

test('twijfelgevallen worden gemeld, niet verborgen', () => {
  const r = I.analyseer('Ze werkt bij Philips in Eindhoven, ref 88123456.');
  assert.deepEqual(r.twijfel, ['Philips', 'Eindhoven', '88123456']);
  assert.deepEqual(I.analyseer('Roos belde. In het Catharina Ziekenhuis. Wil je?').twijfel, ['Roos', 'Catharina Ziekenhuis']);
  const r2 = I.analyseer('Ze werkt bij Philips. PHILIPS is groot.', { eigen: [{ tekst: 'Philips', cat: 'ORGANISATIE' }] });
  assert.equal(r2.tekst, 'Ze werkt bij [ORGANISATIE_1]. [ORGANISATIE_1] is groot.');
});

test('eigen keuzes gaan voor', () => {
  const r = I.analyseer('Sanne belt Piet.');
  const keuzes = new Map([[r.items[0].sleutel, false]]);
  assert.equal(schoon('Sanne belt Piet.', { keuzes }), 'Sanne belt [PERSOON_1].');
});

test('een gekopieerde code verandert nooit van betekenis', () => {
  const geheugen = I.nieuwGeheugen();
  I.onthoud(geheugen, I.analyseer('Sanne belt Piet.', { geheugen }));
  const r = I.analyseer('Karin belt Piet.', { geheugen });
  assert.equal(r.tekst, '[PERSOON_3] belt [PERSOON_2].');
  I.onthoud(geheugen, r);
  assert.equal(I.zetTerug('[PERSOON_1] [PERSOON_2] [PERSOON_3]', geheugen.waarden).tekst, 'Sanne Piet Karin');
});

test('codes die al in de tekst staan worden niet hergebruikt', () => {
  assert.equal(schoon('[PERSOON_1] kent Sanne.'), '[PERSOON_1] kent [PERSOON_2].');
});

test('terugzetten', () => {
  const r = I.analyseer('Sanne de Vries, 06-12345678');
  const t = I.zetTerug('Beste [PERSOON_1_VOORNAAM], mevrouw PERSOON\\_1\\_ACHTERNAAM, **[persoon_1]** op TELEFOON_1. [EMAIL_9] persoon 1', r.waarden);
  assert.equal(t.tekst, 'Beste Sanne, mevrouw De Vries, **Sanne de Vries** op 06-12345678. [EMAIL_9] persoon 1');
  assert.deepEqual(t.onbekend, ['[EMAIL_9]']);
});

test('heen en terug laat de tekst inhoudelijk gelijk', () => {
  const t = 'Piet Bakker woont op Kerkstraat 1, 5611 AB Eindhoven. Mail piet@example.nl.';
  const r = I.analyseer(t);
  assert.equal(I.zetTerug(r.tekst, r.waarden).tekst, t);
});

test('grote en vijandige invoer blijft vlot', () => {
  for (const t of ['Sanne de Vries uit de Kerkstraat 5 belde 0612345678. '.repeat(2000), 'A'.repeat(50000), 'Aa '.repeat(20000), '1 '.repeat(30000), 'a.'.repeat(30000), 'de van '.repeat(10000), 'A.'.repeat(20000), 'A-'.repeat(20000)]) {
    const s = performance.now();
    I.analyseer(t);
    const ms = performance.now() - s;
    assert.ok(ms < 3000, `${t.slice(0, 12)}: ${ms | 0} ms`);
  }
});
