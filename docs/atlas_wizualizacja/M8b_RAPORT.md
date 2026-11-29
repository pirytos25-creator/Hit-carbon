# M8b: gablota nerki (pomocnik 3D), punkt kontrolny K1

Data: 2026-11-27. Gałąź `claude/serene-jepsen-cb3db6` (bez push).

## Co jest
- **Eksport** `blender/biomotion/export_kidney.py` (+ `organ_voxel.py`, `nephron_schema.py`), uruchamiany przez slot Blendera:
  `blender --background --factory-startup --python blender/biomotion/export_kidney.py -- <wyjście> [--preview]`,
  potem `gltf-transform quantize` + `gltf-transform meshopt` → `public/atlas3d/_organs/nerka/{nerka.glb, nefron.glb}` (poza Gitem), `nerka_paths.json` → `paths.json` (w Gicie).
- **Przekrój bez „labiryntu”:** otwarte powierzchnie HuBMAP domknięte przez woksele 0,5 mm (zalanie z zewnątrz, numpy + openvdb z Blendera). Trzy szczelne grupy: kora z kolumnami (kolumny scalone z korą), piramidy z brodawkami, miedniczka z kielichami i moczowodem. Każda grupa ma 0 krawędzi otwartych. Zalanie stencil w kolejności: kora, układ zbiorczy, piramidy.
- **Rama:** nerka obrócona do pozycji podręcznikowej (oś długa pionowo, płaszczyzna czołowa nerki do widza). Środek ramy ciała jest w `nerka_log.json`. Odstępstwo od §8.1 kontraktu: przy wejściu nerka „ustawia się” do ujęcia głównego, podobnie jak serce w studiu.
- **Tory:** krew (tętnica → zatoka → kolumny → kora i z powrotem żyłą) wyznaczona Dijkstrą na wokselach przekroju; mocz (brodawka → kielich → miedniczka → moczowód).
- **Nefron:** schemat-bryła własny (kłębuszek, torebka z wycięciem, kanalik kręty bliższy, pętla, kanalik kręty dalszy, kanalik zbiorczy, naczynia, żyłka). Tory: krew, filtracja, przesącz i resorpcja. Stoi obok nerki (x = 0,42 m), a przejście skali to przejazd kamery do ujęcia „Nefron”.
- **Config** `src/organs/config/nerka.ts` i `nerka.parts.ts`: 7 kroków według scenariusza Reżysera §A, ujęcia Przekrój / Tył / Moczowód / Nefron, fala skurczu moczowodu (świecący pierścień, ruch poglądowy), gęstość krwinek w sprincie z metryki `wydalniczy.metric.przeplyw_krwi_przez_nerki`.
- **Wejście:** `src/organs/entries.ts`, plansza `wydalniczy`, obie nerki HuBMAP.

## Pomiary (build + `vite preview` :5203, Chrome, Intel UHD, 1440×900)
- `__organBench(120)`: przekrój **90,3 FPS** (423 tys. trójkątów, 45 wywołań), nefron **116,7 FPS**.
- Konsola: 0 błędów i 0 ostrzeżeń. `tsc`, `build`, `check:atlas` i `check:atlas3d` (z selftestem): OK.

## Braki (do K2)
- Brak `src/atlas/data/organs/nerka.json` (integrator). Panel, podpisy, tytuły kroków i quiz są puste, bez zdań roboczych. Drafty tytułów i pytań: do przygotowania.
- Barwy: przekrój kory jest za jasny i różowy, a kontrast piramid za słaby. Do strojenia.
- Cząstki w nefronie są słabo widoczne w trybie „Zwiedzaj” (sprawdzić w filmie). Krwinki na przekroju wyglądają jak „kropki”.
- Nie zrobiono jeszcze nagrania wejścia i wyjścia ani zrzutów każdego kroku.
- Wątroba (K3) nie jest zaczęta. Jest tylko podgląd segmentów HuBMAP.

# K2 (nerka, dokończenie) i K3 (wątroba), 2026-11-29

## Nerka (K2)
- Barwy przekroju: kora brązowawa, rdzeń wyraźnie ciemniejszy.
- Ściany rurek nefronu prześwitują ditheringiem (co drugi piksel; torebka zostaje pełna). Krwinki i przesącz w środku są teraz widoczne (kroki 2–4).
- Draft lekcji: `side-session-notes/.../integrator/M8b/drafts_nerka.md`.

## Wątroba (K3)
- **Eksport:** `blender/biomotion/export_liver.py` (bez wokseli, bo scenariusz nie ma przekroju).
  - Torebka HuBMAP podzielona na płat prawy i lewy (lewy = segmenty boczne lewe, granica więzadła sierpowatego).
  - Żyła wrotna, tętnica wątrobowa (z pniem trzewnym), żyły wątrobowe, pęcherzyk i drogi żółciowe; bez przewodów trzustkowych.
  - AO, rama ciała (środek = 0); 61 tys. trójkątów, 0,35 MB po meshopt.
  - 10 torów z osi naczyń: wrotne, tętnicze, żył wątrobowych i żółci.
- **Config:** `src/organs/config/watroba.ts` i `watroba.parts.ts`.
  - 7 kroków według §B.
  - Miąższ prześwituje ditheringiem w krokach z naczyniami (bez warstw przezroczystych). Przełącznik „Naczynia w środku”.
  - **Zrazik to schemat-bryła w kodzie:** sześciokątna podstawa, żyła środkowa, 6 triad (gałązka żyły wrotnej, tętniczka, przewodzik żółciowy), 12 beleczek komórek.
  - W zraziku krew płynie od triad do żyły środkowej, granulki glikogenu rosną na beleczkach, żółć płynie na obrzeże.
  - Krotność wyrzutu glukozy w sprincie liczona z metryki `pokarmowy.metric.tempo_oddawania_glukozy_do_krwi`.
- **Wejście:** `entries.ts`, plansza `pokarmowy` (wątroba i pęcherzyk HuBMAP).
- **Draft lekcji:** `.../integrator/M8b/drafts_watroba.md`.

## Pomiary i testy
- `tsc`, `vite build`, `check:atlas` i `check:atlas3d`: OK. Konsola: 0 błędów i 0 ostrzeżeń.
- FPS (Intel UHD, 1440×900) **zakłócony**: w tej samej przeglądarce renderowała strona innej sesji (:5211). Ta sama scena nerki dała 90 FPS przy K1, a teraz 40 FPS. Wątroba w tych warunkach: zwiedzanie 50 FPS, zrazik 26–58 FPS. Trójkątów jest mniej niż w nerce (160 tys. wobec 423 tys.), więc spodziewany czysty wynik jest powyżej 60. **Do powtórzenia na wolnej karcie.**

## Braki
- Nagranie wideo wejścia i kroków: są tylko zrzuty kroków (nerka 3 i 4, wątroba: zwiedzanie i kroki 2 i 4).
- Granica płatów ma ząbkowaną krawędź (podział po trójkątach).
- Teksty lekcji czekają na kontrolę; w obu plikach danych brakuje `legendBloodPl`.
