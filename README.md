# StarStage

Spațiu de coordonare pentru organizatori, manageri și echipe de producție live. Artistul comunică direct cu echipa și nu are nevoie de cont în aplicație.

## Pornire

Din folderul `StarStage` sau din acest folder:

```sh
npm install
npm run dev
```

Deschide adresa afișată de Vite, implicit `http://localhost:5173`.

## Utilizare

1. Selectează evenimentul și rolul demonstrativ: Organizator, Manager sau Echipă. Dockul de sus deschide modulele; pe mobil poate fi glisat orizontal.
2. În **Privire de ansamblu**, urmărește echipa, pregătirea riderului și sosirea artistului. Organizatorul sau managerul confirmă prezența artistului după comunicarea directă cu acesta.
3. În **Run of Show**, alege **Run of Show** pentru desfășurătorul de scenă sau **Calendar logistic** pentru activități cu oră, durată, adresă și vizibilitate pentru echipă. Din detaliile unei activități logistice poți decala și activitățile următoare.
4. În **Team** și **Invitați**, adaugă persoane în limita cotelor. Modifică aceste cote din fișa artistului coordonat, prin creionul de lângă selectorul de artist.
5. În **Riders**, confirmă cerințele tehnice și de hospitality. Panoul **Cererile echipei** permite cereri cu prioritate, destinatar, locație, taguri și răspunsuri. Pe mobil se deschide din butonul de jos.
6. Organizatorul deschide **Acces** folosind PIN-ul demo `1234` sau butonul de simulare. Aprobă persoana, generează QR, simulează intrarea sau revocă accesul. QR-ul nu se mai afișează pentru acreditările revocate.
7. **Jurnal** afișează modificările evenimentului. Ghidul este disponibil și din pictograma carte din antet.

Steaua are orbite animate și o reacție discretă la cursor. Animațiile respectă preferința sistemului pentru reducerea mișcării.

## Run of Show

Se află în **Run of Show**. Editorul păstrează navigația aplicației; **Afișare TV** deschide prezentarea dedicată, iar **Înapoi** revine la editor. Este un desfășurător pentru o scenă, la nivel de eveniment, cu rânduri în ordinea execuției. Proiectul inițial pornește de la orele concertelor deja introduse și propune cue-uri de pregătire, schimbare de scenă și final. Duratele propuse trebuie verificate de producție. După prima salvare, desfășurătorul este păstrat independent; modificarea calendarului logistic nu îi schimbă automat orele.

- **Cue / acțiune:** număr automat, titlu, tip, artist, responsabil, note și instrucțiuni tehnice.
- **Timpi:** precizie la secundă; început automat după rândul anterior sau oră fixă. Duratele și reordonarea recalculează rândurile automate. Reperele fixe rămân pe loc și semnalează suprapunerile sau intervalele libere. Ziua 0 este ziua evenimentului; ziua 1 este ziua următoare.
- **Personalizare:** numele desfășurătorului, ora inițială pentru primul cue automat, culori pe rând, coloane tehnice vizibile, denumiri proprii, ordine și coloane suplimentare. Ascunderea unei coloane nu șterge datele.
- **Urmărire locală:** organizatorul folosește GO, GO următorul și Încheie cue. Se păstrează timpii efectivi, iar cronometrul arată timpul rămas sau depășirea duratei cue-ului. Nu este o estimare a întârzierii totale. Managerul poate edita planificarea, dar nu are comenzile GO.
- **Editare în timpul urmăririi:** structura și timpii se deblochează după încheierea cue-ului activ. Modificările sunt în jurnal. Dacă o altă filă schimbă desfășurătorul cât timp un formular este deschis, salvarea cere redeschiderea formularului.

Pe mobil, tabelul se derulează orizontal; interfața principală rămâne în lățimea ecranului. Urmărirea este demonstrativă și nu transmite comenzi către echipamente sau dispozitivele echipei.

