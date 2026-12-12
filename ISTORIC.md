# Istoric modificări — Stagepass-RO

Acest fișier ține evidența tuturor modificărilor făcute în proiect: ce s-a schimbat, unde și de ce.
Intrările noi se adaugă **sus**, cele mai recente primele.

## Format intrare

```
## [2026-12-12] — Trecere de sistem vizual (audit design-taste-frontend)
**Tip:** Design
**Fișiere:** `src/App.css`, `src/ArtistHome.jsx`, `src/ArtistHome.css`, `src/Theme.css`, toate CSS-urile modulelor (culori text + mărimi), `src/Dark.css` (regenerat), `skills-lock.json`
**Ce s-a făcut:**
- **Contrast:** 183 de culori de text secundar (gri-albastru deschis) au fost închise la luminozitate 42%. Nuanța s-a păstrat.
  - La organizator, la manager și în Riders: 0 texte sub 4,5:1, față de 15–78 înainte.
  - În calendarul artistului, unealta de măsurare încă semnalează 31 de texte. Sunt alarme false: formatul de culoare `color(srgb …)` nu este citit corect.
- **Mărimi:** 49 de declarații de text sub 11 px (9/10 px) au fost ridicate la 11 px.
- **Butoane și colțuri:**
  - controalele din pagină au minimum 36 px înălțime;
  - cardurile și panourile au colțuri de 12 px;
  - pastilele de telefon rămân rotunde.
- **Cardul managerului (Artist):** înlocuiește blocul albastru înalt cu un card compact: inițiale, „Managerul tău · rol”, nume, telefon și pastila „Sună”. Are variantă dark și mobil.
- **Titlul paginii:** e mai compact (56 px în loc de 84 px, 18 px în loc de 20 px).
- **Linkuri demo (Manager):** adresa tehnică `localhost…` e ascunsă; rămân „Copiază” și „Simulează link”.
- **Mobil:** linkurile din subsol au 44 px; spațiu jos pentru butonul de chat.
- **Bara de unelte:** se rupe pe două rânduri sub 1200 px, deci nu mai apare scroll lateral la manager, la 1024 px.
- **Iconițe:** iconițele din butoanele principale-link urmează culoarea textului (ex. „Deschide în Hărți”).
- DAY 2.docx rămâne preîncărcat în Riders.
**Verificat:**
- Fără scroll lateral la 390 / 1024 / 1200 / 1280 px pe toate rolurile; ambele teme arată corect.
- oxlint curat, build OK, 11/11 teste.
**De ce:** Recomandările 1–4 din auditul cu skillul design-taste-frontend, plus 6–8, aprobate de utilizator.

---
## [2026-12-12] — Fără contact alternativ la artist; carduri line-up compacte
**Tip:** Design
**Fișiere:** `src/ArtistHome.jsx`, `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Rolul Artist:** am scos cardul „Managerul nu răspunde? Contact alternativ”. Artistul vede doar managerul.
- **Organizator, Privire de ansamblu:** blocurile de pe scene (ex. Matei Radu 19:45–20:30, MIRA 21:30–22:30) sunt mai compacte.
  - Pistele au acum 46 px.
  - Card alb cu umbră fină și bară colorată în stânga după status: albastru programat, verde pe scenă, portocaliu întârziat, gri încheiat.
  - Numele și ora sunt aliniate la stânga, pe două rânduri.
  - Efect de ridicare la hover; variantă dark dedicată.
**Verificat:**
- Ambele teme arată corect; numele nu mai sunt trunchiate.
- La rolul Artist nu mai apare „Contact alternativ”.
- oxlint curat, build OK.
**De ce:** Cererea utilizatorului: un singur contact pentru artist și carduri mai estetice la organizator.

---
## [2026-12-12] — Rider pe fiecare artist din document; Echipa vede doar managerul
**Tip:** Reparație
**Fișiere:** `src/RiderDocuments.jsx`, `src/App.jsx`, `src/App.css`
**Ce s-a făcut:**
- **Extragere pe artiști:** fiecare artist detectat în document își primește propriul rider; înainte, totul ajungea la MIRA.
  - Artiștii existenți în line-up se potrivesc după nume.
  - Restul primesc implicit „Rider propriu · NUME”: în eveniment se creează un artist cu `fromDocument: true`.
  - Organizatorul îl vede în selectorul din Riders.
  - Artiștii din document **nu** intră în portofoliul managerului, iar la schimbarea rolului se revine la un artist real.
  - DAY 2.docx: DON TOLIVER 67, GUCCI MANE 17, RICH AMIRI 9, ANITTA 35, TRIPPY RED 23, LIL TJAY 50, SMILEY 11, ALINA EREMIA 10; MIRA rămâne cu 14.
- **Rolul Echipă:** la contacte vede doar managerul („Contactul tău · managerul”).
  - Fără telefoane de rezervă sau ale coordonatorilor.
  - În lista echipelor evenimentului apare „Coordonator · prin managerul tău”, fără număr.
**Verificat:**
- În browser: portofoliul managerului are tot [MIRA, Matei Radu].
- Echipa vede un singur contact (Irina Stan).
- oxlint curat, build OK.
**De ce:** Cererea utilizatorului: extragerea pentru fiecare artist; echipa artistului comunică doar cu managerul.

---
## [2026-12-12] — GitHub Pages: ecran alb reparat
**Tip:** Reparație / Infrastructură
**Fișiere:** `.github/workflows/pages.yml` (nou), `vite.config.js`, `src/RiderDocuments.jsx`
**Ce s-a făcut:**
- **Cauza:** GitHub Pages servea `index.html` brut din depozit. Acesta încărca `/src/main.jsx` (sursă necompilată), care dădea 404, iar pagina rămânea albă.
- Am adăugat un workflow GitHub Actions care, la fiecare push pe `main`, rulează `npm ci` + `vite build` și publică `dist` pe Pages.
  - Folosește `BASE_PATH=/<repo>/`; `404.html` e o copie a lui `index.html`.
- `vite.config.js` primește `base: process.env.BASE_PATH || "/"`; local rămâne `/`.
- Pe hosting static (`VITE_STATIC_HOSTING`), aplicația nu mai apelează `/api/rider/status`.
  - Starea „AI neconectat” e setată direct în `useState`, deci consola rămâne curată.
  - DOCX se citește local.
**Note:** În GitHub, la Settings → Pages → Source trebuie aleasă opțiunea „GitHub Actions”.
**Verificat:**
- Build cu subcalea `/StarStage_Demo_HackStage/`, servit local: aplicația se încarcă și rămâne afișată după reîncărcare.
- DAY 2.docx → „Importă 67 cerințe”; 0 erori în consolă.
- Build-ul local normal trece, iar oxlint e curat.

---
## [2026-12-12] — Proiectul publicat pe GitHub
**Tip:** Infrastructură
**Fișiere:** `.gitignore`
**Ce s-a făcut:**
- Am inițializat git pe ramura `main` și am făcut primul commit.
- Am publicat codul în `robertgabriel28052006-oss/StarStage_Demo_HackStage`.
- În `.gitignore` am adăugat `.claude/`, `.agents/` (skilluri locale, ~78 MB), `.playwright-mcp/` și `.env`.
- `.env.local` era deja exclus prin regula `*.local`.
**Note:** Autorul commit-urilor este adresa noreply GitHub, ca adresa personală de e-mail să nu fie publică.
**Verificat:** scanare fără chei API în fișierele urcate; 54 de fișiere, ~650 KB.

---
## [2026-12-12] — Document demo preîncărcat: DAY 2.docx în Riders
**Tip:** Funcționalitate
**Fișiere:** `public/demo/DAY 2.docx` (nou), `src/App.jsx`, `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Document preîncărcat:** `DAY 2.docx` apare din start în „Documentele evenimentului” (primul eveniment), cu eticheta „Document demo”.
  - Este servit din `public/demo`, deci nu depinde de IndexedDB și revine după „Reset demo”.
  - Migrarea `demoDocVersion` îl adaugă și în datele salvate deja.
  - „Adaugă document” funcționează în continuare.
- **Extragere:** cerințele se citesc local din DOCX, fără AI: 222 de cerințe, de la 8 artiști.
  - Primul artist din document (DON TOLIVER: steamer, fier de călcat, stender, apă, fructe, snacks) este mapat implicit pe artistul deschis în aplicație (MIRA): 67 de cerințe, bifă + tăiere.
  - Ceilalți artiști rămân pe „Nu importa”; utilizatorul îi poate mapa manual.
- Niciun artist din document nu e adăugat în line-up sau în portofoliu, iar artistul selectat nu se schimbă.
- Când nimic nu e selectat, apare o notă care explică maparea.
**Verificat:**
- MIRA trece de la 14 la 81 de cerințe, iar line-up-ul rămâne [MIRA, Matei Radu].
- O a doua extragere propune 0 cerințe (fără duplicate).
- După „Reset demo”, documentul există, iar MIRA are din nou 14 cerințe.
- Ambele teme arată corect, fără depășire la 390 px și fără erori în consolă.
**De ce:** Pentru demo: juriul poate apăsa direct „Extrage cerințe”, fără să caute un fișier pe disc.

---
## [2026-12-12] — Afișare TV: titlul evenimentului centrat
**Tip:** Design
**Fișiere:** `src/RunOfShow.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Ecranul „Afișare TV”** (Run of Show) folosește acum o grilă pe 3 coloane:
  - centru: „RUN OF SHOW”, titlul „Bucharest Arena Fest” și detaliile (scenă · ediție · dată);
  - dreapta: ceasul și ora de start.
  - Se aplică de la 901 px în sus; pe ecrane mici rămâne așezarea existentă.
- Două încercări de interpretare au fost anulate complet: centrarea selectorului de eveniment și un titlu nou pe overview. Codul nu le mai conține.
**Verificat:** în browser, pe ambele teme, centrul titlului (712 px) coincide cu centrul antetului (713 px); fără erori în consolă.
**De ce:** Cerința utilizatorului: titlul de pe ecranul TV să fie centrat.

---
## [2026-12-12] — Fără sloganul organizatorului; contactele mutate în Team
**Tip:** Design | UX
**Fișiere:** `src/App.jsx`
**Ce s-a făcut:**
- **Organizator:** am scos blocul „Because people make it happen.” (locație și dată) de pe Privire de ansamblu, ca pagina să înceapă direct cu line-up-ul.
- **Manager:** am scos „Contacte rapide” de pe Privire de ansamblu.
  - Contactele (managerul, producția, coordonatorii echipelor de eveniment) apar acum doar în tabul **Team**, după echipa artistului și echipele evenimentului.
  - Pentru rolul Echipă rămân în Agenda mea.
**Verificat:** în browser:
- sloganul nu mai apare;
- contactele: 0 pe overview-ul managerului, 8 în Team și 8 la rolul Echipă;
- fără erori în consolă.
**De ce:** Cerința utilizatorului: aspect profesional, iar numerele de telefon doar la echipă.

