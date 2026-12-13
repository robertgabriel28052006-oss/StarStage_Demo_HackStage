# Istoric modificări — Stagepass-RO

Acest fișier ține evidența tuturor modificărilor făcute în proiect: ce s-a schimbat, unde și de ce.
Intrările noi se adaugă **sus**, cele mai recente primele.

## [2026-12-13] — Publicat pe GitHub: versiunea locală devine `main`
**Tip:** Publicare
**Fișiere:** tot proiectul (commit), `ISTORIC.md`
**Ce s-a făcut:**
- Toată munca locală a fost pusă într-un commit pe `main`.
- Cele 2 commit-uri de pe GitHub (`7f0c489`, `d2d05a6`, din 2026-12-12) au fost integrate printr-un merge `-s ours`. Rămân în istoric, dar conținutul lor nu se aplică.
- Push normal, nu forțat, pe `origin/main`. Workflow-ul de GitHub Pages reconstruiește demo-ul.
**Verificat:** scanare de secrete pe fișierele adăugate (nimic găsit); `.gitignore` exclude `.claude/`, `.env`, `node_modules`, `dist`, `artifacts/`; build și teste trecute înainte de commit.
**De ce:** cerința utilizatorului: „ce e acum aici e ce vreau să fie acolo”.

---

## [2026-12-13] — Riders (Organizator): căutare după artist sau cerință
**Tip:** Funcționalitate
**Fișiere:** `src/App.jsx`, `src/Star.css`, `scripts/rider-search-ui.cjs` (nou), `ISTORIC.md`
**Ce s-a făcut:**
- Bară de căutare deasupra filtrului de artiști, doar în vederea Organizatorului.
- Caută atât în numele artistului, cât și în textul cerințelor. Ignoră diferența dintre litere mari și mici și diacriticele („apa” găsește „apă”).
- În timp ce scrii, lista de artiști și riderele afișate se filtrează. Apare contorul „N din M artiști”, iar când nu există rezultate se afișează „Niciun artist sau cerință pentru «…»”.
- Escape sau butonul ✕ golesc căutarea. Orice text nou readuce filtrul la „Toți artiștii”, ca să nu rămână ascuns un rezultat.
- Chenarul și focusul folosesc stilul comun al câmpurilor, în ambele teme.
**Verificat:** build și lint fără erori; `rider-search-ui` PASS (nume parțial, cerință fără diacritice, rezultat gol, Escape, tema închisă, zero erori); `rider-auto-ui`, `rundown-ui`, `team-ui`, `access-ui`, `finance-share-ui` PASS; audit mobil fără depășiri.
**De ce:** cerința utilizatorului: cu 100 de artiști, găsirea manuală nu e practică.

---

## [2026-12-13] — Run of Show: fără bară de derulare orizontală pe desktop
**Tip:** Corectură
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `scripts/rundown-ui.cjs`, `ISTORIC.md`
**Ce s-a făcut:**
- Tabelul are lățimea containerului, măsurată cu `ResizeObserver`. Trasă de mouse sau mărită cu săgețile, o coloană crește doar cât spațiu liber a rămas, deci tabelul nu iese niciodată din ecran.
- Dacă lățimile salvate nu încap, de exemplu pe un laptop mai îngust, se micșorează doar spațiul de peste minimul fiecărei coloane. STATUS, CUE și START PLAN rămân întregi, iar coloanele de text cedează primele.
- Minimele noi: STATUS 88 px, CUE 76 px, START PLAN 122 px. Lățimile implicite încap exact la 1440 px.
- Sub 900 px (telefon, tabletă) tabelul rămâne derulabil în interiorul lui; altfel cele 8 coloane n-ar fi lizibile.
- La tragere nu se mai selectează textul din antet. Titlurile lungi trec pe două rânduri în loc să fie tăiate.
**Verificat:** tragere cu mouse-ul spre dreapta, cu 900 px, pe coloanele Responsible și Status, la 1280, 1440 și 1920 px: lățimea derulabilă e egală cu lățimea vizibilă de fiecare dată; `rundown-ui` PASS, inclusiv verificarea că nu apare derulare orizontală după mărirea unei coloane.
**De ce:** cerința utilizatorului: nicio bară de derulare la dreapta.

---

## [2026-12-13] — Riders: titlurile secțiunilor („Hospitality · 12 din 12”) lizibile
**Tip:** Interfață
**Fișiere:** `src/RiderSheet.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Titlul secțiunii crește de la 9 px gri la 13 px, greutate 700, în culoarea textului principal, cu o linie fină dedesubt.
- Contorul („12 din 12”) are acum 12,5 px; când secțiunea e completă, apare în auriu.
- Regulile se aplică în ambele teme.
**Verificat:** build fără erori; captură în tema deschisă și în cea închisă (12 titluri la 13 px); `rider-auto-ui` PASS.
**De ce:** sesizarea utilizatorului: titlurile abia se vedeau.

---

## [2026-12-13] — Run of Show: tabel de producție live (STATUS · CUE · START PLAN · DUR · SEGMENT · CUE TITLE · TECHNICAL NOTES · RESPONSIBLE)
**Tip:** Funcționalitate + Interfață
**Fișiere:** `src/rundown.js`, `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/RunOfShowScreen.jsx`, `scripts/rundown.test.js`, `scripts/rundown-ui.cjs`, `ISTORIC.md`
**Ce s-a făcut:**
- **Arhitectură, analizată înainte de implementare:** datele rămân în `event.rundown`. Calculul orelor (`resolveRundown`, cue-uri fixe sau legate), GO, încheierea, decalarea +10/+15 min, drepturile (`canEdit`/`canCall`) și sincronizarea prin `onChange` și Jurnal rămân neschimbate.
- **Stări operaționale (`cueStates`):**
  - un singur LIVE: cue-ul care rulează, roșu discret cu nuanță pe tot rândul, ca pe afișajul TV;
  - cel mult un NEXT: primul cue neîncheiat după LIVE, sau primul neîncheiat când nu rulează nimic; contur auriu StarStage;
  - QUEUED: text neutru;
  - DONE: bifă, rând estompat, titlu tăiat.
  - Stările se actualizează la fiecare GO. Starea de plan (De confirmat / Pregătit) apare în rândul de detalii.
- **Conflict cu ore fixe (`fixedConflict`):** când cue-ul LIVE își depășește durata, se calculează cât împinge cue-urile legate până la primul cue cu oră fixă. Avertismentul apare sub consolă, iar rândul afectat e marcat „Conflict +HH:MM:SS”. Suprapunerile deja existente în plan nu sunt numărate de două ori.
- **Coloane în ordinea cerută.** Tipul cue-ului devine SEGMENT. Orele și duratele sunt monospace, cu cifre tabulare. Ora planificată apare tăiată sub ora decalată, iar orele fixe au marcajul „FIX”.
- **Responsabil: nume și rol în producție** (Showcaller, Stage Manager, Production Manager, Audio Engineer, FOH/Monitor Engineer, Lighting Designer, Video Director, Artist Liaison).
  - Câmp nou `role` pe cue. Valorile vechi, precum „Stage manager” salvat în `owner`, sunt citite automat ca rol.
  - Rolul apare și în formularul cue-ului și pe afișajul TV.
- **Editare direct în tabel:**
  - titlu, note tehnice (Ctrl+Enter), nume responsabil și rol: oricând, pentru cine are drept de editare;
  - durată (HH:MM:SS, validată): doar când nu rulează niciun cue live, ca orice modificare de timp.
  - Escape anulează editarea. Fiecare modificare apare în Jurnal.
- **Coloane redimensionabile:** prin tragere, cu săgețile (Shift = pas de 40 px) sau prin dublu-click pentru resetare. Lățimile se salvează pe dispozitiv (`stagepass.ros.widths.v1`), iar spațiul rămas îl preia ultima coloană.
- **Antet lipit sus**, separatoare fine, text de 14 px, rânduri de 58 px. Notele se limitează la 2 rânduri și se afișează complet la extinderea rândului.
- **Cardul „Urmează”** e mai lizibil: nume 20 px, oră 16 px, contur auriu.
- **Personalizează:** a rămas doar numele desfășurătorului și ora de pornire. Coloanele de departament nu mai fac parte din tabel; conținutul lor existent apare în rândul de detalii.
- **Date demo mai bogate:** porți, line check, anunț de siguranță, video intro, MC, standby, concert, encore, încheiere, video outro și evacuare, fiecare cu note tehnice și responsabil. Se văd după „Reset Demo”.
**Verificat:**
- `node --test scripts/rundown.test.js`: 9/9, inclusiv 3 teste noi (stări LIVE/NEXT/QUEUED/DONE la GO, conflict cu ora fixă, responsabil și rol).
- `rundown-ui` PASS (ordinea coloanelor, antet lipit sus, editare notă/rol/nume, Escape, redimensionare salvată, LIVE urmat de NEXT).
- `team-ui`, `access-ui`, `calendar-swap-ui`, `finance-share-ui` PASS.
- Audit mobil: zero depășiri, zero erori. Capturi în tema deschisă și închisă.
**De ce:** brief-ul pentru un tabel de producție profesional, captura de referință a utilizatorului și cerințele ulterioare: mai mare, „Urmează” lizibil, LIVE roșu, mai multe cue-uri de test.

---

## [2026-12-13] — Mobil (< 768 px): programul începe cu „Urmează” și apelul către manager; Lineup fără depășire orizontală
**Tip:** Interfață (doar mobil)
**Fișiere:** `src/Mobile.css` (nou), `src/App.jsx`, `src/Talent.css`, `ISTORIC.md`
**Ce s-a făcut:**
- `Mobile.css` conține o singură regulă `@media (max-width: 767px)`, deci desktopul și laptopul rămân identice.
- În Program/Agenda (Artist, Echipă, Manager), pe telefon apar întâi cazarea, „Urmează în program” și cardul de apel către manager. Lista completă a zilei vine după ele.
- Cardul de apel are 56 px înălțime, chenar vizibil și feedback auriu la atingere.
- Pe telefon rămân doar vizualizările „Zi” și „Listă”; „3 zile” și „Săptămână” nu încap la 390 px. Butoanele au primit un atribut `data-view`, fără efect vizual.
- Filtrele de categorie stau acum pe un singur rând derulabil cu degetul, nu pe trei rânduri.
- Lineup & Buget (Organizator): o etichetă `sr-only` din antetul tabelului ieșea din zona derulabilă și lărgea pagina la 730 px. `.talent-scroll` are acum `position: relative`, doar pe mobil.
**Verificat:**
- Audit Playwright la 390 px pentru toate rolurile (Organizator, Manager, Echipă, Artist) și toate paginile: lățimea documentului este 390 px, fără depășire, și zero erori.
- Capturi în tema luminoasă și în cea întunecată.
- `rundown-ui`, `team-ui`, `access-ui`, `calendar-swap-ui`, `finance-share-ui`: PASS.
**De ce:** brief-ul pentru mobil: pe telefon, utilizatorul vede întâi ce urmează și poate suna managerul dintr-o atingere, fără aglomerare și fără derulare orizontală.

---

## [2026-12-13] — Run of Show: cardul „Urmează” centrat, compact, în colțul din dreapta după GO
**Tip:** Interfață
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Cardul are trei rânduri centrate: „Urmează” (11 px, culoare secundară), numele artistului (14 px, greutate 550; dacă nu există artist, apare titlul cue-ului) și ora programată (12 px, cifre tabulare, „+1 zi” cu greutate normală).
- Am scos numărul cue-ului, eticheta suplimentară și rândul de meta. Întârzierea apare doar ca text cu culoarea de întârziere lângă oră.
- Chenar de 1 px la 18% din culoarea textului, colțuri de 6 px, fără umbre sau gradient. Lățime minimă 168 px.
- Pe ecrane mai late de 1100 px, cardul stă ultimul în consolă, în colțul din dreapta după GO (prin `order`). Sub 1100 px, așezarea rămâne cea existentă.
- Datele se actualizează în continuare live (`aria-live="polite"`).
**Verificat:** build și lint fără erori; captură a consolei pe desktop; `rundown-ui` PASS.
**De ce:** brief-ul utilizatorului și cerințele ulterioare: card în dreapta după GO, mai compact, apoi mai lat.

---

## [2026-12-13] — Calendar: la drag & drop peste alt bloc, cele două își schimbă locurile
**Tip:** Funcționalitate
**Fișiere:** `src/App.jsx`, `scripts/calendar-swap-ui.cjs` (nou), `ISTORIC.md`
**Ce s-a făcut:**
- În calendar (programul artistului și Calendarul logistic), dacă un bloc este lăsat cu marginea de sus în interiorul altui bloc, cele două își schimbă orele de început. Blocul tras ia locul celui peste care a ajuns, iar acela trece în locul de unde a plecat blocul tras.
- Schimbul se face printr-o singură modificare (`swapCalls`), cu o singură intrare în Jurnal: „A ⇄ B · locuri schimbate”. Funcționează și între blocuri ale unor artiști diferiți, în vederea Organizatorului.
- Mutarea într-un interval liber funcționează ca înainte (`moveCall`). Escape anulează tragerea. Fiecare bloc își păstrează durata.
**Verificat:** build și lint fără erori; `scripts/calendar-swap-ui.cjs` PASS („Hotel check-in” 09:00 ⇄ „Mic dejun” 10:00; intrare în Jurnal; date păstrate după reîncărcare; zero erori în consolă).
**De ce:** cerința utilizatorului: la suprapunere, blocurile trebuie să facă schimb de locuri, nu să se suprapună.

---

## [2026-12-13] — Antet: „MY EVENTS” centrat deasupra selectorului
**Tip:** Interfață
**Fișiere:** `src/EventPicker.css`, `ISTORIC.md`
**Ce s-a făcut:** eticheta „MY EVENTS” este acum centrată deasupra butonului de eveniment, în vederile Manager și Artist (`.world-pickers`). Eticheta „EVENIMENT” a Organizatorului rămâne aliniată ca înainte.
**Verificat:** build fără erori; captură a antetului în vederea Manager.
**De ce:** cerința utilizatorului.

---

## [2026-12-13] — Antet: „EVENIMENTELE LUI {ARTIST} · N” devine „MY EVENTS”
**Tip:** Interfață
**Fișiere:** `src/EventPicker.jsx`, `src/App.jsx`, `ISTORIC.md`
**Ce s-a făcut:**
- În vederile Manager și Artist, eticheta selectorului de eveniment este acum „MY EVENTS”, fără numele artistului și fără număr.
- Am eliminat contorul rămas fără folosire (`count`, prop-ul `artistEventsCount`). Pentru Organizator eticheta rămâne „EVENIMENT”.
**Verificat:** build și lint fără erori; captură a antetului în vederea Manager, fără erori în consolă.
**De ce:** cerința utilizatorului.

---

## [2026-12-13] — Team: eliminat textul „toți artiștii, echipe și invitați”
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `ISTORIC.md`
**Ce s-a făcut:** în banda de statistici a rămas doar eticheta „Tot evenimentul”. Explicația de sub ea a fost ștearsă.
**Verificat:** build fără erori; `scripts/team-ui.cjs` PASS.
**De ce:** cerința utilizatorului: textul nu aducea informație utilă.

---

## [2026-12-13] — Riders: eliminat titlul „Documente rider · …”
**Tip:** Interfață
**Fișiere:** `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `ISTORIC.md`
**Ce s-a făcut:** am șters titlul „Documente rider · Toți artiștii” (respectiv „· {artist}”). Selectorul de artist rămâne aliniat la dreapta.
**Verificat:** build și lint fără erori; `scripts/rider-auto-ui.cjs` PASS; captură a zonei de încărcare.
**De ce:** cerința utilizatorului.