Structura folosește convenții documentate de [Shoflo pentru coloane și durate](https://learn.shoflo.tv/en/articles/13288427-columns-rundown-2-0). Nu există un singur format obligatoriu pentru toate producțiile.

## Ridere PDF / Word și AI

Modulul **Riders** afișează cerințele artistului ca o foaie digitală, grupată pe cabine și categorii. Selectarea rândurilor permite schimbarea stării în masă; bifele reprezintă selecția, nu finalizarea. Starea fiecărui rând se poate modifica separat. Apasă cerința pentru note, citatul sursă și editare. Aspectul foii este inspirat de A4 și se adaptează pe mobil; nu impune o paginare fixă.

În **Riders**, documentele apar la nivel de eveniment, fără artist obligatoriu. Apasă **Adaugă document**: PDF, DOC sau DOCX (maximum 10 MB). Poți păstra detectarea artiștilor sau atribui explicit un artist înainte de încărcare. La verificare, fiecare artist detectat are o destinație proprie: artist existent sau artist nou. Când nu există un nume detectat, trebuie să alegi destinația; aplicația nu atribuie automat cerințele artistului afișat.

Documentul original se păstrează în IndexedDB în acest browser și poate fi descărcat în formatul primit. Documentele identice în eveniment sunt detectate. Pentru Google Docs, descarcă documentul ca DOCX sau PDF și încarcă fișierul; linkurile Google Docs nu sunt importate direct.

**Citește Word** extrage local textul unui DOCX, fără API. Propune separarea cerințelor după paragrafe, liste, artiști și cabine. Este o citire euristică, nu AI: păstrează limba originală și necesită verificarea grupării și categoriilor. **Extrage cerințe** folosește AI și necesită configurarea de mai jos. În ambele cazuri, verifici și selectezi cerințele înainte de import; artiștii noi sunt creați doar la confirmarea importului. Cerințele pornesc în starea Solicitat.

Word este analizat textual: imaginile și schemele încorporate nu sunt extrase de acest flux. Pentru un stage plot sau informații disponibile doar în imagini, folosește exportul PDF. Cerințele din Word păstrează citatul sursă, fără numere de pagină inventate.

**Extrage cerințe** trimite PDF-ul către OpenAI, inclusiv paginile scanate. Verifică textele, cantitățile, categoria și pagina sursă, selectează ce dorești și apasă **Importă**. Cerințele devin „Solicitat”, nu sunt confirmate automat. Importul nu șterge cerințele existente; cele deja importate din același document sunt marcate. Schițele sau paginile neclare necesită verificare umană.

Pentru AI, copiază `.env.example` în `.env.local` în folderul `stagepass-ro`, completează `OPENAI_API_KEY` și repornește `npm run dev`. `OPENAI_MODEL` poate fi schimbat cu un model disponibil contului, compatibil cu PDF și Structured Outputs. Nu pune cheia în variabile cu prefix `VITE_` sau în browser. Fără cheie, încărcarea și descărcarea PDF funcționează, însă extracția este dezactivată.

Integrarea folosește [PDF inputs](https://developers.openai.com/api/docs/guides/file-inputs) și [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), cu `store: false`. Serverul local Vite și preview expun `/api/rider/status` și `/api/rider/extract`. Un build static publicat singur nu oferă aceste endpointuri: pentru producție trebuie un backend autentificat, cote și stocare partajată. Rolurile existente sunt demonstrative.

PDF-urile sunt locale acestui browser, nu se sincronizează cu alte dispozitive. Metadatele și cerințele rămân în localStorage; ștergerea datelor site-ului elimină și documentele. Testele din `scripts/rider-api.test.js` și `scripts/rider-ui.cjs` folosesc un serviciu AI simulat, fără apeluri plătite. Calitatea extracției reale nu a fost verificată fără o cheie API.

## Date și limite

Aceasta este o aplicație demonstrativă React, cu un endpoint local pentru analiza AI, fără backend de conturi sau bază de date partajată. Datele se păstrează în `localStorage` sub cheia istorică `stagepass.ro.workspace.v1`; actualizările se transmit între filele aceluiași browser. Modificările existente sunt păstrate la actualizarea interfeței. Resetarea demo cere confirmare.

Selectorul de roluri și PIN-ul demonstrează fluxuri, nu oferă autentificare sau autorizare reală. Nu există încă criptare pe server, sincronizare multiutilizator, scanner conectat la controlul de acces, jurnal imuabil, API public sau suport conectat.

Pentru producție sunt necesare: identitate și organizații pe server, autorizare pentru fiecare operațiune, bază de date și sincronizare, validarea acreditărilor pe server și jurnal securizat. Cerințele locației pot fi urmărite ca activități sau cereri; validarea lor juridică nu este automatizată.

## Verificare

```sh
npm run build
npm run lint
node --test scripts/rundown.test.js
```

Testul `scripts/ui-smoke.cjs` folosește Playwright și Chromium. Rulează cu serverul pornit și modulul `playwright` disponibil, sau setează `PLAYWRIGHT_MODULE` către o instalare existentă de `playwright-core`. Opțional, `APP_URL` schimbă adresa testată.

```sh
node scripts/ui-smoke.cjs
node scripts/rundown-ui.cjs
```

Testul folosește un context separat, fără a modifica datele browserului utilizatorului. Verifică cererile, membrii, acreditările, revocarea, persistența agendei, rolurile, ghidul și afișarea la 390 și 768 px. Capturile sunt în `artifacts/`, ignorat de Git.