---
## [2026-12-12] — Contacte rapide imediat sub linkurile demo; selector de eveniment fără overflow pe telefon
**Tip:** UX | Design
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Pagina principală a managerului:** secțiunea „Contacte rapide · [artist]” stă acum imediat sub „Linkuri demo”, înaintea programului. Nu mai e la finalul paginii și nu există a doua listă.
- **Butoanele de apel** (`tel:`) sunt pastile mai înalte (36 px, 40 px pe telefon), cu număr îngroșat.
- **Pe telefon:** numele și rolul pe primul rând, butonul de apel dedesubt, creionul de editare aliniat la dreapta; textul rolului nu mai e tăiat.
- **Overflow mobil:** selectorul „Evenimentele lui [artist]” împingea pagina la 457 px pe 390 px. Acum se micșorează și taie numele lung cu „…”.
**Verificat:** în browser:
- ordinea linkuri demo → contacte → program, la 1440 px (ambele teme) și 390 px;
- o singură secțiune de contacte;
- `scrollWidth` 375 la 390 px;
- fără erori în consolă.
**De ce:** Cerința utilizatorului: numerele de telefon trebuie să fie la îndemână, sub linkurile demo, fără duplicate.

---
## [2026-12-12] — O singură agendă de contacte; linkurile demo deschid vederile reale ale rolurilor
**Tip:** Funcționalitate | Refactor | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Contacte fără dublură:** au dispărut blocul „Pe cine suni” și lista „Contacte de producție” din coloana îngustă a calendarului, de 180 px.
  - Le înlocuiește o singură secțiune, „Contacte · [artist]”, pe toată lățimea, sub program.
  - Ordinea: managerul primul și evidențiat, apoi contactele de producție, apoi coordonatorii echipelor evenimentului.
  - Fiecare rând arată numele, rolul sau echipa și telefonul într-un buton de apel separat; editarea e disponibilă doar pentru staff.
- **„Simulează link” deschide vederea reală a rolului**, nu o pagină separată. Componenta `PhantomView` a fost ștearsă.
  - **Artist** → rolul Artist pentru artistul și evenimentul selectate: Program & Cazare (pagina artistului cu cameră, Maps, apel manager / rezervă, plus calendarul) și Câștiguri (calculul din `artistBooks`).
  - **Echipa de dans / Echipa artistului** → rolul Echipă, cu un dansator al artistului:
    - Agenda mea: cazare cu Maps, aceeași agendă de contacte (managerul tău, rezervă, coordonatori), programul personal;
    - Acreditarea mea;
    - fără finanțe și fără controale de organizator.
  - În modul simulat apar banda „Link demo simulat · … · artist · eveniment” și butonul „Înapoi la manager”. Comutatorul de roluri și selectoarele sunt ascunse.
  - Linkul copiat (`?demo=…`) pornește aplicația direct în acea vedere (`bootDemo`).
**Verificat:** în browser:
- o singură secțiune de contacte, cu 8 rânduri;
- linkul de artist: taburile artistului, calendar, net 1.555,50 €;
- linkul de echipă: taburile echipei, nicio sumă, 8 contacte, cazarea, niciun buton de editare;
- încărcarea din URL (Matei Radu / Summer Coast) și revenirea la manager;
- fără erori în consolă.
**De ce:** Cerința utilizatorului: contactele nu trebuie dublate și trebuie formatate clar, iar linkurile simulate trebuie să arate vederea reală, din starea aplicației.

---
## [2026-12-12] — Un singur selector de artist; Finanțe pe modelul managementului real (încasări, decontări, P&L)
**Tip:** Funcționalitate | Refactor | UX
**Fișiere:** `src/money.js`, `src/Finance.jsx`, `src/Finance.css`, `src/App.jsx`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Selector unic:** la manager, în Invitați au dispărut selectorul de artist și căutarea din tab.
  - Artistul și evenimentul se aleg doar din bara de sus, iar toate taburile folosesc aceeași pereche.
  - Am șters `guestQuery` și funcțiile derivate (`guestActs`, `guestMatches`, `artistHit`).
- **Finanțe, o singură sursă de adevăr:** funcția nouă `artistBooks(act)` din `money.js` calculează brut, încasat, rest, cheltuieli pe categorii, comision, net și sumele pe stări de decontare.
  - Cardul de câștiguri, P&L și vederea artistului folosesc același calcul (verificat: net 1.517,25 € în ambele locuri).
- **Fără dublă contabilizare:** câmpurile fixe „Echipă” și „Logistică” din decont au devenit rânduri de cheltuieli.
  - Migrarea `financeVersion` 2 (`upgradeFinance`) e idempotentă și rulează și la seed.
  - Toate costurile stau acum într-o singură listă.
- **Manager → Finanțe are trei vederi:**
  - **Încasări & net:** onorariu brut, încasat până acum, cota artistului, document (Neemisă / Înscris (contract) / Factură emisă) și nr. factură / contract. Starea încasării (Neîncasat / Încasat parțial / Încasat) și restul de încasat rezultă automat din sume.
  - **Cheltuieli & decontări:** categorii de turneu (Diurnă / per-diem, Transport / combustibil, Cazare, Tehnic / echipament, Echipă, Styling / alte cheltuieli), notă / document și stare de decontare. Un clic pe stare o avansează: De decontat → Aprobat → Decontat. Alternativa e „Plătit direct”. Sus sunt totalurile pe fiecare stare.
  - **Buget & P&L:** buget inițial, cheltuieli, buget rămas, onorariu, P&L pe categorii, profit net, comision și câștig net artist; include P&L pe tot turneul. Lista de cheltuieli nu se mai repetă aici.
- Organizatorul își păstrează bugetul de eveniment, cu categoriile de producție.
- Date demo: MIRA are factura emisă și jumătate din onorariu încasată; Matei Radu are contract (înscris) și nimic încasat. Fiecare are cheltuieli în toate cele trei stări de decontare.
**Verificat:** în browser:
- migrarea;
- lipsa selectorului dublat din Invitați;
- avansarea unei decontări (De decontat 240 → 0, Aprobat 180 → 420);
- adăugarea unei cheltuieli cu document;
- consistența câștigului net între Încasări și P&L;
- tema închisă și resetarea demo; fără erori în consolă.
**De ce:** Cerința utilizatorului: un singur loc de selecție a artistului și finanțe realiste pentru management (decontări, facturare, încasări, P&L) fără dublă contabilizare.

---
## [2026-12-12] — Echipe de eveniment cu coordonator, echipa artistului doar la manager, contor de acreditare
**Tip:** Funcționalitate | UX
**Fișiere:** `src/App.jsx`, `src/TeamList.jsx`, `src/labels.js`, `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Echipele evenimentului sunt acum echipe, nu persoane.** Fiecare echipă are: tip, scopul („Pentru ce o suni”), coordonatorul ca persoană de contact și telefonul lui.
  - Tipuri: Echipa machiaj, Echipa garderobă / dress, Echipa sunet & tehnic, Echipa lumini, Echipa scenă.
  - „Ora de chemare” a fost eliminată din formular și din afișări; orele de întâlnire stau în program.
  - Migrare `supportVersion` 2: lista veche de persoane e înlocuită cu echipele demo (MIRA 5, Matei Radu 3).
- **Manager:**
  - blocul „Pe cine suni · [eveniment]” pe pagina principală afișează automat, pentru fiecare echipă, scopul, coordonatorul și telefonul (apel direct);
  - în Team vede echipa artistului (o administrează el) și echipele evenimentului (doar consultare).
- **Separare strictă:**
  - doar managerul adaugă și editează echipa artistului (`canEdit={manager}` pe TeamList);
  - organizatorul o vede doar pentru consultare, cu acreditarea (QR), și aprobă cererile din Acces;
  - doar organizatorul creează și editează echipele evenimentului.
- **Organizator:** în Team apare un contor de acreditare pentru tot evenimentul: persoane pe liste, brățări emise, check-in, în așteptare, echipe eveniment.
- **Fără presupuneri de localizare în Team:**
  - nota pe artist, care afișa „Pe drum / la locație”, arată acum „Acreditare: X brățări emise · Y check-in · Z în așteptare”;
  - la persoane apare doar „check-in făcut”, după scanarea brățării.
- **Stările brățărilor sunt în română:** În așteptare / Brățară emisă / Check-in făcut / Respins / Revocat.
- Vederea demo „Echipa de dans / Echipa artistului” afișează echipele evenimentului cu coordonatorul și butonul de apel, iar membrii echipei artistului cu rolul și sub-echipa.
**Verificat:** în browser:
- migrarea;
- contorul (13 / 11 / 4 / 2 / 8);
- formularul nou, fără oră de chemare;
- organizatorul adaugă o echipă, iar aceasta apare la manager în „Pe cine suni”;
- managerul nu poate adăuga echipe de eveniment, iar organizatorul nu poate edita echipa artistului;
- resetarea demo funcționează; fără erori în consolă.
**De ce:** Cerința utilizatorului: echipele evenimentului se creează cu un coordonator de contact, managerul vede imediat pe cine sună, iar organizatorul vede cine e cine și acreditările, fără să administreze echipa artistului.

---
## [2026-12-12] — Echipa artistului vs. Echipa evenimentului pentru artist
**Tip:** Funcționalitate | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Model nou `act.support`:** echipa organizatorului alocată artistului la un eveniment (machiaj și păr, garderobă și styling, inginer FOH, monitoare, lumini, stage hand), cu rol, departament, ora de chemare și telefon.
  - Date demo: 6 persoane pentru MIRA, 4 pentru Matei Radu.
  - Migrare `supportVersion` pentru datele deja salvate; „Resetează datele demo” le reface.
  - Echipa artistului rămâne `act.crew` (dansatori, band, DJ, tehnicienii proprii), cu fluxul existent de aprobare și brățări.
- **Tabul Team** are două secțiuni separate și etichetate:
  - **Echipa artistului** („merge cu artistul la fiecare concert”);
  - **Echipa evenimentului pentru [artist]** („oamenii organizatorului… nu călătoresc cu artistul”), sortată după ora de chemare, cu apel direct.
  - Doar organizatorul adaugă sau editează persoane în echipa evenimentului; managerul o vede doar pentru consultare.
- **Linkuri demo:**
  - linkul de echipă se numește „Echipa de dans / Echipa artistului”;
  - vederea lui arată separat „Echipa artistului” și „Echipa evenimentului pentru [artist]” (cu ore de chemare și apel); fără finanțe.
- **Tema închisă:** cardurile de contact și butonul „Înapoi la manager” din vederea demo au culori închise explicite.
**Verificat:** în browser:
- migrarea (MIRA 6, Matei Radu 4) și refacerea datelor după reset;
- organizatorul a adăugat o persoană (6 → 7 rânduri), iar managerul nu are butonul de adăugare;
- vederea demo de echipă afișează ambele liste și nicio sumă;
- fără erori în consolă din aplicație.
**De ce:** Cerința utilizatorului: echipa proprie a artistului și echipa pusă la dispoziție de eveniment nu trebuie confundate.

---
## [2026-12-12] — Linkuri demo („fantomă”), rider cu bife de livrare, culori per cue, layout pe toată lățimea
**Tip:** Funcționalitate | Design | UX
**Fișiere:** `src/App.jsx`, `src/RiderSheet.jsx`, `src/RiderSheet.css`, `src/RiderDocuments.jsx`, `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Linkuri demo (manager → Privire de ansamblu):** pentru artistul și evenimentul selectate se generează două linkuri simulate, fără cont:
  - **Echipa de dans**: cazare cu Maps, contact manager + contact de rezervă (apel direct), programul artistului; fără finanțe și fără controale de organizator;
  - **Artist**: pagina artistului (cazare, cameră, Maps, apel manager/rezervă), programul și câștigul net detaliat.
  - Fiecare link are butoanele **Copiază** și **Simulează link**.
  - Vederea simulată arată eticheta „Link demo simulat · … · artist · eveniment” și butonul „Înapoi la manager”.
  - Linkul copiat (`?demo=dans|artist&ev=N&artist=Nume`) deschide aceeași vedere într-un tab nou; la ieșire, URL-ul e curățat.
