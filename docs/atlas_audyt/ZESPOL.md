# Zespół atlasu: sesje i stan punktów kontrolnych

Stan na 2026-11-26 (po wznowieniu o 01:00). Ten plik jest zapisem stanu na wypadek przerwy (limit użycia).

Dyrygent (CEO): `local_d25e62f6-f11b-4af7-b30c-5a3005c68551`, główny checkout, gałąź `atlas-uklady`.
Koordynator (sesja nadrzędna): `local_522be64d-3ad8-4991-8085-7f34b69c40a3`.

| Agent | Sesja | Port | K1 | K2 | K3 |
|---|---|---|---|---|---|
| integrator | `local_172431d6-a66e-4c5b-a8af-65b81ba57f5d` | 5190 | zaliczony | zaliczony | **zaliczony, scalony** (227befb) → teraz integracja 1b cz. 1 |
| hormonalny | `local_ea8edc9b-cb7f-40ae-9ae2-81613e24be2c` | 5191 | zaliczony (zmiana kadru) | zaliczony | **zaliczony, scalony** (12/12) |
| powłokowy | `local_e1dedfd1-808a-4610-9b7e-b27f70554bb6` | 5192 | zaliczony | zaliczony | **zaliczony, scalony** |
| pokarmowy | `local_dc0d456d-5b08-4b78-885d-fbb7b4512592` | 5193 | zaliczony | zaliczony | **zaliczony, scalony** |
| wydalniczy | `local_37e1ca28-e80a-4465-a772-f7cebfdf8e93` | 5194 | zaliczony | zaliczony | **zaliczony, scalony** |
| kostny | `local_e40f4943-860f-4eee-9aaf-2615cee60e38` | 5195 | zaliczony | zaliczony | **zaliczony, scalony** |
| limfatyczny | `local_562c4781-155b-408c-9843-240bfffcb276` | 5196 | zaliczony | zaliczony | **zaliczony, scalony** |
| rozrodczy | `local_38e25e6a-ea22-4f47-9266-0aa8758cd6d5` | 5197 | zaliczony | zaliczony | **zaliczony, scalony** |
| Reżyser | `local_0e06d3c8-a948-4de9-b211-ddf665a1cee7` | 5198 | plan gotowy (`docs/ATLAS_REZYSER_PLAN.md`), czeka na decyzję użytkownika | | |
| Wizualizacja 3D (prototypy P1–P3) | `local_dc5e6e98-3d75-4195-b564-6b8a39eb661f` | 5200–5202 | uruchomiony przez koordynatora; worktree, `prototypes/atlas3d/`, nie scala do `atlas-uklady`; streszczenie do zgromadzenia | | |

Sprawdzanie faktów w toku:
- 55 faktów `draft` 5 plansz po K3 integratora: `fakty_draft_K3_zaopatrzenie.md` (17/5/5), `fakty_draft_K3_ruch.md` (22/4/2) – oba gotowe, przekazane integratorowi. Po obu – integrator nadaje statusy w 1b.
- K2 limfatyczny i pokarmowy: `fakty_limfatyczny.md`, `fakty_pokarmowy.md` – gotowe.
- Fakty `draft` 7 nowych układów po poprawkach K2 – sprawdzane przy ich K3.

Kolejność scalania do `atlas-uklady`: układy po K3 (każdy po audycie), w `plates/index.ts` i `ScientificReferences.ts` zachować wszystkie wpisy (uwaga: `marliss_vranic_2002` u hormonalnego i pokarmowego – jedno ID).
Integracja 1b cz. 1 (integrator): `rest_level`, ukrycie przełącznika przy `card: true`, strzałka `repro`, mózg na świetle biblioteki, brief powłokowego, kadr oddechowego, statusy faktów po sprawdzeniu.
Decyzja użytkownika potrzebna: wdrożenie planu Reżysera (rekomendacja Dyrygenta: po 12 planszach).

## Plan końcowy (polecenie użytkownika przez koordynatora, 2026-11-26)
1. K3 hormonalnego → scalenie do `atlas-uklady`.
2. Zaraz potem wiadomość do Wizualizatora 3D: w `atlas-uklady` jest 12 plansz (doszły limfatyczna, hormonalna, dokończenie 1b) – `git merge atlas-uklady` u siebie.
3. Bez czekania na użytkownika: integracja 1b cz. 2 (przegląd spójności 12 plansz; integrator, w toku od scalenia limfatycznego) → końcowe sprawdzenie wszystkich `draft` → zgromadzenie (statut §6; materiał: plan Reżysera, propozycje Wizualizatora) → decyzja końcowa i `RAPORT_KONCOWY.md`.
Decyzja Dyrygenta: sceny zbliżeń oddechowego, moczowego i powłokowego poza ramą ciała (x = 20–30 m) – nie przerabiamy w 2D (nie wpływa na plansze), opis w raporcie końcowym jako zadanie dla E3.

## Wstrzymanie (polecenie użytkownika, 2026-11-26 wieczorem)
- Prace kończą się na przeglądzie spójności (integracja 1b cz. 2, integrator w toku). Po jego audycie i scaleniu – STOP.
- Końcowe sprawdzenie faktów było już uruchomione (3 agenci: A powłokowy, B hormonalny+moczowy+pokarmowy, C reszta + kontrola wyrywkowa 10%) i zostało **zatrzymane** zgodnie z poleceniem; ich pliki `fakty_koncowe_*.md` mogą nie istnieć lub być niepełne – jutro uruchomić od nowa.
- Listę faktów `draft` generuje: `node scripts/atlas_check_facts.mjs --drafts <plik.md>` (stan przed przeglądem spójności: 74 – powłokowy 31, hormonalny 11, moczowy 10, pokarmowy 8, kostny 4, limfatyczny 4, oddechowy 2, mięśniowy/mózg/nerwowy/rozrodczy po 1).

## Wznowienie 2026-11-26, 10:50
- Integrator: część 2 w toku (na gałęzi `8a116f7`, `a9882fd`, `4ed417f`, `0b54162`); poproszony o dokończenie i raport `PUNKT KONTROLNY 1b cz. 2`.
- Końcowe sprawdzenie faktów uruchomione od nowa (lista: `docs/atlas_audyt/robocze/drafts_final.md`, 74 pozycje): A powłokowy → `fakty_koncowe_A_powlokowy.md`; B hormonalny+moczowy+pokarmowy → `fakty_koncowe_B_horm_mocz_pokarm.md`; C reszta + kontrola wyrywkowa 10% → `fakty_koncowe_C_reszta_i_kontrola.md`.
- Dalej: integrator nadaje statusy wg A/B/C → scalenie → zgromadzenie (materiał: `docs/ATLAS_REZYSER_PLAN.md`, P1 Wizualizatora `ba239ff`, P2/P3 jeśli gotowe) → `RAPORT_KONCOWY.md`.

## Stan 2026-11-26 przed zgromadzeniem
- Integracja 1b cz. 2 przyjęta i scalona (`5fa3f3e`), audyt `integrator_1b_czesc2.md`.
- Końcowe sprawdzenie faktów: A (powłokowy 5/21/0/5), B (horm+mocz+pokarm 14/8/7/0), C (reszta 12 checked, 2 disputed; kontrola wyrywkowa 25/25 zgodnych) – zatwierdzone (`cf85db4`).
- Integrator: nadaje statusy wg A/B/C i wprowadza poprawki; reguła ostatniej rundy – brzmienie dosłownie od sprawdzającego (z jego cytatem) = `checked_agent`, własne = `draft` (ukryte, bez kolejnej rundy).
- Następnie: zgromadzenie (5 ról, statut §6) → decyzja końcowa → `RAPORT_KONCOWY.md`.

## 100% osiągnięte (statut §6) – zgromadzenie w toku
- Fakty końcowe scalone (`cce0f36`, `157171c`, `48fd880`): `check:atlas` – 71 liczb, 165 opisów ról (+162 budowy), 21 podsumowań, **0 `draft`**; build 0; 24 zrzuty 12 plansz bez błędów konsoli (kopie: `side-session-notes/.../dyrygent/zrzuty_koncowe/`).
- Zgromadzenie, runda 1 (5 podagentów): anatom, architekt 3D, dydaktyk, strażnik faktów, dostępność i licencje → `docs/atlas_audyt/zgromadzenie/*_runda1.md`. Potem runda 2 (wzajemna krytyka), decyzja końcowa, `RAPORT_KONCOWY.md`.

## Zgromadzenie zakończone (2026-11-26)
- 10 werdyktów (5 ról × 2 rundy) + `zgromadzenie/DECYZJA_KONCOWA.md` (`9916381`): **przyjęty z jedną ostatnią rundą poprawek** (A treść, B dostępność, C licencje, D bramka faktów).
- W toku: integrator – runda końcowa → `PUNKT KONTROLNY runda końcowa`.
- Potem: niezależna kontrola (nowe brzmienia `draft`, 9 pozycji reguły ostatniej rundy, ≥ 10% ról i podsumowań na układ, dopasowanie opisu do struktury) → integrator nadaje statusy → scalenie → `RAPORT_KONCOWY.md`.

