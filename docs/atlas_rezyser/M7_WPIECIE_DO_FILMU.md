# M7: wpięcie animacji wyróżników do aktów filmu (plan)

Stan na 2026-11-29. Autor: Reżyser. Do uzgodnienia z Dyrygentem. **Plan bez kodu.**

Podstawa:
- 12 wtyczek wyróżników jest scalonych (`src/biomotion/signatures/*.ts`, M7 zamknięty, `edad26f`);
- mapa „element → akt” (decyzja Dyrygenta v2 §3), zweryfikowana przez Wizualizatora (`FILM_PRZEGLAD.md` §5);
- moduł `src/biomotion` (`BIOMOTION_ARCHITEKTURA.md` §5: film korzysta z `ShotRail`, `FlowParticles`, `TissueMotion` i profilu `film`);
- ujęcia filmu z `src/director/ShotChoreography.ts` (każdy akt trwa 90 s, `u` od 0 do 1).

## 1. Główna przeszkoda i odpowiedź

**Wtyczki wyróżników działają na ciele Z-Anatomy** (siatki z `_id`, tory `flows3d` w ramie atlasu). **Film pokazuje sportowca MPFB2** (`athlete_gym.glb`, CC0): to inny model, bez ID struktur, w ruchu (klipy chodu), w innej skali. Narządy filmu (serce, płuca) leżą w osobnej ramie ×4,2.
Wyróżnika nie da się więc „przykleić” do sportowca. Proponuję **trzy sposoby wpięcia**, dobierane do aktu:

| Typ | Na czym polega | Kiedy |
|---|---|---|
| **T1: w scenie aktu** | wtyczka działa wprost w scenie aktu na zasobie z modułu, z macierzą `frame` (rama ciała → rama sceny) | akt ma narząd albo tor z modułu: serce i płuca (akt 3), tunel krwiobiegu (akty 3, 7), mózg (akt 8), serce w tryptyku (akt 12) |
| **T2: wstawka „przez skórę”** | nowe ujęcie wewnątrz istniejącego aktu: `occlusion_dive` przez skórę sportowca do sceny atlasu albo gabloty (Z-Anatomy albo narząd HuBMAP, profil `film`, światło aktu), 8–15 s, i wyjazd tą samą drogą | akt ma tylko sportowca albo prymitywny model: akty 1, 2 (nadnercza), 5, 6, 11 |
| **T3: styl bez wtyczki** | element filmu przejmuje znak, barwę i zmienną wyróżnika na własnej geometrii (np. pakiet impulsu w bursztynie na rurze nerwu, ciepła poświata na skórze sportowca) | geometria filmu jest inna, ale znaczenie ma być to samo (akty 1, 2, 4, 6, 12) |

Zasada wspólna: **akt dalej trwa 90 s.** Wstawka zastępuje część istniejącego ujęcia (zakres `u` niżej), a nie wydłuża aktu. Dzięki temu zegar `SimulationCore`, muzyka i narracja się nie rozjeżdżają.

## 2. Tabela wpięć (akt → ujęcie → wyróżnik)

`u` to postęp aktu (0–1); ujęcia według `ShotChoreography.ts`.