---

## [2026-12-13] — Câmpuri select și dropdown: contrast, hover și focus; spațiu în „StarStage Platform”
**Tip:** Interfață
**Fișiere:** `src/Fields.css` (nou), `src/App.jsx`, `ISTORIC.md`
**Ce s-a făcut:**
- Chenarele selectoarelor abia se vedeau, pentru că tokenul `--rule` are doar 7–8% opacitate. Am adăugat `Fields.css`, încărcat ultimul, care se aplică tuturor elementelor `select` din aplicație și butonului de alegere a evenimentului. Excepție face selectorul intern, fără chenar, din `.event-picker`.
- Valorile chenarului:
  - în repaus: 24% din culoarea textului (26% în modul întunecat);
  - la hover: 42% (46%);
  - la focus de la tastatură: 70%, plus un inel de 3 px în auriul StarStage, discret.
  - Dropdown-ul de eveniment deschis folosește chenarul de focus.
- Am unificat chenarul la 1 px și colțurile la 8 px pentru toate selectoarele. Selectorul de rol din antet avea 3 px, celelalte 12 px. Tranzițiile durează 200 ms.
- Culorile pornesc de la `--ink`, deci modurile luminos și întunecat se adaptează automat. Nu am adăugat umbre sau decorațiuni.
- În logo, între „StarStage” și „Platform” este acum un spațiu real.
**Verificat:** build fără erori; capturi în modurile luminos și întunecat (antet și Acces), fără erori în consolă; `access-ui`, `team-ui` și `finance-share-ui` PASS.
**De ce:** elementele interactive trebuie să se distingă clar de fundal; în logo lipsea spațiul.

---

## [2026-12-13] — Riders: cerințele lungi se rup pe rânduri în coloana lor
**Tip:** Corectură
**Fișiere:** `src/RiderSheet.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Titlul cerinței este un buton, iar butoanele au implicit `white-space: nowrap`. De aceea frazele lungi rămâneau pe un singur rând și treceau peste coloana vecină.
- Titlul și textul se rup acum pe mai multe rânduri (`white-space: normal`, `overflow-wrap: anywhere`, `min-width: 0`), la orice lățime de ecran. Până acum regula se aplica doar sub 480 px.
**Verificat:** build fără erori; verificare cu DAY 2.docx (DON TOLIVER): 0 rânduri care depășesc coloana, iar cerințele lungi se rup corect pe două rânduri.
**De ce:** sesizarea utilizatorului: textul din dreapta se suprapunea peste coloana din stânga.

---

## [2026-12-13] — Riders: import automat într-un singur pas pentru toți artiștii; un singur rând per document
**Tip:** Funcționalitate + Corectură
**Fișiere:** `src/App.jsx`, `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `scripts/rider-auto-ui.cjs` (nou), `ISTORIC.md`
**Ce s-a făcut:**
- **Import într-un singur pas.** În modul „Toți artiștii”, un document cu mai mulți artiști este procesat complet la încărcare:
  - fiecare artist detectat își primește cerințele;
  - artiștii care lipsesc din lineup sunt creați automat;
  - butoanele „Adaugă «ARTIST»”, apăsate unul câte unul, au fost eliminate.
  - Un document cu un singur artist, al cărui nume nu e în lineup, creează și el artistul automat. Dacă numele nu apare deloc în document, rămâne alegerea manuală a destinatarului.
- **Bug corectat.** Mai multe `commit`-uri în același pas porneau fiecare de la aceeași stare veche și se suprascriau între ele. Noua funcție `importRiderGroups` face totul într-un singur `commit` și o singură intrare în Jurnal.
- **Mesaj de rezultat.** După import apare un rezumat: total cerințe, numărul pe fiecare artist, câte s-au importat și câți artiști au fost adăugați.
- **Un singur rând per document.** DAY 2.docx nu mai apare de 7 ori. Rândul arată „7 artiști · 217 cerințe în rider”, cu lista artiștilor și numărul de cerințe dedesubt. Pastilele pe artiști și foile „Rider digital” au rămas neschimbate.
- „Sintetizează din nou” procesează documentul din nou pentru toți artiștii, fără să dubleze cerințe sau artiști.
- Am înlocuit textul de depanare „System check” cu „Toți artiștii” și mesaje obișnuite. Nu există niciun document preîncărcat.
**Verificat:** build și lint fără erori; `scripts/rider-auto-ui.cjs` PASS cu DAY 2.docx real: 7 artiști creați într-un pas, cu 7 pastile noi; un rând de document; niciun buton per artist; „System check” absent; re-sinteza fără dubluri; date păstrate după reîncărcare; descărcare .docx; mod întunecat; zero erori în consolă.
**De ce:** importul unui rider cu mai mulți artiști cerea clicuri manuale pentru fiecare artist, iar lista de documente repeta același fișier pentru fiecare.

---

## [2026-12-13] — Finanțe: link Contabil (Manager și Organizator), tip document; eliminat „Timp pe categorii”
**Tip:** Funcționalitate
**Fișiere:** `src/App.jsx`, `src/Finance.jsx`, `src/Finance.css`, `src/money.js`, `scripts/finance-share-ui.cjs` (nou), `ISTORIC.md`
**Ce s-a făcut:**
- **Link Contabil** în pagina Finanțe, pentru Manager și Organizator, cu două butoane: „Copiază link” și „Deschide link Contabil”.
  - Formatul linkului: `?demo=contabil&from=1|3&ev=…`.
  - Linkul are acces doar la Finanțe: un singur modul în navigare și fără selectorul „Cont activ”.
  - Banda de sus arată „Acces Contabil · doar Finanțe”, cu buton de întoarcere la rolul care a emis linkul.
  - Drepturile sunt cele ale emitentului: Manager înseamnă registrul artistului, Organizator înseamnă bugetul evenimentului.
  - Linkul funcționează și deschis direct din URL.
  - Am refolosit mecanismul existent de linkuri demo.
- **Tip document** pe fiecare rând de cheltuială: Factură, Bon, Decont sau Cheltuială. Apare în coloana „Document”, înaintea numărului sau a notei. Rândurile demo au primit tipul potrivit.
- Decontarea are în continuare strict 2 stări, De decontat ⇄ Decontat, cu un singur clic. Câștigul net al artistului (MIRA) se actualizează imediat, inclusiv în vederea Artist.
- Am eliminat „Timp pe categorii” din bara laterală a organizatorului, împreună cu codul rămas nefolosit (`duration`, `totals`).
- Am verificat fără modificări punctele deja acoperite:
  - export și import .csv în Finanțe;
  - Reset demo;
  - lipsa toastului plutitor;
  - niciun DAY 2.docx preîncărcat;
  - încărcarea DAY 2.docx împarte cerințele pe cei 7 artiști reali, fără pastile false, iar descărcarea .docx produce un fișier valid.
**Verificat:** build și lint fără erori; `scripts/finance-share-ui.cjs` PASS (ambele linkuri, URL direct, acces doar la Finanțe, tip document, decontare, net live, fără nuanțe verzi în Finanțe în modul luminos și întunecat, zero erori în consolă); verificare separată pentru DAY 2.docx.
**De ce:** contabilul trebuie să lucreze în registru fără acces la restul platformei.