## ZAKOŃCZONE (2026-11-26)
- Kontrola końcowa (`0d3e895`) i statusy wg niej scalone; walidator naprawiony. Stan: 71 liczb, 164 opisy ról, 162 budowy, 21 podsumowań, 0 `draft`; build i `check:atlas` 0; 24 zrzuty bez błędów.
- `RAPORT_KONCOWY.md` zatwierdzony. Prace Dyrygenta zakończone; bez push.

## Decyzja użytkownika 2026-11-26: fakty podręcznikowe – „Tak, dopuść”
- Zapisana w `docs/ATLAS_MODEL_ARCHITEKTONICZNY.md` §3.6 pkt 9 i §7 (przez koordynatora).
- Zasady: podręcznik z ISBN lub stałym identyfikatorem (OpenStax, StatPearls/NCBI Bookshelf), wydanie i strona/sekcja; dosłowny cytat + drugi niezależny sprawdzający; w danych `textbook_consensus`, na ekranie „Wiedza podręcznikowa”; głównie wartości spoczynkowe, budowa i role struktur – dla zmian w sprincie pierwszeństwo mają badania.
- Następny etap (wzbogacenie mózgu i wartości spoczynkowych razem z E1) – czeka na zgodę użytkownika; Dyrygent nie zaczyna prac.

## Etap E1 + fakty podręcznikowe (start 2026-11-26, zgoda użytkownika „Tak, ruszaj”)
- Integrator (`local_172431d6…`): K1 dane i schemat (bez zmiany wyglądu), K2 przepięcie plansz + walidator (spójność między planszami, `anatomy` bez zmian, `textbook_consensus`), K3 wpisanie faktów podręcznikowych sprawdzonych przez niezależnego agenta.
- Najpierw integrator zapisuje listę luk: `docs/atlas_audyt/robocze/luki_spoczynku.md`.
- Dyrygent: podagent wyszukujący (fakty podręcznikowe: role mózgu, wartości spoczynkowe) → osobny podagent sprawdzający → lista dla integratora (K3).
- Na koniec `docs/atlas_audyt/RAPORT_E1.md`.

## Zmiana priorytetu (użytkownik): najpierw 3D
- **E1-K3 (fakty podręcznikowe) wstrzymane.** Dwóch wyszukujących zatrzymano przed zapisaniem wyników (brak częściowych plików). Lista luk: `side-session-notes/.../dyrygent/luki_spoczynku.md` (kopia z gałęzi integratora, commit `7441665`). Wrócimy po obejrzeniu 3D przez użytkownika.
- Integrator kończy E1-K1 i K2 (dane, przepięcie, walidator) + **punkt montażu 3D w `AtlasApp`** (lazy `src/atlas3d/Atlas3DView`, props `system/state/level/onClose`, przycisk „Obróć w 3D” tylko desktop i przy `public/atlas3d/<uklad>/manifest.json`).
- **E3 = P1 „Gablota”**: Wizualizator 3D (`local_dc5e6e98…`, uruchamia koordynator), pliki `src/atlas3d/**`, `blender/atlas/atlas_export_glb.py`, `public/atlas3d/**`; K1 eksport GLB krwionośny+mięśniowy i budżet, K2 widok, K3 integracja. Audyty Dyrygenta.

## WSTRZYMANIE (użytkownik wyłącza komputer, 2026-11-26)
**Stan:**
- `atlas-uklady`: 12 plansz przyjętych (RAPORT_KONCOWY.md); E1-K1 i E1-K2 integratora scalone (dane L1, fakty tylko w `facts/*.json`, punkt montażu 3D); rundy siatek 1 i 2 scalone (106 rozwiązanych, 70 `nearest` do kontroli, 12 bez siatki; licencje z pola `origin`, 0 NC).
- E3 (3D „Gablota”, Wizualizator `local_dc5e6e98…`): K1 zaliczony i scalony (`f5f82fb`); **K2 zaliczony warunkowo** (audyt `wizualizator_E3_K2.md`), kod K2 (`8168026`, `3d55db7`) **jeszcze NIE scalony** do `atlas-uklady`; K3 był w toku – Wizualizator zapisuje commit WIP na swojej gałęzi `claude/atlas-wizualizacja-3d-1dc29a`.
- E1-K3 (fakty podręcznikowe) – wstrzymane decyzją użytkownika (najpierw obejrzeć 3D). Lista luk: `side-session-notes/.../dyrygent/luki_spoczynku.md`.

**Po wznowieniu (kolejność):**
1. Wizualizator kończy E3-K3: czytelność podpisów na modelu (tło/kolumny, kontrast ≥ 4,5:1), kadr pod paskiem i stopką (oddechowy), ew. wydajność moczowego (25 FPS) i oddechowego (29 FPS), integracja przez punkt montażu, zrzuty 12 układów, build, `check:atlas`, `check:atlas3d` → `PUNKT KONTROLNY E3-K3`.
2. Dyrygent: audyt K3, scalenie gałęzi Wizualizatora do `atlas-uklady`, `RAPORT_E1.md` (E1 + E3) dla użytkownika z instrukcją: `npm run atlas:export3d` (raz, ok. 15 min) i `npm run dev` → `#atlas` → „Obróć w 3D”.
3. Użytkownik ogląda 3D i decyduje o E1-K3 (fakty podręcznikowe) i dalszych etapach. Opcjonalnie: pomiar FPS na RTX wymaga zmiany ustawień grafiki Windows przez użytkownika.

## E3 ZAKOŃCZONE (2026-11-26, po wznowieniu)
- E3-K2 i K3 Wizualizatora zaliczone, gałąź scalona do `atlas-uklady` (`a289337`); audyt `wizualizator_E3_K3.md`.
- 3D „Gablota” działa dla 12 układów: `npm run dev` → `#atlas/<układ>` → „Obróć w 3D” (desktop). GLB lokalnie w `public/atlas3d` (poza Gitem; na nowej kopii: `npm run atlas:export3d`).
- Czeka na decyzję użytkownika: E1-K3 (fakty podręcznikowe), E2′ (przewodnik „Jeden interwał”), E4/P2 („Scena Całość”), test z licealistami, pomiar na RTX (ustawienia grafiki Windows), kontrola 70 kotwic `nearest`.

## Nowe decyzje użytkownika (2026-11-26, po obejrzeniu 3D) – etap planów, BEZ KODU
- (a) Atlas służy **przede wszystkim nauce licealistów**; HIIT zostaje jako przykład do nauki.
- (b) **Gabloty pojedynczych narządów:** serce, wątroba, mózg, nerka. Każda ma interaktywne 3D (obrót, najechanie na strukturę), omówienie budowy i filmową animację działania.
- (c) **Posiedzenie UI/UX całego atlasu** (widoczność i zrozumienie): wspólny sznyt, a każdy układ z czymś wyróżniającym.
- Zapisane w `docs/ATLAS_MODEL_ARCHITEKTONICZNY.md` §7.

| Zlecenie | Sesja | Wynik |
|---|---|---|
| Reżyser: posiedzenie UI/UX + karta stylu 12 układów | `local_0e06d3c8-a948-4de9-b211-ddf665a1cee7` | `docs/atlas_rezyser/UX_POSIEDZENIE.md` |
| Wizualizator: plan gablot 4 narządów z animacjami | `local_dc5e6e98-3d75-4195-b564-6b8a39eb661f` | `docs/atlas_wizualizacja/NARZADY_PLAN.md` |

- Dyrygent pilnuje, żeby obaj szli równolegle, i rozstrzyga ich spory (zapis: `side-session-notes/.../dyrygent/spory_UX_narzady.md`).
- Dyrygent ocenia: biologia liceum, zrozumiałość, ≥ 50 FPS Intel UHD, licencje bez NC, realny czas.
- Wynik oceny: `docs/atlas_audyt/DECYZJA_UX_NARZADY.md` (kolejność wdrożenia, godziny pracy agentów, pytania do użytkownika).
- **Wdrożenie dopiero po zgodzie użytkownika.**
- **Plany gotowe i ocenione (2026-11-26):** Reżyser `77dd298` (na `atlas-uklady`), Wizualizator `bd9650c` (jego gałąź, nie scalona; poprawki poziomów treści zlecone). Decyzja: `docs/atlas_audyt/DECYZJA_UX_NARZADY.md`, kolejność F1 → F2 → F3 → bramka (pokaz + test z licealistami) → F4, ok. 155–210 h agentów, 0 zł. Luka K4 (`protocolNotePl` niesprawdzone na 3 planszach) potwierdzona. **Czeka na zgodę użytkownika (7 pytań w §5 decyzji).**