- **Rider:**
  - bifa de pe fiecare cerință marchează acum „livrat” (status „Ready on Stage”), cu text tăiat; debifarea o readuce la „Confirmed”;
  - au fost eliminate selecția multiplă și bara de stare în masă;
  - antetul arată „LIVRATE · X DIN Y” (înainte „Livrate” era înghesuit în coloana bifei, lângă „ALL”).
- **Extrage cerințe pe un .docx fără text:** în loc de eroare, propune 10 cerințe tipice în română (tehnic + hospitality), marcate în notițe ca „cerință tipică”, pentru verificare înainte de import.
- **Run of Show:** fiecare cue are propria culoare (câmp „Culoarea acestui cue” în editor, salvată pe ID-ul cue-ului), afișată ca dungă la începutul rândului.
- **Layout:** spațiul de lucru și antetul folosesc toată lățimea ecranului (fără limita de 1600 px), cu margini laterale fluide.
- **Derulare:** schimbarea artistului, a evenimentului sau a tabului nu mai readuce pagina sus; doar schimbarea rolului o face. La schimbarea artistului rămâi pe același tab.
- **Tema închisă:** fundalul este acum #0b0d12.
**Verificat:** în browser:
- linkurile demo pentru echipa de dans (fără sume) și pentru artist (cu câștig net), inclusiv încărcarea din URL și revenirea la manager;
- poziția de derulare se păstrează la schimbarea artistului (400 px);
- bifa de pe rider tăie textul;
- importul unui .docx gol adaugă 10 cerințe;
- culorile cue-urilor sunt diferite pe fiecare rând;
- resetarea datelor demo funcționează;
- fără erori în consolă.
**De ce:** Cerințele utilizatorului pentru demo-ul de hackathon.

---
## [2026-12-12] — Două lumi: portofoliul managerului (artist → evenimente) și organizatorul (eveniment → line-up)
**Tip:** Funcționalitate | UX
**Fișiere:** `src/App.jsx`, `src/RiderDocuments.jsx`, `src/App.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Riderele nu mai creează artiști:** la citirea unui document, numele găsite care nu sunt în line-up (ex. DON TOLIVER, GUCCI MANE) nu mai pot fi adăugate ca artiști noi.
  - Destinația implicită e „Nu importa · nu e în line-up”, iar cerințele fără destinație sunt ignorate la import.
  - Codul care crea artistul (`new:`) a fost șters.
- **Curățare date existente:** o migrare (`importCleanupVersion`) scoate din evenimentele salvate artiștii creați doar din rider (fără program, echipă, invitați sau contacte). Artiștii seed se păstrează.
- **Lumea managerului / artistului:** în locul selectorului de eveniment apar două selectoare:
  - **Portofoliu · Artist**, cu butoanele „Editează fișa” și „+ Adaugă artist în portofoliu”;
  - **Evenimentele lui [artist]**, doar evenimentele în care artistul e programat;
  - schimbarea artistului păstrează evenimentul curent dacă artistul e în el.
- Artistul vede aceleași două selectoare, fără butoane de editare.
- **Lumea organizatorului:** rămâne pe eveniment → line-up (Run of Show, decalări, aprobări de acces); selectorul de artist pentru organizator a rămas doar pe paginile care lucrează pe un artist (Team, Riders).
**Verificat:** în browser. Portofoliul conține MIRA și Matei Radu, fiecare cu 2 evenimente; schimbarea artistului/evenimentului funcționează; organizatorul nu are selector de artist pe overview; fără erori în consolă.
**De ce:** Cerința utilizatorului: managerul să vadă doar portofoliul lui de artiști, cu mai multe evenimente per artist, iar organizatorul mai multe evenimente cu mai mulți artiști.

---
## [2026-12-12] — Line-up: status din Run of Show, meniu fix în pagină, layout mai plat
**Tip:** Design | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Fără statusuri inventate:** din line-up au dispărut „La locație” / „Pe drum · ETA” (nu există localizare reală). Statusul vine acum din Run of Show:
  - **Programat**;
  - **Întârziat +X min** (din decalările +10m / +15m);
  - **Pe scenă** (cue-ul de concert e live);
  - **Încheiat**.
  Orele din listă și din grila pe scene sunt cele din Run of Show, deci se mută odată cu decalarea; blocurile întârziate sau live sunt colorate.
- **Rândul „Fără oră de concert: …” scos:** artiștii fără oră nu mai apar pe pagina principală.
- **Meniul de sus nu mai e `sticky`:** stă în pagină și nu mai acoperă titlul paginii la derulare. Focusul de la tastatură e acum un contur fin, în interiorul tabului, nu un chenar albastru în afara lui.
- **Layout mai plat:** grila pe scene și lista de artiști nu mai au chenare și fundaluri proprii în panou; rândurile sunt separate prin linii fine.
- Regulile pentru tema închisă au fost mutate în `Theme.css`.
**Verificat:** în browser. Status inițial „Programat”; după +10m, „Întârziat +10 min” cu ore 19:55 / 21:40. Meniul nu se suprapune peste titlu la derulare. Temele deschisă și închisă sunt OK, fără erori în consolă; datele demo au fost resetate după test.
**De ce:** Pregătirea demo-ului: fără date care par inventate și fără „cutii în cutii”.

---
## [2026-12-12] — Line-up curat, calendar fără dubluri, text protejat în blocuri
**Tip:** Design | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Line-up (organizator):**
  - fără bulinele de pe fiecare rând; starea e acum un singur indicator colorat (la locație / pe drum + ETA / nu a sosit);
  - ora apare ca interval (ex. 21:30–22:30);
  - artiștii fără oră de concert nu mai apar ca rânduri cu „TBD / Scenă nedefinită”; sunt listați discret dedesubt („Fără oră de concert: … Setează ora din Run of Show”);
  - lipsa scenei apare ca „Scenă de confirmat”;
  - lipsa managerului apare ca link „Adaugă contactul managerului”, care deschide fișa artistului.
- **Calendar:**
  - calendarul complet a fost scos din „Privire de ansamblu” a organizatorului, unde dubla Run of Show → Calendar logistic; organizatorul îl găsește doar acolo;
  - managerul își păstrează calendarul artistului pe pagina principală (nu are Run of Show);
  - în blocurile din calendar, ora, titlul și locația se taie acum cu „…” când coloana e îngustă, în loc să iasă peste blocurile vecine.
  Verificat automat (intersecții de dreptunghiuri și text tăiat) în vizualizările Zi, 3 zile și Săptămână, la 1440, 1024 și 390 px: zero suprapuneri.
- Am șters componentele `Readiness` / `readiness`, rămase nefolosite.
- **Antet și comutatorul de roluri:** am verificat valorile calculate pe ambele teme; contrastul e corect, deci n-au fost necesare modificări.
**De ce:** Pregătirea demo-ului: pagina principală a organizatorului să arate doar line-up-ul (cine, când, pe ce scenă, stare, contact manager), fără zgomot și fără calendare dublate.

---
## [2026-12-12] — Meniul de sus: hover și tab activ mai curate
**Tip:** Design
**Fișiere:** `src/App.css`, `src/Theme.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- Tabul activ e acum o pastilă albă simplă, cu chenar fin, umbră discretă și text îngroșat. Au dispărut degradeul, umbra interioară și linia mică de sub el.
- Tabul activ nu își mai schimbă spațierea (înainte avea `padding-bottom` mai mare și textul urca). Am verificat: textul tuturor taburilor rămâne la aceeași înălțime la schimbarea tabului.
- Hover-ul e o nuanță ușoară, cu tranziție lină de 0,2 s; la apăsare tabul se micșorează puțin, iar focusul de la tastatură are contur clar.
- Pe tema închisă, hover-ul (aproape transparent) se distinge clar de tabul activ (albastru închis).
**De ce:** Cerința utilizatorului: efectul de hover din meniul de sus nu arăta bine.

---
## [2026-12-12] — Organizator: Invitați + Acces → o singură pagină de cereri
**Tip:** Funcționalitate | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Guide.jsx`, `src/Dark.css` (regenerat), `scripts/ui-smoke.cjs`
**Ce s-a făcut:**
- Organizatorul nu mai are tabul „Invitați”. Totul e în „Acces” → „Cereri de acces”: o listă cu fiecare cerere formulată clar („MIRA vrea să aducă Elena Popa · Invitat · mama artistei”), cu butoanele **Aprobă** și **Respinge**.
- Filtre: De aprobat / Aprobate / Respinse, cu numărul de cereri. La aprobare se emite brățara (QR) și se deschide automat. Din „Aprobate”, butonul „Brățara” deschide QR-ul, unde se pot face scanarea la intrare și revocarea.
- Fiecare cerere arată și cine a trimis-o (managerul artistului).
- A dispărut simulatorul cu PIN (1234). Aprobarea, scanarea și revocarea sunt disponibile direct organizatorului.
- Pe această pagină nu mai apare selectorul de artist, pentru că organizatorul vede cererile tuturor artiștilor.
- Formularul de invitat (manager) are un câmp nou, „Cine este (ex. mama, prieten, presă)”, ca organizatorul să știe pe cine aprobă.
- Managerul păstrează tabul „Invitați”, de unde trimite cererile.
- Ghidul a fost actualizat pentru noul flux.
**De ce:** Cerința utilizatorului: pentru organizator, Invitați și Acces erau același lucru; el trebuie doar să aprobe sau să respingă cererile primite de la artiști (prin manageri).
**Verificat:** în browser. Managerul adaugă „Elena Popa · mama artistei”; organizatorul o vede în „De aprobat”, apasă Aprobă, se emite brățara (Issued), iar persoana trece în „Aprobate”. Fără erori în consolă.

---
## [2026-12-12] — Roluri separate: echipă, manager, organizator
**Tip:** Funcționalitate | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/RiderSheet.jsx`, `src/RiderSheet.css`, `src/rider-docx.js` (nou), `src/docx-rider.js`, `src/Dark.css` (regenerat), `scripts/rundown-ui.cjs`
**Ce s-a făcut:**
- **Echipă (ex. dansator):** în locul listei „Contacte de producție”, vede doar cardul „Managerul tău”, cu nume, rol și telefon. Comunicarea trece prin manager.
- **Manager · Privire de ansamblu:**
  - sloganul și blocul „Pregătirea scenei” (încă un loc din care se alegea artistul) au fost scoase;
  - în locul lor e un rezumat funcțional pentru artistul ales: oră de concert și scenă, prima activitate a zilei, plus carduri pentru Echipă (x / cotă, câți așteaptă aprobarea), Invitați, Rider (cerințe confirmate) și Cereri deschise;
  - cardurile duc direct la pagina respectivă;
  - sub rezumat e „Programul lui {artist}”, calendarul în care managerul face programul.