---

## [2026-12-13] — Run of Show: modal de cue simplificat, selector de culoare compact, „Standby”
**Tip:** Interfață
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/RunOfShowScreen.jsx`, `scripts/rundown-ui.cjs`, `ISTORIC.md`
**Ce s-a făcut:**
- Am scos din modalul „Adaugă / Editează cue” câmpurile de departament (Audio, Lumini, Video / ecrane și orice coloană personalizată) și „Note / cue de execuție”.
- La salvare, valorile deja existente în aceste câmpuri se păstrează. Nu se șterg date.
- „Culoarea acestui cue” nu mai este o bară pe toată lățimea, ci un selector de 44×30 px aliniat pe rândul etichetei. Bifa „Evidențiază în galben” e acum aliniată pe aceeași linie.
- Pe afișajul TV, după ultimul cue, textul „Show încheiat” a devenit „Standby”.
- Am actualizat testul UI: nu mai completează câmpul de departament din modal.
**Verificat:** build fără erori; `scripts/rundown-ui.cjs` PASS; captură a modalului.
**De ce:** cerința utilizatorului: câmpurile de producție nu au sens în modal, iar selectorul de culoare era disproporționat.

---

## [2026-12-13] — Run of Show TV: eticheta LIVE și evidențiere roșie discretă
**Tip:** Interfață
**Fișiere:** `src/RunOfShowScreen.jsx`, `src/RunOfShowScreen.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Cue-ul activ are acum, înaintea titlului, o etichetă „LIVE” ca la televiziune: fundal roșu și punct alb care pulsează. Pulsația se oprește dacă sistemul cere mișcare redusă. „Acum” a fost scos de sub titlu, fiind redundant.
- Evidențierea rândului activ este acum roșie și discretă, nu aurie:
  - fundal: roșu 6% (11% în modul întunecat);
  - linii sus și jos: roșu la 45%;
  - punctul din coloana # este tot roșu.
- Rândurile sunt puțin mai mari: padding 15 px, înălțime 73–75 px. Antetul tabelului are 36 px.
**Verificat:** build și lint fără erori; `scripts/rundown-ui.cjs` PASS; capturi în modul luminos și în modul întunecat.
**De ce:** cerința utilizatorului: cue-ul live trebuie să se vadă imediat, ca la TV, iar rândurile erau prea strânse.

---

## [2026-12-13] — Run of Show TV: coloana „Producție” eliminată
**Tip:** Interfață
**Fișiere:** `src/RunOfShowScreen.jsx`, `src/RunOfShowScreen.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Am scos coloana „Producție” din afișajul TV: câmpurile de departament (Audio, Lumini etc.) și notele nu se mai văd acolo.
- Am șters și stilurile ei. Spațiul eliberat a fost împărțit între „Segment / artist” și „Responsabil”.
- Datele rămân salvate și se pot edita în continuare din editorul Run of Show.
**Verificat:** build și lint fără erori; `scripts/rundown-ui.cjs` PASS; captură a afișajului TV, fără erori în consolă.
**De ce:** cerința utilizatorului: informația de producție nu are sens pe afișajul Run of Show.

---

## [2026-12-13] — Run of Show: afișajul TV refăcut ca interfață de control compactă
**Tip:** Interfață
**Fișiere:** `src/RunOfShowScreen.jsx`, `src/RunOfShowScreen.css` (nou), `src/RunOfShow.css`, `src/Dark.css`, `src/Theme.css`, `ISTORIC.md`
**Ce s-a făcut:**
- În modul TV nu mai apare titlul de modul „Run of Show” din stânga sus. Pe ecran rămân doar afișajul și uneltele operatorului (Înapoi, Editare, Ecran complet).
- Antetul ocupă acum un singur rând, cam la jumătate din înălțimea dinainte:
  - stânga: numele evenimentului (23 px, aliniat la stânga), cu scena, ediția și data dedesubt;
  - dreapta: ora show și abaterea (scrisă ca text, roșu doar la întârziere), apoi ceasul la 30 px (32 px pe ecrane mari), cu cifre tabulare.
- În tabel rândurile au acum 63–65 px, față de 121–139 px înainte. Am scos fundalul alternativ, au rămas doar separatoare fine. Coloanele au lățimi fixe.
- Mărimile textului: titlurile de segment au 15 px, semibold; orele și duratele folosesc cifre tabulare; „+1 zi” e text secundar, nu bold.
- Coloana Producție afișează câmpurile pe un singur rând (etichetă și valoare), cu notele dedesubt.
- Starea fiecărui cue:
  - încheiat: bifă discretă și text secundar;
  - activ: punct în culoarea StarStage, fundal ușor nuanțat, linii sus și jos, plus timpul rămas sau depășirea;
  - urmează: neutru.
- Pe pagină intră acum 10 rânduri, nu 6. Paginarea care urmărește cue-ul activ și ecranul complet funcționează ca înainte.
- Am șters vechile reguli `.ros-screen` din `RunOfShow.css`, `Dark.css` și `Theme.css`. Noile stiluri folosesc variabilele de temă, deci tema întunecată se aplică automat.
**Verificat:** build și lint fără erori; `scripts/rundown-ui.cjs` PASS; capturi în modul luminos, în modul întunecat și la 390 px (fără overflow de pagină), fără erori în consolă.
**De ce:** afișajul arăta ca un document de prezentare, cu tipografie supradimensionată, mult spațiu gol și rânduri înalte, în loc de software de producție live.

---

## [2026-12-13] — Run of Show: componenta „Urmează” reproiectată ca rând compact
**Tip:** Interfață
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Varianta anterioară, cu ora la 28 px și eticheta-pastilă „+1 zi”, a fost înlocuită.
- „Urmează” este acum un singur rând, aliniat pe linia de bază: număr cue (monospace, coloană fixă), titlul acțiunii (16 px, informația principală), ora programată (15 px, cifre tabulare).
- Ziua următoare apare ca text discret lângă oră („03:40 +1 zi”), fără chenar. Sub titlu, aliniate cu acesta, apar artistul (dacă nu e deja în titlu) și întârzierea, cu roșu.
- Funcționalitatea a rămas aceeași. N-am modificat restul consolei.
**Verificat:** build și lint fără erori; `scripts/rundown-ui.cjs` PASS; testele unitare 6/6; capturi pentru cazul normal, cazul „+1 zi” cu întârziere, modul întunecat și 390 px.
**De ce:** componenta arăta deconectată: tipografie inconsecventă, aliniere slabă și metadate plasate stângaci.

---

## [2026-12-13] — Riders: revenire la varianta anterioară redesignului
**Tip:** Revenire
**Fișiere:** `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `src/RiderSheet.jsx`, `src/App.jsx`, `src/Star.css`, `src/Dark.css`, `src/Theme.css`; șterse: `src/RiderWorkspace.jsx`, `src/RiderWorkspace.css`, `scripts/riders-ui.cjs`
**Ce s-a făcut:**
- La cererea utilizatorului, pagina Riders a revenit integral la forma de dinainte de redesign: foile de tip document, filtrele-pastilă pe artiști, panoul de încărcare și mesajele inline. Dialogul „Analiza riderului” a fost și el eliminat.
- Codul a fost recuperat din istoricul sesiunii (proiectul nu are git). Regulile pentru tema întunecată au fost readuse din `StarStage v1`.
- Două reguli din `Star.css` (`.rider-filter button` și nota de sinteză) erau trunchiate în istoric. Le-am refăcut după stilul vecin, așa că pot exista mici diferențe vizuale.
- Intrarea de mai jos, „Riders: spațiu de lucru operațional…”, nu mai este în vigoare.
**Verificat:** build și lint fără erori; pagina se afișează ca înainte (7 foi, 8 filtre) în modul luminos și întunecat, fără erori în consolă.
**De ce:** utilizatorului nu i-a plăcut noua variantă.

---

## [2026-12-13] — Run of Show: ora următorului cue la dimensiunea cronometrului
**Tip:** Interfață
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `ISTORIC.md`
**Ce s-a făcut:**
- În consola live, blocul „Urmează” afișează acum ora de start mare, la 28 px, cu cifre tabulare. Secundele „:00” nu mai apar.
- Ziua următoare apare ca o etichetă separată, „+1 zi”, în locul textului „(+1 zi)” lipit de oră.
- Numărul și titlul cue-ului stau lângă oră. Sub ele apare fie întârzierea (cu roșu), fie artistul, dacă nu este deja în titlu.
**Verificat:** build și lint fără erori; `scripts/rundown-ui.cjs` PASS; capturi la 1440 px și 390 px.
**De ce:** ora următorului cue este informația după care se organizează echipa, dar era afișată ca text secundar, mic.

---

## [2026-12-13] — Riders: spațiu de lucru operațional și raport de analiză la încărcare
**Tip:** Interfață + Funcționalitate
**Fișiere:** `src/RiderWorkspace.jsx` (nou), `src/RiderWorkspace.css` (nou), `src/RiderDocuments.jsx`, `src/RiderDocuments.css`, `src/RiderSheet.jsx`, `src/App.jsx`, `src/Star.css`, `src/Dark.css`, `src/Theme.css`, `scripts/riders-ui.cjs` (nou), `ISTORIC.md`
**Ce s-a făcut:**
- Am înlocuit foile de tip document cu un spațiu de lucru: o bară compactă (artist, căutare, secțiune, stare, Listă/Document, export .docx, Încarcă rider), progres general și progres pe fiecare artist.
- Vederea „Toți artiștii” este acum un tabel: progres, contoare Audio/Stage/Hospitality/Logistics și o stare clară. „Rider netrimis” (punct punctat, gri) se distinge de „În lucru” și de „Complet”.
- Vederea unui artist este un checklist compact, pe secțiuni, cu detalii expandabile: note, citatul original, documentul sursă și starea. Cerințele livrate rămân lizibile: au eticheta „Livrat” și nu mai sunt tăiate cu linie, nici în previzualizare.
- Paginarea de tip „hârtie” a rămas doar pentru vederea Document (previzualizare și export).
- La încărcare sau la „Sintetizează din nou” se deschide un dialog formal, „Analiza riderului”. Acesta afișează fișierul, totalul de cerințe și un tabel cu artiștii identificați: cerințe pe secțiune, plus rezultatul importului sau acțiunea disponibilă („Adaugă în lineup”, „Adaugă toți cei N în lineup”, atribuire către un artist existent).
- Dacă nu se extrage nicio cerință, dialogul explică de ce și ce trebuie schimbat la document.
- Am păstrat parsarea, detectarea automată a artiștilor, urmărirea livrării și exportul DOCX. Managerul folosește același spațiu, în modul autor (adăugare și editare cerințe, fără bife de livrare).
- Am eliminat regulile CSS rămase fără elemente (filtrele vechi, foile stivuite, notele inline, dialogul de revizie vechi).
- **DAY 2.docx:** parsarea funcționa (218 cerințe pentru 7 artiști). „Zero” apărea pentru că artiștii nu erau în lineup și nu exista niciun rezumat. Raportul arată acum explicit ce s-a extras și unde a ajuns.
**Verificat:** build și lint fără erori; `scripts/riders-ui.cjs` PASS cu `DAY 2.docx` real (raport, import, ordinea secțiunilor, rânduri livrate fără tăiere, filtre, previzualizare, export, dark, 390 px fără overflow); vederea de manager a fost verificată separat; `access-ui`, `team-ui`, `rundown-ui` și testele unitare trec.
**De ce:** pagina trebuie folosită în producție pentru bifare și urmărire, nu citită ca document. Încărcarea trebuie să confirme clar rezultatul.