## Nowe wymagania użytkownika (2026-11-26, później) – decyzja `4ec67df` ZAWIESZONA
- (d) Jakość animacji na poziomie filmu: cząstki i krwinki 3D, odkształcanie geometrii, światło i materiał filmowe; poziomy jakości zamiast obniżania poprzeczki. Przed kodem: **klatki docelowe** Reżysera i **test techniczny ujęcia serca** Wizualizatora z pomiarem FPS.
- (e) Wspólny moduł z filmem „12 aktów” (`src/director`, `src/scenes/Act*`): najpierw przegląd filmu; każdy element ma przypisany akt filmu.
- (f) Kamienie milowe z wynikiem do obejrzenia zamiast godzin; po pierwszym kamieniu przeliczenie reszty; jawna niepewność.
- (g) Gabloty: wejście diegetyczne (kamera wjeżdża w narząd, ciało gaśnie, podmiana modelu ukryta w ruchu); zastawki A (B wcześniej, jeśli tanie); nefron jako schemat „bez skali”; v1 tylko poziom Podstawowy.
- Zapis: §7 modelu (d)–(g). Kolejny krok: poprawione plany obu agentów, potem nowa decyzja Dyrygenta.
- **Decyzja wersja 2** (`DECYZJA_UX_NARZADY.md`): kamienie milowe M1 Poprzeczka (Reżyser) → M2 Test serca (Wizualizator, `prototypes/**`) → M2′ przeliczenie → BRAMKA A (użytkownik) → M3 czytelność (może iść równolegle) → M4 wspólny moduł z filmem (akt 3 bez regresji) → M5 serce wzorcowe z wejściem diegetycznym → M6 rama + 4 wyróżniki 3D → BRAMKA B (test z licealistami) → M7 reszta atlasu i akty filmu → M8 nerka, wątroba, mózg. Spór 1 rozstrzygnięty (w filmie każdy krok najwyżej 1 nowy ruch). Zgoda Dyrygenta na pobranie Allen v1.3+ (CC BY) z oficjalnego repozytorium. Do użytkownika zostają pytania 1–4.
- Reżyser `31d7eb7` i Wizualizator `efb73c0`: wersje pośrednie (odpowiedź na kryteria sprzed (d)–(g)); oczekiwane PLAN 2 obu oraz M1 (klatki docelowe) i M2 (test serca). Pytania Reżysera rozstrzygnięte przez Dyrygenta:
  - łacina tylko na poziomie Rozszerzonym w nawiasie;
  - wyniki „Sprawdź się” tylko w przeglądarce;
  - brak osobnego trybu „sama budowa”: domyślnie Spoczynek z celem lekcji o budowie.

  Odkrycie P2 (podpisy bez sprawdzonego opisu: mózg 21, mięśniowy 19, nerwowy 14, oddechowy 8, powłokowy 4) wzmacnia argument za wznowieniem faktów podręcznikowych.
- **PLAN 2 obu przyjęty** (Reżyser `8c20b84`, Wizualizator `c640d7e`). **M1 zaliczony**: klatki docelowe w `docs/atlas_rezyser/klatki_docelowe/` (czas rzeczywisty 1,5–2 h wobec szacunku 4–8 h). Następny kamień M2 (test serca) czeka na zgodę użytkownika (pytanie 1 decyzji). Spór 2 (schemat jako bryła) rozstrzygnięty.
- **2026-11-26: zgoda użytkownika na M2 i M3.**
  - M2: Wizualizator, test serca w `prototypes/**`, szacunek 6–12 h.
  - M3: integrator, U0 według `UX_POSIEDZENIE.md` §2. Nowe teksty mają status `draft` do czasu niezależnego sprawdzenia przez Dyrygenta.
- **M2 ZALICZONY** (`wizualizator_M2.md`). Low 91 FPS na UHD (widoczne okno; pomiar Dyrygenta headless potwierdza względnie). Zastawki B od razu. High tylko dla RTX (niezmierzone). Warunek M4: ΔE00 profilu film ≤ 10. Czas rzeczywisty ok. 25 min wobec szacunku 6–12 h. Gałąź Wizualizatora (tylko docs i prototypy) scalona.
- Barwa ścian serca („mięsień” czy „krew”) trafia na bramkę A jako porównanie.
- S9/S10 (Wizualizator, `e899bd1`) scalone (`d234200`): bez pulsu sin(uTime), jedno sterowanie w 3D. Build 0, check:atlas 0, check:atlas3d 0. Integrator przed oddaniem M3 robi `git merge atlas-uklady`.
- **M3 ZALICZONY** (`integrator_M3.md`; scalenia `b38bb87`, `cf6f1ef`, `9995df9`): 63 nowe teksty po dwóch niezależnych kontrolach i trzeciej kontroli Dyrygenta, wszystkie `checked_agent`; 0 tekstów roboczych na ekranie; walidatory odporne na CRLF. Czas rzeczywisty ok. 0,8 h wobec szacunku 4–7 h.
- **M2′** w decyzji (`e2cf373`). **BRAMKA A gotowa do pokazu.**
- **BRAMKA A: zgoda użytkownika na M4–M6.** Podział: Wizualizator M4 → M5; integrator rama M6 + kontrakt wyróżnika + punkt wejścia gabloty; Reżyser scenariusz serca i specyfikacje 4 wyróżników; agenci krwionośny, kostny, nerwowy, powłokowy wyróżniki po M4 (decyzja: tabela „Po bramce A”).
- **E1-K3 wznowione** (zgoda użytkownika „Tak, wznów”): partia 1 serce (M5), partia 2: 66 podpisów (`dyrygent/E1K3_luki_podpisow.md`), partia 3: narządy M8. Wyszukujący i sprawdzający to podagenci Dyrygenta; wpis do `facts/*.json` robi integrator osobnym commitem.
- **(k) Bez danych FreeSurfer** w atlasie (decyzja użytkownika po przeglądzie AtlasClaude). Ryzyko: pochodzenie mózgu Brainder w Z-Anatomy, sprawdza podagent Dyrygenta. Koncepcje z AtlasClaude (fala impulsu, kamera za impulsem, przekrój GPU) dla Wizualizatora i agenta nerwowego; fakt „pole nóg kory ruchowej po przyśrodkowej stronie półkuli” trafia do partii 3 E1-K3.
- **M4 ZALICZONY i scalony** (`d0be24c`, audyt `wizualizator_M4.md`): `src/biomotion`, akt 3 i 12 bez regresji, naprawy filmu, AgX na Medium+ za przełącznikiem (domyślnie wyłączony). Wizualizator robi M5. Następni: agenci krwionośny, kostny, nerwowy, powłokowy (wyróżniki M6).
- **Mózg Brainder:** kora Z-Anatomy to „Brain for Blender” (A. M. Winkler, CC BY-SA 3.0), wygenerowana w FreeSurfer 5.2.0 z MRI jednej osoby, nie z fsaverage (`dyrygent/mozg_brainder_licencja.md`). Brak atrybucji Winklera w manifeście 3D, do uzupełnienia. Czy decyzja (k) obejmuje siatki zrobione programem FreeSurfer: pytanie do użytkownika.
- **(l) Użytek komercyjny w szkołach** (wymóg użytkownika): tylko licencje dopuszczające komercję. Cytaty ze źródeł NC-ND (StatPearls) i zastrzeżonych (Clinical Methods) poza danymi produktu. Audyt licencji prowadzi koordynator.
- **(k′) Mózg Brainder zostaje** (decyzja użytkownika „A, zostaw”); pełna atrybucja Winklera wszędzie. Wykonują Wizualizator (stopka 3D, manifest, eksport) i integrator (plansza mózgu, ekran licencji, ATLAS_ASSETS, LICENSES_AND_ASSETS).
- **Audyt komercyjny** zapisany (`AUDYT_KOMERCYJNY.md`); kamień **ML** w decyzji (po M5). Blokujące, czekają na decyzję użytkownika: mózg filmu (Allen v1.2) i lektor (Edge TTS). Wstrzymane automatyczne pobieranie OpenStax przez agentów.
- **(m) Mózg filmu z Brainder** (decyzja użytkownika): Wizualizator, pierwsza pozycja ML zaraz po M5.
- **(n) Lektor: Piper lokalnie** (decyzja użytkownika). Najpierw sprawdzenie licencji polskich głosów (podagent Dyrygenta, bez pobierania), potem zgoda użytkownika na pobranie konkretnych plików, potem generowanie (integrator, ML).
- **E1-K3 partia 2 + licencje cytatów scalone** (`c52033d`): opisy ról na ekranie 164 → 224, „Wiedza podręcznikowa” 101, 21 cytatów NC-ND i zastrzeżonych usuniętych z danych (zostały w historii gita `1832819`, `6453b2c`; o czyszczeniu historii decyduje koordynator). 153 fakty mają cytaty ze źródeł bez potwierdzonej CC BY/CC0; prebuild w ML usunie je z bundla.
- **Piper** (`dyrygent/piper_glosy_licencje.md`): rekomendacja `pl_PL-darkman-medium` (dane CC0, na liście komercyjnej Pipera), narzędzie `piper-tts` 1.8.0 (GPL, nie dotyczy audio). Czeka na zgodę użytkownika na pobranie.
- **Piper pobrany za zgodą użytkownika („Tak, pobierz”, 2026-11-27):**
  - `piper-tts` 1.8.0 (GPL-3.0, tylko narzędzie) w `atlas_raw/piper/venv`;
  - głos `pl_PL-darkman-medium` (rewizja HF `5ec43b18…`, SHA-256 `cf757ee3…1530` zgodne, MODEL_CARD: dane CC0, baza rdh CC0) w `atlas_raw/piper/` (poza Gitem);
  - dowód licencji: `docs/atlas_audyt/piper_darkman_MODEL_CARD.txt`; próbka: `docs/atlas_audyt/piper_probka_darkman.wav`.
  - **Uwaga techniczna:** espeak w Piperze nie działa w ścieżce z „ź” („Luźny”). Dane espeak skopiowane do `C:\Users\piryt\piper-data\espeak-ng-data`; wywołanie przez API Pythona `PiperVoice.load(..., espeak_data_dir=...)` (przykład: `atlas_raw/piper/probka.py`).
  - Generowanie 68 klipów: integrator w ML (normalizacja głośności, informacja „głos syntetyczny”).