| Akt | Ujęcie (`id`, zakres `u`) | Wyróżnik | Typ | Co widać | Moment (`state01`) |
|---|---|---|---|---|---|
| 1 | `act01-shot02-shoes-treadmill` (0,133–0,255) | KONSTRUKCJA | T3 | fala obciążenia biegnie w górę nogi podporowej w chwili kontaktu stopy z taśmą (zgodnie z klipem chodu), **ujęcie w zwolnionym tempie ×4** (język filmu zamiast chipu) | 1 (krok biegu) |
| 1 | `act01-shot05-thigh-cutaway` (0,533–0,667) | PRACA | T3 | w odsłoniętym czworogłowym (warstwy `AnatomySystem`) rozbłyskują włókna według rekrutacji; liczba „ATP nawet ok. 1000×” | 0 → 1 |
| 2 | `act02-s1-motor-cortex` (0–0,38) | OBSZAR | T1 | kora ruchowa rozjaśnia się (mózg z gabloty M8, Brainder) | 1 |
| 2 | `act02-s2-nmj-recruitment` (0,38–0,72) | IMPULS | T3 | pakiety w bursztynie (jasny rdzeń, „koralik”) na `NeuralPathwayTube`; odstęp z częstości wyładowań | 1 |
| 2 | `act02-s3-autonomic-adrenal` (0,72–1,0) | NADAWCA → ODBIORCA | T2 | wstawka: dziś prymitywne nadnercza (stożek i kula) zastępuje scena hormonalna atlasu; krople adrenaliny płyną do wątroby i mięśni | 1 |
| 3 | `act03-s1/s2` (0–0,38) | serce (M5) | T1 | zasób serca z M2/M5 zamiast `cardiopulmonary.glb` (już w M4/M5) | 1 |
| 3 | `act03-s3-alveoli-diffusion` (0,38–0,56) | OBJĘTOŚĆ | T1 | cząstki powietrza w tchawicy i oskrzelach w tempie oddechu (36/min) na płucach sceny (`frame`) | 1 |
| 3 | `act03-s4-bloodstream-tunnel-entry` (0,56–0,80) | ROZDZIAŁ | T1 | krwinki `FlowParticles` w tunelu (prędkość z przekroju); już zaplanowane w M4 | 1 |
| 4 | `act04-s1-muscle-belly` (0–0,30) | PRACA | T3 | pęczki w modelu `muscle_sarcomere` oznaczone typem włókna (I, IIa, IIx) rozbłyskują według rekrutacji | 1 |
| 5 | `act05-s4-lactate-shuttle` (0,84–1,0) | MAGAZYN | T2 | wstawka: odjazd z mitochondrium do wątroby (gablota M8); krople glukozy wypływają do krwi (4–6×) | 1 |
| 6 | `act06-s1-peak-sprint`, część 1 (0–0,30) | ROZDZIAŁ | T2 | wstawka: skóra sportowca gaśnie, widać naczynia Z-Anatomy ze strumieniem: nogi jasne, trzewia przygaszone | 1 |
| 6 | `act06-s1-peak-sprint`, część 2 (0,30–0,55) | CIEPŁO | T3 | ciepła poświata podpowierzchniowa na skórze sportowca (3 stopnie); krople potu tylko na poziomie High (instancje na kości głowy i tułowia) | 1 |
| 7 | `act07-s1-carotid-approach` (0–0,45) | PATROL | T1 | w tunelu, obok krwinek, komórki NK (kształt z `shapes.ts`), gęstość ×2,8 | 1 |
| 8 | `act08-s1-cortex-gyri` (0–0,26) | OBSZAR | T1 | mózg z gabloty (Brainder) zamiast `brain_macro.glb` (Allen v1.2); obszary i krople mleczanu | 1 |
| 8 | `act08-s2-sagittal-cutaway` (0,26–0,68) | gablota mózgu (M8) | T1 | przekrój pośrodkowy z gabloty (ten sam zasób) | 1 |
| 11 | `act11-s1-cooldown`, część (0,20–0,45) | FILTR | T2 | wstawka: nerka (gablota M8); po wysiłku krwinek w tętnicy nerkowej znów przybywa | 0 (po pracy) |
| 11 | `act11-s1-cooldown`, część (0,50–0,75) | MAGAZYN (cykl Cori, Rozszerzony) | T2 | wstawka: wątroba; tory `lactate_portal` i `lactate_artery` | 0 |
| 12 | `act12-s1-long-term-triptych` (0–1,0) | KONSTRUKCJA (przebudowa) + DŁUGI CZAS | T3 | oś tygodni pod tryptykiem: „przebudowa kości ok. 120–200 dni”, „chwilowy wzrost testosteronu”; bez nowego 3D | — |

Akty 9 i 10 (synapsa, BDNF) **bez wpięć**: to skala molekularna, której atlas nie obejmuje (model §3.4).

## 3. Zasady wpięcia