---

## [2026-12-13] — Acces: fără coloana Valabilitate; „Intrat” ca text verde
**Tip:** Interfață
**Fișiere:** `src/AccessDesk.jsx`, `src/AccessDesk.css`, `ISTORIC.md`
**Ce s-a făcut:**
- Am eliminat coloana „Valabilitate”: invitația este valabilă pentru evenimentul respectiv, deci coloana nu aducea informație.
- Check-in-ul „Intrat HH:MM” este acum text verde discret, fără fundal (#2e6a43 în modul luminos, #9fd2ae în modul întunecat).
**Verificat:** build, lint și `scripts/access-ui.cjs` PASS.
**De ce:** cerința utilizatorului; un tabel mai simplu și o stare de intrare care se vede fără să atragă atenția.

---

## [2026-12-13] — Team: pagină compactă de personal, selector de artist și domeniu clar pentru statistici
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `src/TeamList.jsx`, `src/TeamPage.css` (nou), `src/InfoTip.jsx` (nou), `src/InfoTip.css` (nou), `src/App.css`, `src/Dark.css`, `src/Theme.css`, `src/Workspace.css`, `scripts/team-ui.cjs` (nou), `ISTORIC.md`
**Ce s-a făcut:**
- Am eliminat al doilea titlu „Team” (cel din `Panel`). Pagina are acum un singur titlu.
- „MIRA + creion” a devenit un selector de artist, cu iconiță și listă derulantă. Profilul artistului se deschide din butonul cu creion.
- Descrierile de lângă „Echipa artistului” și „Echipele evenimentului pentru …” au fost mutate într-un tooltip accesibil (`InfoTip`): apare la hover și la focus și e legat prin `aria-describedby`.
- **Statisticile** au fost păstrate, dar sunt acum o bandă subțire, iar domeniul lor e scris explicit: „Tot evenimentul: toți artiștii, echipe și invitați”.
- Pe rândul artistului apare „Echipă 6/8”, cu tooltip care explică faptul că invitații nu sunt incluși. Diferența 9 față de 6 vine din aceste scopuri diferite: 9 înseamnă echipa plus invitații tuturor artiștilor, 6 înseamnă doar echipa care călătorește cu MIRA. Am verificat calculele: brățări 7 = 5 la echipă + 2 la invitați.
- „Pop · Live band & dancers” a fost scos de pe rând; informația rămâne în profilul artistului.
- **Echipele evenimentului** sunt acum rânduri, nu carduri în carduri: numele echipei și descrierea pe un singur rând, apoi coordonatorul și telefonul ca link direct de apel. Fundalul gri al contactelor a dispărut.
- Butonul de editare al echipelor apare doar la hover sau focus; pe ecranele tactile rămâne vizibil.
- Spațiile verticale au fost reduse.
- Am scos CSS-ul vechi `.support-team*` și `.support-coordinator`. Regulile comune cu `.call-sheet-grid` au fost păstrate.
**Verificat:**
- `npm run build` și `oxlint` trec fără avertismente.
- `team-ui.cjs` trece: PASS.
- Capturi la 1440px (light și dark) și la 390px, fără overflow. Un tooltip ascuns lărgea pagina la 390px; am corectat.
**De ce:** Cerința a fost o interfață compactă de personal, cu echipa artistului separată de echipele evenimentului și cu statistici care au un domeniu clar.

---

## [2026-12-13] — Acces: tabel de acreditări pentru volume mari
**Tip:** Interfață / Funcționalitate
**Fișiere:** `src/AccessDesk.jsx` (nou), `src/AccessDesk.css` (nou), `src/App.jsx`, `src/App.css`, `src/Dark.css`, `src/Star.css`, `src/Workspace.css`, `scripts/access-ui.cjs` (nou), `scripts/ui-smoke.cjs`, `ISTORIC.md`
**Ce s-a făcut:**
- Cardurile mari pe cerere au fost înlocuite cu un tabel cu coloanele: persoană (tip echipă sau invitat), artist, rol, zonă de acces, valabilitate, aprobare, brățară, check-in și acțiuni.
- **Aprobare, brățară și check-in sunt trei coloane separate:**
  - Aprobare: În așteptare, Aprobat, Respins sau Revocat.
  - Brățară: Emisă cu cod, Anulată sau „—”.
  - Check-in: Intrat cu oră, Neintrat sau „—”.
- **Căutare** după nume, artist, rol, cod brățară, zonă și notă, plus vederi după stare (Toate, De aprobat, Aprobate, Respinse) cu numărători care țin cont de filtre.
- **Filtre:** artist, zonă, tip și check-in, plus „Resetează filtrele”.
- **Sortare** după persoană, artist, zonă și aprobare.
- **Selecție multiplă** a cererilor în așteptare, cu „Aprobă N” și „Respinge” (cu confirmare inline).
  - Aprobarea în bloc emite brățări (`passId`) într-o singură modificare înregistrată în jurnal și nu deschide dialoguri.
  - Aprobarea individuală păstrează fluxul existent `credential()`, care deschide brățara QR.
- Un panou expandabil arată nota, grupul, ora de prezentare, prezența, codul brățării, ultima schimbare și managerul care a trimis cererea, cu telefon.
- Pentru volume mari: paginare de câte 50 („Afișează încă 50”), căutare cu `useDeferredValue` și calcule memorate.
- Am eliminat titlul redundant „Cereri de acces” și CSS-ul vechi al cardurilor (`.access-*`).
- Permisiunile au rămas neschimbate: modulul e vizibil doar organizatorului, iar `bulkCredential` verifică `ops` și modifică doar cererile încă în așteptare.
**Verificat:**
- `npm run build` și `oxlint` trec fără avertismente.
- `access-ui.cjs` trece: PASS (filtre, căutare, sortare, detalii, aprobare în bloc, QR, dark, 390px).
- `rundown-ui.cjs` trece: PASS.
- În `ui-smoke.cjs`, selectorul a fost actualizat la `.acc-row`. Testul are în continuare pași vechi, din alte module, care pică independent de această schimbare.
**De ce:** Modulul trebuie să funcționeze pentru sute sau mii de acreditări, nu doar pentru setul demo.

---

## [2026-12-13] — Run of Show: spațiu de lucru operațional compact și corectarea întârzierii false „+370 min”
**Tip:** Interfață / Corectare
**Fișiere:** `src/RunOfShow.jsx`, `src/RunOfShow.css`, `src/rundown.js`, `src/lineup.js`, `src/App.jsx`, `src/Dark.css`, `src/Theme.css`, `src/Workspace.css`, `scripts/rundown.test.js`, `scripts/rundown-ui.cjs`, `ISTORIC.md`
**Ce s-a făcut:**
- **Cauza „+370 min”:** `planned` (ora de dinainte de o decalare live +10/+15) rămânea salvată pe cue. La editarea ulterioară a planului (oră, ordine, slot în Lineup, ora de start), diferența `start − planned` era citită ca întârziere. Fusul orar nu era cauza: orele sunt secunde de la miezul nopții zilei evenimentului, iar afișarea folosește constant `Europe/Bucharest`.
  - Am adăugat `replan()` și `delayMinutes()` în `rundown.js`. Editările de plan șterg referința, iar decalările live o păstrează.
  - `writeSlot()` din `lineup.js` șterge referința când se schimbă slotul.
  - Migrarea `rundownPlanVersion 1` curăță datele vechi.
  - Lista Line-up folosește aceeași regulă de calcul.
- **Execuție live separată de planificare:**
  - Consola de sus conține cue-ul curent cu responsabilul, timpul rămas sau depășit, cue-ul următor cu ora și întârzierea, apoi +10/+15 min, Încheie cue și GO.
  - Sub ea, bara de planificare conține scena, intervalul orar, numărul de cue-uri confirmate și versiunea, plus Afișare TV, Personalizează și Adaugă cue.
- **Eliminat:** titlul h2 duplicat, cele patru casete de sumar, legenda, insignele LIVE NOW / DONE / UP NEXT dublate de text și metadatele repetate din fiecare rând.
- **Tabel compact:**
  - Fiecare rând are o singură stare: Acum, Urmează, Încheiat, Pregătit sau De confirmat.
  - Stările se disting vizual: încheiat estompat, activ nuanțat auriu, întârziat cu ora în roșu și cu „+X min față de plan”.
  - Bara laterală colorată a fost înlocuită cu un punct de culoare.
  - Celulele de departament încă neconfirmate apar ca text secundar.
- **Detalii secundare:** notele, calculul orei, starea în plan, ora planificată inițial, ora GO și durata efectivă se văd într-un rând expandabil.
- **Acțiuni pe rând:** editarea, mutarea și evidențierea sunt estompate până la hover sau focus; pe ecranele tactile rămân vizibile.
- Stilurile folosesc tokenii comuni (`--star`, `--paper`, `--ink`, `--rule`), deci tema dark nu mai are nevoie de suprascrieri separate. Regulile vechi au fost scoase din `Dark.css`, `Theme.css` și `Workspace.css`.
**Verificat:**
- `npm run build` și `oxlint` trec fără avertismente.
- `rundown.test.js` trece 6/6, inclusiv un test nou de regresie pentru întârzierea falsă.
- `rundown-ui.cjs` trece: PASS.
- Capturi la 1440px (light și dark) și la 390px, fără overflow; întârzierea afișată după +15 min este corectă (+15).
**De ce:** Cerința a fost un spațiu de lucru live dens, cu informația operațională pe primul plan, și investigarea întârzierii de +370 min.

---

## [2026-12-13] — Curățare listă Line-up și încărcare documente rider pentru Organizator
**Tip:** Interfață / Funcționalitate
**Fișiere:** `src/App.jsx`, `src/Star.css`, `src/Workspace.css`, `src/RiderDocuments.jsx`, `ISTORIC.md`
**Ce s-a făcut:**
- **Lista Line-up (Privire de ansamblu):**
  - Eliminat textul repetitiv „Contract direct · fără manager StarStage”; când nu există manager, se afișează „—”.
  - Statusul „Programat” folosește un indicator discret (`.ros-state.is-scheduled`), păstrând evidențierea doar pentru stările care necesită monitorizare activă.
  - Eliminate bordura și bara aurie de pe etichetele de scenă (`Mainstage` / `Second Stage` în `.lineup-when small`), afișate acum ca text simplu.
  - Eliminată durata contractuală din subtitlul fiecărui rând (`Local · contract max. 45 min` → `Local`); durata contractuală rămâne în `Lineup & Buget` (și în tooltip-ul rândului), iar avertizarea (`Peste contract +X min`) apare doar la depășire.
  - Înlocuit fundalul alternativ (`nth-child(odd)`) cu fundal uniform (`--paper`) și separatoare subtile de 1 px (`--rule`).
- **Riders (Organizator):**
  - Adăugat panoul `RiderDocuments` („Încarcă document”) și în vederea Organizatorului, cu selector pentru orice artist din lineup, sincronizat cu filtrul activ, partajând helper-ele `attachRiderDoc` și `importRiderItems` cu vederea Managerului.

**Verificat:** `oxlint` (0 avertismente, 0 erori), `vite build` OK, Playwright (Light Mode, Dark Mode, avertizare depășire contract, încărcare și sintetizare document rider din contul Organizator pe artist din lineup, 0 erori de runtime).

---

## [2026-12-13] — Selector custom de evenimente în antet (`EventPicker`)
**Tip:** Interfață / Accesibilitate / Reparație
**Fișiere:** `src/EventPicker.jsx`, `src/EventPicker.css` (nou), `src/App.jsx`, `src/App.css`, `ISTORIC.md`
**Ce s-a făcut:**
- **Sursa problemei:**
  - În versiunea inițială, selectorul folosea `<select>` nativ (stil implicit al browserului cu evidențiere albastră).
  - Încercarea anterioară de componentă custom avea CSS-ul în `App.css` cu culoare închisă (`#1e1e1e`) moștenită și în Dark Mode peste fundalul `#252525` (opțiuni ilizibile), suprapuneri de dimensiune pe iconițe (`.event-picker svg`), lipsă navigare completă prin tastatură pe listbox și lipsă fallback pentru date salvate fără `.short`.
- **Componenta custom `EventPicker`:**
  - Separată curat cu propriul `EventPicker.css`, integrată în sistemul de design Star (`--paper`, `--surface-2`, `--ink`, `--secondary`, `--rule`, `--star`, `--star-tint`, `--manifest-font`), folosind iconițe `lucide-react` (`CalendarDays`, `ChevronDown`, `Check`) și specificitate `html:not(#star)` / `:root[data-theme=dark]:not(#star)` pentru suport complet Light Mode și Dark Mode.
  - Stări distincte pentru default, hover, selected (`aria-selected="true"` + bifă `--star`) și focus/activ tastatură (`.is-active`, `:focus-visible` cu contur `--star`).
  - Închidere automată la selectare, click în exterior (`pointerdown`), `Escape` și `Tab`.
  - Navigare completă prin tastatură (`Enter`, `Space`, `ArrowDown`, `ArrowUp`, `Home`, `End`, `Escape`, `Tab`, type-ahead) cu `aria-haspopup="listbox"`, `aria-expanded`, `aria-activedescendant` și restabilire focus pe buton la închidere.
  - Păstrează neschimbată logica de schimbare a evenimentului (`onChange`, filtrarea `artistEvents` pentru Manager/Artist) și backfillează `short` în `read()` pentru datele vechi din `localStorage`.
  - Nicio altă componentă din header nu a fost modificată.

**Verificat:** `oxlint` (0 avertismente, 0 erori), `vite build` OK, Playwright (Light Mode, Dark Mode, click în exterior, navigare tastatură, schimbare eveniment pe rolurile Organizator și Manager, layout mobil 390 px fără overflow, 0 erori în consolă).

---

## [2026-12-13] — Nume evenimente mai scurte în selector
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `ISTORIC.md`
**Ce s-a făcut:**
- **Numele evenimentelor** au fost înlocuite cu forme abreviate pentru a ocupa mai puțin spațiu în interfață:
  - `"Bucharest Arena Fest — Mainstage Day 1"` → `"Bucharest Arena — Day 1"`
  - `"Summer Coast Festival — Night 2"` → `"Summer Coast — Night 2"`
- Noul câmp `.short` este folosit în dropdown-urile de selecție, în timp ce `.name` păstrează forma completă pentru logica internă.
- Modificări în `seed()`, și în cele 2 locații cu `<select>` (liniile 2386, 2387).

**Verificat:** Ediții în `App.jsx` făcute fără sintaxă eronată.

---

## [2026-12-13] — Logo real StarStage Platform
**Tip:** Identitate vizuală
**Fișiere:** `src/BrandMark.jsx` (nou), `src/BrandMark.css` (nou), `src/assets/starstage-mark*.png` (noi), `public/favicon.png`, `public/apple-touch-icon.png` (noi), `src/App.jsx`, `index.html`; șters `public/favicon.svg`
**Ce s-a făcut:**
- **Logoul** (S cu stea aurie) e decupat din imaginea furnizată, pe fundal transparent, în două variante: negru pentru tema deschisă, alb pentru tema închisă. `BrandMark` alege varianta după temă.
- **Antet:**
  - marca are 40 px (32 px pe tabletă, 30 px pe telefon) și e urmată de „StarStage Platform”;
  - sub 400 px apare doar „StarStage”;
  - subsolul arată tot marca nouă.
- **Iconițe:** favicon și apple-touch-icon din logo. Am scos iconița `Star` din lucide, care nu mai era folosită.
**Verificat:** Playwright pe 1440 px și 390 px, ambele teme. Build OK; oxlint fără avertismente.
**De ce:** Cererea utilizatorului: logoul real pus unde îi e locul și numele „StarStage Platform”.

---
## [2026-12-13] — Secțiuni de rider cu nume internaționale; Acces mai curat
**Tip:** Interfață / Date
**Fișiere:** `src/rider-synth.js`, `src/lineup.js`, `src/rider-docx.js`, `src/RiderDocuments.jsx`, `src/RiderSheet.jsx`, `src/App.jsx`, `src/App.css`
**Ce s-a făcut:**
- **Secțiunile de rider** au un singur cuvânt, după standardul internațional:
  - Stage (fost Tehnic & Scenă);
  - Audio (fost Sunet & Monitoare);
  - Hospitality (fost Ospitalitate & Cabină);
  - Logistics (fost Logistică).
- **Unde apar noile nume:** date demo, clasificatorul de documente, exportul .docx și textul de la încărcare. Fișa le afișează direct, fără traducere: altfel „Stage” s-ar fi tradus „Scenă”.
- **Migrare `riderVersion` 2:** riderele salvate își păstrează exact secțiunea, doar cu numele nou, inclusiv riderele artiștilor din lineup. Declanșatorul de upgrade de la încărcare verifică acum `riderVersion < 2`.
- **Acces · Cereri de acces:**
  - am șters textul explicativ despre cererile managerilor;
  - comutatorul De aprobat / Aprobate / Respinse e centrat.
**Verificat:**
- Playwright pe datele deja salvate: categoriile devin Audio, Stage, Hospitality, Logistics; în localStorage nu mai rămâne niciun nume vechi; `riderVersion` = 2.
- Comutatorul din Acces e centrat la 1440 px.
- Build OK; oxlint fără avertismente; `rundown.test.js` trece.
**De ce:** Cererea utilizatorului: secțiuni de un cuvânt, standard internațional; fără text inutil în Acces; filtrele centrate.

---
## [2026-12-13] — GO funcționează cu programul blocat; carduri de echipă aliniate; „x din y” pe fiecare categorie de rider
**Tip:** Reparație / Interfață
**Fișiere:** `src/RunOfShow.jsx`, `src/App.css`, `src/Star.css`, `src/RiderSheet.jsx`, `src/RiderSheet.css`, `src/Dark.css`
**Ce s-a făcut:**
- **GO în Run of Show:**
  - **Cauza:** cu programul pe „Doar vizualizare” (Lineup & Buget), comenzile treceau prin `change`, care cere drept de editare, deci GO, „Încheie cue” și resetarea urmăririi nu făceau nimic.
  - **Reparația:** acum trec prin `call`, care cere doar dreptul de showcaller. Blocarea oprește editarea programului, nu derularea show-ului.
- **Echipele evenimentului (Team):**
  - Cardurile folosesc `subgrid`: titlul, descrierea și contactul stau pe aceleași rânduri, deci o descriere scurtă nu mai urcă un contact peste celelalte.
  - Rândul artistului (Membri / Acreditare) se rupe pe telefon și nu mai depășește ecranul.
- **Rider:**
  - Am scos rândul „LIVRATE · X DIN Y” / „Bifează ce s-a livrat”.
  - Fiecare categorie (Sunet & Monitoare, Tehnic & Scenă etc.) arată „x din y” livrate pe același rând cu numele ei; textul devine auriu când categoria e completă.
  - Am eliminat CSS-ul rămas nefolosit (`sheet-columns`, `sheet-delivered`).
**Verificat:**
- Playwright, cu programul blocat: GO → GO următorul → Încheie cue, iar editarea rămâne blocată.
- Carduri aliniate la 1180 px și 820 px; pe telefon pagina nu mai depășește 375 px.
- Rider: „1 din 3”, „0 din 1”, „1 din 2”, „0 din 1” pe categoriile NOVA RAY.
- `rundown-ui.cjs` și `rundown.test.js` trec. Build OK; oxlint fără avertismente.
**De ce:** Cererile utilizatorului: GO nu mergea, cardurile nu erau aliniate, iar progresul livrării trebuie văzut pe fiecare categorie.

---
## [2026-12-13] — Navigarea între module revine la insula plutitoare din StarStage v1
**Tip:** Interfață / Curățare cod
**Fișiere:** `src/ModuleNav.jsx` (nou), `src/ModuleNav.css` (nou), `src/App.jsx`, `src/App.css`, `src/Dark.css`, `src/Theme.css`, `src/Workspace.css`, `src/Star.css`
**Ce s-a făcut:**
- **Insula plutitoare:** bara de module (Privire de ansamblu … Jurnal) e din nou cardul de sticlă centrat deasupra conținutului, ca în StarStage v1.
  - Colțuri de 23 px, pastile de 46 px; modulul activ e pastila albă ridicată, cu iconiță aurie.
  - Folosește fontul și paleta actuale, cu variantă pentru tema închisă.
  - Pe telefon ocupă toată lățimea, cu doar iconițe; modulul activ își arată și eticheta.
- **Componentă separată:** `ModuleNav` are propriul fișier și propriul CSS și folosește `aria-current="page"`, `aria-label` pe fiecare buton și numele „Module eveniment”, pe care îl folosesc scripturile.
- **Curățare:**
  - Am eliminat regulile `top-dock` / `dock-links` / `dock-indicator`, care se suprascriau în cinci fișiere CSS.
  - Am scos codul mort semnalat de oxlint: importul `BookOpen` și variabila `tickets` din `App.jsx`.
**Verificat:**
- Playwright pe 1440 px și 390 px, tema deschisă și închisă: navigarea între module funcționează.
- Build OK; oxlint fără avertismente.
- `rundown-ui.cjs` și `rundown.test.js` trec.
- **Scripturi neactualizate, deja depășite de aplicație:**
  - `ui-smoke.cjs` caută butonul „Deschide cererile echipei”, care nu mai există;
  - `rider-sheet-ui.cjs` așteaptă un singur `.rider-paper` (acum sunt 7);
  - `rider-ui.cjs` caută încărcarea de document pe Riders · Organizator.
- **Eșec existent în `server/`, fișier neatins:** 2 teste din `rider-api.test.js` (DOC/DOCX) pică.
**De ce:** Cererea utilizatorului: bara de module să urmeze principiul insulei plutitoare din v1, cu fontul aplicației actuale, iar codul să fie curățat și bine separat.

---
## [2026-12-13] — Comutatorul Run of Show | Calendar logistic nu mai sare
**Tip:** Reparație interfață
**Fișiere:** `src/App.jsx`, `src/Star.css`
**Ce s-a făcut:**
- **Cauza:** în modul Calendar logistic apărea în antet selectorul „MIRA ✎”. Antetul (`justify-content: space-between`) avea atunci trei elemente, iar comutatorul se muta din centru la margine.
- **Antetul paginii:** titlul în stânga și un singur grup de controale (`.heading-actions`, `margin-inline-start: auto`), aliniat la dreapta. Comutatorul e mereu ultimul element, deci ancorat la marginea dreaptă.
  - Antetul are înălțime minimă fixă; grupul gol se ascunde.
- Selectorul de artist nu mai apare pe tabul Run of Show: calendarul logistic al Organizatorului arată toți artiștii. Pe celelalte taburi, selectorul și alegerea membrului de echipă stau în același grup.
**Verificat:**
- Playwright, 5 comutări succesive pe 1440 px și 390 px, în ambele teme: o singură poziție a comutatorului (1440 px: x 1158,6 / y 124; 390 px: x 151,9 / y 279,3), fără derularea paginii.
- Testele anterioare trec; 0 erori, 0 culori verzi; tema persistă. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: comutatorul nu trebuie să fugă de sub cursor.

---
## [2026-12-13] — Conflicte strict pe aceeași scenă, cu intervalul exact al suprapunerii
**Tip:** Logică program / Interfață
**Fișiere:** `src/lineup.js`, `src/App.jsx`
**Ce s-a făcut:**
- **Logică:**
  - `sameStage()` compară scenele normalizat (spații, majuscule), deci „second stage ” = „Second Stage”, iar Mainstage nu se ciocnește niciodată cu Second Stage.
  - `overlaps()` folosește intervale semi-deschise (`startA < endB && endA > startB`): un set care se termină la 20:00 și unul care începe la 20:00 nu sunt conflict.
- **Detalii exacte:**
  - `lineupIssues()` întoarce acum `clashes`: pentru fiecare conflict, artistul, scena și fereastra comună (`max(start)`–`min(end)`).
  - `stageConflicts()` numără fiecare pereche o singură dată.
- **Afișare:**
  - fiecare rând arată câte o insignă pe conflict, de forma „19:30–19:50 cu SORA · Mainstage” (cu numele normal al scenei);
  - eticheta scenei: „N suprapuneri” (perechi pe acea scenă);
  - antetul: „N suprapuneri pe aceeași scenă · M sloturi afectate”, sau „Fără suprapuneri”;
  - tooltip-urile listează perechile și intervalele.
- Funcția internă se numește `clashWindow` (nu `window`), ca să nu ascundă obiectul global.
**Verificat:**
- Playwright:
  - date inițiale: „1 suprapunere · 2 sloturi”, Delta Nouă/SORA 18:30–18:45 pe Mainstage;
  - cazul din cerere: „2 suprapuneri · 3 sloturi”, MIRA cu „19:30–19:50 cu SORA” și „20:15–20:30 cu THE VELVET HOURS”;
  - cazuri-limită: Second Stage simultan cu Mainstage nesemnalat; „second stage ” tratat ca Second Stage (KAIRO × Andrei Vlase 20:30–20:45); Delta Nouă 19:15–20:00 lipit de Andrei Vlase 20:00 nesemnalat.
- Timeline fără coliziuni sau texte tăiate. Testele anterioare trec; 0 erori, 0 culori verzi; tema persistă. Build OK.
**De ce:** Cererea utilizatorului: conflicte doar pe aceeași scenă, cu cine și când, într-un contor clar.

---
## [2026-12-13] — Privire de ansamblu: timeline lizibil cu sloturi suprapuse pe sub-rânduri
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `src/Star.css`, `src/lineup.js`
**Ce s-a făcut:**
- **Sub-rânduri pe scenă:** fiecare slot ocupă primul sub-rând liber, așa că blocurile suprapuse nu se mai acoperă.
  - Înălțimea scenei crește cu numărul de sub-rânduri (`--rows`, tranziție 220 ms), iar blocurile se mută lin.
- **Conflicte vizibile:** blocurile suprapuse au contur și bordură stângă aurie, fundal auriu discret și iconiță de avertizare.
  - Eticheta scenei arată „N suprapuse”, iar antetul „N sloturi suprapuse · se rezolvă în Lineup & Buget”.
  - Rândurile de sub timeline au bordură aurie stângă și insigna „Suprapunere cu …”.
- **Lizibilitate:**
  - Axa acoperă exact orele programate, fără ore goale la capete, deci fiecare oră e mai lată.
  - Minimum 132 px pe oră; timeline-ul se derulează orizontal pe ecrane mici, fără să lățească pagina.
  - Numele au 12 px, ora e monospațiată cu `tabular-nums` și nu se taie niciodată.
- **Caz demo de conflict:** SORA 18:30–19:20 peste Delta Nouă 18:00–18:45 pe Mainstage.
  - Apare în datele inițiale și după Reset Demo; datele deja salvate nu se schimbă.
  - Se rezolvă mutând slotul în Lineup & Buget, unde suprapunerile noi sunt refuzate.
**Verificat:**
- Playwright, cu detecție geometrică pe fiecare scenă:
  - date inițiale: Mainstage pe 2 sub-rânduri, 2 blocuri în conflict, 0 coliziuni, 0 ore tăiate, 0 nume trunchiate;
  - cazul din cerere (SORA 19:00–19:50, MIRA 19:30–20:30, THE VELVET HOURS 20:15–21:15), în ambele teme: 3 conflicte marcate, 0 coliziuni, rânduri „MIRA: Suprapunere cu THE VELVET HOURS, SORA”;
  - mobil 390 px: doar timeline-ul se derulează, pagina nu.
- Testele anterioare trec; 0 erori, 0 culori verzi; tema persistă. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: conflictele de program trebuie să arate ca validare, nu ca interfață stricată.

---
## [2026-12-13] — Riders ca produs: Managerul scrie, Organizatorul vede și bifează toți artiștii
**Tip:** Funcționalitate / Arhitectură
**Fișiere:** `src/rider-synth.js` (nou), `src/RiderDocuments.jsx` (rescris), `src/RiderSheet.jsx`, `src/document-format.js`, `src/rider-docx.js`, `src/lineup.js`, `src/Talent.jsx`, `src/App.jsx`, `src/Star.css`; șterse: `public/demo/DAY 2.docx`, `src/docx-rider.js`
**Ce s-a făcut:**
- **Proprietate pe roluri:**
  - Organizator → Riders: fără „Adaugă cerință”, fără încărcare de documente, fără texte tehnice („AI neconectat”). Doar vizualizare, bifare pregătit/livrat (checkbox + line-through) și „Descarcă .docx”.
  - Manager → Riders: încărcarea documentului, „Adaugă cerință” și editarea; selector de artist dacă managerul are mai mulți artiști la eveniment.
- **Organizator, multi-artist:** pastile „Toți artiștii” plus câte una pentru fiecare artist din Lineup & Buget, cu progres pregătite/total.
  - Riderele artiștilor din afara portofoliului stau pe rândul lor din line-up (`talent.lineup[].riders`); demo pentru NOVA RAY, THE VELVET HOURS, SORA, SOLENNE și ATLAS NOIR.
  - Artiștii fără rider afișează „Riderul nu a fost trimis încă”.
- **Sinteză reală în browser** (`rider-synth.js`, fără dependențe externe):
  - .docx: cititor ZIP minimal + `DecompressionStream('deflate-raw')` pe `word/document.xml`;
  - .txt: UTF-8, cu rezervă pe windows-1250;
  - .pdf: fluxuri FlateDecode + operatorii Tj / TJ / ' / "; PDF-urile scanate primesc un mesaj clar.
  - Curățare: marcaje de listă, numerotare, paginare, semnături, titluri, duplicate.
  - Clasificare pe cuvinte-cheie RO/EN și pe titlurile de secțiune în Tehnic & Scenă, Sunet & Monitoare, Ospitalitate & Cabină, Logistică. Rezultatul intră imediat în Rider digital, cu un sumar pe secțiuni.
  - Documentele cu mai mulți artiști cer alegerea secțiunii (sau întregul document).
  - „Sintetizează din nou” importă doar cerințele lipsă.
- **DAY 2.docx eliminat complet:** fișierul din `public/`, vechiul parser și orice document/rând preîncărcat.
  - Migrarea `riderVersion: 1` mută documentele pe artist, elimină documentul demo și rândurile importate din el și convertește categoriile vechi (EN) la cele 4 secțiuni.
  - Lista pornește cu „Niciun document încărcat încă”; Reset Demo pornește la fel.
- Exportul .docx folosește cele 4 secțiuni ca titluri recunoscute la reimport.
- Notă: scripturile vechi `scripts/rider-ui.cjs` și `scripts/rider-real-docx.cjs` testau fluxul vechi (Organizatorul încărca documente, AI) și trebuie actualizate.
**Verificat:**
- Playwright:
  - datele vechi cu DAY 2 sunt curățate complet, iar categoriile convertite;
  - Organizator: 0 butoane „Adaugă cerință”, 0 câmpuri de încărcare, 8 pastile (Toți artiștii 4/31), 7 ridere; filtrul NOVA RAY arată un singur rider, bifarea trece de la 2 la 3 (pastila 3/7), KAIRO e „nu a fost trimis încă”;
  - Manager: .txt → 12 cerințe în cele 4 secțiuni; .docx real cu 7 artiști → alegere → 62 de cerințe; .pdf text → 2 cerințe;
  - Organizatorul vede MIRA cu 90 de cerințe; documentele persistă după reîncărcare (dark); Reset Demo pornește fără documente.
- Testele anterioare trec; 0 erori, 0 culori verzi. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: Riders gata de producție, cu proprietate clară pe roluri și sinteză reală a documentelor.

---
## [2026-12-13] — Manager: contactele se mută din Privire de ansamblu în Team
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `src/Star.css`
**Ce s-a făcut:**
- **Manager → Privire de ansamblu:** fără telefoane și fără liste de contacte; rămân situația evenimentului, linkurile demo și programul.
- **Manager → Team:** o singură listă unificată (`contactBook()`), cu același design (etichetă rol/echipă, nume, pastilă `tel:` cu iconiță aurie, „+ Contact”):
  - „Contacte cheie · MIRA”: Manager artist (Tour Manager), Stage Manager, Production Manager și orice contact adăugat; editabile.
  - „Echipele evenimentului · coordonatori”: un coordonator per echipă, cu descrierea echipei și mențiunea că echipele sunt ale organizatorului și nu călătoresc cu artistul.
  - Un coordonator cu același număr ca un contact cheie nu se repetă.
- Cardurile vechi ale echipelor de eveniment (care repetau telefoanele) nu mai apar la Manager. Organizator → Team rămâne neschimbat.
- Echipa proprie a lui MIRA (tabelul crew, fără telefoane) rămâne separată, deasupra contactelor.
**Verificat:**
- Playwright, în ambele teme:
  - Manager · Privire de ansamblu: 0 telefoane și 0 liste;
  - Manager · Team: 8 numere unice, în ordinea Echipa artistului → Contacte cheie → Echipele evenimentului · coordonatori;
  - „+ Contact” adaugă un rând o singură dată, care persistă după reîncărcare și dispare la Reset Demo.
- Testele anterioare trec; 0 erori, 0 culori verzi. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: Privire de ansamblu aerisită, iar toate contactele într-un singur loc, fără dubluri.

---
## [2026-12-13] — Manager: fără „Timp pe categorii”, contacte unice și etichetate
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `src/Star.css`
**Ce s-a făcut:**
- „Timp pe categorii” a fost eliminat din bara laterală a Managerului.
  - Rămâne doar la Organizator (calendar logistic), care planifică timpul tuturor.
  - Artist și Echipă au în continuare cardul Manager.
- `contactBook` a devenit funcția `contactBook(withTeams)`, cu două grupuri etichetate, fiecare rând citit ca Echipă/Rol → Nume → buton de apel `tel:`:
  - „Contacte cheie” (Manager artist · Tour Manager, Stage Manager, Production Manager), editabile;
  - „Echipele evenimentului · coordonatori” (eticheta = numele echipei).
- Fiecare număr apare o singură dată pe ecran:
  - Privire de ansamblu (Manager): ambele grupuri.
  - Team (Manager): doar Contacte cheie, pentru că coordonatorii apar deja în cardurile echipelor.
- Etichetele de rol/echipă folosesc tipografie monospațiată mică și pot trece pe rândul următor; iconița de apel e aurie.
**Verificat:**
- Playwright, în ambele teme, pentru toate taburile Manager și Organizator:
  - „Timp pe categorii” lipsește;
  - 0 telefoane duplicate pe ecran (Manager · Privire de ansamblu: 8 numere unice; Manager · Team: 3 contacte cheie + 5 carduri de echipă).
- Tema persistă; fără toast. Testele anterioare trec; 0 erori, 0 culori verzi. Build OK.
**De ce:** Cererea utilizatorului: managerul trebuie să poată suna rapid, fără liste amestecate sau repetate.

---
## [2026-12-13] — Decontări în două stări: De decontat ⇄ Decontat
**Tip:** Flux financiar
**Fișiere:** `src/money.js`, `src/Finance.jsx`, `src/monday.js`, `src/App.jsx`
**Ce s-a făcut:**
- `reimburseStates` = „De decontat”, „Decontat”; pasul intermediar „Aprobat” a fost eliminat.
  - Un clic pe stare comută direct (`nextReimburse`), cu `aria-pressed` și titlu explicit („Marchează ca decontat” / „Redeschide decontarea”).
- „Plătit direct” rămâne separat: cheltuieli fără decontare, care nu se pot comuta.
- **Statistici în Cheltuieli & decontări:**
  - Total cheltuieli, De decontat (de plătit înapoi), Decontat (plătit înapoi), Plătit direct (fără decontare).
  - Se recalculează la fiecare comutare. Netul artistului nu se schimbă, pentru că totalul cheltuielilor e același.
- **Migrare `reimburseVersion: 1`:** „Aprobat” devine „De decontat”, pentru că era aprobat, dar încă neplătit înapoi.
  - Dacă board-ul monday.com era sincronizat, amprenta se recalculează, deci fără „modificări locale” false.
  - Importul CSV acceptă și vechiul „Aprobat”.
- Demo seed: combustibilul van e acum „De decontat”.
- monday.com: actualizarea de pe board e „De decontat → Decontat”.
**Verificat:**
- Playwright:
  - datele vechi cu „Aprobat” migrează, iar monday rămâne cu „5 actualizări noi”;
  - comutarea Diurnă: De decontat 420 → 180 €, Decontat 150 → 390 €, iar la a doua comutare revine;
  - formularul are doar Plătit direct / De decontat / Decontat; nicăieri „Aprobat” în Finanțe;
  - persistență după reîncărcare (dark); Reset Demo revine la valorile inițiale; fără toast.
- Testele anterioare trec (monday, flux, echipă); 0 erori, 0 culori verzi. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: decontare directă, fără pasul intermediar „Aprobat”.

---
## [2026-12-13] — Echipă / Echipa de dans: aceeași bară laterală ca Artistul
**Tip:** Interfață
**Fișiere:** `src/App.jsx`
**Ce s-a făcut:**
- „Timp pe categorii” nu mai apare la Echipă și nici în link-ul simulat Echipa de dans; la Artist lipsea deja.
  - Rămâne doar la Manager și Organizator, care planifică programul.
- Bara laterală a Echipei are aceeași structură ca la Artist: cazare, „Urmează în program”, apoi cardul Manager (nume, telefon, apel `tel:`), urmat de notițele de acces (poartă, cabină, PIN).
- Lista „Contactul tău · managerul” de deasupra calendarului a fost eliminată, deci există un singur mod de a suna managerul.
  - Ramurile `crew` nefolosite din `contactBook` au fost curățate; lista rămâne doar pentru Manager și Organizator.
- Echipa nu vede date financiare (fără tab Finanțe, fără sume).
**Verificat:**
- Playwright, în ambele teme, pentru Echipă, Artist și link-ul simulat Echipa de dans:
  - fără „Timp pe categorii”;
  - cardul Manager vine imediat după „Urmează în program”;
  - un singur link `tel:` și 0 liste de contacte;
  - fără €, Câștig, Finanțe sau Onorariu în conținut.
- Tema persistă; fără toast. Testele anterioare trec (0 erori, 0 culori verzi; Manager → Team păstrează lista de contacte). Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: vederea Echipei aliniată cu cea a Artistului, cu un singur contact clar.

---
## [2026-12-13] — Flux unic: Finanțe → Lineup & Buget → Privire de ansamblu
**Tip:** Arhitectură date / Interfață
**Fișiere:** `src/lineup.js`, `src/Talent.jsx`, `src/Finance.jsx`, `src/monday.js`, `src/MondaySync.css`, `src/App.jsx`, `src/Star.css`
**Ce s-a făcut:**
- **Bugetul alocat artiștilor aparține Finanțelor** (`event.ledger.artistBudget`).
  - Se setează din Organizator → Finanțe → „Editează buget”, din monday.com CSV (rândul `budget:artists`) sau din Lineup & Buget; toate scriu în același câmp.
  - Migrarea `moveBudgetToFinance` mută vechiul `talent.budget` o singură dată. Amprenta monday.com rămâne aceeași, deci fără „modificări locale” false.
- **Finanțe (Organizator):** rând nou cu buget alocat artiști, onorarii contractate (Internațional / Local) și rest; în roșu atenuat dacă bugetul e depășit.
- **Privire de ansamblu** se derivă integral din Lineup & Buget: lista, blocurile din timeline, orele `HH:MM–HH:MM`, scena și avertismentul „peste contract”.
  - Run of Show contribuie doar cu starea live (Pe scenă / Încheiat / Întârziat), nu cu orele.
  - Artiștii fără slot apar în listă ca „De programat”, fără bloc în timeline. Antetul arată „N fără slot”.
  - Blocurile se mută cu tranziție de 220 ms.
  - Artiștii din afara portofoliului arată „Contract direct · fără manager StarStage”, în loc de link repetat.
**Verificat:**
- Playwright:
  - datele vechi (`talent.budget` 1.900.000) migrează în Finanțe, iar monday rămâne fără modificări locale;
  - 1.600.000 setat în Finanțe apare în Lineup, cu alerta de depășire de 98.200 €;
  - 2.500.000 și onorariul MIRA de 5.000 setate în Lineup apar în Finanțe, Manager (5000) și Artist (5.000 €);
  - SORA mutată pe Second Stage la 19:10 și MIRA la 21:40 apar imediat în Privire de ansamblu, Manager („MIRA · 21:40”) și Artist;
  - un artist nou fără slot apare în listă, fără bloc și fără NaN;
  - persistență după reîncărcare (dark); Reset Demo revine la 7 artiști și 2.000.000 €.
- Testele anterioare trec; 0 erori, 0 culori verzi. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: o singură sursă de adevăr, fără date disparate între Finanțe, Lineup și Privire de ansamblu.

---
## [2026-12-13] — Finanțe: sincronizare monday.com (simulată local) și CSV
**Tip:** Funcționalitate
**Fișiere:** `src/monday.js` (nou), `src/MondaySync.jsx` (nou), `src/MondaySync.css` (nou), `src/Finance.jsx`, `src/App.jsx`, `src/lineup.js`, `src/Talent.jsx`
**Ce s-a făcut:**
- **Bloc monday.com în Finanțe** (Organizator și Manager):
  - board „Finanțe Festival · Buget & Decontări”, grupul evenimentului, ultima sincronizare;
  - stare: „N actualizări noi pe board” (accent auriu), „Modificări locale de trimis” sau „Sincronizat”;
  - maparea coloanelor Buget Artiști / Decontări / Cheltuieli / Status plată / Câștig net artist și lista actualizărilor în așteptare.
- **„Sincronizează cu monday.com”** funcționează fără rețea și fără chei. După o pauză scurtă (650 ms, cu iconiță animată), aplică actualizările din coada board-ului, salvează starea ca sincronizată și scrie în Jurnal.
  - Day 1: onorariu MIRA 3.200 → 3.500 € (act adițional), încasat integral, o decontare avansată la Aprobat, o cheltuială nouă de 120 €, catering eveniment 1.600 → 1.850 €.
  - Coast: încasare integrală și avansarea unei decontări.
- **CSV:**
  - Exportul folosește coloanele board-ului (Name, Grup, Tip, Categorie, Sumă EUR, Status, Notă, ID StarStage), cu BOM.
  - Importul recunoaște separatorul `,` sau `;` și sumele în format `1.234,50` sau `1234.5`. Actualizează rândurile după ID, adaugă rândurile fără ID din Decontări și ignoră câștigul net (doar citire).
  - Raportează doar modificările reale.
- **O singură sursă pentru onorariul lui MIRA:** în line-up, onorariul ei este `act.settlement.gross`. Editarea din Lineup & Buget, Finanțe, monday.com sau CSV ajunge imediat în bugetul de talent al Organizatorului, în Finanțe Manager și în Câștigurile Artistului.
- Notă: rolul „Contabil” nu există în aplicație, deci nu a putut fi conectat.
**Verificat:**
- Playwright: după sincronizare, Artist arată 3.500 €, „Încasat” și net 1.708,50 €, la fel ca Manager.
  - Organizatorul vede Local 58.500 € în bugetul de talent și catering 1.850 € în Finanțe.
- O modificare locală (onorariu 4.000 € din Lineup) apare la Artist și marchează board-ul „Modificări locale de trimis”.
- Exportul CSV are 22 de rânduri; importul editat dă 2 actualizate, 1 adăugat, 1 ignorat, iar netul se recalculează (2.052,75 €).
- Starea persistă după reîncărcare (dark); Reset Demo reface coada de 5 actualizări; fără toast; 2 intrări monday în Jurnal.
- Testele anterioare trec; 0 erori, 0 culori verzi. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: fluxurile financiare folosesc monday.com anul acesta.

---
## [2026-12-13] — Organizator: Buget Talent & Lineup cu tabel de sloturi validat pe contract
**Tip:** Funcționalitate
**Fișiere:** `src/Talent.jsx` (nou), `src/Talent.css` (nou), `src/lineup.js` (nou), `src/App.jsx`
**Ce s-a făcut:**
- **Tab nou pentru Organizator, „Lineup & Buget”**, cu trei părți:
  - Buget talent fix (2.000.000 € la Day 1, 1.200.000 € la Coast) și cheltuielile Internațional / Local / Buget rămas, live, cu bară de proporție.
  - Alertă când onorariile depășesc bugetul.
  - Tabel „Lineup contractat”: nume, tip, onorariu, durată maximă din contract, slot.
  - „Tabel sloturi & program scene”: scenă, început (HH:MM, orele de dinainte de 06:00 = +1 zi), durată, final, validare față de contract.
- **Validare:**
  - Insignă aurie discretă când slotul depășește durata maximă din contract (demo: KAIRO 70 min față de 60).
  - Suprapunerile pe aceeași scenă sunt refuzate cu mesaj, iar slotul rămâne neschimbat.
- **Permisiune „Poate edita programul/tabelul” / „Doar vizualizare”:** setare nouă, salvată pe eveniment (`scheduleLocked`).
  - În modul doar vizualizare dispar toate câmpurile și butoanele de adăugare/ștergere din Lineup & Buget, din Run of Show (prin `canEdit`) și din calendarul logistic al Organizatorului.
  - Managerul își păstrează propriile drepturi.
- **Separare de portofoliu:** line-up-ul stă în `event.talent`, nu în `event.acts`, deci portofoliul managerului rămâne doar MIRA.
  - MIRA e legată prin `actId`: slotul ei se citește și se scrie direct în Set Time, în `act.stage` și în cue-urile Run of Show (`show-`/`standby-`). Manager și Artist văd imediat ora nouă.
  - MIRA nu poate fi ștearsă din line-up.
- **Privire de ansamblu (Organizator):** harta scenelor arată tot line-up-ul contractat; MIRA își păstrează starea din Run of Show.
- Modulul de date se numește `lineup.js`, nu `talent.js`: pe Windows, `import("./Talent")` s-ar fi rezolvat la `talent.js`.
**Verificat:**
- Playwright, Day 1:
  - 1.640.000 € internațional, 58.200 € local, 301.800 € rămas;
  - KAIRO 70→60 min elimină avertismentul; NOVA RAY la 1.500.000 € afișează −418.200 € și alerta, iar revenirea o ascunde;
  - Andrei Vlase la 22:15 pe Second Stage este refuzat (suprapunere cu KAIRO);
  - MIRA la 21:45 apare și în Manager („MIRA · 21:45 · Mainstage”) și în Artist;
  - adăugare/ștergere artist funcționează; „Doar vizualizare” lasă 0 câmpuri și fără „Adaugă cue”;
  - persistență după reîncărcare (dark); Reset Demo restaurează datele inițiale.
- Testele anterioare (acordeon Team, fără toast) trec. Verificarea generală: 0 erori, 0 culori verzi. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: buget de talent și program de scene validat pe contracte, cu MIRA separată ca artist din portofoliu.

---
## [2026-12-13] — Fără notificarea plutitoare „Activitate înregistrată”
**Tip:** Interfață
**Fișiere:** `src/App.jsx`, `src/Star.css`
**Ce s-a făcut:**
- Notificarea din dreapta-jos (`<aside>` cu „Activitate înregistrată”) a fost eliminată. Nu mai acoperă rândurile din Rider digital, nici la bifarea cerințelor, nici după Reset Demo.
- Modificările sunt anunțate în continuare cititoarelor de ecran, printr-o zonă invizibilă `role="status"` (`.sr-only`, adăugată global în `Star.css`), și rămân în Jurnal.
- Mesajul de stare din dialogul de acreditare rămâne, fiind în interiorul dialogului.
- Importul `Activity` neutilizat a fost scos.
**Verificat:**
- Playwright, în ambele teme: la bifarea unei cerințe nu apare textul toast-ului și niciun element fix în colțul dreapta-jos.
  - Line-through-ul rămâne cu tranziție de 180 ms, iar bifa persistă după reîncărcare.
- După Reset Demo: fără toast.
- Verificarea generală: 0 erori, 0 culori verzi, tema persistă. Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: notificarea acoperea rândurile din rider și încărca ecranul.

---
## [2026-12-13] — Riders: fără document demo preîncărcat; artistul se alege la extragere
**Tip:** Interfață / Date demo
**Fișiere:** `src/App.jsx`, `src/RiderDocuments.jsx`, `src/Star.css`
**Ce s-a făcut:**
- **DAY 2.docx nu mai e preîncărcat.** Riders pornește fără documente; apar doar cele încărcate prin „Adaugă document”.
  - Migrarea `demoDocVersion: 4` scoate documentul demo din datele deja salvate (din eveniment și din artiști), fără rânduri duplicate.
  - Reset Demo pornește curat, fără documente.
  - Insigna „Document demo” a fost eliminată.
  - Fișierul `public/demo/DAY 2.docx` rămâne pe disc, dar nu mai este încărcat.
- **Artistul pentru extragere:** fiecare document are lângă „Extrage cerințe” un selector compact: „Detectează din document” sau „Pentru <artist>”.
  - Cu un artist ales, toate cerințele merg la el.
  - Cu detecție, cerințele se atribuie după nume. Artiștii din document care nu sunt în eveniment rămân neimportați implicit, iar cerințele fără artist merg la artistul evenimentului.
- **În dialogul de verificare:** „Importă toate în” schimbă artistul pentru toate cerințele deodată. Maparea pe fiecare artist detectat rămâne.
**Verificat:**
- Playwright, în ambele teme:
  - la pornire sunt 0 documente, iar documentul demo din datele vechi dispare după reîncărcare;
  - DAY 2.docx încărcat ca fișier real: detecția dă 0 cerințe (documentul nu o conține pe MIRA), iar „Pentru MIRA” importă 222;
  - la a doua extragere, 0 duplicate; după Reset Demo, 0 documente.
- Verificarea generală: 0 erori, 0 culori verzi, tema persistă.
- Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: Riders fără fișier preîncărcat și alegerea artistului direct la extragere.

---
## [2026-12-13] — Organizator → Team: echipa artistului ca acordeon, fără contacte duplicate
**Tip:** Interfață
**Fișiere:** `src/TeamList.jsx`, `src/App.jsx`, `src/Star.css`
**Ce s-a făcut:**
- **Acordeon:** la Organizator, antetul artistului (MIRA · format) este un buton pe toată lățimea, cu chevron.
  - Rezumatul e mereu vizibil: `Membri: 6/8` și `Acreditare: X brățări emise · Y check-in · Z în așteptare`.
  - Implicit este închis. Se deschide și se închide în 200 ms (`grid-template-rows` 0fr → 1fr, `cubic-bezier(.22,1,.36,1)`). Când e deschis, chevronul se rotește și devine auriu.
  - Conținut închis: `inert`. Accesibilitate: `aria-expanded`/`aria-controls`.
  - Căutarea și filtrele deschid automat secțiunea, ca rezultatele să fie vizibile.
- **Proprietate:** Organizatorul vede lista doar pentru citire: cod SP, nume, rol/grup, zonă, stare. Fără Detalii, Membru sau editare.
  - Managerul păstrează lista deschisă și editabilă, ca înainte.
- **Contacte:** „Contacte rapide · MIRA” a fost eliminat din Team pentru Organizator.
  - Fiecare telefon de coordonator apare o singură dată, în cardul echipei evenimentului (nume echipă, scop, coordonator + telefon).
  - Managerul artistului rămâne afișat în Privire de ansamblu, în line-up.
**Verificat:**
- Playwright, în ambele teme:
  - acordeonul e închis implicit (înălțime 0) și se deschide (6 rânduri) și se închide corect;
  - poziția de scroll rămâne neschimbată;
  - 0 butoane de editare la Organizator; telefoanele coordonatorilor apar o singură dată.
- Verificarea generală: 0 erori, 0 culori verzi, tema persistă.
- Build OK, oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: un ecran Team aerisit pentru Organizator, fără telefoane repetate.

---
## [2026-12-13] — Paleta Star: negru, alb și auriu șampanie, fără verde
**Tip:** Design
**Fișiere:** `src/Star.css` (nou), `src/App.jsx`, `src/rundown.js`, `src/Finance.jsx`, `src/TeamList.jsx`, `src/RunOfShow.jsx`, toate fișierele `src/*.css` (exceptând `index.css`)
**Ce s-a făcut:**
- **Fără verde:** toate culorile din CSS au fost remapate automat.
  - Verdele, turcoazul, albastrul și violetul devin griuri neutre, cu aceeași luminozitate și transparență.
  - Portocaliul și galbenul devin auriu șampanie.
  - Roșul rămâne doar pentru erori și respingeri.
  - Clasa `.green` a devenit `.ok`, iar `--lime` a devenit `--tint`.
- **Tokeni noi în `Star.css`, importat ultimul:**
  - Dark: `#0C0D10` / `#13151A` / `#F5F5F7`, linii `rgba(255,255,255,.07)`, auriu `#D6B768`.
  - White: `#FAFAFA` / `#FFFFFF` / `#111215`, linii `rgba(17,18,21,.08)`, auriu `#A88432`.
- **Auriul apare doar în câteva locuri:** steaua din logo, indicatorul tabului activ, iconița butoanelor primare (pe fundal negru), filtrul activ, focus și punctul live.
- **Culori de date:** categoriile calendarului, cue-urile Run of Show și barele P&L folosesc tonuri neutre și aurii.
  - `starColor()` (în `rundown.js`) și `starPalette()` (în `App.jsx`) recolorează o singură dată datele deja salvate în `localStorage` (`starVersion: 1`).
- **Mișcare:** curba `cubic-bezier(.22,1,.36,1)`, iar `prefers-reduced-motion` dezactivează tot.
  - La schimbarea view-ului: fade de 200 ms și coborâre de 4 px.
  - Indicatorul de tab se extinde în 200 ms.
  - Hover: schimbare de luminozitate în 150 ms. Apăsare: `scale(.985)`.
  - Bifa și line-through-ul din Riders: 180 ms.
- Dark Mode are acum aceeași arhitectură plată, pe toată lățimea, ca White Mode: fără dock și fără panou cu colțuri rotunjite.
**Verificat:**
- Playwright, rulat direct cu Chrome: toate cele 4 conturi × toate taburile × ambele teme.
  - 0 erori în consolă, 0 culori verzi calculate pe elementele vizibile.
- Tema persistă după reîncărcare. Bifa din Riders persistă după reîncărcare. Reset Demo restaurează datele inițiale.
- Build OK; oxlint fără avertismente noi.
**De ce:** Cererea utilizatorului: paletă strict monocromă cu accent auriu discret, zero verde și animații subtile.

---
## [2026-12-12] — MIRA la ambele evenimente
**Tip:** Date demo

Portofoliul și programul fiecărui eveniment conțin numai MIRA. Importul riderului adaugă cerințele artistei în evenimentul activ.

## [2026-12-12] — Managerul în bara laterală a artistului
**Tip:** Interfață

Apelul către manager apare sub activitățile următoare. Cazarea se accesează din program și din butonul lateral.

## [2026-12-12] — Programul artistului înaintea cazării
**Tip:** Interfață

Calendarul deschide pagina Artist. Sub el, cazarea se poate extinde pentru detalii și acțiuni. Contactul rapid afișează managerul artistului.

## [2026-12-12] — Selector de cont și program pe scene
**Tip:** Interfață

Contul, artistul și evenimentul se aleg din antet. Intervalele de scenă urmăresc aceeași grilă ca orele. Schimbarea rolului păstrează derularea.

## [2026-12-12] — Interfață industrială pentru scenă și acreditare
**Tip:** Design

Antet cu metadatele evenimentului, grilă orară pe scene și indicatori tabelari pentru acreditări și finanțe. Accent portocaliu în ambele teme.

## [2026-12-12] — Consolă de regie
**Tip:** Design

Antet cu locația evenimentului și data, module și roluri pe benzi distincte, ore monospațiate și rânduri de program compacte în ambele teme.

## [2026-12-12] — Interfață editorială StarStage
**Tip:** Design

Navigație pe lățimea ecranului, teme albă și obsidian, contacte rapide și document demonstrativ restaurat în Riders.

## Format intrare

```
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