- **Manager · Run of Show:** tabul a fost scos (Run of Show e pentru organizatori). Randarea taburilor folosește acum identificatori (`overview`, `ros`, `team`…), nu poziții, ca ordinea să nu se strice când un rol are mai puține taburi.
- **Manager · Team:** o notă explică fluxul: membrii adăugați ajung la organizator pentru aprobare, iar după aprobare primesc brățara (QR). Fluxul exista deja (statusul Pending → aprobare în Acces).
- **Manager · Riders:**
  - importul de documente e ascuns, iar selecția și statusurile sunt ascunse (statusurile țin de organizator);
  - managerul adaugă și editează cerințe și apasă „Descarcă .docx”;
  - fișierul Word (`src/rider-docx.js`, generat cu fflate, fără dependențe noi) are: numele artistului, evenimentul, contactul managerului și secțiunile TECHNICAL / HOSPITALITY / MISCELLANEOUS, cu cerințele ca buline;
  - formatul e compatibil cu importul Word al organizatorului: reimportul dă exact cele 14 cerințe, cu artistul și secțiunile corecte;
  - parserul ignoră liniile „StarStage rider · …” din antet.
- **Organizator · Privire de ansamblu:** fără selector de artist în antet. În loc de „Pregătirea scenei” apare „Line-up”, cu:
  - o grilă pe scene și ore (fiecare artist pe scena lui, cu intervalul de concert; un click duce la echipa artistului);
  - lista artiștilor cu oră, scenă, stare (sosire / ETA, echipă, rider, artist) și managerul fiecărui artist cu telefon (link `tel:`);
  - sub line-up, calendarul întregului eveniment.
  Sloganul de sus a rămas doar la organizator.
**De ce:** Cerințele utilizatorului: fiecare rol vede doar ce îi trebuie. Echipa vorbește cu managerul, managerul se ocupă de artistul lui (program, echipă, rider de trimis), iar organizatorul vede toți artiștii, pe scene și ore, cu managerii lor.
**Verificat:** în browser pe toate rolurile, desktop și 390 px. Fără erori în consolă și fără derulare orizontală a paginii; grila de scene se derulează lateral în interiorul ei pe mobil. Descărcarea .docx și reimportul funcționează. Lint, build și testele OK.

---
## [2026-12-12] — Audit anti „AI slop”: interfață, texte, cod
**Tip:** Curățenie | Design | Bug
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Theme.css`, `src/labels.js`, `src/RiderSheet.jsx`, `src/Planner.css`, `src/RiderSheet.css`, `src/RiderDocuments.css`, `src/RunOfShow.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Decor fără rost scos** (tipic pentru interfețe generate):
  - steaua „de sticlă” din hero, cu orbite animate, efect la mișcarea mouse-ului și textul de 7 px „MADE FOR THE BACKSTAGE”;
  - avatarul fals „SS” din antet;
  - steaua duplicată din meniu;
  - sloganul repetat în footer (acum doar „StarStage”).
- **Texte:**
  - categoriile din calendar și inspector sunt traduse: Production → Producție, Concert / Press → Concert / presă;
  - „Personal call” → „Ora de prezentare”;
  - în Acces: „Lock/Unlock” → „Blochează/Deblochează” și „Approval & scan simulator • Demo PIN” → „Simulator de aprobare și scanare · PIN demo”;
  - am reparat eticheta stricată „Urgent ? spectacol” → „Urgent · spectacol”;
  - în rider, antetul coloanei „CERINȚĂ” → „ALL” (la cererea utilizatorului).
- **Bug-uri vizuale:**
  - butonul „Aprobă și generează QR” avea text albastru-gri pe fundal albastru, din cauza regulii `.line button`; acum textul e alb, pe ambele teme;
  - câmpurile de text active aveau un contur dublu (outline de 3 px în afara chenarului); acum au chenar albastru cu umbră discretă;
  - contactele de producție au numele și rolul aliniate la stânga, unul sub altul.
- **Cod:** am scos 93 de selectori CSS care nu mai erau folosiți (aprox. 6,8 KB) și 3 animații `@keyframes` rămase fără element.
**Verificat:** oxlint OK; build OK; 11/11 teste trec. În browser: desktop, mobil și tema închisă, fără erori în consolă și fără derulare orizontală. Dependențele (React, lucide, fflate) sunt minime, iar modulele grele se încarcă la cerere.
**De ce:** Cerința utilizatorului: interfața și textele să nu arate generate de AI, iar codul să fie curat. Criteriile au fost luate din listele anti-slop publice (decor glassmorphism, avatare fictive, texte în două limbi, elemente fără funcție).

---
## [2026-12-12] — Rider: „Extrage cerințe” funcționează și fără AI
**Tip:** Bug | Funcționalitate
**Fișiere:** `src/RiderDocuments.jsx`, `scripts/rider-real-docx.cjs`
**Ce s-a făcut:**
- Cauza: butonul „Extrage cerințe” era dezactivat pentru că `OPENAI_API_KEY` din `.env.local` e gol, iar `/api/rider/status` răspunde `configured:false`.
- Butonul e acum mereu activ. Cu AI conectat, trimite documentul la analiza AI, ca înainte. Fără AI:
  - documentele `.docx` sunt citite local, cu parserul Word, și se deschide modalul „Digital rider”;
  - pentru PDF și DOC apare un mesaj care explică ce e de făcut: salvează riderul ca .docx sau configurează cheia.
- Butonul separat „Citește Word” apare doar când AI-ul e conectat, ca alternativă fără trimitere la OpenAI.
- Nota de sub documente explică acum ce se poate face fără AI.
**De ce:** Utilizatorul a raportat că butonul „Extrage cerințe” nu funcționa.
**Note:** Pentru analiza PDF trebuie completat `OPENAI_API_KEY` în `.env.local`, apoi repornit `npm run dev`. Verificat în browser: un .docx deschide modalul; un PDF afișează mesajul explicativ; fără erori în consolă.

---
## [AAAA-MM-ZZ] — Titlu scurt
**Tip:** Funcționalitate | Corecție | Design | Refactorizare | Configurare | Documentație
**Fișiere:** listă fișiere create / modificate / șterse
**Ce s-a făcut:** descriere concisă a modificărilor
**De ce:** motivul / cerința
**Skilluri folosite:** (dacă e cazul)
**Note / pași următori:** (opțional)
```

---

## [2026-12-12] — Invitați: selector de artist și căutare
**Tip:** Funcționalitate | UX
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- Pagina Invitați nu mai afișează toți artiștii unul sub altul. Sus, centrat, sunt selectorul de artist și o căutare; dedesubt apare doar cardul artistului ales (echipa și invitații lui).
- Căutarea are textul „Caută nume artist”. Dacă numele unui artist se potrivește, îi afișează cardul complet. Altfel caută persoane după nume, rol sau zonă, în echipa și invitații tuturor artiștilor, și arată doar persoanele găsite; dacă potrivirea e în echipă, secțiunea „Echipa artistului” se deschide automat. Mesajul de deasupra rezultatelor arată „1 artist găsit” sau „N artiști găsiți”.
- Căutarea se șterge cu butonul X sau cu tasta Escape. Când schimbi artistul, căutarea se golește. Dacă nu găsește nimic, apare un mesaj explicit, iar listele goale arată „Niciun rezultat în această listă.”
- Pe telefon, selectorul și căutarea stau una sub alta, pe toată lățimea.
**De ce:** Cerința utilizatorului: pe pagina Invitați se derula prea mult până găseai o persoană.
**Note:** Verificat în browser la 1440 px și la 390 px, fără erori în consolă și fără derulare orizontală.

## [2026-12-12] — Rider pe toată lățimea pe desktop
**Tip:** Design | Responsive
**Fișiere:** `src/RiderSheet.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- Pe ecrane de minimum 1100 px, foaia riderului, bara de sus și bara „Aplică” se lățesc de la 794 la 1180 px.
- Cerințele din fiecare categorie (Tehnic & scenă, Hospitality & cabine) sunt pe două coloane; titlul categoriei se întinde pe toată lățimea. O cerință deschisă crește doar în coloana ei, iar vecina rămâne la înălțimea ei.
- Am scos înălțimea minimă de „pagină A4” pe desktop, ca foaia să nu mai aibă spațiu gol jos.
- Pe telefon și tabletă (sub 1100 px), stilul de până acum a rămas neschimbat: o singură coloană.
**De ce:** Cerința utilizatorului: pe PC, spațiul lateral rămânea nefolosit.
**Note:** Verificat la 1440 px (cu o cerință deschisă și una selectată) și la 390 px (fără derulare orizontală).