1. **Moment (`state01`) z osi aktu, nie z `PhysiologyEngine`.** Liczby silnika filmu nie mają źródeł (decyzja v2, §4 pkt 6). Ujęcie ma stały moment z tabeli. Liczby na ekranie wstawki pochodzą wyłącznie z metryk `checked_agent` (licznik wyróżnika), z dopiskiem „W badaniu: …”.
2. **HUD filmu w czasie wstawki:** prawy górny chip (dziś odczyt z silnika) pokazuje licznik wyróżnika z faktu. Po wstawce wraca do odczytu filmu.
3. **Jeden nowy ruch w ujęciu** (spór 1): w T2 nowym ruchem jest ruch wyróżnika; wjazd i wyjazd kamery dzieją się w przejściu.
4. **Bez nowej narracji.** Lektor filmu mówi dalej swoje. Wstawki stoją w miejscach, gdzie temat narracji się zgadza: akt 6 (termoregulacja), akt 2 s3 (nadnercza), akt 11 (powrót do równowagi). Napis wstawki to `namePl` wyróżnika + licznik + chipy, bez nowych zdań.
5. **Profil wyglądu `film`** z kompensacją ΔE (M4). Mat atlasu i bursztyn nerwów w całym filmie to osobna decyzja użytkownika (nagranie porównawcze M4). Wtyczki działają w obu wariantach.
6. **Wydajność:** wstawka **zastępuje** scenę aktu na czas ujęcia, a nie dokłada drugiej (poza przejściem ok. 1,2 s, jak w `OrganDive`). Na Low obowiązuje ≥ 50 FPS na Intel UHD przy 1440×900. Zasoby wstawki wczytuje się z wyprzedzeniem w oknie ładowania `SceneManager` (ostatnie 5 s poprzedniego ujęcia).
7. **Licencje:** wstawki z Z-Anatomy czynią te ujęcia utworem zależnym BY-SA (dopuszcza użytek komercyjny). Ekran „Źródła i licencje” (`#zrodla`) dostaje listę ujęć filmu z Z-Anatomy. **Zamiana `brain_macro.glb` (Allen v1.2) na mózg Brainder w aktach 2 i 8 usuwa znane ryzyko licencyjne filmu** (decyzja v2 §1 pkt 9).

## 4. Co trzeba dopisać w kontrakcie (integrator + Wizualizator)

| Dopisek | Po co |
|---|---|
| `Signature3DContext.frame: Matrix4` (rama ciała → rama sceny; dziś domyślnie jednostkowa) | T1 w scenach filmu (płuca i serce ×4,2, tunel) |
| `Signature3DContext.clock` z osi aktu (`timeline/segments`) zamiast zegara atlasu | `state01` i pauza filmu |
| `filmHud(value)`: wtyczka zgłasza licznik dla chipu HUD | zasada 3.2 |
| typ ujęcia `signature_inset` w `CinematicShot` (scena wstawki, wyróżnik, `state01`, zakres `u`) | T2 jako dane w `ShotChoreography`, bez kodu w aktach |
| T3 nie wymaga zmian w kontrakcie: to styl w plikach aktu | — |

## 5. Kamienie milowe (wynik do obejrzenia, niepewność)

| Kamień | Wynik | Kto | Niepewność |
|---|---|---|---|
| **F0 kontrakt** | dopiski z §4 + selftest wtyczki z `frame` ≠ jednostkowa | integrator + Wizualizator | mała |
| **F1 akt 3** (T1) | nagranie aktu 3 przed i po: OBJĘTOŚĆ w płucach, ROZDZIAŁ w tunelu; FPS Low i High; konsola czysta | Wizualizator | średnia: dopasowanie torów płuc do zasobu sceny (`frame`) |
| **F2 akt 6** (pilot T2) | nagranie: sprint → wstawka ROZDZIAŁ przez skórę → powrót → poświata CIEPŁA; FPS | Wizualizator | **duża**: dwie sceny w przejściu, zgodność kadru sportowca z ciałem Z-Anatomy (inna poza) |
| **BRAMKA** | pokaz F1 i F2 użytkownikowi (pasuje do ścieżki pokazu: moment 3) | użytkownik | — |
| **F3 akty 2 i 8** | OBSZAR i IMPULS; mózg Brainder zamiast Allen v1.2; wstawka nadnerczy | Wizualizator + pomocnik | średnia |
| **F4 akty 5 i 11** | wstawki wątroby i nerki z gablot M8 | pomocnik | średnia (zależy od M8) |
| **F5 akty 1, 4, 7, 12** | T3 (KONSTRUKCJA w zwolnionym tempie, PRACA w pęczkach, PATROL w tunelu, oś tygodni) | pomocnik albo agenci układów | mała–średnia |