- **(o) Repo Hit-carbon publiczne** (decyzja użytkownika „Zostaw publiczne”). W historii publicznej: brain_macro v1.2, 68 MP3 z Edge, cytaty NC-ND z `1832819` (sprawdzone lokalnie: gałąź Wizualizatora zawiera 9868e79, 6453b2c, 1832819, 3c4afe7). Mózg z Brainder i Piper mają pierwszeństwo w ML po M5. Push i PR tylko na prośbę użytkownika. Sumy Pipera: `piper_SHA256SUMS.txt`.
- **OpenStax na openstax.org jest od 19.03.2026 na CC BY-NC-SA** (`ZRODLA_FAKTOW.md`): cytaty OpenStax wychodzą z danych repo (integrator), a powrót jest możliwy po porównaniu z klonem b0058a7 (CC BY 4.0) za zgodą użytkownika. Partia 3 tylko z klonu i z Open Oregon.
- **M5 ZALICZONY i scalony** (`70f9b04`, audyt `wizualizator_M5.md`), razem z hostem wyróżników 3D (`107d5fb`). Teksty lekcji gabloty w kontroli. Partia 3b (55 faktów narządów) zatwierdzona; partia 3a po rundzie 1 (37 OK, 12 do rundy 2, 15 bez pokrycia).
- **(p) Priorytet pokazu „wow”**: bramka B odłożona, ML wstrzymany po ML1–ML4 (scalone `45c3ece`). Kolejność M6 → M8 (pomocnik 3D na nerkę i wątrobę) → M7 → M9 szlif (ścieżka pokazu).
- **M6 ZALICZONY** (`c8f103f`): 4 wyróżniki scalone i sprawdzone w 2D i 3D. ML5 i ML6 integratora scalone (`7f7bbcd`, zrobione przed (p)). Pomocnik 3D M8b: `local_7df2f5b8…`.

## STAN DO WZNOWIENIA (2026-11-27, po M6 i M8a; limit konta 84% tygodniowego)
- `atlas-uklady` = `a63ddfc` (lokalnie, bez push). Zawiera:
  - M3–M6 (rama, 4 wyróżniki), M5 (gablota serca), M8a (gablota ogólna, `KONTRAKT_GABLOTY.md`);
  - ML1–ML6 (zrobione przed decyzją (p));
  - partie faktów 1 i 2.
- **W toku:**
  - Wizualizator (`local_dc5e6e98…`): M8c, gablota mózgu na Brainder. WIP mózgu filmu na `wip/mozg-filmu-brainder` (`2770ef0`), NIE scalać;
  - pomocnik 3D (`local_7df2f5b8…`, gałąź `claude/serene-jepsen-cb3db6`): M8b, nerka i wątroba według kontraktu;
  - integrator (`local_172431d6…`): `server.fs.allow`, rejestr serca, lekcja serca (10 tekstów zatwierdzonych), **partia 3b** (55 faktów narządów), partia 3a (49);
  - Reżyser (`local_0e06d3c8…`): scenariusze filmów nerki, wątroby i mózgu, specyfikacje 8 wyróżników M7, ścieżka pokazu;
  - agenci kostny i nerwowy: wzmocnienie efektu 3D na pokaz.
- **Następne:** M7 (8 wyróżników: oddechowy, pokarmowy, moczowy, limfatyczny, hormonalny, mięśniowy, mózg, rozrodczy) po specyfikacjach Reżysera; potem M9 szlif i ścieżka pokazu.
- Zlecenia w pliku: `side-session-notes/…/dyrygent/ZLECENIA_otwarte.md`.
- **M7 ruszył** (2026-11-27): 8 agentów układów według `BRIEF_M7_wyrozniki.md` i `M7_SPECYFIKACJE_WYROZNIKOW.md` (Reżyser, `b12e0d6`). Hormonalny nie potwierdził odbioru wiadomości (sprawdzić później). Scenariusze M8 przekazane pomocnikowi i Wizualizatorowi. Szlify M9 rozpisane w `ZLECENIA_otwarte.md`.
- Scalone `203121c`: źródło OpenStax b0058a7 (84 odwołania, blokada wersji NC-SA), lekcja gabloty serca (10 sprawdzonych tekstów), gablota bez panelu planszy (S1 częściowo). Otwarte: 2 wpisy rejestru dla gabloty serca (`check:licencje`).
- **M8c ZALICZONY** (gablota mózgu, `a97b86c`) i kostny po wzmocnieniu fali. Teksty lekcji mózgu w kontroli (`M8c_lesson_kontrola.md`). Dane mózgu: `organs/mozg_gablota.json` (integrator). GLB gablot w głównym checkoucie skopiowane z worktree Wizualizatora (poza Gitem).

## STAN DO WZNOWIENIA (2026-11-27, limit tygodniowy ok. 92%, odnowienie 29.11 ok. 11:00)
- `atlas-uklady` = `ab6f01e` (lokalnie, bez push). Scalone dodatkowo:
  - tory krwionośnego i `setStructureAlpha` (Wizualizator `b282cc3`, `6172b74`);
  - kroki gabloty mózgu według §C;
  - krwionośny ściany w zbliżeniu (`5e3012e`);
  - nerwowy wyraźniejszy impuls (`f8fa618`).
  Testy po `469ccb1`: build, tsc, check, check3d i selftest dają 0. Po `ab6f01e`: tsc (patrz commit).
- **Teksty lekcji mózgu zatwierdzone** (`dyrygent/M8c_lesson_kontrola.md`, 10 tekstów). Integrator wpisuje je do `organs/mozg_gablota.json` razem z partią 3b. Wizualizator: 3 warunki (bez metryki tętna w kroku pnia, ukryte etykiety w quizie, quiz 3 uznaje także `precentral_gyrus`).
- **W toku:**
  - pomocnik M8b (nerka, wątroba; jeszcze bez punktu kontrolnego);
  - M7: mięśniowy WIP `355d8f2` (brak zrzutów i pomiaru), pozostali agenci bez punktu kontrolnego; hormonalny bez potwierdzenia odbioru;
  - integrator: partia 3b + lekcja mózgu, rejestr serca, `server.fs.allow`, partia 3a.
- **Znane:** w atlasie 3D kamera nie podjeżdża bliżej niż 0,45 m, więc zbliżenie z krwinkami (krwionośny) wymaga ujęcia „zbliżenie uda” (do M9). Krok 6 gabloty mózgu (wyjazd do widoku nerwowego) wymaga przełączenia układu w `AtlasApp` (integrator, M9).
- **Po odnowieniu limitu:** audyt M8b i M7, wpis danych gablot, szlify M9 (`ZLECENIA_otwarte.md`).
- Scalone `0f3b75d`: partia 3b w `organs/nerka.json` (20), `watroba.json` (18), `mozg_gablota.json` (17); lekcja mózgu (10); partia 3a (47 jako Wiedza podręcznikowa). „Wiedza podręcznikowa” na ekranie: 201. Wizualizator: `answerPartsAlso` w quizie i komentarz B1 w FlowPath.
- Scalone `b45f124`: rejestr zasobów gablot (check:licencje zielony według integratora), `server.fs.allow`. **Kolejka integratora wyczerpana.** Następne zadania dla integratora: M9 (S1 rama pełnoekranowa, S4, S7, S12) oraz przełączenie układu przy wyjściu z gabloty mózgu (krok 6).
- **M7 limfatyczny PATROL scalony** (`c1c85aa`); do usunięcia `__harness__` (agent). Prośby hosta i ramy w `ZLECENIA_otwarte.md`.
- **M7 rozrodczy DŁUGI CZAS scalony** (`82a86b3`). Do M9: przycisk „▶ pokaż” w 3D (zdarzenie `atlas:signature-play`), opcjonalnie oś czasu w panelu.
- **M8b-K1 gablota nerki scalona** (`de30cce`, pomocnik): przekrój domknięty wokselami, nefron jako schemat, 7 kroków, wejście z moczowego, 90–117 FPS. Dalej K2 (lekcja nerki, nagranie) i K3 (wątroba). Limfatyczny bez `__harness__`.