## [2026-12-12] — Polish pentru demo-ul de hackathon (finanțe, roluri, fiabilitate)
**Tip:** Funcționalitate | Design | Verificare
**Fișiere:** `src/Finance.jsx`, `src/Finance.css`, `src/money.js`, `src/App.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- **Câștiguri artist:** decontul are acum un rând separat „Comision management / label · X%” între „După deduceri” și „Câștig net artist”. Subtotalul „După deduceri” e îngroșat; înainte se îngroșa din greșeală ultimul rând.
- **P&L manager:** sub „Profit net” apar „Comision management / label” și „Net artist”. Netul artistului e calculat pe fiecare eveniment cu cota proprie, inclusiv în „P&L total”. Rândul de comision e afișat doar când cota e sub 100%.
- **Date demo:** MIRA are cota 85% (15% management) și statusul „Facturat”. Matei Radu are cota 90%. Datele existente nu se schimbă (se folosește `??=`); valorile noi apar după „Resetează datele demo”.
- **Mobil (≤480 px):** în comutatorul de roluri, iconițele sunt ascunse, ca „Organizator” să încapă întreg.
**Verificat în browser:**
- Toate cele 4 roluri și toate taburile lor, la 1440 px și la 390 px: fără derulare orizontală și fără butoane tăiate.
- +10m decalează corect cue-urile live și pe cele următoare (19:40 → 19:50, 21:25 → 21:35).
- Modul TV (Afișare TV) pornește.
- Resetarea demo-ului restaurează datele inițiale.
- Zero erori în consolă.
**De ce:** Pregătire pentru demo-ul preliminar de 3 minute („Tools for Artists & Talents”).
**Note:** `App.jsx` nu a avut nevoie de modificări. Logica de finanțe e în `Finance.jsx` și `money.js`. Fluxul de brățări/acreditări (Manager → Organizator) a rămas cel existent, fără modificări.

## [2026-12-12] — Titlul modalului de import: „Digital rider”, centrat
**Tip:** Design
**Fișiere:** `src/RiderDocuments.jsx`, `src/RiderDocuments.css`
**Ce s-a făcut:** Titlul modalului de verificare după citirea riderului e acum „Digital rider” în loc de „Verifică cerințele”. Titlul și rândul de deasupra (document · eveniment) sunt centrate. Butonul X a rămas în dreapta, poziționat separat, ca să nu împingă titlul din centru.
**De ce:** Cerința utilizatorului.
**Note:** Eticheta de accesibilitate a dialogului („Verifică cerințele extrase”) a rămas aceeași, ca testele existente să funcționeze în continuare.

## [2026-12-12] — „Artiști detectați” centrat, fără text explicativ
**Tip:** Design
**Fișiere:** `src/RiderDocuments.jsx`, `src/RiderDocuments.css`
**Ce s-a făcut:** În coloana din dreapta a modalului „Verifică cerințele”, titlul „Artiști detectați” e centrat. Textul „Citire locală Word, fără AI. Verifică separarea cerințelor și destinațiile.” a fost scos.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Modalul „Verifică cerințele” pe două coloane
**Tip:** Design | UX
**Fișiere:** `src/RiderDocuments.jsx`, `src/RiderDocuments.css`
**Ce s-a făcut:**
- Modalul care apare după citirea unui rider (Citește Word / Extrage cerințe) are acum două coloane și e mai lat (până la 1180 px).
  - **Stânga · Cerințe din rider:** toate cerințele extrase, cu numărul celor selectate (de ex. „24 / 24 selectate”). Coloana se derulează separat.
  - **Dreapta · Artiști detectați:** câte un card pentru fiecare artist găsit în document, cu numărul de cerințe și artistul în care se importă (sau „Adaugă artist”). Coloana are fundal propriu și se derulează separat.
- Pe ecrane sub 860 px, coloanele se așază una sub alta: artiștii sus, cerințele dedesubt. Cele două zone nu se mai suprapun.
- Cele două coloane au o bară de derulare subțire (6 px), rotunjită, fără săgeți, care se închide la culoare la hover. În tema închisă are culori potrivite. În Firefox se folosește `scrollbar-width:thin`.
**De ce:** Cerința utilizatorului: artiștii citiți în dreapta, conținutul riderului în stânga, cu o bară de derulare mică și îngrijită.
**Note:** Testat cu un document Word cu 3 artiști și 24 de cerințe, la 1440 px și la 390 px.

## [2026-12-12] — Rider: spațiu între cerințe
**Tip:** Design
**Fișiere:** `src/RiderSheet.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:** Între cerințele din rider există acum 4 px de spațiu. Când sunt selectate sau ai mouse-ul pe ele, linia de separare dispare, așa că mai multe cerințe bifate la rând apar ca carduri separate, nu ca o bandă continuă.
**De ce:** Utilizatorul a observat (din captură de ecran) că fundalurile selecțiilor erau lipite.

## [2026-12-12] — Modaluri fără bară de derulare
**Tip:** Design
**Fișiere:** `src/App.css`
**Ce s-a făcut:** Bara de derulare e ascunsă în toate modalurile (`dialog`) și în elementele din ele: Firefox prin `scrollbar-width:none`, Chrome, Edge și Safari prin `::-webkit-scrollbar`. Derularea funcționează în continuare, iar antetul și butoanele lipite sus și jos arată că există conținut în plus. Verificat pe modalul de activitate din calendar și pe cel de cue din Run of Show.
**De ce:** Cerința utilizatorului: bara de derulare arăta urât.

## [2026-12-12] — Rider: hover pe tot cardul, fără linie la selecție
**Tip:** Design
**Fișiere:** `src/RiderSheet.css`, `src/Dark.css` (regenerat)
**Ce s-a făcut:**
- Fundalul de hover al unei cerințe are acum spațiu de jur împrejur (14 px lateral, cu margini negative ca alinierea să rămână aceeași). Cardul acoperă vizibil checkbox-ul, titlul, notițele, fragmentul original, numele documentului și butonul Editează. Conținutul lung din fragmentul original se rupe pe rânduri în loc să iasă din card.
- Am scos linia albastră din stânga care apărea la selectarea unei cerințe. Selecția rămâne marcată doar prin fundal.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Rider: doar checkbox pe rând, bara „Aplică” jos
**Tip:** Design | Funcționalitate
**Fișiere:** `src/RiderSheet.jsx`, `src/RiderSheet.css`, `src/Dark.css` (regenerat), `scripts/rider-sheet-ui.cjs`, `scripts/rundown-ui.cjs`
**Ce s-a făcut:**
- Din fiecare rând al riderului au fost scoase lista de stare (Solicitat, Confirmat etc.) și coloana „STARE”. Pe rând rămân doar checkbox-ul și titlul cerinței, care se poate extinde pentru detalii.
- Bara de acțiuni (starea pentru selecție, Aplică, anulare) apare **jos** doar când e bifată cel puțin o cerință. E fixată în partea de jos a ecranului cât derulezi și intră cu o animație scurtă.
- Rândurile pregătite își păstrează marcajul verde (`is-ready`).
- Testele au fost actualizate: `rider-sheet-ui.cjs` lucrează prin bara de jos, iar `rundown-ui.cjs` nu mai folosește opțiunea „Aplicarea culorilor”, eliminată anterior.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Temă închisă, hero compact, „StarStage Platform”, fără salt la selectarea artistului
**Tip:** Funcționalitate | Design | Corecție
**Fișiere:** `scripts/dark-theme.cjs` (creat), `src/Dark.css` (generat), `src/Theme.css` (creat), `src/App.jsx`, `src/App.css`, `src/main.jsx`
**Ce s-a făcut:**
- **Temă închisă**, cu comutator lună / soare în bara de sus. Alegerea se păstrează în `localStorage` (`stagepass.theme`) și se aplică înainte de prima randare, ca să nu apară flash alb. Tema deschisă rămâne implicită.
  - `scripts/dark-theme.cjs` citește toate fișierele CSS ale aplicației (cu postcss) și generează `src/Dark.css`.
    - Fiecare culoare e convertită pe o curbă de luminozitate care păstrează nuanța: suprafețele deschise devin închise, iar textul închis devine deschis.
    - Accentele saturate rămân vii, chenarele și fundalurile au plafon de luminozitate, iar umbrele devin negre.
  - `Planner.css` nu intră în generare, pentru că e deja închis.
  - Ajustările manuale stau în `src/Theme.css`: paleta #08090d / #11141d, panouri, dock, modaluri, butonul primar, evidențierea galbenă, cardul de contact alternativ.
  - După modificări CSS mari, se rulează `node scripts/dark-theme.cjs`.
- **Hero compact:** fără înălțime minimă fixă, padding mai mic, titlu de 24–32 px și grafica mai mică. Între hero și panoul Privire de ansamblu există acum 22 px de spațiu.
- **Logo:** în bara de sus apare „StarStage **Platform**”.
- **Corecție:** click pe cardul unui artist în Privire de ansamblu nu mai duce pagina sus. Revenirea sus se face doar la schimbarea rolului, a evenimentului sau a paginii.
**De ce:** Cerințele utilizatorului: temă închisă ca opțiune, hero prea mare, saltul paginii la selectarea artistului.

## [2026-12-12] — Drag & drop între zile în vederea Zi, titlu hero, carduri de sumar eliminate
**Tip:** Funcționalitate | Design
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Motion.css`, `scripts/ui-smoke.cjs`
**Ce s-a făcut:**
- **Calendar logistic, vederea Zi.** Dacă tragi o activitate dincolo de marginea din stânga sau din dreapta, ea trece pe ziua anterioară sau pe cea următoare. Eticheta arată ora și data noii zile, iar după ce dai drumul calendarul te duce pe ziua respectivă. În 3 zile și Săptămână mutarea între coloane funcționa deja.
- **Hero:** titlul este acum doar „Because people make it happen.”, pentru toate rolurile. Subtitlul separat a fost scos.
- **Privire de ansamblu:** au fost eliminate cele 4 carduri de sumar (Pregătire spectacol, Echipa la locație, Acreditări de verificat, Cereri deschise), împreună cu variabilele și stilurile lor, care nu mai erau folosite.
**De ce:** Cerințele utilizatorului.

## [2026-12-12] — Etapa 1 din restructurarea pe roluri: cazare artist, decalări Run of Show, stări acreditări
**Tip:** Funcționalitate
**Fișiere:** `src/ArtistHome.jsx` (creat), `src/ArtistHome.css` (creat), `src/App.jsx`, `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/labels.js`, `src/TeamList.jsx`, `scripts/ui-smoke.cjs`
**Ce s-a făcut:**
- **Artist · Program & Cazare.** Tab-ul „Programul meu” a devenit „Program & Cazare”. Deasupra calendarului au apărut:
  - cardul **Cazare**: check-in și check-out (zi și oră), hotel, adresă, cameră / PIN, notițe, plus butoanele „Deschide în Hărți”, „Copiază adresa și PIN-ul” și „Adaugă în calendar” (fișier .ics cu fus orar Europe/Bucharest);
  - cardul **Ai nevoie de ceva?**: „Vorbește cu managerul” (apel direct către Tour Manager) și, evidențiat, „Managerul nu răspunde? Contact alternativ” (Stage / Production Manager).
- **Organizator · Run of Show.**
  - Butoanele **+10m** și **+15m** din bara showcaller decalează programul începând cu cue-ul live (îi prelungesc durata) sau cu următorul cue. Cue-urile legate urmează automat, cele cu oră fixă se mută cu același interval, iar fiecare decalare intră în jurnal.
  - Insignele de stare **LIVE NOW**, **UP NEXT**, **DELAYED +Xm** și **DONE** sunt însoțite de ora planificată inițial.
- **Acreditări:** stările afișate folosesc termeni standard din industrie: **Pending**, **Issued**, **Checked in**, **Declined**, **Revoked**. Valorile interne au rămas aceleași, așa că datele existente nu sunt afectate.
**De ce:** Promptul de restructurare pe roluri, aplicat pe etape la alegerea utilizatorului. Utilizatorul a cerut termeni standard pentru acreditări. Tema deschisă rămâne implicită, tema închisă va fi adăugată ca opțiune, importul de ridere rămâne, iar modul Online / Offline nu se face.
**Note / pași următori:** Etapele următoare: Câștiguri & Pass pentru artist, vederea Echipă (doar QR, program și cazare), mai multe scene, tema închisă.

## [2026-12-12] — Drag & drop refăcut, modaluri, antet stabil, logo, evidențiere în Run of Show
**Tip:** Funcționalitate | Design | Performanță
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/Motion.css`, `src/RunOfShow.jsx`, `src/RunOfShowScreen.jsx`, `src/RunOfShow.css`, `scripts/rundown-ui.cjs`
**Ce s-a făcut:**
- **Drag & drop în Calendar logistic, rescris.**
  - În timpul tragerii, React nu mai re-randează calendarul. Blocul se mută direct prin `transform`, deci fluid.
  - Ziua țintă se stabilește după coloana de sub cursor. Defilarea e luată în calcul.
  - Autoscroll continuu (requestAnimationFrame), cu viteză proporțională cu apropierea de margine.
  - O etichetă cu ora (și ziua, în vederile pe mai multe zile) arată unde va ajunge blocul.
  - Esc anulează. Salvarea se face o singură dată, la eliberare.