**Kolejność:** F0 → F1 → F2 → bramka → F3 ‖ F4 → F5. F1 i F2 dają najwięcej „wow” i sprawdzają oba nowe typy wpięcia, zanim powieli się je na resztę.

## 6. Ryzyka

| Ryzyko | Zabezpieczenie |
|---|---|
| poza sportowca (bieg) a poza Z-Anatomy (stoi) „przeskakuje” w wstawce T2 | wjazd w skórę do pełnego zasłonięcia kadru (zamiennik z `OrganDive` §4), podmiana pod zasłoną; wyjazd tak samo |
| narracja mówi o czymś innym niż wstawka | wstawki tylko w ujęciach o zgodnym temacie (zasada 3.4); w razie konfliktu wstawka wypada z aktu |
| sprzężenia w filmie (`liveSimulationRef`, jeden `useFrame`, numery aktów w `CameraSystem`) | F0–F2 tylko po M4 (moduł rozplątany); wstawka jako dane w `ShotChoreography`, nie kod w aktach |
| koszt wstawki z postprocesem filmu | wstawka zastępuje scenę; Low bez postprocesu; pomiar w każdym kamieniu |
| PhysiologyEngine pokazuje inne liczby niż fakty | w wstawce HUD z faktów (zasada 3.2); docelowo silnik sprawdzany faktami (decyzja v2 §4 pkt 6) |

## 7. Pytania do Dyrygenta (decyzje przed F0)

1. Czy wstawki T2 mogą **zastąpić część istniejącego ujęcia** w aktach 2, 5, 6 i 11 (akt dalej 90 s), czy wolisz osobne „ujęcia dodatkowe” poza 1080 s filmu?
2. Czy HUD filmu w czasie wstawki ma pokazywać **licznik z faktu** zamiast odczytu `PhysiologyEngine`?
3. Czy zamiana `brain_macro.glb` (Allen v1.2) na **mózg Brainder** w aktach 2 i 8 wchodzi w F3 (usuwa ryzyko licencyjne)?
4. Właściciel plików aktów poza 3 i 12: Wizualizator czy pomocnik?

## 8. Rozstrzygnięcia Dyrygenta (2026-11-29; plan przyjęty, zapis w `ZESPOL.md`)

1. **Wstawka T2 zastępuje część istniejącego ujęcia.** Akt zostaje 90 s, film 1080 s.
2. **HUD w czasie wstawki** pokazuje licznik z faktu `checked_agent` z dopiskiem „W badaniu: …”; poza wstawką bez zmian.
3. **Mózg Brainder w filmie wstrzymany** razem z ML (polecenie użytkownika z 29.11):
   - F3 obejmuje tylko akt 2 (wstawka nadnerczy, IMPULS w stylu T3);
   - OBSZAR w akcie 8 (wiersz tabeli §2) czeka na wznowienie ML;
   - wiersz „akt 2, OBSZAR (T1, Brainder)” również czeka.
4. **Właściciele:**
   - Wizualizator: F0 (z integratorem), F1 (akt 3), F2 (akt 6), F3 (akt 2) i akt 7;
   - pomocnik 3D: F4 (akty 5 i 11) oraz akty 1 i 4 (T3), po M8b-K3.

**Kolejność:** M9 (Wizualizator) i M8b-K3 (pomocnik) → F0 → F1 → F2 → bramka u użytkownika → F3–F5. Reżyser ocenia nagrania F1 i F2.
