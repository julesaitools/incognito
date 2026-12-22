# incognito

Haalt persoonsgegevens uit tekst voordat je die in een AI-tool plakt.

1. Plak je tekst. Namen, adressen en nummers worden codes, zoals `[PERSOON_1]`.
2. Loop de gele twijfelgevallen na en kopieer de tekst naar je AI-tool.
3. Plak het antwoord onder "Antwoord terugzetten" om de echte gegevens weer in te vullen.

Alles gebeurt in de browser. Er is geen server, geen opslag en geen tracking, en de Content Security Policy blokkeert netwerkverzoeken vanuit de pagina. De codes bestaan alleen in het open tabblad: na herladen of sluiten kun je ze niet meer terugzetten.

## Gebruiken

Open `index.html` in een browser. Installeren is niet nodig.

`npm run build` maakt `dist/incognito.html`: één los bestand dat je kunt doorsturen en dat offline werkt.

## Wat wordt herkend

| Soort | Hoe |
|---|---|
| Namen | voornamenlijst, aanhef, afsluiting, titels, initialen en tussenvoegsels; losse voor- en achternamen worden aan dezelfde persoon gekoppeld |
| E-mail, telefoon, links, gebruikersnamen, IP-adressen | patroon |
| Straat en huisnummer, postcode en plaats | Nederlandse schrijfwijze |
| BSN | elfproef, of het woord "BSN" ervoor |
| IBAN, betaalkaart | controlegetal |
| Kenteken, klant-, dossier- en polisnummers | patroon of het woord ervoor |
| Geboortedatums | datum na "geboren" of iets vergelijkbaars; overige datums staan standaard uit |

Andere woorden met een hoofdletter en lange nummers worden geel gemarkeerd, zodat je zelf kiest.

## Beperkingen

- De herkenning werkt met regels en lijsten, niet met een taalmodel. Een onbekende naam aan het begin van een zin of zonder hoofdletter kan ongemerkt blijven staan. Lees de tekst altijd na.
- Omschrijvingen als "de enige tandarts in het dorp" worden niet herkend.
- Omdat de codes terug te zetten zijn, is dit volgens de AVG pseudonimiseren, niet anonimiseren.

## Ontwikkelen

`npm test` draait de tests (Node 20 of nieuwer, geen afhankelijkheden). De herkenning staat in `js/incognito.js`, de woordenlijsten in `js/woorden.js` en de interface in `js/app.js`.

Lettertype: Atkinson Hyperlegible Next, zie `fonts/LICENSE`.