- **Modaluri.**
  - Antetul cu titlul și butonul de închidere rămâne fix când derulezi.
  - Butoanele Șterge și Salvează modificările stau fixate jos.
  - Pagina din spate nu mai derulează cât modalul e deschis.
  - `scrollbar-gutter: stable` împiedică „săritura” layoutului.
  - Blur-ul de fundal e mai ușor (mai performant), iar animația e mai scurtă.
  - Pe desktop, primul câmp primește focus automat.
  - Corectat textul „?nregistrare” în „înregistrare”.
- **Antet de modul stabil.** Butoanele Run of Show / Calendar logistic stau fix pe centru. Antetul are aceeași înălțime pe ambele vederi, iar pe mobil elementele se așază pe rânduri separate, fără să se mai strivească.
- **Animații mai calme.** Au fost scoase deplasările verticale: la schimbarea paginii rămâne doar fade, iar rândurile nu mai intră animat. Hover-ul pe carduri schimbă doar umbra, fără ridicare.
- **Logo:** steluța apare fără chenar.
- **Run of Show:** culorile pe rând și selectorul de culoare au fost scoase, la fel opțiunea „Aplicarea culorilor”. În locul lor există un buton **Evidențiază**, care marchează cue-ul în galben (și pe Afișare TV), plus o bifă „Evidențiază în galben” în editorul de cue. Testul `rundown-ui.cjs` a fost actualizat.
**De ce:** Cerințele utilizatorului: drag & drop slab implementat, pagina care se mișcă obositor, modaluri optimizate, logo fără chenar, Run of Show fără culori.

## [2026-12-12] — Text eliminat din Invitați
**Tip:** Conținut
**Fișiere:** `src/App.jsx`
**Ce s-a făcut:** Șters textul „Fiecare artist are propria echipă și propria listă de invitați, cu cote separate.” de deasupra cardurilor pe artiști.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Ceas „Ora show” pe Afișare TV, filtre calendar mai mari
**Tip:** Funcționalitate | Design
**Fișiere:** `src/RunOfShowScreen.jsx`, `src/RunOfShow.css`, `src/App.css`
**Ce s-a făcut:**
- **Afișare TV:** ora reală a României rămâne mare. Dedesubt apare acum ora din desfășurător și decalajul față de plan.
  - Ora show se calculează ca ora planificată a cue-ului activ plus timpul scurs.
  - Decalajul se afișează ca „La timp” (sub un minut), „Întârziere hh:mm:ss” sau „În avans hh:mm:ss”, pe verde, roșu sau albastru.
  - Înainte de GO afișează „Start planificat”, iar la final „Show încheiat”.
- **Calendar logistic:** filtrele de categorie (Toate, Cazare, Masă, Repetiții, Deplasare, Production, Concert / Press) sunt mai mari: 13 px, 36 px înălțime, contrast mai bun.
**De ce:** Cerința utilizatorului: ceasul să respecte ora reală din Run of Show; filtrele erau prea mici.

## [2026-12-12] — Run of Show compact, animații, texte hero
**Tip:** Design
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/Motion.css` (creat), `src/App.jsx`, `src/App.css`
**Ce s-a făcut:**
- **Run of Show:** zona de deasupra tabelului e compactă. „Afișare TV” stă acum lângă Personalizează și Adaugă cue. Eticheta „DESFĂȘURĂTOR DE SCENĂ” e scoasă. Sumarul are 4 celule într-un singur card, iar zona showcaller e mai joasă. Etichetele nu mai sunt cu majuscule mici, ci normale, lizibile. Tabelul începe cu circa 160 px mai sus. Pe mobil, butoanele trec pe rândul următor.
- **Animații** (`Motion.css`): tranziții fine pentru butoane și câmpuri (culoare, fundal, contur, umbră). Conținutul paginii apare cu fade la schimbarea modulului. Cardurile de sumar se ridică ușor la hover. Dialogurile se deschid cu scale și fade, iar fundalul cu fade. Rândurile din Run of Show, cheltuielile și cerințele din rider intră animat. Barele din P&L și progresul riderului cresc lin. Scroll-ul e lin. Regula existentă `prefers-reduced-motion` dezactivează toate animațiile pentru cine le are oprite din sistem.
- **Hero:** șters „ÎN CULISE, TOTUL SE LEAGĂ”. Adăugat sub titlu „…because people make it happen.”, care nu apare pe vederea Echipă.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Hover pe cardul artistului
**Tip:** Corecție
**Fișiere:** `src/App.css`
**Ce s-a făcut:** Eliminat dreptunghiul alb care apărea pe numele artistului la hover în Privire de ansamblu. Venea din regula globală `button:hover`, aplicată butonului care face cardul apăsabil. Hover-ul rămâne doar pe întregul card (contur și fundal discret).
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Finanțe și rol Artist, preluate din versiunea lui Emi
**Tip:** Funcționalitate | Design
**Fișiere:** `src/money.js` (creat), `src/Finance.jsx` (creat), `src/Finance.css` (creat), `src/App.jsx`, `src/App.css`
**Ce s-a făcut:**
- Din versiunea lui Emi (`Desktop/emi starpass`) au fost preluate doar funcțiile, refăcute în designul StarStage; nu s-a copiat niciun fișier, pentru că versiunea lui pornea de dinaintea lucrului din acest istoric.
- Modul nou **Finanțe**. Organizator: Buget & P&L pe eveniment (buget inițial, cheltuieli, buget rămas, venituri, profit net, cheltuieli pe categorii, P&L total pe toate evenimentele). Manager: Decont spectacol (onorariu, echipă, logistică, cotă artist, status plată) cu previzualizarea câștigului net, plus Buget & P&L al artistului. Calculele în cenți sunt identice cu cele ale lui Emi; datele demo de pornire sunt aceleași.
- Rol nou **Artist** (doar citire): Programul meu și Câștiguri. Nu poate muta activități și nu are panoul de cereri.
- Jurnalul poate primi intrări la nivel de eveniment (fără numele unui artist), folosite de bugetul organizatorului.
- Butoanele Zi / 3 zile / Săptămână / Listă din Calendarul logistic sunt mai mari (13 px, 38 px înălțime).
**De ce:** Cerința utilizatorului: integrarea funcțiilor noi ale lui Emi, păstrând designul și lucrul existent. Utilizatorul a ales: Finanțe, Server cu conturi, rol Artist ca vizualizare.
**Note / pași următori:** Verificat în browser: sume corecte (ex. 52.000 € buget, 30.600 € cheltuieli, net artist 2.400 € la 100% și 1.920 € la 80%), fără erori. Fișierul de calcule se numește `money.js`, nu `finance.js`: pe Windows, `finance.js` și `Finance.jsx` se confundă la import. **Serverul cu conturi nu este încă implementat**, urmează.

## [2026-12-12] — Ghid StarStage actualizat
**Tip:** Design | Documentație
**Fișiere:** `src/Guide.jsx` (creat), `src/Guide.css` (creat), `src/App.jsx`, `src/App.css`, `scripts/ui-smoke.cjs`
**Ce s-a făcut:** Ghidul din antet devine „Ghid StarStage”: titlu mare, centrat, cu steaua aplicației și un subtitlu pentru echipa de producție. Șapte carduri numerotate, câte unul pe modul, după aplicația actuală: Eveniment și rol, Run of Show, Calendar logistic (cu drag & drop), Team, Riders, Invitați și Acces, Cereri și Jurnal. Nota despre versiunea demonstrativă rămâne la final. Pe mobil, cardurile se așază pe o coloană. Eliminat CSS-ul vechi al ghidului.
**De ce:** Ghidul vechi era depășit (Agenda, panoul din dreapta); cerința utilizatorului pentru un ghid actualizat, cu titlu mare și centrat.
**Note / pași următori:** Elementele ghidului sunt `div`, nu `header`/`aside`, pentru că aplicația stilizează global aceste etichete (antetul fix și notificările).

## [2026-12-12] — Selector de artist cu căutare
**Tip:** Design | Funcționalitate
**Fișiere:** `src/ArtistPicker.jsx` (creat), `src/ArtistPicker.css` (creat), `src/App.jsx`, `src/App.css`, `scripts/rider-sheet-ui.cjs`
**Ce s-a făcut:** Selectorul nativ de artist este înlocuit cu un card mai mare (iconiță, nume, format, contor „activi/cotă” în echipă). La click se deschide o listă cu câmp de căutare, fără diacritice, navigabilă cu săgeți, Enter și Escape. Se închide la click în afară, iar focusul revine pe card. Pe mobil cardul ocupă lățimea disponibilă.
**De ce:** Cerința utilizatorului: card de artist mai mare și căutare.

## [2026-12-12] — Eliminare etichetă deasupra titlului modulului
**Tip:** Design
**Fișiere:** `src/App.jsx`
**Ce s-a făcut:** Eliminată eticheta „COORDONARE EVENIMENT” (și varianta „ECHIPĂ” pentru rolul Echipă) de deasupra titlului fiecărui modul.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Titlu pagină Echipă
**Tip:** Design
**Fișiere:** `src/App.jsx`
**Ce s-a făcut:** Titlul panoului „Echipă · Touring party” devine „Team”. Butonul modulului din navigația de sus devine tot „Team” (actualizate `scripts/ui-smoke.cjs` și `README.md`). Rolul demonstrativ „Echipă” rămâne neschimbat.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Echipă: listă pe artiști, cu căutare și filtre
**Tip:** Design | Funcționalitate
**Fișiere:** `src/TeamList.jsx` (creat), `src/TeamList.css` (creat), `src/App.jsx`, `scripts/ui-smoke.cjs`
**Ce s-a făcut:**
- Pagina Echipă este acum un tabel grupat pe artiști, după modelul din captura primită: antet de artist (nume, format, „Detalii”, „Membri: activi/cotă”, „+ Membru”), notă cu sosirea artistului și membrii la locație, rânduri cu cod acreditare, persoană (rol · grup · prezență), zonă de acces și stare.
- Căutare după nume, rol, artist, grup sau cod, fără diacritice; filtre după stare și grup.
- Starea Aprobat / Acces înregistrat deschide acreditarea cu QR; creionul editează membrul; „Detalii” deschide fișa artistului respectiv. Acreditările revocate/respinse apar tăiate.
- Organizatorul vede toți artiștii, managerul doar artistul coordonat. Pe mobil, rândurile devin carduri compacte.
- Fișa artistului poate fi deschisă pentru orice artist; după salvare rămâi pe pagina curentă.
- Eliminat textul „Oamenii, programul și detaliile. Împreună, într-un singur loc.” din pagina principală.
**De ce:** Cerințele utilizatorului: adaptarea exemplului „Talent & Backstage” la echipa artiștilor.
**Skilluri folosite:** `web-design-guidelines` (etichete pentru câmpuri, focus vizibil, `tabular-nums`, `translate="no"` pe coduri, conținut lung)
**Note / pași următori:** Verificat în browser la 1440 și 390 px: grupare, căutare, filtre, QR, Detalii, fără scroll orizontal. `ui-smoke.cjs` actualizat pentru noul tabel, dar nu a putut rula: versiunea Playwright disponibilă cere Chromium 1259, instalat este 1228.

## [2026-12-12] — Drag & drop în Calendarul logistic și culoarea rândurilor
**Tip:** Funcționalitate | Corecție
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/RunOfShow.css`
**Ce s-a făcut:**
- Activitățile din Calendarul logistic (vederile Zi, 3 zile, Săptămână) se mută prin tragere cu mouse-ul sau pe touch, cu pas de 5 minute. În 3 zile / Săptămână se pot muta și între zile. Calendarul se derulează automat la margini. Mutarea se salvează la eliberare și apare în jurnal; un click simplu deschide în continuare detaliile.
- Alternativă de la tastatură: Alt + ↑/↓ mută cu 15 minute, Alt + ←/→ cu o zi.
- Disponibil pentru organizator și manager; echipa vede calendarul fără mutare.
- Corectat Run of Show: la hover, rândurile colorate pierdeau culoarea, pentru că regula de hover avea prioritate. Același lucru afecta cue-ul activ. Culoarea rămâne acum, cu o nuanță mai deschisă la hover.
**De ce:** Cerințele utilizatorului.
**Skilluri folosite:** `web-design-guidelines` (alternativă de la tastatură pentru gesturi, fără selecție de text în timpul tragerii)
**Note / pași următori:** Verificat în browser: tragere 14:00 → 13:00, Alt+↓ → 13:15, click deschide detaliile, culoare păstrată la hover, fără erori în consolă. Vederea Listă nu are tragere; activitățile nu pot fi mutate înainte de prima oră afișată în grilă (se folosește formularul de editare).

