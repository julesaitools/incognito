(function () {
  'use strict';
  const I = window.Incognito;
  const $ = (id) => document.getElementById(id);
  const invoer = $('invoer'), uitvoer = $('uitvoer'), menu = $('menu');

  /* Alles leeft in het geheugen van dit tabblad; er is bewust geen opslag. */
  let geheugen, keuzes, eigen, genegeerd, resultaat;
  const categorieen = {};
  function nieuweSessie() {
    geheugen = I.nieuwGeheugen(); keuzes = new Map(); eigen = []; genegeerd = new Set(); resultaat = null;
  }
  nieuweSessie();

  const EIGEN_SOORTEN = [['PERSOON', 'Persoon'], ['ORGANISATIE', 'Organisatie'], ['PLAATS', 'Plaats'], ['GEGEVEN', 'Iets anders']];
  const VOORBEELD = `Beste Karim,

Gisteren sprak ik Sanne de Vries (geboren 14-03-1987) over haar aanvraag. Ze werkt sinds kort bij Lindehof Zorg in Tilburg en is verhuisd naar Kerkstraat 12, 5611 AB Eindhoven.

Sanne is bereikbaar op 06-12345678 of via sanne@example.nl. Haar BSN is 111222333 en haar rekening NL91 ABNA 0417 1643 00. Mevrouw De Vries wil vóór vrijdag antwoord.

Kun jij dossiernummer 2024-8841 nakijken?

Met vriendelijke groet,
Joost Bakker`;

  function maak(naam, eigenschappen, ...kinderen) {
    const el = document.createElement(naam);
    for (const [k, w] of Object.entries(eigenschappen || {})) {
      if (k in el && !k.includes('-')) el[k] = w; else el.setAttribute(k, w);
    }
    el.append(...kinderen);
    return el;
  }

  /* ---------- weergave ---------- */

  function teken() {
    sluitMenu();
    const tekst = invoer.value;
    const leeg = !tekst.trim();
    $('leeg').hidden = !leeg;
    $('zij').hidden = leeg;
    $('kopieer').disabled = leeg;
    $('wissen').disabled = leeg && !geheugen.waarden.size && !$('antwoord').value;
    if (leeg) { uitvoer.replaceChildren(); resultaat = null; return; }

    resultaat = I.analyseer(tekst, { categorieen, keuzes, eigen, genegeerd, geheugen });
    const scroll = uitvoer.scrollTop;
    uitvoer.replaceChildren(...resultaat.stukken.map((s, i) => {
      if (s.soort === 'tekst') return document.createTextNode(s.tekst);
      const el = maak('span', { role: 'button', tabIndex: 0 }, s.soort === 'verborgen' ? s.code : s.tekst);
      el.dataset.stuk = i;
      if (s.soort === 'verborgen') { el.className = 'balk'; el.title = `${s.tekst} (klik om te tonen)`; }
      else if (s.soort === 'zichtbaar') { el.className = 'open'; el.title = 'Klik om te verbergen'; }
      else { el.className = 'twijfel'; el.title = 'Persoonsgegeven? Klik om te kiezen'; }
      return el;
    }));
    uitvoer.scrollTop = scroll;
    tekenTwijfel();
    tekenSoorten();
  }

  function tekenTwijfel() {
    const n = resultaat.twijfel.length;
    $('twijfel-aantal').textContent = n || '';
    $('twijfel-uitleg').textContent = n
      ? 'Dit kan een persoon herleidbaar maken. Kies per woord wat ermee moet gebeuren.'
      : 'Geen twijfelgevallen. Lees de tekst zelf nog even na.';
    $('twijfel').replaceChildren(...resultaat.twijfel.map((t) => {
      const knop = maak('button', { type: 'button', 'aria-haspopup': 'true' }, t);
      knop.addEventListener('click', () => openMenu(t, knop.getBoundingClientRect(), true));
      return maak('li', null, knop);
    }));
  }

  function tekenSoorten() {
    const tel = {};
    for (const x of resultaat.items) tel[x.cat] = (tel[x.cat] || 0) + 1;
    const rijen = Object.keys(I.CATEGORIEEN).filter((c) => tel[c]).map((c) => {
      const vak = maak('input', { type: 'checkbox', id: 'soort-' + c });
      const van = resultaat.items.filter((x) => x.cat === c);
      const aan = van.filter((x) => x.verborgen).length;
      vak.checked = aan === van.length;
      vak.indeterminate = aan > 0 && aan < van.length;
      vak.addEventListener('change', () => {
        categorieen[c] = vak.checked;
        for (const s of [...keuzes.keys()]) if (s.startsWith(c + '|')) keuzes.delete(s);
        teken();
        const weer = $('soort-' + c);
        if (weer) weer.focus();
      });
      return maak('li', null, maak('label', null, vak, maak('span', null, I.CATEGORIEEN[c].naam), maak('span', null, String(tel[c]))));
    });
    $('soorten').replaceChildren(...(rijen.length ? rijen : [maak('li', null, 'Nog geen persoonsgegevens herkend.')]));
  }

  let wacht;
  invoer.addEventListener('input', () => {
    clearTimeout(wacht);
    /* Nooit een oude versie laten kopiëren terwijl de nieuwe nog berekend wordt. */
    $('kopieer').disabled = true;
    wacht = setTimeout(teken, invoer.value.length > 20000 ? 350 : 80);
  });

  /* ---------- kiezen in de tekst ---------- */

  function kies(el) {
    const i = +el.dataset.stuk, s = resultaat.stukken[i];
    if (s.soort === 'twijfel') return openMenu(s.tekst, el.getBoundingClientRect(), true);
    if (s.eigen && s.soort === 'verborgen') eigen = eigen.filter((e) => I.normaliseer(e.tekst) !== I.normaliseer(s.eigen));
    else keuzes.set(s.sleutel, s.soort !== 'verborgen');
    teken();
    const weer = uitvoer.querySelector(`[data-stuk="${i}"]`);
    (weer || uitvoer).focus({ preventScroll: true });
  }
  uitvoer.addEventListener('click', (e) => {
    const el = e.target.closest('[data-stuk]');
    if (el && getSelection().isCollapsed) kies(el);
  });
  uitvoer.addEventListener('keydown', (e) => {
    const el = e.target.closest('[data-stuk]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); kies(el); }
  });

  function voegToe(tekst, cat) {
    const t = tekst.trim();
    eigen = eigen.filter((e) => I.normaliseer(e.tekst) !== I.normaliseer(t));
    eigen.push({ tekst: t, cat });
    /* Een eerdere "toch tonen" of uitgezette soort mag een uitdrukkelijke keuze niet tegenhouden. */
    let r = I.analyseer(invoer.value, { categorieen, keuzes, eigen, genegeerd, geheugen });
    for (const s of r.stukken) if (s.eigen === t && s.soort !== 'verborgen') keuzes.set(s.sleutel, true);
    teken();
    return resultaat.stukken.some((s) => s.eigen === t);
  }

  let menuBron = null;
  function sluitMenu() { menu.hidden = true; }
  function openMenu(tekst, plek, isTwijfel) {
    menuBron = document.activeElement;
    const kort = tekst.length > 40 ? tekst.slice(0, 40) + '…' : tekst;
    const knoppen = EIGEN_SOORTEN.map(([cat, naam]) => {
      const k = maak('button', { type: 'button' }, naam);
      k.addEventListener('click', () => { voegToe(tekst, cat); uitvoer.focus({ preventScroll: true }); });
      return k;
    });
    if (isTwijfel) {
      const k = maak('button', { type: 'button', className: 'negeer' }, 'Laten staan');
      k.addEventListener('click', () => { genegeerd.add(I.normaliseer(tekst)); teken(); uitvoer.focus({ preventScroll: true }); });
      knoppen.push(k);
    }
    menu.replaceChildren(maak('p', null, `Verberg “${kort}” als`), ...knoppen);
    menu.hidden = false;
    const m = menu.getBoundingClientRect();
    const onder = plek.bottom + 6 + m.height < innerHeight;
    menu.style.left = Math.max(8, Math.min(plek.left, innerWidth - m.width - 8)) + 'px';
    menu.style.top = Math.max(8, onder ? plek.bottom + 6 : plek.top - m.height - 6) + 'px';
    if (isTwijfel) knoppen[0].focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { sluitMenu(); if (menuBron && menuBron.isConnected) menuBron.focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) sluitMenu(); });
  uitvoer.addEventListener('scroll', sluitMenu);
  addEventListener('resize', sluitMenu);

  function selectieMenu() {
    const sel = getSelection();
    if (sel.isCollapsed || !sel.rangeCount || !resultaat) return;
    const bereik = sel.getRangeAt(0);
    if (!uitvoer.contains(bereik.commonAncestorContainer)) return;
    const tekst = sel.toString().trim();
    /* Een selectie met een code erin staat zo niet in de oorspronkelijke tekst. */
    if (!tekst || !invoer.value.toLowerCase().includes(tekst.toLowerCase())) return;
    openMenu(tekst, bereik.getBoundingClientRect(), false);
  }
  document.addEventListener('pointerup', () => setTimeout(selectieMenu, 0));

  for (const [cat, naam] of EIGEN_SOORTEN) $('eigen-cat').append(maak('option', { value: cat }, naam));
  $('eigen-cat').value = 'GEGEVEN';
  $('eigen').addEventListener('submit', (e) => {
    e.preventDefault();
    const veld = $('eigen-tekst'), t = veld.value.trim();
    if (!t) { veld.focus(); return; }
    if (voegToe(t, $('eigen-cat').value)) { $('eigen-hint').textContent = `“${t}” is overal verborgen.`; veld.value = ''; }
    else {
      eigen = eigen.filter((x) => x.tekst !== t);
      $('eigen-hint').textContent = `“${t}” staat niet als los woord in je tekst. Controleer de spelling.`;
    }
    veld.focus();
  });

  /* ---------- kopiëren ---------- */

  let meldingKlok;
  function meld(tekst) {
    $('melding').textContent = tekst;
    $('melding').classList.add('aan');
    clearTimeout(meldingKlok);
    meldingKlok = setTimeout(() => $('melding').classList.remove('aan'), 4500);
  }

  async function kopieer(tekst) {
    try { await navigator.clipboard.writeText(tekst); return true; } catch (_) { /* oudere browser of geen toestemming */ }
    const hulp = maak('textarea', { value: tekst, className: 'onzichtbaar' });
    document.body.append(hulp);
    hulp.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { /* niet ondersteund */ }
    hulp.remove();
    return ok;
  }

  $('kopieer').addEventListener('click', async () => {
    const r = resultaat;
    if (!r) return;
    if (!await kopieer(r.tekst)) return meld('Kopiëren lukte niet. Selecteer de tekst en gebruik Ctrl+C.');
    I.onthoud(geheugen, r);
    const n = r.twijfel.length;
    meld(n ? `Gekopieerd. Let op: ${n === 1 ? 'één twijfelgeval staat' : n + ' twijfelgevallen staan'} er nog in.`
      : 'Gekopieerd. Vraag de AI om de codes te laten staan.');
  });
  /* Ook bij handmatig kopiëren moeten de codes vast komen te liggen. */
  uitvoer.addEventListener('copy', () => { if (resultaat) I.onthoud(geheugen, resultaat); });

  $('wissen').addEventListener('click', () => {
    nieuweSessie();
    for (const c in categorieen) delete categorieen[c];
    invoer.value = ''; $('antwoord').value = ''; $('eigen-tekst').value = '';
    $('eigen-hint').textContent = 'Of selecteer een stuk in de rechtertekst.';
    teken(); tekenTerug();
    invoer.focus();
  });
  $('voorbeeld').addEventListener('click', () => { invoer.value = VOORBEELD; teken(); invoer.focus(); invoer.setSelectionRange(0, 0); invoer.scrollTop = 0; });

  /* ---------- terugzetten ---------- */

  let hersteld = '';
  function tekenTerug() {
    const tekst = $('antwoord').value;
    /* Codes van een nog niet gekopieerde tekst mogen mee: ze kunnen geen gekopieerde code overschrijven. */
    const waarden = new Map([...(resultaat ? resultaat.waarden : []), ...geheugen.waarden]);
    const r = I.zetTerug(tekst, waarden);
    hersteld = r.tekst;
    $('hersteld').replaceChildren(...r.stukken.map((s) =>
      s.soort === 'tekst' ? document.createTextNode(s.tekst) : maak('span', { className: s.soort === 'terug' ? 'terugbalk' : 'twijfel' }, s.tekst)));
    $('kopieer-terug').disabled = !tekst.trim();
    let status;
    if (!waarden.size) status = 'Anonimiseer eerst een tekst. De codes gelden alleen in dit tabblad: na herladen of sluiten kun je ze niet meer terugzetten.';
    else if (!tekst.trim()) status = 'De codes gelden alleen in dit tabblad: na herladen of sluiten kun je ze niet meer terugzetten.';
    else {
      status = r.aantal === 1 ? 'Eén code teruggezet.' : `${r.aantal} codes teruggezet.`;
      if (r.onbekend.length) status += ` Niet herkend: ${r.onbekend.join(', ')}. Controleer of de AI deze code heeft veranderd of verzonnen.`;
    }
    $('terug-status').textContent = status;
  }
  $('antwoord').addEventListener('input', () => { $('wissen').disabled = false; tekenTerug(); });
  $('kopieer-terug').addEventListener('click', async () => {
    meld(await kopieer(hersteld) ? 'Gekopieerd, met de echte gegevens erin.' : 'Kopiëren lukte niet. Selecteer de tekst en gebruik Ctrl+C.');
  });

  const tabs = [$('tab-heen'), $('tab-terug')];
  function toon(tab) {
    sluitMenu();
    for (const t of tabs) {
      const aan = t === tab;
      t.setAttribute('aria-selected', aan);
      t.tabIndex = aan ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !aan;
    }
    if (tab === tabs[1]) { if (wacht) { clearTimeout(wacht); teken(); } tekenTerug(); }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => toon(t));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const ander = tabs[1 - i];
      toon(ander); ander.focus();
    });
  });

  teken();
  tekenTerug();
})();
