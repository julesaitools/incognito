/*
 * incognito: herkent persoonsgegevens in (vooral Nederlandse) tekst en vervangt ze door codes.
 * Geen afhankelijkheden, geen netwerk. Werkt in de browser en in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./woorden.js'));
  else root.Incognito = factory(root.IncognitoWoorden);
})(typeof self !== 'undefined' ? self : this, function (W) {
  'use strict';

  /* De sleutel is tegelijk de code in de tekst: [PERSOON_1] */
  const CATEGORIEEN = {
    PERSOON: { naam: 'Namen', aan: true },
    EMAIL: { naam: 'E-mailadressen', aan: true },
    TELEFOON: { naam: 'Telefoonnummers', aan: true },
    ADRES: { naam: 'Straat en huisnummer', aan: true },
    WOONPLAATS: { naam: 'Postcode en plaats', aan: true },
    GEBOORTEDATUM: { naam: 'Geboortedatums', aan: true },
    BSN: { naam: 'BSN', aan: true },
    REKENING: { naam: 'Rekeningnummers', aan: true },
    KAART: { naam: 'Betaalkaarten', aan: true },
    KENTEKEN: { naam: 'Kentekens', aan: true },
    NUMMER: { naam: 'Klant- en dossiernummers', aan: true },
    LINK: { naam: 'Links', aan: true },
    GEBRUIKER: { naam: 'Gebruikersnamen', aan: true },
    IP: { naam: 'IP-adressen', aan: true },
    DATUM: { naam: 'Overige datums', aan: false },
    ORGANISATIE: { naam: 'Organisaties', aan: true },
    PLAATS: { naam: 'Plaatsen', aan: true },
    GEGEVEN: { naam: 'Overig, zelf gekozen', aan: true },
  };

  const LEEG = '\u0000';
  const VOOR = '(?<![\\p{L}\\p{N}_])';
  const NA = '(?![\\p{L}\\p{N}_])';
  const SP = '[ \\t\\u00a0]';
  const re = (bron, vlaggen) => new RegExp(bron, vlaggen || 'gu');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\\/-]/g, (c) => (c === '-' ? '\\x2d' : '\\' + c));
  const cijfers = (s) => s.replace(/\D/g, '');
  const klein = (s) => s.toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ').trim();

  /* ---------- controlegetallen ---------- */

  function elfproef(s) {
    const d = cijfers(s);
    if (d.length !== 9 || /^0+$/.test(d)) return false;
    let som = 0;
    for (let i = 0; i < 8; i++) som += d[i] * (9 - i);
    return (som - d[8]) % 11 === 0;
  }

  function luhn(s) {
    const d = cijfers(s);
    let som = 0;
    for (let i = 0; i < d.length; i++) {
      let n = +d[d.length - 1 - i];
      if (i % 2) { n *= 2; if (n > 9) n -= 9; }
      som += n;
    }
    return som % 10 === 0 && !/^0+$/.test(d);
  }

  function mod97(iban) {
    const s = iban.slice(4) + iban.slice(0, 4);
    let rest = 0;
    for (const c of s) {
      const v = parseInt(c, 36);
      rest = (rest * (v > 9 ? 100 : 10) + v) % 97;
    }
    return rest === 1;
  }

  const IBAN_LENGTE = { NL: 18, BE: 16, DE: 22, FR: 27, GB: 22, ES: 24, IT: 27, LU: 20, AT: 20, CH: 21, PL: 28, PT: 25, IE: 22,
    DK: 18, SE: 24, NO: 15, FI: 18, TR: 26, MA: 28, CZ: 24, HU: 28, RO: 24, GR: 27, BG: 22, HR: 21, SK: 24, SI: 19, EE: 20, LV: 21, LT: 20 };

  /* ---------- vaste patronen ---------- */

  const MAAND = '(?:jan(?:uari)?|feb(?:ruari)?|maart|mrt|apr(?:il)?|mei|juni?|juli?|aug(?:ustus)?|sep(?:t(?:ember)?)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?|january|february|march|may|june|july|august|october)';
  const DATUM = `(?:\\d{1,2}[-/.]\\d{1,2}[-/.](?:\\d{4}|\\d{2})|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:e)?${SP}${MAAND}\\.?(?:${SP}\\d{4})?)(?![\\p{L}\\p{N}])`;
  const CAP = "\\p{Lu}[\\p{L}\\p{M}'’]*(?:-\\p{L}[\\p{L}\\p{M}'’]*)*";
  const STRAAT_LOS = 'straat|laan|plein|gracht|steeg|singel|plantsoen|kade';
  const STRAAT_NR = STRAAT_LOS + '|weg|dreef|hof|pad|dijk|markt|baan|park|ring|wal|veld|akker|erf|hoek|berg|dam|brink|boulevard|allee|oord|burg|straatje|laantje|street|road|avenue';
  const HUISNR = `\\d{1,5}(?:${SP}?-${SP}?(?:\\d{1,4}|\\p{Lu}{1,3})${NA}|\\p{L}${NA}|${SP}(?:bis|hs|huis|\\p{Lu})${NA}(?!\\.))?(?!\\d)`;
  const ADRESWOORD = `(?:\\p{Lu}[\\p{L}'’.-]*|van|der|den|de|het|ten|ter|en|'t)`;

  /* Volgorde is voorrang: wat eerder gevonden is, wordt niet nog eens bekeken. `groep` wijst het te verbergen deel aan. */
  const PATRONEN = [
    ['EMAIL', re(`(?:mailto:)?([\\p{L}\\p{N}._%+'-]{1,64}@[\\p{L}\\p{N}-]{1,63}(?:\\.[\\p{L}\\p{N}-]{1,63})*\\.\\p{L}{2,24})`), { groep: 1 }],
    ['LINK', re(`${VOOR}(?:https?:\\/\\/|www\\.)[^\\s<>"\\u0000]+`, 'giu'), { trim: /[.,;:!?)\]'’]+$/ }],
    ['LINK', re(`${VOOR}(?:[a-z]{2,3}\\.)?(?:linkedin|facebook|instagram|twitter|x|github|tiktok)\\.com\\/[^\\s<>"\\u0000]+`, 'giu'), { trim: /[.,;:!?)\]'’]+$/ }],
    ['NUMMER', re(`${VOOR}NL${SP}?\\d{4}\\.?\\d{2}\\.?\\d{3}\\.?B\\.?\\d{2}${NA}`, 'giu')],
    ['KENTEKEN', re(`kenteken(?:nummer)?${SP}*(?:is|:)?${SP}*((?=[A-Z0-9-]*\\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9]{1,3}-?[A-Z0-9]{2,3}-?[A-Z0-9]{1,3})${NA}`, 'giu'), { groep: 1 }],
    ['KENTEKEN', re(`${VOOR}(?<!-)(?:[A-Z]{2}-\\d{2}-\\d{2}|\\d{2}-\\d{2}-[A-Z]{2}|\\d{2}-[A-Z]{2}-\\d{2}|[A-Z]{2}-\\d{2}-[A-Z]{2}|[A-Z]{2}-[A-Z]{2}-\\d{2}|\\d{2}-[A-Z]{2}-[A-Z]{2}|\\d{2}-[A-Z]{3}-\\d|\\d-[A-Z]{3}-\\d{2}|[A-Z]{2}-\\d{3}-[A-Z]|[A-Z]-\\d{3}-[A-Z]{2}|[A-Z]{3}-\\d{2}-[A-Z]|[A-Z]-\\d{2}-[A-Z]{3}|\\d-[A-Z]{2}-\\d{3}|\\d{3}-[A-Z]{2}-\\d)${NA}(?!-)`)],
    ['BSN', re(`(?:bsn|burgerservicenummer|sofi-?nummer)(?:-?nummer)?${SP}*(?:is|:|=)?${SP}*(\\d(?:[ .-]?\\d){7,8})(?!\\d)`, 'giu'), { groep: 1 }],
    ['NUMMER', re(`${VOOR}(?:(?:klant|dossier|zaak|polis|pati[eë]nt(?:en)?|cli[eë]nt(?:en)?|lidmaatschaps?|personeels|medewerkers?|order|bestel|factuur|student(?:en)?|leerling(?:en)?|paspoort|rijbewijs|identiteitskaart|id-?kaart|id|document|kvk|k\\.v\\.k\\.|btw|referentie|relatie|contract|meld(?:ings)?|aanvraag|verzekerings?|big|agb)(?:${SP}|-)?(?:nummers?|nrs?\\.?|no\\.?|id|code)|kvk|(?:ons|uw)${SP}kenmerk|kenmerk|referentie|paspoort)${SP}*(?:is|:|#|=)?${SP}*#?((?=[A-Z0-9./-]*\\d)[A-Z0-9](?:[A-Z0-9./-]{2,}[A-Z0-9]))${NA}`, 'giu'), { groep: 1 }],
    ['GEBOORTEDATUM', re(`(?:geboren|geboortedatum|geboortedag|geb\\.?(?:${SP}?datum)?|date of birth|born|dob)(?![\\p{L}])[^\\d\\n\\u0000]{0,30}(${DATUM})`, 'giu'), { groep: 1 }],
    ['IP', re(`${VOOR}(?<!\\d\\.)(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)${NA}(?!\\.\\d)`)],
    ['IP', re(`(?<![\\p{L}\\p{N}:])(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}(?![\\p{L}\\p{N}:])|(?<![\\p{L}\\p{N}:])(?:[0-9a-f]{1,4}:){2,6}(?::[0-9a-f]{1,4}){1,5}(?![\\p{L}\\p{N}:])`, 'giu')],
    ['TELEFOON', re(`(?<![\\p{L}\\p{N}+])(?:(?:\\+|00)31[ .\\u00a0-]?(?:\\(0\\)|0)?[ .\\u00a0-]?|\\(?0)[1-9](?:[ .()\\u00a0\\/-]{0,3}\\d){8}(?!\\d)`)],
    ['TELEFOON', re(`(?<![\\p{L}\\p{N}+])(?:\\+|00)[1-9](?:[ .()\\u00a0\\/-]{0,2}\\d){7,13}(?!\\d)`)],
    ['KAART', re(`(?<![\\p{L}\\p{N}])\\d(?:[ -]?\\d){12,18}(?!\\d)`), { test: luhn }],
    ['BSN', re(`(?<![\\p{L}\\p{N}.,€-])(?<!€ )(?:\\d{9}|\\d{4}[. ]\\d{2}[. ]\\d{3}|\\d{3}[. ]\\d{3}[. ]\\d{3})(?![\\p{L}\\p{N}]|[.,-]\\d)`), { test: elfproef }],
    ['DATUM', re(`(?<![\\p{L}\\p{N}.,/-])${DATUM}`, 'giu')],
    ['GEBRUIKER', re(`(?<![\\p{L}\\p{N}._@/])@[\\p{L}\\p{N}_][\\p{L}\\p{N}_.]{1,30}[\\p{L}\\p{N}_]`)],
  ];

  /* ---------- het zoeken zelf ---------- */

  class Vondsten {
    constructor(tekst) { this.tekst = tekst; this.rest = tekst; this.lijst = []; }
    claim(cat, van, tot, extra) {
      const stuk = this.rest.slice(van, tot);
      if (!stuk.trim() || stuk.includes(LEEG)) return false;
      this.lijst.push(Object.assign({ cat, van, tot, tekst: this.tekst.slice(van, tot) }, extra));
      this.leegmaken(van, tot);
      return true;
    }
    leegmaken(van, tot) {
      this.rest = this.rest.slice(0, van) + LEEG.repeat(tot - van) + this.rest.slice(tot);
    }
    /* Elke zoekopdracht kijkt naar een momentopname; claim() bewaakt overlap. */
    zoek(regex) { return Array.from(this.rest.matchAll(regex)); }
  }

  const woordgrens = (term) =>
    (/^[\p{L}\p{N}]/u.test(term) ? '(?<![\\p{L}\\p{N}])' : '') + esc(term).replace(/\s+/g, '\\s+') + (/[\p{L}\p{N}]$/u.test(term) ? '(?![\\p{L}\\p{N}])' : '');

  function zoekIban(v) {
    for (const m of v.zoek(/(?<![\p{L}\p{N}])[A-Z]{2}\d{2}(?=[ .\u00a0-]?[A-Z0-9])/giu)) {
      const lengte = IBAN_LENGTE[m[0].slice(0, 2).toUpperCase()];
      if (!lengte) continue;
      let i = m.index, kaal = '';
      while (i < v.rest.length && kaal.length < lengte && /[A-Z0-9 .\u00a0-]/i.test(v.rest[i])) {
        if (/[A-Z0-9]/i.test(v.rest[i])) kaal += v.rest[i].toUpperCase();
        i++;
      }
      if (kaal.length !== lengte || /[\p{L}\p{N}]/u.test(v.rest[i] || '')) continue;
      /* Een Nederlandse IBAN met een tikfout is nog steeds herleidbaar, dus die gaat ook mee. */
      if (mod97(kaal) || /^NL\d{2}[A-Z]{4}\d{10}$/.test(kaal)) v.claim('REKENING', m.index, i);
    }
  }

  function zoekAdressen(v) {
    const cap = CAP;
    const plaats = `(?:'[st]-?)?${cap}(?:${SP}(?:aan|den|de|der|van|op|en|bij)(?:${SP}(?:den|de|der|het))?${SP}${cap}|${SP}${cap})?`;
    for (const m of v.zoek(re(`${VOOR}([1-9]\\d{3})(${SP}?)(?!SA|SD|SS)([A-Z]{2})${NA}(?:[ \\t,]{1,3}(${plaats}))?`))) {
      /* "in 2025 AI gebruiken" is geen postcode */
      if (!m[4] && m[2] && /^(19|20)/.test(m[1]) && W.GEWOON.has(m[3].toLowerCase())) continue;
      let tot = m.index + m[0].length;
      if (m[4]) {
        const eerste = m[4].split(/\s/)[0].toLowerCase();
        if (W.GEWOON.has(eerste)) tot = m.index + 4 + m[2].length + 2;
        else {
          const laatste = m[4].split(/\s/).pop();
          if (/\s/.test(m[4]) && W.GEWOON.has(laatste.toLowerCase())) tot -= laatste.length + 1;
        }
      }
      v.claim('WOONPLAATS', m.index, tot);
    }
    const straat = (m) => {
      /* Zinsdelen als "Op" of "In de" horen niet bij de straatnaam. */
      let van = m.index, naam = m[0];
      for (;;) {
        const w = naam.match(/^(\S+)\s+(?=\S)/);
        if (!w || !(W.GEWOON.has(w[1].toLowerCase()) || /^\p{Ll}/u.test(w[1])) || /^\d/.test(naam.slice(w[0].length))) break;
        van += w[0].length; naam = naam.slice(w[0].length);
      }
      v.claim('ADRES', van, m.index + m[0].length);
    };
    v.zoek(re(`${VOOR}(?:Laan|Weg|Plein|Hof|Kade|Rue|Avenue)${SP}(?:van|de|der|du|des)${SP}(?:de${SP}|het${SP}|den${SP})?${CAP}(?:${SP}${CAP})?${SP}${HUISNR}`)).forEach(straat);
    v.zoek(re(`${VOOR}(?:${ADRESWOORD}${SP}){0,4}(?:\\p{Lu}[\\p{L}'’-]*(?:${STRAAT_NR})|(?:Oude|Nieuwe|Grote|Kleine|Lange|Korte|Hoge|Lage)?${SP}?(?:Markt|Brink|Dam|Singel|Dijk|Straat|Laan|Weg|Plein|Gracht|Kade|Street|Road|Avenue|Lane))${SP}${HUISNR}`)).forEach(straat);
    v.zoek(re(`${VOOR}(?:${ADRESWOORD}${SP}){0,4}\\p{Lu}[\\p{L}'’-]+(?:${STRAAT_LOS})${NA}`)).forEach(straat);
    for (const m of v.zoek(re(`${VOOR}(?:postbus|antwoordnummer)${SP}\\d{1,6}${NA}`, 'giu'))) v.claim('ADRES', m.index, m.index + m[0].length);
  }

  /* ---------- namen ---------- */

  const TUSSEN_LIJST = ['van der', 'van den', 'van de', 'van het', "van 't", 'van ’t', "in 't", 'in ’t', 'in het', 'in de', 'op de', 'op den', "op 't", 'op ’t', 'op het', 'uit de', 'uit den', 'uit het',
    'aan de', 'aan den', 'von der', 'de la', 'van', 'von', 'de', 'den', 'der', 'ten', 'ter', 'te', 'el', 'al', 'ben', 'bin', 'di', 'da', 'dos', 'du', 'le', 'la', "'t", '’t'];
  const TUSSEN = '(?:' + TUSSEN_LIJST.map((t) => t.replace(/\p{L}/u, (c) => `[${c}${c.toUpperCase()}]`).replace(/ (\p{L})/u, (_, c) => ` [${c}${c.toUpperCase()}]`)).join('|') + ')';
  const SURN = `(?:${TUSSEN}${SP})?${CAP}`;
  const INIT = `(?:(?:\\p{Lu}|Th|Chr|Ph|IJ)\\.${SP}?){1,5}`;
  const NAAM = `(?:${INIT})?${SURN}(?:${SP}${SURN}){0,3}`;
  const TITEL = `(?:[Dd]e${SP}heer|[Hh]eer|DHR\\.?|[Dd]hr\\.?|[Mm]evrouw|[Mm]evr\\.?|[Mm]w\\.?|[Mm]eneer|[Mm]ijnheer|[Dd]rs?\\.?|[Mm]r\\.?|[Ii]ng\\.?|[Ii]r\\.?|[Pp]rof\\.?|[Pp]rofessor|[Dd]okter|[Jj]uf|[Mm]eester|[Mm]rs\\.?|Ms\\.?|[Oo]om|[Tt]ante|[Oo]pa|[Oo]ma)`;
  const TUSSEN_BEGIN = re(`^${TUSSEN}${SP}`, 'u');

  const isVoornaam = (w) => W.VOORNAMEN.has(w.toLowerCase()) || (/-/.test(w) && w.toLowerCase().split('-').every((d) => W.VOORNAMEN.has(d)));
  const isGewoon = (w) => W.GEWOON.has(w.toLowerCase().replace(/’/g, "'"));

  /* Haalt gewone woorden en een bezits-s van het eind af; geeft null als er geen naam overblijft. */
  function opschonen(naam) {
    let s = naam.replace(/['’]s?$/u, '');
    for (;;) {
      const m = s.match(/^(.*?)[ \t\u00a0]*(\S+)$/su);
      if (!m) return null;
      const kaal = m[2];
      if (isGewoon(kaal) || (m[1] && /^\p{Ll}/u.test(kaal))) { s = m[1]; if (!s) return null; continue; }
      return s;
    }
  }

  function ontleed(naam, hint) {
    const init = naam.match(re(`^${INIT}`, 'u'));
    if (init) {
      const last = naam.slice(init[0].length);
      return { voor: init[0].trim(), achter: last, initialen: true };
    }
    if (hint === 'voor') return { voor: naam, achter: '' };
    if (hint === 'achter') return { voor: '', achter: naam };
    const delen = naam.split(/[ \t\u00a0]+/);
    if (delen.length === 1) return isVoornaam(delen[0]) && hint !== 'titel' ? { voor: naam, achter: '' } : { voor: '', achter: naam };
    if (TUSSEN_BEGIN.test(naam) && !isVoornaam(delen[0])) return { voor: '', achter: naam };
    let n = 1;
    while (n < delen.length - 1 && isVoornaam(delen[n])) n++;
    return { voor: delen.slice(0, n).join(' '), achter: delen.slice(n).join(' ') };
  }

  const zinsbegin = (tekst, i) => /(?:^|[.!?:;\n\r•*"“”‘(\[-])[\s"'“‘*•-]*$/u.test(tekst.slice(Math.max(0, i - 12), i)) || i === 0;

  function zoekNamen(v) {
    const pak = (van, ruw, hint) => {
      const naam = opschonen(ruw);
      if (!naam) return;
      const zonderInit = naam.replace(re(`^${INIT}`, 'u'), '');
      if (!zonderInit || /^(?:\p{Lu}\.)+$/u.test(naam)) return;
      const eerste = zonderInit.split(/\s/)[0];
      if (isGewoon(eerste) && !TUSSEN_BEGIN.test(zonderInit) && !isVoornaam(eerste)) return;
      const deel = ontleed(naam, hint);
      if (!deel.voor && !deel.achter) return;
      v.claim('PERSOON', van, van + naam.length, { persoon: deel });
    };
    const groep = (regex, hint) => {
      for (const m of v.zoek(regex)) m.indices.forEach((r, i) => { if (i && r) pak(r[0], m[i], typeof hint === 'function' ? hint(m) : hint); });
    };

    groep(re(`${VOOR}(?:[Vv]oornaam|[Rr]oepnaam)${SP}*:${SP}*(${CAP}(?:${SP}${CAP}){0,2})`, 'dgu'), 'voor');
    groep(re(`${VOOR}(?:[Aa]chternaam|[Mm]eisjesnaam)${SP}*:${SP}*(${SURN}(?:${SP}${CAP})?)`, 'dgu'), 'achter');
    groep(re(`${VOOR}(?:(?:[Vv]olledige${SP})?[Nn]aam|[Cc]ontactpersoon|[Pp]ati[eë]nt|[Cc]li[eë]nt|[Kk]lant|[Ww]erknemer|[Mm]edewerker|[Aa]fzender|[Aa]anvrager|[Ll]eerling|[Ss]tudent|Van|Aan|Cc|CC|From|To|Name)${SP}*:${SP}*(${NAAM})`, 'dgu'));
    groep(re(`(?:[Tt]\\.?n\\.?v\\.?|[Tt]\\.?a\\.?v\\.?|[Mm]ijn${SP}naam${SP}is|[Mm]y${SP}name${SP}is|[Ii]k${SP}heet|genaamd|heet)${SP}*:?${SP}*(${NAAM})`, 'dgu'));
    groep(re(`${VOOR}(?:${TITEL}${SP})+(${NAAM})`, 'dgu'), 'titel');

    const GROET = '(?:[Bb]este|[Hh]oi|[Hh]allo|[Hh]ey|[Hh]i|[Hh]a|[Dd]ag|[Ll]ieve|[Gg]eachte|[Gg]oedemorgen|[Gg]oedemiddag|[Gg]oedenavond|[Dd]ear|[Hh]ello)';
    groep(re(`${VOOR}${GROET}${SP}(${NAAM})(?:${SP}?(?:en|&|and|,)${SP}(${NAAM}))?(?=${SP}*(?:[,!.\\n\\r]|$))`, 'dgu'));

    const AFSLUITER = '(?:[Gg]roet(?:en|jes)?|GROET|[Gg]r\\.?|[Mm]vg|MVG|[Hh]oogachtend|[Ll]iefs|[Rr]egards|[Ss]incerely|[Bb]edankt|[Dd]ank)';
    groep(re(`${VOOR}${AFSLUITER}(?:${SP}[\\p{Ll} ]{0,20})?[,.!]?(?:[ \\t]*[\\r\\n]+[ \\t]*|${SP})(${NAAM})(?=[ \\t]*(?:[\\r\\n,|]|$))`, 'dgu'));

    /* Zonder hoofdletters: alleen in aanhef en afsluiting, en alleen bekende voornamen. */
    for (const m of v.zoek(re(`${VOOR}(?:beste|hoi|hallo|hey|hi|ha|dag|lieve|groet(?:en|jes)?|gr\\.?|mvg|liefs)(?:${SP}van)?[,!]?\\s+(\\p{Ll}{2,})(?=\\s*(?:[,!.\\n]|$))`, 'dgiu'))) {
      if (isVoornaam(m[1]) && !isGewoon(m[1])) v.claim('PERSOON', m.indices[1][0], m.indices[1][1], { persoon: { voor: m[1], achter: '' } });
    }

    for (const m of v.zoek(re(`${VOOR}${INIT}${SURN}(?:${SP}?-${SP}?${SURN})?`))) {
      if (/^[NB]\.V\./.test(m[0])) continue;
      pak(m.index, m[0]);
    }

    /* "Van den Broek", "De Jong". Een kleine letter bij den/der, want "van Den Haag" is een plaats. */
    const metTussenvoegsel = () => {
      groep(re(`${VOOR}([Vv]an${SP}(?:den|der)${SP}${CAP})`, 'dgu'), 'achter');
      for (const t of v.zoek(re(`${VOOR}(?:[Dd]e|[Vv]an(?:${SP}(?:de|het))?)${SP}(${CAP})`))) {
        if (W.NA_TUSSENVOEGSEL.has(t[1].toLowerCase())) pak(t.index, t[0], 'achter');
      }
    };

    /* Bekende voornamen, met eventuele achternaam */
    const reeks = re(`${VOOR}${CAP}`);
    let m;
    while ((m = reeks.exec(v.rest))) {
      const woord = m[0].replace(/['’]s?$/u, '');
      if (!isVoornaam(woord)) {
        if (W.ACHTERNAMEN.has(woord.toLowerCase())) pak(m.index, m[0], 'achter');
        continue;
      }
      const vol = re(`${CAP}(?:${SP}${SURN}){0,3}`, 'yu');
      vol.lastIndex = m.index;
      const lang = woord === m[0] ? vol.exec(v.rest)[0] : woord;
      const naam = opschonen(lang);
      if (!naam) continue;
      if (W.INSTELLING.has(naam.split(/\s/).pop().toLowerCase())) { reeks.lastIndex = m.index + naam.length; continue; }
      const alleen = !/\s/.test(naam);
      if (alleen && (isGewoon(woord) || (W.DUBBELZINNIG.has(woord.toLowerCase()) && zinsbegin(v.tekst, m.index)))) continue;
      if (alleen && woord === woord.toUpperCase() && woord.length < 4) continue; /* afkortingen als KIM, TIM */
      if (v.claim('PERSOON', m.index, m.index + naam.length, { persoon: ontleed(naam, alleen ? 'voor' : undefined) })) reeks.lastIndex = m.index + naam.length;
    }
    metTussenvoegsel();
  }

  /* Welke vermeldingen horen bij dezelfde persoon? */
  function koppelPersonen(v) {
    const personen = [];
    const alle = () => v.lijst.filter((x) => x.cat === 'PERSOON');
    const vol = (d) => d.voor && d.achter;
    const letter = (s) => klein(s)[0];

    const plaats = (x) => {
      const d = x.persoon;
      let kandidaten;
      if (vol(d)) {
        kandidaten = personen.filter((p) => klein(p.achter) === klein(d.achter) &&
          (klein(p.voor) === klein(d.voor) || ((p.initialen || d.initialen) && letter(p.voor) === letter(d.voor))));
        const exact = kandidaten.filter((p) => klein(p.voor) === klein(d.voor));
        if (exact.length) kandidaten = exact;
      } else if (d.voor) kandidaten = personen.filter((p) => klein(p.voor) === klein(d.voor) || (p.achter && !p.initialen && klein(p.voor).split(' ')[0] === klein(d.voor)));
      else {
        /* "Mevrouw Verhagen" kan "Verhagen-de Wit" zijn */
        kandidaten = personen.filter((p) => klein(p.achter) === klein(d.achter));
        if (!kandidaten.length) kandidaten = personen.filter((p) => klein(p.achter).split(/\s?-\s?/).includes(klein(d.achter)));
      }
      let p = kandidaten.length === 1 ? kandidaten[0] : null;
      if (!p && !vol(d)) p = kandidaten.find((k) => !vol(k)) || null;
      if (!p) { p = { voor: d.voor, achter: d.achter, initialen: !!d.initialen }; personen.push(p); }
      else if (p.initialen && vol(d) && !d.initialen) { p.voor = d.voor; p.initialen = false; }
      x.groep = p;
    };
    const eerstDeVolledige = (a, b) =>
      (vol(b.persoon) ? 1 : 0) - (vol(a.persoon) ? 1 : 0) || (a.persoon.initialen ? 1 : 0) - (b.persoon.initialen ? 1 : 0) || a.van - b.van;
    alle().sort(eerstDeVolledige).forEach(plaats);

    /* Losse vermeldingen verderop: "Jansen belde terug" */
    for (const p of personen.slice()) {
      for (const [deel, soort] of [[p.achter, 'achter'], [p.initialen ? '' : p.voor, 'voor']]) {
        if (!deel || deel.length < 2) continue;
        const vormen = new Set([deel]);
        if (soort === 'achter') {
          const kern = deel.replace(TUSSEN_BEGIN, '');
          if (kern.length > 2 && !isGewoon(kern)) vormen.add(kern);
        }
        for (const vorm of vormen) {
          if (isGewoon(vorm)) continue;
          const patroon = woordgrens(vorm).replace(/^(\(\?<![^)]*\))(\p{L})/u, (_, a, c) => `${a}[${c.toLowerCase()}${c.toUpperCase()}]`);
          for (const m of v.zoek(re(patroon))) {
            if (/^\p{Ll}/u.test(m[0]) && !TUSSEN_BEGIN.test(m[0])) continue;
            const x = { persoon: { voor: soort === 'voor' ? deel : '', achter: soort === 'achter' ? deel : '' } };
            if (v.claim('PERSOON', m.index, m.index + m[0].length, x)) plaats(v.lijst[v.lijst.length - 1]);
          }
        }
      }
    }

    for (const x of alle()) {
      const p = x.groep;
      x.waarde = (p.voor + ' ' + p.achter).trim();
      x.deel = vol(p) && !vol(x.persoon) ? (x.persoon.voor ? 'VOORNAAM' : 'ACHTERNAAM') : '';
      x.delen = vol(p) ? { VOORNAAM: p.voor, ACHTERNAAM: p.achter[0].toUpperCase() + p.achter.slice(1) } : null;
    }
  }

  /* ---------- twijfelgevallen ---------- */

  function zoekTwijfel(v) {
    const uit = [];
    for (const m of v.zoek(re(`${VOOR}${CAP}(?:${SP}(?:(?:${TUSSEN}|&|en)${SP})?${CAP}){0,4}`))) {
      let van = m.index, s = m[0], geknipt = false;
      for (;;) {
        const w = s.match(/^(\S+)\s+/);
        if (!w || !isGewoon(w[1])) break;
        van += w[0].length; s = s.slice(w[0].length); geknipt = true;
      }
      s = opschonen(s);
      if (!s || s.length < 2) continue;
      const naamachtig = W.DUBBELZINNIG.has(s.toLowerCase()) && !W.STIL.has(s.toLowerCase());
      if (!/\s/.test(s) && ((!geknipt && !naamachtig && zinsbegin(v.tekst, van) && !/\p{Lu}.*\p{Lu}/u.test(s)) || isGewoon(s))) continue;
      uit.push({ van, tot: van + s.length, tekst: v.tekst.slice(van, van + s.length) });
    }
    for (const m of v.zoek(/(?<![\p{L}\p{N}€$.,])(?<![€$] ?)(?:\p{Lu}{1,4}-?)?\d(?:[ .\/-]?\d){4,}(?![\p{L}\p{N}])(?!,\d)/gu)) {
      if (!uit.some((t) => m.index < t.tot && m.index + m[0].length > t.van)) uit.push({ van: m.index, tot: m.index + m[0].length, tekst: m[0] });
    }
    return uit;
  }

  /* ---------- codes ---------- */

  function sleutelwaarde(cat, waarde) {
    if (cat === 'TELEFOON') return cijfers(waarde.replace(/\(0\)/, '')).replace(/^(?:00)?31(?=\d{9}$)/, '0').replace(/^00/, '');
    if (cat === 'BSN' || cat === 'KAART') return cijfers(waarde);
    if (cat === 'REKENING') return waarde.replace(/[^a-z0-9]/gi, '').toLowerCase();
    return klein(waarde);
  }

  const CODES = Object.keys(CATEGORIEEN).join('|');
  const CODE_IN_TEKST = new RegExp(`\\[(${CODES})_(\\d+)(?:_(?:VOORNAAM|ACHTERNAAM))?\\]`, 'g');

  /*
   * Het geheugen onthoudt codes die al gekopieerd zijn. Een gekopieerde code verandert daarna nooit meer
   * van betekenis, ook niet als de tekst wijzigt; anders zou terugzetten de verkeerde persoon invullen.
   */
  function nieuwGeheugen() { return { nummers: new Map(), waarden: new Map() }; }

  function onthoud(geheugen, resultaat) {
    for (const [sleutel, n] of resultaat.nummers) geheugen.nummers.set(sleutel, n);
    for (const [code, waarde] of resultaat.waarden) geheugen.waarden.set(code, waarde);
  }

  /*
   * opties:
   *   categorieen  { PERSOON: false, ... } wijkt af van de standaard
   *   keuzes       Map sleutel -> true (verbergen) / false (laten staan)
   *   eigen        [{ tekst, cat }] zelf toegevoegd
   *   genegeerd    Set van teksten die geen twijfelgeval meer zijn
   *   geheugen     zie nieuwGeheugen()
   */
  function analyseer(tekst, opties) {
    const o = opties || {};
    const geheugen = o.geheugen || nieuwGeheugen();
    const v = new Vondsten(tekst);

    const gebruikt = new Set([...geheugen.nummers].map(([s, n]) => s.split('|')[0] + '_' + n));
    for (const m of tekst.matchAll(CODE_IN_TEKST)) {
      gebruikt.add(m[1] + '_' + m[2]);
      v.leegmaken(m.index, m.index + m[0].length);
    }

    for (const e of (o.eigen || []).slice().sort((a, b) => b.tekst.length - a.tekst.length)) {
      const term = e.tekst.trim();
      if (!term) continue;
      for (const m of v.zoek(re(woordgrens(term), 'giu'))) {
        v.claim(e.cat, m.index, m.index + m[0].length, Object.assign({ eigen: term }, e.cat === 'PERSOON' ? { persoon: ontleed(term) } : null));
      }
    }

    zoekIban(v);
    for (const [cat, regex, extra] of PATRONEN) {
      const x = extra || {};
      for (const m of v.zoek(regex)) {
        let stuk = x.groep ? m[x.groep] : m[0];
        const van = x.groep ? m.index + m[0].lastIndexOf(stuk) : m.index;
        if (x.trim) stuk = stuk.replace(x.trim, '');
        if (x.test && !x.test(stuk)) continue;
        v.claim(cat, van, van + stuk.length);
      }
    }
    zoekAdressen(v);
    zoekNamen(v);
    koppelPersonen(v);

    const vondsten = v.lijst.sort((a, b) => a.van - b.van);
    const nummers = new Map(), waarden = new Map(), items = new Map(), teller = {};
    for (const x of vondsten) {
      if (!x.waarde) x.waarde = x.tekst;
      x.sleutel = x.cat + '|' + sleutelwaarde(x.cat, x.waarde);
      const keuze = o.keuzes && o.keuzes.get(x.sleutel);
      const cat = o.categorieen && x.cat in o.categorieen ? o.categorieen[x.cat] : CATEGORIEEN[x.cat].aan;
      x.verborgen = keuze === undefined ? cat : keuze;
      if (x.verborgen) {
        let n = nummers.get(x.sleutel) || geheugen.nummers.get(x.sleutel);
        if (!n) {
          n = teller[x.cat] || 1;
          while (gebruikt.has(x.cat + '_' + n)) n++;
          teller[x.cat] = n + 1;
        }
        nummers.set(x.sleutel, n);
        const basis = `${x.cat}_${n}`;
        x.code = `[${basis}${x.deel ? '_' + x.deel : ''}]`;
        if (!waarden.has(basis)) waarden.set(basis, x.waarde);
        if (x.delen) for (const d in x.delen) waarden.set(basis + '_' + d, x.delen[d]);
      }
      const item = items.get(x.sleutel);
      if (item) item.aantal++;
      else items.set(x.sleutel, { sleutel: x.sleutel, cat: x.cat, waarde: x.waarde, verborgen: x.verborgen, eigen: x.eigen, aantal: 1 });
    }

    const genegeerd = o.genegeerd || new Set();
    const twijfel = zoekTwijfel(v).filter((t) => !genegeerd.has(klein(t.tekst)));

    const stukken = [];
    let i = 0;
    const alles = vondsten.map((x) => ({ soort: x.verborgen ? 'verborgen' : 'zichtbaar', x, van: x.van, tot: x.tot }))
      .concat(twijfel.map((x) => ({ soort: 'twijfel', x, van: x.van, tot: x.tot }))).sort((a, b) => a.van - b.van);
    for (const s of alles) {
      if (s.van > i) stukken.push({ soort: 'tekst', tekst: tekst.slice(i, s.van) });
      const x = s.x;
      stukken.push({ soort: s.soort, tekst: x.tekst, code: x.code, sleutel: x.sleutel, cat: x.cat, eigen: x.eigen });
      i = s.tot;
    }
    if (i < tekst.length) stukken.push({ soort: 'tekst', tekst: tekst.slice(i) });

    const uniekeTwijfel = new Map();
    for (const t of twijfel) if (!uniekeTwijfel.has(klein(t.tekst))) uniekeTwijfel.set(klein(t.tekst), t.tekst);

    return {
      tekst: stukken.map((s) => (s.soort === 'verborgen' ? s.code : s.tekst)).join(''),
      stukken, items: [...items.values()], twijfel: [...uniekeTwijfel.values()], nummers, waarden,
    };
  }

  /* Zet codes in een AI-antwoord terug. Verdraagt kwijtgeraakte haken en markdown-escapes (PERSOON\_1). */
  const CODE_LOS = new RegExp(
    `\\\\?\\[(${CODES})(?:\\\\?_| )(\\d+)(?:(?:\\\\?_| )(VOORNAAM|ACHTERNAAM))?\\\\?\\]|(?<![\\p{L}\\p{N}_])(${CODES})\\\\?_(\\d+)(?:\\\\?_(VOORNAAM|ACHTERNAAM))?(?![\\p{N}_])`, 'giu');

  function zetTerug(tekst, waarden) {
    const stukken = [], onbekend = new Set();
    let i = 0, aantal = 0;
    for (const m of tekst.matchAll(CODE_LOS)) {
      const basis = `${m[1] || m[4]}_${+(m[2] || m[5])}`.toUpperCase();
      const deel = (m[3] || m[6] || '').toUpperCase();
      const waarde = waarden.get(deel ? basis + '_' + deel : basis) || waarden.get(basis);
      if (m.index > i) stukken.push({ soort: 'tekst', tekst: tekst.slice(i, m.index) });
      if (waarde) { stukken.push({ soort: 'terug', tekst: waarde }); aantal++; }
      else { stukken.push({ soort: 'onbekend', tekst: m[0] }); onbekend.add(m[0]); }
      i = m.index + m[0].length;
    }
    if (i < tekst.length) stukken.push({ soort: 'tekst', tekst: tekst.slice(i) });
    return { tekst: stukken.map((s) => s.tekst).join(''), stukken, aantal, onbekend: [...onbekend] };
  }

  return { CATEGORIEEN, analyseer, zetTerug, nieuwGeheugen, onthoud, normaliseer: klein, elfproef, luhn, mod97 };
});