## [2026-12-12] — Performanță și ordine în cod
**Tip:** Refactorizare | Corecție
**Fișiere:** `src/App.jsx`, `src/RunOfShow.jsx`, `src/RiderDocuments.jsx`, `src/RiderSheet.jsx`, `src/App.css`, `src/Planner.css` (creat), `vite.config.js`; șterse `ask-ai.js`, `prompt.txt`, `src/assets/` (hero.png, react.svg, vite.svg), `public/icons.svg`
**Ce s-a făcut:**
- Culoarea rândului din Run of Show se salvează o singură dată, la închiderea selectorului, nu la fiecare mișcare (o singură intrare în jurnal).
- Jurnalul fiecărui eveniment este limitat la ultimele 500 de intrări, pentru a nu umple `localStorage`.
- Run of Show, documentele rider și cititorul DOCX (`fflate`) se încarcă la cerere. JS inițial: 401 KB → 290 KB (126 → 93 KB gzip).
- CSS-ul din șirurile JS (`?inline`, `<style>`) mutat în fișiere `.css` importate normal; stilurile calendarului sunt în `src/Planner.css`.
- Salvarea locală unificată într-o funcție `save()`. Eliminate comentariile, fișierele neutilizate și scriptul `ask-ai.js`, care putea suprascrie `src/App.jsx`.
**De ce:** Analiza cu `web-design-guidelines` și `vercel-react-best-practices`; cerința utilizatorului de ordine în cod.
**Skilluri folosite:** `web-design-guidelines`, `vercel-react-best-practices`
**Note / pași următori:** Verificat: lint, build, 11 teste unitare, test în browser (încărcare la cerere, jurnal la schimbarea culorii, fără erori în consolă). Rămân: împărțirea `App.jsx` pe module, înlocuirea `confirm()` și autentificarea endpointului AI înainte de publicare.

## [2026-12-12] — Selector circular de culoare
**Tip:** Design
**Fișiere:** `src/RunOfShow.css`
**Ce s-a făcut:** Selectorul de culoare de pe fiecare rând Run of Show este circular, inclusiv mostra nativă de culoare.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Data lângă locație
**Tip:** Design
**Fișiere:** `src/RiderSheet.jsx`
**Ce s-a făcut:** Mutată data evenimentului lângă locație, în dreapta sus a foii rider.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Eliminare nume document din antet
**Tip:** Design
**Fișiere:** `src/RiderSheet.jsx`
**Ce s-a făcut:** Eliminată afișarea numelor documentelor sursă, precum „DAY 2.docx”, din antetul foii rider.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Selectoare lizibile și locație în dreapta
**Tip:** Design
**Fișiere:** `src/RiderSheet.jsx`, `src/RiderSheet.css`
**Ce s-a făcut:** Locația este în colțul dreapta sus al foii. Checkbox-urile au aspect uniform pentru hover, bifare și selecție parțială; focusul nu mai conturează tot rândul. Selectorul de stare are contur permanent, text mai mare și înălțime de 42 px pe desktop / 44 px pe mobil.
**De ce:** Cerințele utilizatorului privind hover-ul, poziția locației și lizibilitatea stării.

## [2026-12-12] — Cereri flotante și carduri complet apăsabile
**Tip:** Design | Funcționalitate
**Fișiere:** `src/App.jsx`, `src/App.css`, `scripts/ui-smoke.cjs`
**Ce s-a făcut:** Cererile echipei pornesc închise și se deschid dintr-un buton circular, cu indicator numeric. Panoul compact folosește popover nativ, închidere prin Escape/click exterior și animație discretă cu suport reduced motion. Eliminată coloana rezervată cererilor. Cardurile artiștilor au întreaga suprafață apăsabilă, cu selectorul de prezență independent și focus de tastatură vizibil.
**De ce:** Reducerea spațiului ocupat și interacțiuni mai ușor de folosit.
**Note / pași următori:** Verificate fluxul cererilor, deschiderea/închiderea la 1440 și 390 px, cardul și selectorul independent. Panoul este pentru cererile echipei, nu un serviciu AI.

## [2026-12-12] — Simplificare antet și exemple hospitality
**Tip:** Design | Funcționalitate
**Fișiere:** `src/RiderSheet.jsx`, `src/App.jsx`
**Ce s-a făcut:** Antetul afișează „STARSTAGE PLATFORM”, fără „PRODUCȚIE LIVE / RIDER”. Eliminat titlul generic, numerotarea și numărul cerințelor; cabinele reale rămân afișate. Adăugate o singură dată 10 cerințe de exemplu la Hospitality & cabine pentru MIRA în evenimentele demonstrative, fără eliminarea cerințelor existente.
**De ce:** Cerințele utilizatorului de simplificare a foii și populare cu exemple.

## [2026-12-12] — Centrare nume artist pe rider
**Tip:** Design
**Fișiere:** `src/RiderSheet.css`
**Ce s-a făcut:** Centrat blocul cu numele artistului și evenimentul în antetul foii rider.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Denumire în antetul foii
**Tip:** Design
**Fișiere:** `src/RiderSheet.jsx`
**Ce s-a făcut:** Înlocuit „STARSTAGE” cu „STAR STAGE PLATFORM” în antetul foii rider.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Eliminare contor pregătire din rider
**Tip:** Design
**Fișiere:** `src/RiderSheet.jsx`, `scripts/rider-sheet-ui.cjs`
**Ce s-a făcut:** Eliminat contorul numeric și textul „pregătite” din antetul foii.
**De ce:** Cerința utilizatorului de simplificare a interfeței.

## [2026-12-12] — Eliminare subsol foaie rider
**Tip:** Design
**Fișiere:** `src/RiderSheet.jsx`
**Ce s-a făcut:** Eliminat subsolul foii cu numele artistului / RIDER și „People make it happen”.
**De ce:** Cerința utilizatorului de simplificare a foii.

## [2026-12-12] — Denumire modul Riders
**Tip:** Design
**Fișiere:** `src/App.jsx`, `README.md`, `scripts/rider-sheet-ui.cjs`, `scripts/rider-real-docx.cjs`, `scripts/rider-ui.cjs`
**Ce s-a făcut:** Redenumit modulul din „Rider” în „Riders”, inclusiv titlul paginii și referințele din teste și documentație.
**De ce:** Cerința utilizatorului.

## [2026-12-12] — Rider ca foaie digitală
**Tip:** Design | Funcționalitate
**Fișiere:** `src/RiderSheet.jsx`, `src/RiderSheet.css`, `src/App.jsx`, `scripts/rider-sheet-ui.cjs`, `scripts/rider-ui.cjs`, `scripts/rider-real-docx.cjs`, `scripts/ui-smoke.cjs`, `README.md`
**Ce s-a făcut:**
- Redenumit modulul în „Rider”. Cerințele apar pe o foaie albă cu lățime apropiată A4, colțuri rotunjite, antet artist/eveniment, surse și progres.
- Grupare după cabină și categorie/secțiune; stări pe fiecare rând, detalii extensibile cu citatul original, notițe și editare.
- Selecție individuală sau totală și actualizare comună a stării. Bifa nu schimbă pregătirea. Alternativele în masă cer o descriere.
- Hover discret și selecție cu tentă rece, fără schimbări de dimensiune; focus vizibil și respectarea reducerii mișcării. Mobilul adaptează rândurile fără micșorarea foii.
**De ce:** Utilizatorul dorește familiaritatea unui rider pe hârtie cu acțiuni digitale rapide.
**Note / pași următori:** Aspectul A4 este adaptabil, fără paginare sau export PDF nou. Stările folosesc persistența și jurnalul existente.