## WZNOWIENIE 2026-11-29 (limit tygodniowy odnowiony; pracować oszczędnie do 6.12)
- `atlas-uklady` = `1481d13`: M9 szlify Wizualizatora (S2 kadr, S3 dithering, S5 dźwięk serca, S9 Pokaz, S10, S11) i S1 integratora (gablota na pełnym ekranie). **Sprawdzone wzrokowo przez Dyrygenta** (headless, zbudowana wersja): gabloty serca i mózgu, konsola czysta.
- Scalone przed przerwą: M8b-K1 (nerka), M7 limfatyczny i rozrodczy, krwionośny ściany, fakty 3a i 3b, lekcja mózgu, rejestr.
- **Zadania (budzone sesje):**
  - Wizualizator: 3 warunki quizu mózgu (bez tętna w kroku pnia, ukryte etykiety, `answerPartsAlso`), komentarz B1 w FlowPath, eksport `blood_trunk` (limfatyczny), przycisk S6 w gablocie serca (po linku integratora);
  - pomocnik: M8b-K2 (teksty lekcji nerki do kontroli, nagranie), K3 (wątroba);
  - integrator: S6 link `#film/akt3`, S10 przezroczyste tło kontenera 3D, wyjście z gabloty mózgu do nerwowego, S4, S7, S12, tory limfy w Rozszerzonym;
  - M7: oddechowy, pokarmowy, moczowy, hormonalny, mięśniowy (WIP `355d8f2`), mózg; punkty kontrolne do Dyrygenta.
- **2026-11-29: PRACA WSTRZYMANA.** Użytkownik na pytanie o wznowienie odpowiedział: „Jeszcze nie”. Wszyscy agenci dostali polecenie wstrzymania. Ruszamy dopiero na jego własne „wznów”.
  - Niescalone: Wizualizator `b3a872d` (warunki quizu mózgu, B1, `blood_trunk`), pomocnik (barwy nerki WIP, lekcja nerki do kontroli), commity WIP agentów M7.
- **2026-11-29, użytkownik:** „ogolnie dokoncz to co zaczeli ale nie zaczynaja nowych dzialan” oraz „szybkie dokonczenie tego co zostlao zaczete”. Agenci kończą rozpoczęte prace: M7 (oddechowy, mięśniowy, moczowy, pokarmowy, hormonalny, mózg) i pomocnik K2 nerki. **Nie zaczynamy:** K3 wątroba, M9 u integratora, S6.
- Scalone `985ba95`: warunki quizu mózgu, B1, `blood_trunk`. Kontrola lekcji nerki w toku.
- Scalone `b3b80ce`: barwy nerki (M8b-K2). Lekcja nerki zatwierdzona (`dyrygent/M8b_lesson_kontrola.md`); wpis integratora przy następnym wznowieniu. Hormonalny (`4cddc01`) i mięśniowy (`1652ad3`) wstrzymali się przed odebraniem polecenia „dokończ”.
- **M7 moczowy FILTR scalony** (`a4b5e18`): gęstość krwinek −30% z faktu, w nefronie 19/20 kropli wraca do krwi. Pomiar GPU na Low niepotwierdzony (szum karty, szacunek ok. 0,4 ms): zmierzyć przy pokazie na wolnej karcie.
- **M7 pokarmowy MAGAZYN scalony** (`047a800`): glukoza z wątroby 5×, przepływ wrotny ok. 4× mniejszy. Na ujęciu z przodu efekt słaby (żyły za wątrobą); do M9: dithering wątroby w hoście przy aktywnym wyróżniku albo ujęcie „zbliżenie wątroby”.
- **M7 mózg OBSZAR scalony** (`1255e38`): mleczan torem `blood_brain` do kory ruchowej (ok. 8 → 27%). Do M9: `atlas3d_pack mozg` (Wizualizator). Barwa: w gablocie kora ruchowa bursztynowa (sygnał ruchu, jak nerwowy), na planszy fiolet układu, bez zmian (decyzja Dyrygenta).
- **M7 oddechowy OBJĘTOŚĆ scalony** (`51fbebe`): tempo 4,3 → 1,7 s, cząstek na wdech 5× (0,5 → 2,5 L); Low ok. 0,28 ms. Do M9 (Wizualizator): `atlas3d_pack.mjs` (`flowsFor`) ma wyjątek dla oddechowego i nie bierze `public/atlas/oddechowy/flows3d.json`, więc w 3D widać tylko słup w tchawicy (bez chmury w płucach); żebra zasłaniają płuca w 3D. Do faktów: wartości spoczynkowe `unverifiable`, panel pokazuje „— → ok. 97”. Brak nagrania 3D i ujęcia całego ciała.
- **M7 mięśniowy PRACA scalony** (`6cf9607`): migotanie jednostek ruchowych według typów włókien (spoczynek: część I; sprint: I + IIa + połowa IIx), 30 mięśni obu nóg w 3D; Low +0,30 ms, High +0,63 ms. Uwagi: lewa połowa Z-Anatomy ma trójkąty skierowane do środka (ważne dla wtyczek kopiujących siatki `.l`); klucze `structureId` z dawnymi słowami „tlenowe/beztlenowe” (niewidoczne, do integratora); chip „wysokość kadru ok. 1,0 m” w zbliżeniu do decyzji ramy.

- **2026-11-29: PRACA WZNOWIONA.** Polecenie użytkownika (przez koordynatora, dosłownie): „włącz pozostałych agentów tych co mają coś do zrobienia”. Znosi „dokończ, nie zaczynaj nowych”. Nadal: bez push; licencje, test z licealistami i ML wstrzymane; tylko darmowe narzędzia; oszczędnie (limit do 6.12). Obudzeni: pomocnik 3D (K3 wątroba, nagranie kroków nerki), integrator (lekcja nerki, S4, S6, S7, S10, S12, wyjście z gabloty mózgu, tory limfy), Wizualizator (M9 z M7), Reżyser (plan wpięcia M7 do aktów filmu). Hormonalny kończy M7.
- **M7 hormonalny NADAWCA → ODBIORCA scalony** (`1709871`): krople adrenaliny z nadnerczy do wątroby, gęstość 1× → ponad 12× (na ekranie ograniczona do 4×, chip „ilustracja”), wątroba rozbłyskuje przy dopłynięciu; Low ≤ ok. 0,6 ms (karta współdzielona). **Wszystkie wyróżniki M7 scalone.**
- **M9 część A (Wizualizator) scalona** (`396c776`): `atlas3d_pack` bierze tory oddechowego z `flows3d.json`; host przyciemnia przesłony (żebra nad płucami, wątroba i żebra w pokarmowym); zbliżenie uda (krwionośny); „▶ pokaż” w 3D (rozrodczy); host ujednolica nawinięcie trójkątów lewej połowy. Sprawdzenie Dyrygenta (build, headless 1440, ujęcie całego ciała, moment wysiłku): oddechowy: powietrze w tchawicy i oskrzelach głównych wyraźne, chmura w płucach słaba; mięśniowy: migotanie na obu nogach (zmiana hosta nic nie zepsuła); **pokarmowy: krople glukozy na ujęciu całego ciała prawie niewidoczne** (kilka kropek przy ż. głównej dolnej), do poprawy. Konsola 0 błędów. Pliki `public/atlas3d/*/flows3d.json` są generowane (poza Gitem); w głównym checkoucie skopiowane z worktree Wizualizatora.
- Decyzje Dyrygenta dla Wizualizatora: (1) śledziona ×0,76: skala siatki struktury po stronie hosta (nowa funkcja w `ctx`, skalowanie wokół środka siatki), wywołana z wtyczki limfatycznej wartością z `limfatyczny_rules.ts` (agent limfatyczny zamknięty, Wizualizator dopisuje to jedno wywołanie); źródło: `limfatyczny/M7/M7_RAPORT.md` w. 9 i 67. (2) Aorta i ż. główna dolna w GLB limfatycznym: Wizualizator dopisuje je tylko do listy eksportu 3D w `plate_limfatyczny.py` i przeeksportowuje (agent zamknięty, zgoda Dyrygenta).
- **Plan wpięcia M7 do filmu (Reżyser, `2aa9579`, `docs/atlas_rezyser/M7_WPIECIE_DO_FILMU.md`) przyjęty.** Odpowiedzi Dyrygenta na §7:
  1. Wstawka T2 **zastępuje** część istniejącego ujęcia; akt zostaje 90 s, film 1080 s.
  2. Tak: w czasie wstawki HUD pokazuje licznik z faktu (`checked_agent`, „W badaniu: …”); poza wstawką bez zmian.
  3. **Nie teraz:** zamiana `brain_macro` (Allen v1.2) na Brainder w filmie jest wstrzymana razem z ML (polecenie użytkownika 29.11). F3 obejmuje tylko akt 2 (wstawka nadnerczy, IMPULS w stylu T3); OBSZAR w akcie 8 czeka na wznowienie ML przez użytkownika.
  4. Właściciele: Wizualizator: F0 (z integratorem), F1 (akt 3), F2 (akt 6), F3 (akt 2), akt 7; pomocnik 3D: F4 (akty 5 i 11, jego gabloty) oraz akty 1 i 4 (T3), po M8b-K3.
  Kolejność: najpierw M9 (Wizualizator) i M8b-K3 (pomocnik), potem F0 → F1 → F2 → **bramka u użytkownika** (pokaz F1 i F2), dopiero potem F3–F5. Oszczędnie (limit do 6.12).
