/* Woordenlijsten voor de naamherkenning. Alles in kleine letters. */
(function (root) {
  'use strict';
  const set = (s) => new Set(s.trim().split(/\s+/));

  const VOORNAMEN = set(`
    aad aaliyah aart abbas abdel abdelkader abdellah abderrahim abdul abdullah abel achmed ad ada adam adel adil adriaan adrian adriana
    adrie agnes ahmad ahmed ahmet aicha aïcha aisha ajay albert alberto alejandro alex alexander alexandra alexandre alfons alfred ali alice
    alicia alina alisa alma alwin amanda amber amelia amin amina amine amir amira amy an ana anastasia andré andre andrea andreas andrei andrew andries
    andrzej andy angela angelique anil anita anja anke ankie ann anna anne anneke annelies annemarie annemiek annet annette annick annie
    annika anniek anouk ans anthony antje antoine anton antonia antonio antoon appie arend arie ariel arjan arjen arnaud arno arnold arnoud art arthur
    arwen ashley asma astrid atilla auke ayla ayse ayşe aylin ayoub aziz aziza babette babs badr bart bas bastiaan beatrix bea beau
    ben benjamin bennie benny berend bernadette bernard bernd bert bertha berthe bertus beth betty bianca bieke bilal bjorn björn bo bob bobby boris boudewijn boy bram
    brahim brandon brecht brenda brian brigitte bruno burak can carel carin carina carl carla carlijn carlo carlos carmen carola carolien
    carolina caroline casper catharina catherine cathy cecile celine céline cees cem chaima chantal charlie charlotte chiel chloe chloé chris christa
    christel christian christiaan christien christina christine christoph christophe christopher cindy claire clara claudia clemens
    coen colin conny constantijn cor corina corine corinne cornelia cornelis corné corrie cristina cynthia daan dagmar daisy damian dana daniel danielle daniëlle daniël danique
    danny dave david davy dean deborah debby demi denise dennis derk derek desiree désirée dewi diana dick diederik dieter dilan dimitri dina dion dirk dominique donna
    don dorien doris dorothea douwe duncan dylan ebru eddy edgar edith edo eduard edward edwin eefje eelco eline elif elena elena elke ella ellen ellis
    els elsa else elsbeth elsemiek elisa elisabeth elise eliza elizabeth elly eloise emiel emil emilia emilie emily emine emir emma emmy emre enrico eric erica erik erika erna ernst
    erwin esmee esmée esra esther estelle etienne eva evelien eveline evelyn evert evi ewa ewout fabian faisal famke farah fardau farid fatih fatiha fatima fatma fay felix femke
    fenna ferdinand ferdi ferry fien fieke filip finn fleur flip floor floortje floris fons frances francesca francesco francien francis francisca franciscus françois francois frank frans fred freddy
    frederik frederique freek frida frits froukje furkan gabriel gabriela gabriele geert geertje geertruida george georges gerald gerard gerarda gerben gerda gerhard gerrie gerrit gert
    gertjan gertrude gerwin gijs gijsbert gilles gina giel giovanni giuseppe gonda greet greetje greta gregor guido guus guusje hakan halima hamid hamza hanan hanna hannah hanneke hannie hans harald harm harmen
    harold harrie harry hassan hasan hatice hayat heidi hein heleen helen helena helene helga helma hendrik hendrika hendrikus henk henkjan hennie henny henri henriette henry herbert herman hermine
    hessel hester hicham hidde hilda hilde hilke hind hubert huda hugo huib huseyin hüseyin ian ibrahim ibtissam ida igor ikram ilias ilja ilona ilse imane imke imran inca ine ineke ines inès inge ingeborg ingmar
    ingrid ioana irene irina iris irma isa isaac isabel isabella isabelle isis ismael ismail ivan ivo ivonne jaap jack jackie jaco jacob jacoba jacobus jacqueline jacques jade jaimy jamal james jamie jamila jan
    jane janet janna janne janneke jannes jannie jantien jantine janine jarno jasmijn jasmin jasmina jason jasper jayden jean jeanette jeanine jeanne jeff jeffrey jelle jelmer jenna jennifer jenny jeroen jerome jeremy jessica jesse jessie
    jet jette jill jim jimmy jitske jo joan joanna joanne job jochem jochen jody joe joep joeri joey johan johanna johannes john johnny jolanda jolien jolijn jonas jonathan jongho joop joost jordan jordi jordy jorg jorge jorien jorik joris jorn jorrit jos
    josé jose josef joseph josephine josine joshua joyce juan judith jules julia julian juliana julie juliette julius jurgen jürgen jurre jurriaan justin justine kaat kai kamal kamila karel karen karim karima karin karina karl karlijn karolina
    kasper katarzyna kate katherine kathleen katja katrien kay kees keith kelly ken kenneth kerem kevin khadija khalid kim kimberley kimberly kirsten kitty klaas klaske koen koenraad koos krijn kris krista kristel kristian kristin kristina krzysztof kyra laila lana lara lars latifa laura
    lauren laurens laurent lea leah leen leendert leila leo leon leonardo leonie leontien leroy lev levi lex leyla lia liam lianne lidewij lien lies liesbeth lieke lieve lieven lilian lily lina linda linde lindsay lisa lisanne lise lisette liselotte liv livia lizzy loes lola loek loes lonneke lore lorena lorenzo lot lotte lottie lou
    louis louisa louise lowie luc luca lucas lucia lucie lucy ludo luigi luis luisa luka lukas luke luna luuk lydia lynn maaike maarten maartje maciej machteld madelief magda magdalena mahmoud malika malou manon manuel manuela mara marc marcel marcella marco marcus mareike margaret margot margreet margriet
    margo maria marian mariana marianne marie marieke marielle mariëlle marije marijke marijn marijn marika marin marina mario marion marisa marissa marit marius marja marjan marjo marjolein marjolijn mark marleen marlies marloes marlon marlous marta martha martien martijn martin martina martine mary maryam maria mateusz mathijs mathilde matteo matthew matthias matthijs matthieu
    maud maura maureen maurice maurits mauro max maxim maxime mees mehdi mehmet meike melanie melissa melle melvin menno mercedes merel merijn merlijn merve mery meryem mette mia micha michael michaël michal michel michelle michelle michiel mick miguel mieke miep mien mike mila milan milou mina mirella miranda
    mirjam mirte mirthe mitchell moham mohamed mohammad mohammed monica monika monique morris moussa muhammad muhammed murat mustafa nabil nadia nadine nadja naima najat najib nancy naomi natalia natalie natasja natasha nathalie nathan neeltje nel nele nelleke nelly nick nicky nico nicolaas nicolas nicole nicolette niek niels nienke nik nikita niko nikki nils nina
    noa noah noël noor noora noortje nora norbert nouri noura nynke odette olaf olga oliver olivia olivier omar onno oscar osman othman otto oumaima ouassima pablo pascal pascale patricia patrick patrik paul paula paulien pauline paulo pavel pedro peggy petra peter petronella philip philippe phoebe pien pier piet pieter pietje pim pippa piotr pjotr pleun pol priscilla priya quinten quinty
    rabia rachel rachid rachida rafael raf ralf ralph ramazan ramon ramona raoul raymond rebecca reinier reinder rein rem remco remy rémy rené rene renate renée renee renske ria richard rick rik rianne rinke rinus rita rob robbert robbin robert roberta roberto robin rochelle roderick roel roeland roelof roger rogier roland rolf roman romy ron ronald ronnie roos roosmarijn rosa rosalie rosanne rose rosemarie rowan rowena roy ruben rudi rudolf rudy rutger ruth ruud ryan
    saar saïd said safae safa salah salima salma sam samantha samir samira samuel sander sandra sanne sara sarah sascha saskia scott sebastiaan sebastian selin selma serge sergei serkan shanti sharon sheila shirley siebe siebren siem sietse sietske sigrid silke silvia simon simone sina sjaak sjoerd sjors sofia sofie soraya sonja sophia sophie souad soufiane stan stef stefan stefanie stella stephan stephanie steven stijn stephen steve sue suleyman süleyman sunita susan susanne suzan suzanne sven svetlana swen sybren sylvia sylvie sytse
    tamara tanja tara tariq tatiana ted teun teunis teus thea theo theodorus theresa thierry thijmen thijs thom thomas tijmen tijn tim timo timon tineke tina titia tjeerd tobias tom tomas tomasz ton tonnie toon tonny tristan trudy truus tuba tugba twan tycho ufuk ursula valentina valerie vanessa vera veerle veronica veronique victor victoria vincent viola violet viktor vivian vladimir wendy wesley wessel wiebe wiebke wietse wil wilbert wilco wilfred wilhelm wilhelmina
    wilhelmus will willem willemien willemijn william willy wilma wim winnie wouter xander xavier yannick yara yasin yasemin yasmin yasmina yasmine yassin yassine yavuz yentl ylse yolanda yorick youri youssef yousra youp yunus yusuf yvette yvonne zahra zakaria zara zeynep zeki zita zoë zoe zoey
  `);

  /* Voornamen die ook gewone woorden zijn: aan het begin van een zin alleen meetellen met een achternaam erachter. */
  const DUBBELZINNIG = set(`ad an art bo boy can floor don else ine isis jet job lieve lies lot mark max merel mercedes pier pol rem rein
    rose roos rosa stella ton viola violet wil will leen linde fay hind jade bas dean ken daisy amber victoria sue beau`);

  const ACHTERNAMEN = set(`jansen janssen janssens hendriks hendriksen pietersen willemsen peters peeters jacobs vermeulen verhoeven verbeek
    schouten hermans gerritsen dijkstra hoekstra postma veenstra bosman huisman scholten kuipers koster jonker vink timmermans groeneveld
    hofman bouwman wouters claessens smits smeets driessen evers wolters sanders kuiper hoogendoorn molenaar brouwer
    yilmaz yılmaz kaya demir çelik celik şahin sahin yildiz yıldız öztürk ozturk aydin aydın özdemir arslan bouali amrani idrissi benali bakkali alaoui
    nguyen singh khan hussain kowalski nowak garcia rodriguez fernandez martinez gonzalez müller schmidt schneider smith johnson williams`);

  /* Woorden met een hoofdletter die geen naam zijn: zinsopeners, dagen, maanden, talen, veelgebruikte termen. */
  const GEWOON = set(`
    ik jij je u hij zij ze wij we jullie het de een dit dat deze die er hier daar daarna daarom daarnaast daarbij daardoor daarvoor dan dus maar en of als want omdat hoewel zodra zolang terwijl toen
    nu nog ook wel niet geen al alle alles allemaal alleen altijd ander andere anders beide bij bijna binnen boven buiten door echter eerst eerste eigenlijk elke elk enkele even gisteren goed graag
    heb hebben hebt heeft had hadden hoe hoeveel iedereen iemand iets in inmiddels is ben bent zijn was waren wordt worden werd ja nee kan kun kunnen kunt kon konden komt kom kwam laat laten later let maak mag met mijn min misschien moet moeten mocht momenteel
    morgen na naar naast nadat neem niemand niets nieuwe nooit om onder onze ons op opnieuw over overigens per plus sinds slechts soms steeds straks te tegen ten ter tijdens tot tussen uit uw vaak van vandaag vanaf vanmiddag vanmorgen vanochtend vanavond vanwege veel verder verschillende via volgens volgende voor vooral
    voordat vorige waar waarom wanneer wat welke wie wilt willen wou wilde zal zeer zelf zelfs zo zoals zodat zonder zou zouden zullen zoek ga gaat gaan ging geef gebruik schrijf vat vertaal bedankt dank sorry helaas hopelijk graag alvast bel belt stuur mail zie bijgaand hierbij hieronder graag prima oké oke ok
    maandag dinsdag woensdag donderdag vrijdag zaterdag zondag januari februari maart april mei juni juli augustus september oktober november december
    monday tuesday wednesday thursday friday saturday sunday january february march may june july august october
    nederland nederlands nederlandse nederlander nederlanders engels engelse duits duitse frans franse spaans spaanse italiaans belgië belgisch belgische vlaams europa europese duitsland frankrijk engeland
    beste geachte hoi hallo hey hi dag lieve goedemorgen goedemiddag goedenavond dear hello groet groeten groetjes vriendelijke hartelijke hoogachtend liefs mvg gr regards kind
    heer heren mevrouw mevr mw dhr meneer mijnheer dames dr drs mr mrs ms ing ir prof professor dokter meester juf
    collega collega's collegas team klant klanten relatie bewoner bewoners ouder ouders leden lid allen mensen vriend vrienden vrienden redactie directie bestuur afdeling
    onderwerp datum naam voornaam achternaam adres telefoon telefoonnummer tel mobiel email e-mail mail website geboren geboortedatum aan cc bcc betreft kenmerk referentie nummer postcode plaats woonplaats iban bsn kvk btw kenteken
    klantnummer dossiernummer polisnummer factuurnummer ordernummer patiënt patient cliënt client factuur order dossier bijlage rekening rekeningnummer burgerservicenummer t.n.v tnv contactpersoon contact
    ai chatgpt claude gemini copilot pdf excel word powerpoint outlook teams internet google avg gdpr usb wifi sms app pc it hr ict ceo cfo faq nb ps pm url html api eu nl vs uk us usa tv ov zzp mbo hbo wo vwo havo vmbo euro eur vve
    the this that these those a an and or but if when where what who how why i you he she it we they my your his her our their is are was were please thanks thank to from for of on at by with as not no yes all
    kerst pasen pinksteren sinterklaas koningsdag god bv nv b.v n.v stichting gemeente
    vraag antwoord let op vergeet weet denk vind heet noem probeer check controleer betaal bestel overleg gesprek afspraak vergadering notulen verslag samenvatting conclusie inleiding actie acties agenda opmerking toelichting reden omschrijving bericht
  `);

  /* Achternamen die pas met een tussenvoegsel herkenbaar zijn: "De Jong", "Van Dijk". */
  const NA_TUSSENVOEGSEL = set(`jong vries boer groot wit bruijn bruin haan graaf lange koning ruiter jager leeuw rooij rooy waard ridder winter koster
    dijk dam leeuwen beek berg bosch vliet wijk veen velzen ginkel kampen loon rijn schaik es dongen doorn dalen houten hout
    heuvel broek meer linden heijden heyden velden ven pol wal horst laan meulen`);

  /* "Catharina Ziekenhuis" is geen persoon; dat wordt een twijfelgeval. */
  const INSTELLING = set(`ziekenhuis school college lyceum gymnasium basisschool universiteit stichting kliniek zorg groep holding advies installaties
    bouw garage makelaars advocaten notarissen museum kerk park fonds instituut b.v b.v. bv nv n.v. vof`);

  /* Dubbelzinnige voornamen die aan het zinsbegin bijna nooit een naam zijn; niet melden. */
  const STIL = set('wil max can an ad don else art job rem leen rein');

  const api = { NA_TUSSENVOEGSEL, INSTELLING, STIL, VOORNAMEN, DUBBELZINNIG, ACHTERNAMEN, GEWOON };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IncognitoWoorden = api;
})(typeof self !== 'undefined' ? self : this);