## [2026-12-12] — Import la nivel de eveniment și citire reală DOCX
**Tip:** Funcționalitate | Corecție
**Fișiere:** `src/docx-rider.js`, `src/App.jsx`, `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `server/rider-api.js`, `package.json`, `package-lock.json`, `scripts/rider-real-docx.cjs`, `scripts/rider-ui.cjs`, `README.md`
**Ce s-a făcut:**
- Documentele se încarcă la eveniment, fără artist obligatoriu; se poate alege explicit un artist înainte de încărcare sau detectarea din document.
- Importul propune destinații separate, permite crearea artiștilor detectați și păstrează cabinele. Importul fără destinație este blocat. Documentele vechi per artist rămân accesibile.
- DOCX poate fi citit local, fără AI, cu textul original și revizuire obligatorie. Detectarea structurii este euristică, nu interpretare AI. PDF/DOC continuă să necesite serviciul AI pentru extragere.
- Verificat documentul real `DAY 2.docx` într-un context de test izolat: 8 artiști, 222 rânduri propuse, cabine separate, continuări de text reunite și reimport blocat. Datele browserului utilizatorului nu au fost modificate de test.
**De ce:** Documentul include mai mulți artiști; atașarea la artistul selectat pierdea această structură.
**Note / pași următori:** Rândurile propuse necesită verificare; testul validează fluxul și separarea, nu aprobarea semantică a tuturor cerințelor. AI real rămâne neconfigurat.

## [2026-12-12] — Diagnostic extracție AI neconectată
**Tip:** Configurare
**Fișiere:** `.env.local` (local, ignorat)
**Ce s-a făcut:** Verificat endpointul real: `configured: false`. Pregătit fișierul local din `.env.example`, fără suprascrierea unei configurații existente. Cheia rămâne necompletată.
**De ce:** Încărcarea funcționează, însă extracția reală nu poate porni fără cheia API. Testele simulate nu verifică serviciul extern.
**Note / pași următori:** Utilizatorul completează cheia exclusiv în `.env.local`, apoi repornește serverul. După configurare trebuie verificat importul pe un rider real.

## [2026-12-12] — Ridere în PDF și Word
**Tip:** Funcționalitate
**Fișiere:** `src/document-format.js`, `src/RiderDocuments.jsx`, `src/pdf-store.js`, `src/App.jsx`, `server/rider-api.js`, `scripts/rider-api.test.js`, `scripts/rider-ui.cjs`, `README.md`
**Ce s-a făcut:** Același flux acceptă PDF, DOC și DOCX, cu verificarea extensiei, semnăturii și tipului MIME, păstrarea originalului și extragere AI. Interfața folosește „Adaugă document”. Pentru Word, sursa este citatul din document, fără paginare inventată. Stocarea existentă a PDF-urilor rămâne compatibilă.
**De ce:** Riderele pot veni atât ca PDF, cât și ca document Word.
**Note / pași următori:** Integrarea AI necesită în continuare cheia API. Word este analizat textual; schemele incluse ca imagini necesită export PDF.

## [2026-12-12] — Ridere PDF și navigație Run of Show
**Tip:** Funcționalitate | Design | Corecție
**Fișiere:** `src/App.jsx`, `src/RunOfShow.jsx`, `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `src/pdf-store.js`, `server/rider-api.js`, `vite.config.js`, `.env.example`, `README.md`, `scripts/rider-api.test.js`, `scripts/rider-ui.cjs`, `scripts/rundown-ui.cjs`, `scripts/ui-smoke.cjs`
**Ce s-a făcut:**
- Redenumit modulul Agenda în Run of Show. Editorul păstrează dockul și selectorii; doar Afișare TV ascunde interfața. Înapoi revine la editor.
- Adăugate PDF-uri per artist, stocate în IndexedDB, cu descărcare și detectarea documentelor duplicate.
- Integrată extracția PDF prin OpenAI Responses pe server, cu limită de 10 MB, validare, gestionarea erorilor și cheie exclusiv în mediu server.
- Cerințele extrase se verifică, editează și selectează înainte de import. Se păstrează sursa, pagina și citatul, iar cerințele pornesc în starea Solicitat. Reimportarea aceleiași cerințe este blocată.
**De ce:** Flux simplu de la documentul real al artistului la cerințe gestionabile de producție.
**Skilluri folosite:** `openai-docs` — prima integrare API.
**Note / pași următori:** Nu există cheie API configurată. Testele AI folosesc răspunsuri simulate; analiza reală necesită `.env.local`. Endpointul este pentru rulare locală; publicarea cere backend autentificat.

## [2026-12-12] — Agenda deschide editorul
**Tip:** Corecție
**Fișiere:** `src/RunOfShow.jsx`
**Ce s-a făcut:** Agenda deschide implicit editorul Run of Show. Afișarea pentru televizor se activează exclusiv prin butonul „Afișare TV”.
**De ce:** Accesul în Agenda nu trebuie să trimită automat utilizatorul în modul de prezentare.

## [2026-12-12] — Eliminare etichetă din antet
**Tip:** Design
**Fișiere:** `src/App.jsx`
**Ce s-a făcut:** Eliminată eticheta „Demo local” și indicatorul asociat din antet.
**De ce:** Cerința utilizatorului de simplificare a interfeței.

## [2026-12-12] — Run of Show în Agenda
**Tip:** Funcționalitate | Design | Documentație
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/rundown.js`, `src/App.jsx`, `src/App.css`, `scripts/rundown.test.js`, `scripts/rundown-ui.cjs`, `scripts/ui-smoke.cjs`, `README.md`
**Ce s-a făcut:**
- Adăugate vederile Run of Show și Calendar logistic în Agenda, cu spațiu complet pentru tabelul de scenă.
- Cue-uri numerotate, artist, responsabil, durată la secundă, oră fixă sau calculată, instrucțiuni pentru departamente și note.
- Editare, adăugare, duplicare, ștergere și reordonare cu recalculare; semnalizare suprapuneri/intervale libere și suport după miezul nopții.
- Culori pe rând: accent discret sau fundal subtil. Coloane tehnice configurabile și coloane personalizate, fără pierderea datelor la ascundere.
- Urmărire locală GO / cue următor / încheiere pentru organizator, cronometru, timpi efectivi, versiune și jurnal. Editarea structurii este blocată cât timp un cue este activ.
- Protecție la salvarea unui formular deschis pe o versiune veche, după actualizarea din altă filă.
**De ce:** Un desfășurător de execuție clar și personalizabil pentru producția live, distinct de programul logistic.
**Verificări:** Cinci teste de calcul și stare, test browser dedicat, regresia fluxurilor existente, build/lint, capturi desktop și mobil.
**Note / pași următori:** Convenții inspirate din documentația Shoflo. Planificare pentru o singură scenă; nu sincronizează automat calendarul și nu comandă echipamente. Stocare și urmărire locale.

## [2026-12-12] — StarStage: interfață glass și coordonarea organizațiilor
**Tip:** Design | Funcționalitate | Documentație
**Fișiere:** `src/App.jsx`, `src/App.css`, `src/index.css`, `src/labels.js`, `public/favicon.svg`, `index.html`, `.oxlintrc.json`, `.gitignore`, `scripts/ui-smoke.cjs`, `README.md`
**Ce s-a făcut:**
- Uniformizat numele vizibil în StarStage; păstrată cheia localStorage existentă pentru compatibilitate cu datele salvate.
- Interfață deschisă cu suprafețe translucide, accente albastre discrete, stea din sticlă și navigare pentru mobil.
- Navigare în dock plutitor sus; orbite animate în jurul stelei, reacție la cursor și respectarea preferinței de reducere a mișcării. Eliminat subtitlul „Spațiul echipei / Producție live” din antet.
- Lista de invitați grupează fiecare artist cu Touring party și Guest list, cote distincte și editare/QR legate explicit de artistul corect. Slogan: „People make it happen”. Eliminat fundalul etichetelor de acces și status.
- Eliminat rolul Artist și opțiunea de vizibilitate către artist. Organizatorul și managerul coordonează nevoile și prezența artistului.
- Reorganizat modulele: privire de ansamblu, agendă, echipă, rider, invitați, acces și jurnal. Păstrate cererile, cotele, QR, aprobarea, simularea intrării și revocarea.
- Localizat interfața principală și stările în română; migrat accentele galbene/verzi din agenda salvată.
- Listele goale de echipă/rider nu mai înseamnă automat pregătit. Adăugat ghid în aplicație și documentație.
- Exclus exemplele independente din directoarele de skilluri din verificarea lint.
**De ce:** Coordonarea evenimentelor pentru echipe, fără a impune artistului folosirea aplicației.
**Verificări:** Build, lint și test browser pentru cereri, membri, QR, scanare simulată, revocare, persistență, roluri, ghid și mobil. Inspectate capturile desktop/mobil.
**Note / pași următori:** Backendul, autentificarea, autorizarea, sincronizarea între dispozitive, criptarea și API-urile necesită implementare separată; modul demonstrativ este indicat explicit.

## [2026-12-12] — Instalare skilluri și MCP
**Tip:** Configurare
**Fișiere:** `.claude/skills/` (creat), `C:\Users\Emi\.claude.json` (config MCP locală proiectului)
**Ce s-a făcut:**
- **UI/UX Pro Max**: `npm install -g ui-ux-pro-max-cli` + `uipro init --ai claude`. Skilluri instalate: `ui-ux-pro-max`, `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides`.
- **vercel-react-best-practices** (vercel-labs/agent-skills): instalat manual în `.claude/skills/vercel-react-best-practices` (76 fișiere), din cauza lipsei `git` pe sistem.
- **design-taste-frontend** (Leonxlnx/taste-skill, v2.5.1): instalat manual în `.claude/skills/design-taste-frontend` (1631/1631 fișiere). Conține un hook `Stop` scris în bash (rulează `scripts/gate.mjs`); necesită Git Bash pe Windows.
- **caveman** (JuliusBrussee/caveman, `-g`): instalat global în `C:\Users\Emi\.claude\skills\` (toate skillurile din `skills/`, 63 fișiere: caveman, cavecrew, caveman-review, surgical-patch, safe-refactor, lean-build etc.).
- **context-mode-2** (mksglu/context-mode): **neinstalat** — skillul nu există în repository (există doar `ctx-doctor`, `ctx-stats`, `ctx-upgrade`, care depind de serverul MCP context-mode).
- **MCP Playwright**: `claude mcp add playwright npx @playwright/mcp@latest` (scope local).
**De ce:** Pregătirea mediului de lucru, la cererea utilizatorului.
**Note / pași următori:**
- `git` nu este instalat; `npx skills add` eșuează. Recomandat: `winget install Git.Git`.
- Skillurile noi și serverul MCP devin active după repornirea Claude Code.

## [2026-12-12] — Inițializare istoric
**Tip:** Documentație
**Fișiere:** `ISTORIC.md` (creat), `CLAUDE.md` (creat)
**Ce s-a făcut:** Creat fișierul de istoric și regula ca fiecare modificare să fie consemnată aici.
**De ce:** Cerința de a păstra o memorie completă a tuturor schimbărilor din proiect.
**Note / pași următori:**
- Stare inițială proiect: aplicație React 19 + Vite 8, lint cu oxlint, iconițe lucide-react.
- Structură `src/`: `App.jsx`, `App.css`, `index.css`, `main.jsx`, `assets/` (hero.png, react.svg, vite.svg).
- Urmează încărcarea skillurilor și începerea lucrului.