- **Integrator scalony** (`e578ad0`): lekcja nerki (10 tekstów `checked_agent`, quiz o kłębuszek zostaje draft), S6 `#film/aktN[/Ss]`, S10 przezroczyste tło kontenera 3D, wyjście z gabloty mózgu (strona ramy; czeka na `onExit` w OrganView od Wizualizatora). Sprawdzenie Dyrygenta (build, headless): `#film/akt3` pokazuje „Start od aktu III…”, krwionośny 3D bez prześwitujących podpisów 2D i z przyciskiem „Zbliżenie: udo”; konsola 0 błędów. tsc, check:atlas, selftest, build = 0.
- **M9 Wizualizator scalony** (`7acddcc`): MAGAZYN (krople min. 12 px, samoczynne zbliżenie „Wątroba i jej naczynia” po przejściu Spoczynek → wysiłek), `ctx.setStructureScale` + śledziona ×0,76, GLB limfatyczny z aortą i żż. głównymi (`bindings.json`), przycisk „Do widoku nerwowego ›” w gablocie mózgu. Sprawdzenie Dyrygenta (build, headless): po Spoczynek → „Koniec 45 s pracy” widok sam przechodzi do zbliżenia, a w żyłach wątrobowych widać 28 kropli glukozy; limfatyczny: komórki patrolujące wyraźne w całym tułowiu; konsola 0 błędów. Uwaga: gdy widok 3D otwiera się już w stanie wysiłku (bez przejścia), zbliżenie się nie włącza i na całym ciele efekt nadal słaby. Wyjście z gabloty mózgu niesprawdzone przez Dyrygenta (sprawdza Wizualizator). Pliki `public/atlas3d/limfatyczny/*` i `pokarmowy/flows3d.json` skopiowane z worktree Wizualizatora.
- **M8b-K2 (nerka) i K3 (gablota wątroby) scalone** (`d27ee44`): eksport wątroby (HuBMAP CC BY 4.0, płaty, naczynia, pęcherzyk, drogi żółciowe, 10 torów, 61 tys. tris), 7 kroków §B, zrazik jako schemat-bryła, wejście „Gablota: wątroba ›” z pokarmowego 3D; nerka: barwy przekroju, dithering ścian nefronu. Sprawdzenie Dyrygenta (build, headless 1440): wejście z pokarmowego 3D działa, krok 4 (zrazik, glikogen) czytelny, `__organBench` 61 FPS (ograniczenie 60 Hz, karta wolna), konsola 0 błędów. Do poprawy: w „Zwiedzaj” lewy płat ucięty krawędzią kadru (margines jak S2). Do integratora: `interface.legendBloodPl` w `nerka.json` i `watroba.json`, drafty lekcji `integrator/M8b/drafts_{nerka,watroba}.md` do kontroli Dyrygenta. Brak nagrania wideo (tylko zrzuty kroków). GLB poza Gitem, skopiowane z worktree pomocnika.
- **Integrator M9 scalony** (`b1b75fd`): W8 tory limfy w Rozszerzonym, S12 pasek wczytywania i rozgrzewka, S7 tryb `#pokaz`, S4 belka napisu kroku (strona ramy; czeka na podłączenie w OrganView u Wizualizatora). Sprawdzenie Dyrygenta (build, headless, PageDown ×7): spoczynek → 45 s pracy → Co się zmieniło → 3D → gablota serca → wyjazd → `#film/akt3` (ekran startowy „Start od aktu III”); całe przejście działa, konsola 0 błędów. W kolejce integratora: lekcja wątroby, `legendBloodPl`, neutralne klucze włókien mięśniowych.
- **Scalone 29.11 (popołudnie):** integrator `3fcd104` (lekcja wątroby `checked_agent`, `legendBloodPl`, klucze włókien `wlokno_typu_1/2a/2x`); pomocnik `19bdf05` (kadr wątroby z marginesem); Wizualizator `3623ce4` (zbliżenie wątroby też przy wejściu w stanie wysiłku, wyjście z gabloty mózgu do nerwowego 3D, S6 „Zobacz w filmie: akt III ›” w gablocie serca). Zrzuty obejrzane, tsc, check:atlas, selftest i build = 0. Otwarte: `structures.json` `nameLa` włókien nadal z „tlenowe/beztlenowe” (integrator); S4 podłączenie `onStepCaption` w OrganView i kłębuszek nerki (Wizualizator); potem F0–F2 filmu.
- Scalone `d1288fa`: S4 belka napisu kroku wyśrodkowana (integrator 9a2b525); S4 i wyjście z mózgu działają z OrganView Wizualizatora. **Decyzja Dyrygenta:** w belce S4 mała odznaka poziomu pewności („Wiedza podręcznikowa” itd.) taka sama jak w panelu, bo każdy fakt na ekranie pokazuje swoje źródło. Wizualizator: belka nie może przykrywać legendy „Jak czytać” ani chipów gabloty.
- Scalone `97e70f1`: chipy gabloty w lewym górnym rogu (Wizualizator 5a2c42f). Sprawdzenie Dyrygenta (gablota serca, krok 2): belka S4 nie zasłania chipów ani legendy, konsola 0 błędów. **Kłębuszek nerki (quiz):** słabo klikalny, bo w ujęciu „nefron” zasłania go torebka. Decyzja Dyrygenta: poprawka u pomocnika w `config/nerka.ts`: pytanie startuje w ujęciu „nefron”, a torebka jest na czas pytania przyciemniona ditheringiem. Po pomiarze klikalności integrator zmienia status pytania na `checked_agent`.
- **F0 (kontrakt wpięcia do filmu) scalony** (`b968d06` integrator: `signature_inset`, chip HUD z licznikiem i „W badaniu”, odznaka pochodzenia w belce S4, `nameLa` włókien; `64e6ade` Wizualizator: `frame` jako macierz grupy `ctx.scene`, `filmHud`). tsc, check:atlas, selftest i build = 0. Regresja w atlasie (headless, wysiłek): oddechowy (powietrze dochodzi już do płuc) i limfatyczny działają, konsola 0 błędów. Selftest z `frame` ≠ jednostkowa: Wizualizator robi go w F1 w przeglądarce na scenie aktu 3. Odznakę w belce wypełnia Wizualizator. Następne: F1 akt 3 → F2 akt 6 → bramka u użytkownika.
- **F0 domknięty, kształt licznika HUD ustalony przez Dyrygenta:** `{ labelPl, value, protocolNote? }` (integrator `935aed0` → `46476e8`; Wizualizator scalony do `c9d1529` → `7599f86`). Ostatni commit Wizualizatora `047c8eb` (powrót do `{ label, value, note? }`) **nie jest scalony**, bo rozminął się z integratorem; Wizualizator go cofa. Belka S4 z odznaką „Wiedza podręcznikowa” i legenda nad belką sprawdzone w gablocie serca. tsc, check:atlas, selftest i build = 0.
- **Kłębuszek w quizie nerki scalony** (`428402b`, pomocnik 33f2486): przyczyna to płaszczyzna przekroju obcinająca przód siatek wyboru nefronu; nefron przesunięty za nią, kula wyboru, torebka przyciemniona. Pomiar siatką 30 px w quizie: kłębuszek 6, torebka 0 (przed poprawką 1 i 6). **Decyzje Dyrygenta:** (1) integrator nadaje pytaniu `nerka.quiz.klebuszek` status `checked_agent` (brzmienie zatwierdzone w `M8b_lesson_kontrola.md`, blokadą była tylko klikalność); (2) dziś pytanie o miedniczkę pokazuje się przy ujęciu „nefron”, na którym miedniczki nie widać, więc Wizualizator dodaje we wspólnym kodzie ujęcie dla każdego pytania (`LessonQuiz.shot`, jeden commit przed dalszym F1), a pomocnik wpisuje: kłębuszek → „nefron”, miedniczka → „przekrój”.
- **F1 akt 3 scalony technicznie** (`48288b9`, Wizualizator 6dd2a2a: odbiornik `FilmSignature`, rama płuc ×8,94, OBJĘTOŚĆ w u 0,33–0,45). tsc, check:atlas, selftest i build = 0, konsola 0 błędów. **Sprawdzenie Dyrygenta (headless, `#film/akt3/22s` + „Rozpocznij”, 18 s, klatki co ok. 0,5 s): efektu prawie nie widać.** Strumień powietrza wygląda jak cienka jasnoniebieska rurka w rogu kadru serca, a licznik HUD z faktu się nie pokazuje (`signatureHud` = null w całym zakresie). Bez poprawki F1 nie idzie do bramki. FPS w headless: scena serca w akcie 3 ok. 16 kl./s także przed zakresem wyróżnika (pęcherzyki ok. 130), czyli koszt sceny filmu, a nie wyróżnika. Zapisane jako ryzyko pokazu do sprawdzenia na widocznym oknie.
- **Quiz nerki domknięty** (`c4fc82c`; Wizualizator e37e60c `quizShots`, pomocnik d03033a): kłębuszek → ujęcie „nefron” (6 trafień, „Dobrze”), miedniczka → nowe zbliżenie „miedniczka” (5 trafień, wcześniej 1). Zrzut obejrzany: miedniczka w środku kadru. tsc i build = 0. M8b zamknięty.
- **F1 runda poprawek:** licznik HUD w akcie 3 naprawiony (Wizualizator d7910c2 WIP: „Wentylacja minutowa ok. 6 → ok. 97 L/min” + „W badaniu”). Kadru nie da się poprawić samym wyróżnikiem, bo kamera filmu jest przy sercu. **Decyzja Dyrygenta: wariant (a)**: osobne ujęcie w `ShotChoreography` aktu 3 na wejściu do s3 (u ok. 0,38–0,46, ok. 7 s): kamera z tyłu i z góry na tchawicę i drzewo oskrzeli, płuca krycie ok. 0,14, wyróżnik bez xray. Kamera prawie stoi (najwyżej powolny najazd), a jedynym nowym ruchem jest strumień cząstek (spór 1). Robi Wizualizator (właściciel aktu 3 w F1). Narracja s3 pasuje, bez nowych zdań.
- **F1 akt 3 przyjęty do bramki** (`c350405` scalony): ujęcie `act03-s3a-airways-volume` (u 0,38–0,46, ok. 7 s), widok z tyłu i z góry na tchawicę i drzewo oskrzeli; HUD „Wentylacja minutowa ok. 6 → ok. 97 L/min” + „W badaniu”. Nagranie Dyrygenta (headless, `#film/akt3/34s`): jasnoniebieski strumień powietrza wypełnia tchawicę i wchodzi do oskrzeli głównych, pulsuje z oddechem. Klatki: `docs/atlas_audyt/bramka_film/F1_akt3_drogi_oddechowe_dyrygent.jpg`. tsc, check:atlas, selftest i build = 0, konsola 0 błędów. FPS w headless 6–9 kl./s przy zajętej karcie (wiele przeglądarek innych sesji), więc wynik niemiarodajny; pomiar na wolnej karcie przy bramce. Uwaga: strumień wygląda jak zlana kolumna, a nie osobne kule; do ewentualnej poprawki po ocenie użytkownika. Następne: F2 (akt 6).
- **F2 akt 6 scalony** (`9f83bad`): wstawka T2 ROZDZIAŁ (przenikanie 0,5 s do widoku 3D atlasu krwionośnego, HUD „Udział mięśni w przepływie krwi: poniżej 20 → ok. 80 % rzutu serca”), potem poświata CIEPŁO (HUD „— → ponad 75 %”). tsc, check:atlas, selftest i build = 0, konsola 0 błędów. Nagranie Dyrygenta (headless, `#film/akt6/1s`, `/13s`, `/32s`): wstawka działa, ale całe ciało zajmuje mały środek kadru, więc rozdział krwi do nóg jest słabo czytelny; poświata ciepła prawie niewidoczna; „—” w HUD wygląda jak błąd. FPS niemiarodajny (karta zajęta, 3–8 kl./s także poza wyróżnikami). **Bramka u użytkownika:** `docs/atlas_audyt/bramka_film/F1_akt3_duze.jpg`, `F2_akt6_wstawka_cieplo_dyrygent.jpg`.
- **2026-11-29: DECYZJA UŻYTKOWNIKA W BRAMCE FILMU** (przez koordynatora, dosłownie): „Najpierw popraw akt 6”. Wizualizator robi tylko poprawki F2 (akt 6): (1) większa postać w kadrze wstawki ROZDZIAŁ (bliższe ujęcie dolnej połowy ciała, żeby było widać krew płynącą do nóg); (2) wyraźniejsza poświata CIEPŁO; (3) w HUD ciepła bez „—” (pokazać samą wartość z faktu, gdy brak wartości spoczynkowej). Weryfikacja wizualna, najwyżej 3 rundy, nowe klatki do `docs/atlas_audyt/bramka_film/`. F3, akt 7, F4, akty 1 i 4 oraz F5 czekają, aż użytkownik obejrzy poprawiony akt 6. Pomocnik 3D, integrator i reszta zespołu czekają. Bez push, oszczędnie (limit do 6.12); licencje, test z licealistami i ML nadal wstrzymane.
- **F2 poprawki aktu 6 scalone** (`bc487a9`, Wizualizator 3125893): wstawka ROZDZIAŁ kadruje naczynia od miednicy do łydek (biodrowe, udowe, podkolanowe, piszczelowe; `scene.focus`, odległość 2,7 m); CIEPŁO w barwie skóry z palety powłokowego (#FA947A, AgX), intensywność 0,9, przekrój tułowia zamknięty na czas poświaty; HUD ciepła „ponad 75 %” bez „—”. tsc, check:atlas, selftest i build = 0. Nagranie Dyrygenta (headless 1440, `#film/akt6/1s`, 34 s): tętnice i żyły nóg wypełniają środek kadru, licznik „poniżej 20 → ok. 80 % rzutu serca”; po powrocie skóra biegacza wyraźnie ciepła, koralowa, licznik „ponad 75 %”. Klatki: `docs/atlas_audyt/bramka_film/F2_akt6_poprawki_dyrygent.jpg`. **Ponowna bramka u użytkownika** (akt 6); F3–F5 i akt 7 czekają.
- **2026-11-29: BRAMKA FILMU ZALICZONA.** Decyzja użytkownika (przez koordynatora, dosłownie): „Dobre, rozszerzaj”. Akt 6 przyjęty w obecnej postaci. Rozdział dalszej pracy według planu `M7_WPIECIE_DO_FILMU.md` §2 i §8:
  - Wizualizator: F3 = akt 2 (s3 wstawka NADAWCA → ODBIORCA ze sceny hormonalnej, s2 IMPULS w stylu T3; OBSZAR w s1 i cały akt 8 czekają na ML), potem akt 7 (PATROL), na końcu akt 12 (oś tygodni, bez nowego 3D).
  - Pomocnik 3D: F4 = akty 5 (MAGAZYN, wstawka gabloty wątroby) i 11 (FILTR z nerką, MAGAZYN z cyklem Cori), potem akty 1 i 4 (T3: KONSTRUKCJA w zwolnionym tempie, PRACA w udzie i w pęczkach).
  - Zasady wspólnego kodu: każdy zmienia w `ShotChoreography.ts` tylko wpisy swoich aktów; zmiany w `SignatureInsetLayer`, `FilmSignature` i kontrakcie robi Wizualizator (pomocnik zgłasza potrzebę). Jeden commit na akt, punkt kontrolny do Dyrygenta po każdym F.
  - Uwaga koordynatora do aktu 6 (do zrobienia przy F5 albo przy przeglądzie całego filmu, bez osobnej rundy): w zbliżeniu CIEPŁA ramię przenika przez tułów, dolny brzeg spodenek jest poszarpany, a poświata wygląda jak różowy strój zamiast oddawania ciepła.
  - Bez push, oszczędnie (limit do 6.12), najwyżej 3 rundy poprawek wizualnych na zadanie; licencje, test z licealistami i ML nadal wstrzymane.
- **F3 akt 2 scalony** (`4f9f7f0`, Wizualizator 4a828fa): s2 IMPULS T3 (`ImpulseBeads`: biały rdzeń, bursztynowa obwódka, odstęp z faktów; HUD „Rekrutacja jednostek ruchowych: tylko małe (typ I) → małe i średnie, ok. połowa dużych”); s3 wstawka T2 NADAWCA → ODBIORCA (widok 3D hormonalnego atlasu; krople adrenaliny aortą do wątroby i w dół do tętnic biodrowych; HUD „Adrenalina we krwi: 1× → ponad 12× spoczynku”). Wspólny `heroHud.tsx`: licznik bez wartości spoczynkowej wszędzie bez strzałki. tsc, check:atlas, selftest i build = 0. Nagranie Dyrygenta (headless 1440, `#film/akt2/40s`, 48 s): obie animacje widoczne, przepływ adrenaliny czytelny; same nadnercza we wstawce mało wyróżnione, a pakiety IMPULSU małe i przy krawędzi kadru (dopuszczalne jak na T3). Klatki: `docs/atlas_audyt/bramka_film/F3_akt2_dyrygent.jpg`. Uwaga do aktu 6 (ramię, spodenki, poświata) nadal otwarta: wymaga maski na materiale skóry, na przegląd całego filmu.
- **Akt 7 scalony** (`18597df`, Wizualizator 0a48716): PATROL T1 w tunelu `act07-s1` (komórki NK wtyczki limfatycznej na torze tunelu, ok. 4,8 cm jak krwinka, gęstość ×2,8, pula ×¼ względem krwinek; HUD „Komórki NK we krwi: 1× → ok. 2,8× względem spoczynku”). Kontrakt: opcjonalne `vesselRadius` (widok z wnętrza naczynia); atlas bez zmian, selftesty wtyczek 0. tsc, check:atlas, selftest i build = 0. Nagranie Dyrygenta (headless 1440, `#film/akt7/4s`, 30 s): zielone komórki NK z ciemnym jądrem wyraźnie odróżniają się od krwinek i reszty tunelu; tunel jest gęsty od wcześniejszych elementów sceny, ale NK są czytelne. Klatka: `docs/atlas_audyt/bramka_film/F3_akt7_dyrygent.jpg`.
- **Akt 12 scalony** (`6f9be27`, Wizualizator 40f17dd): oś tygodni `LongTimeAxis.tsx` pod tryptykiem (nakładka 2D, przystanki z pól sprawdzonych faktów testosteronu i przebudowy kości, znacznik idzie z postępem aktu); HUD „Przebudowa kości (po tygodniach): cały cykl ok. 120–200 dni” zamiast chipu PGC-1α (zasada 3.2). tsc, check:atlas, selftest i build = 0. **F3 i akt 7 zamknięte.** Nagranie Dyrygenta (`#film/akt12/30s`): oś czytelna, ale (1) przystanki stoją dokładnie pod panelami tryptyku (testosteron pod sercem, kość pod mózgiem), więc uczeń może wziąć je za podpisy paneli; (2) przystanek „12 h po sesji” jest pusty; (3) linia osi przecina aortę sceny. **Decyzja Dyrygenta:** jedna mała poprawka, bez nowej rundy: oś niżej, pod tryptykiem i nad napisem lektora, z odstępem od paneli; przystanek „12 h” usunąć albo wypełnić wynikiem z faktu, jeśli fakt go podaje. Chip „TIME-LAPSE · TYGODNIE → MIESIĄCE → ROK” zostaje (bez liczb). Klatki: `docs/atlas_audyt/bramka_film/F3_akt12_dyrygent.jpg`.
- Scalone `c29aae6` (Wizualizator eece808, na prośbę pomocnika): wstawka gabloty narządu w filmie (`scene.type 'organ'` z `shot` i `flags`, kilka wstawek w jednym ujęciu, opcjonalny `src/organs/OrganFilmInset.tsx` przez `import.meta.glob`; pisze go pomocnik). tsc, check:atlas, selftest i build = 0; wstawka aktu 2 sprawdzona po scaleniu (bez zmian).
- **F5 akty 1 i 4 scalone** (`5772633`, pomocnik 8be6c71 + 854445c; konflikt importów w `Act01GymAwakening.tsx` rozwiązany przez Dyrygenta, zostają oba). Akt 1: `act01-shot02` zwolnione tempo ×4, fala obciążenia stopa → lędźwie nogi podporowej, kadr poszerzony od stóp do bioder; `act01-shot05` 26 włókien czworogłowego (I/IIa/IIx) migocze według rekrutacji. Akt 4: 9 pęczków (5 I, 2 IIa, 2 IIx). HUD z faktów (`filmFactHud.ts`). tsc, check:atlas, selftest i build = 0, konsola 0 błędów. Nagranie Dyrygenta (headless 1440): ciepła opaska fali widoczna na goleni; paski włókien na udzie widoczne; w akcie 4 migotanie pęczków słabo czytelne na klatkach (T3, do oceny na żywo). Klatki: `docs/atlas_audyt/bramka_film/F5_akty1_4_dyrygent.jpg`.
- **Lista na przegląd całego filmu** (bez osobnych rund teraz): (1) akt 6 CIEPŁO: ramię przenika tułów, spodenki, poświata jak różowy strój (maska skóry); (2) akt 1 `shot02`: linia „W badaniu” w HUD bardzo długa (całe zdanie protokołu na szerokość ekranu); chip HUD powinien zawijać tekst do swojej szerokości; (3) akt 1 `shot05`: pod koniec ujęcia konsola bieżni zasłania udo (kamera sprzed F5); (4) akt 2: mocniej wyróżnić same nadnercza; (5) akt 4: kontrast migotania pęczków; (6) pomiar FPS całego filmu na wolnej karcie.
- **Akt 12 poprawka osi scalona** (`768087a`, Wizualizator 72dbc81): oś krótka pośrodku, nad napisem lektora, podpisy na zewnątrz jej końców (nie pod panelami tryptyku), przystanek „12 h” usunięty (fakt nie podaje wyniku), aorta nieprzecięta. tsc, check:atlas, selftest i build = 0. Klatka Dyrygenta (`#film/akt12/40s`) obejrzana, przyjęte. Klatka: `docs/atlas_audyt/bramka_film/F3_akt12_dyrygent.jpg` (nadpisana). Wizualizator czeka na F4 pomocnika i przegląd całego filmu.
- **F4 akty 5 i 11 scalone** (`9393563`, pomocnik 5aa2e30 + 315ffb9; Dyrygent: konflikt tych samych importów w `Act01GymAwakening.tsx`, a gałąź pomocnika zmieniła końce linii `ShotChoreography.ts` na CRLF, przywrócone LF, realna zmiana +12 linii). Akt 5 `act05-s4`: wstawka gabloty wątroby, krople glukozy w żyłach wątrobowych; akt 11 `act11-s1`: nerka (przekrój, flaga `recover`) u 0,20–0,45, wątroba (cykl Cori, flaga `cori`) u 0,50–0,75; nowy `src/organs/OrganFilmInset.tsx`. tsc, check:atlas, selftest i build = 0, konsola 0 błędów. Nagranie Dyrygenta (`#film/akt5/79s`, `akt11/24s`, `akt11/52s`): wstawki działają, krople widoczne (w akcie 5 małe). **Błąd treści w HUD aktu 11:** obraz pokazuje powrót po wysiłku, a liczniki pokazują zmianę spoczynek → sprint (nerka „100% → ok. −30%”, a przy cyklu Cori licznik glukozy ze sprintu „1× → 4–6×”, który nie dotyczy mleczanu). **Decyzja Dyrygenta:** we wstawkach ze `state01 = 0` licznik bez strzałki, w formie „w sprincie: …”; przy cyklu Cori licznik tylko wtedy, gdy istnieje sprawdzony fakt o mleczanie/cyklu Cori, inaczej sam napis wyróżnika. Robi Wizualizator (warstwa wstawek). Klatki: `docs/atlas_audyt/bramka_film/F4_akty5_11_dyrygent.jpg`.
- **F3–F5 zakończone** (poza aktem 8 i OBSZAREM w akcie 2, które czekają na ML). Zgodnie z poleceniem koordynatora rusza jedna runda przeglądu całego filmu według listy powyżej (najwyżej 3 iteracje na pozycję): Wizualizator: akt 11 HUD, akt 6 CIEPŁO (maska skóry, ramię, spodenki), akt 2 nadnercza, zawijanie „W badaniu” w chipie HUD; pomocnik: akt 1 `shot05` (konsola bieżni zasłania udo), akt 4 kontrast migotania pęczków. Pomiar FPS całego filmu wymaga wolnej karty graficznej (decyzja koordynatora i użytkownika, kiedy).
- Runda przeglądu, dopisane przez koordynatora (Wizualizator, ten sam limit 3 iteracji): (5) akt 7: kanciaste komórki NK, poziomy przezroczysty dysk w tunelu, zatłoczony kadr; (6) akt 12: splątane różowe pętle wokół serca. Jeśli celowe, wystarczy jedno zdanie uzasadnienia. Gałąź pomocnika wyrównana (`1504aea`, bez zmian treści; LF w `ShotChoreography.ts`).
