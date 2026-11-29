# Kontrakt gabloty narządu (M8a)

Wersja 1, 27.11.2026, Wizualizator. Dotyczy gablot M8 (mózg, nerka, wątroba) i każdej następnej.

Wzorce: gablota serca (`src/organs/config/serce.ts`) i mózgu (`src/organs/config/mozg_gablota.ts`, model `blender/biomotion/export_brain.py`). Typy w kodzie: `src/organs/core/types.ts` (interfejsy `OrganConfig` i `OrganContent`); ten dokument je opisuje.

## 1. Zasada

Wspólna gablota (`src/organs/OrganView.tsx` i `src/organs/core/OrganStage.ts`) **nie wie nic o konkretnym narządzie**.

Narząd to jeden plik konfiguracji `src/organs/config/<narzad>.ts` z eksportem `organ: OrganConfig` oraz jego zasoby.

Rejestr (`src/organs/config/index.ts`) znajduje plik sam i ładuje go leniwie, dopiero przy otwarciu gabloty. Pliki pomocnicze narządu nazywaj `<narzad>.<cokolwiek>.ts` (np. `serce.parts.ts`); rejestr ich nie traktuje jak gablot.

`<narzad>` to klucz jak w danych: `serce`, `mozg`, `nerka`, `watroba`.

## 2. Co dostarcza narząd

| Co | Gdzie | Uwagi |
|---|---|---|
| Model 3D | `public/atlas3d/_organs/<narzad>/<narzad>.glb` | **Poza Gitem** (`.gitignore`: `public/atlas3d/**/*.glb`). Budowa skryptem Blendera w Gicie, np. `blender/biomotion/export_<narzad>.py` (wzór: `export_heart.py`). Jedna licencja na plik. Siatki nazwane tak, żeby moduł przypisał je do części. Kształty ruchu jako morph targets z nazwami, AO w `COLOR_0` (opcjonalnie). Metry, oś Y w górę. |
| Dane pomocnicze sceny | `public/atlas3d/_organs/<narzad>/*.json` (w Gicie) | Np. tory przepływu (`paths.json` serca), punkty schematów. Format ustala autor modułu. |
| Konfiguracja | `src/organs/config/<narzad>.ts` | Pola z §3. |
| Wejście diegetyczne | wpis w `src/organs/entries.ts` (`ORGAN_ENTRIES`) | Z których plansz 3D (`systems`) się wchodzi. Które struktury widoku 3D (`meshMatch(meshId)`, meshId z `public/atlas3d/<uklad>/bindings.json`) są tym narządem: kliknięcie na nie otwiera gablotę, a podczas wjazdu zostają w pełni widoczne. `labelPl` dla przycisku „Gablota: … ›”. Opcjonalnie `diveAz` i `diveDist` dla kadru końca wjazdu. Bez wpisu gablotę da się otworzyć tylko z kodu. |
| Fakty panelu | `src/atlas/data/organs/<narzad>.json` → `facts` | Wpisuje **integrator** (fakty sprawdzone przez Dyrygenta). Pole `part` faktu `organ_role` to klucz części (§3, `sceneKeyOfPanelPart`). |
| Teksty lekcji | ten sam plik → `lesson` (`goal`, `steps[]`, `quiz[]`) | Wpisuje **integrator** jako `draft`, Dyrygent sprawdza. Gablota pokazuje tylko statusy `checked_*` (`src/organs/lesson.ts`). Wzór: `M5_lesson_serce_draft.json` w notatkach Wizualizatora. |
| Teksty interfejsu | ten sam plik → `interface` | Np. `legendBloodPl` (legenda barw), wskazywane przez `legend[].uiKey`. |

## 3. Pola `OrganConfig`

- `id`, `namePl`, `system` (plansza, np. `krwionosny`), `systemNamePl` (pasek „Atlas › układ › narząd”), `exitLabelPl` (przycisk ostatniego kroku, z odmianą, np. „Wróć do widoku krwionośnego ›”).
- `parts: string[]`: klucze części sceny. **partId w wierzchołkach = indeks + 1** (najwyżej 255). Kolejność jest też kolejnością Tab i listy w panelu.
- `partNamePl`: polskie nazwy anatomiczne. To etykiety, nie fakty.
- `schematicParts`: części będące schematem (bryła w jednym kolorze, chip „schemat · bez skali”).
- `sceneKeyOfPanelPart(part)`: klucz `part` z danych (np. `left_ventricle_wall`) → część sceny, **lista części** (fakt o grupie, np. pień mózgu → śródmózgowie, most, rdzeń przedłużony; wzór: `mozg_gablota.parts.ts`) albo null.
- `shotButtons: {id, labelPl}[]`: ujęcia w pasku pod sceną, klawisze 1–n. `id` wskazuje `OrganContent.shots`.
- `toggles: {id, labelOn, labelOff, initial}[]`: przełączniki widoku (np. `cut` = przekrój); obsługuje je `OrganContent.setToggle`.
- `legend`: pozycje „Jak czytać”: `swatch` (`dot` z barwami `colors`, `glow`, `schema`) i tekst z `interface[uiKey]` albo stały opis znaku interfejsu (`textPl`, np. „bryła w jednym kolorze: schemat, bez skali”). Pozycja bez tekstu się nie pokazuje.
- `chips(stepFlags | null)`: chipy na scenie (np. „ruch poglądowy” tylko, gdy krok ma ruch poglądowy).
- `steps: OrganStep[]`: kroki „Jak to działa” według scenariusza Reżysera:
  - `id` (tytuł z `lesson.steps`), `facts` (ID faktów jako podpis), `metrics` (ID metryk plansz, tylko sprawdzone);
  - `shot`, `flags` (ruchy modułu), opcjonalnie `sprint` (wymusza moment) i `exit` (ostatni krok);
  - zasada Reżysera: 1 nowy ruch na krok, najwyżej 3 naraz, kamera tylko między krokami.
- `exploreFlags` i `quizFlags`: flagi ruchu w zakładkach „Zwiedzaj” i „Sprawdź się” (w quizie ruch zatrzymany, żeby łatwiej wskazać część).
- `creditsPl`: stopka licencji modelu (pełna atrybucja, np. „Model nerki: HuBMAP / NIH Visible Human (CC BY 4.0)”).
- `load(stage, base)`: buduje scenę i zwraca `OrganContent`. `base` = `/atlas3d/_organs/<narzad>/`.

## 4. `OrganContent` (to, co zwraca `load`)

- `shots`: ujęcia `{az, el, dist, target}` (stopnie, metry). **Pierwsze jest ujęciem głównym**: od niego zaczyna się gablota i liczy zoom 0,6–2,5×.
- `applyFlags(flags)`: flagi kroku albo trybu.
- `setToggle(id, on)`.
- `setMoment(state, metric)`: moment z ramy (`rest` albo `sprint`) i dostęp do sprawdzonych metryk plansz (`metric(id)` zwraca null, gdy niesprawdzona). Tempo i gęstość ruchu biorą się **z faktów**, nie z liczb w kodzie.
- `step(dt, run, camera)`: klatka; `dt = 0` przy pauzie albo `prefers-reduced-motion` (stopklatka).
- `dispose?()`.

## 5. Pomocnicy `OrganStage` (dla `load`)

- `loader` (GLTFLoader z meshopt).
- `addGroup(parts[{mesh, part, color}], {nMorph, morphSlot, doubleSide, shader, renderOrder})`: scala siatki w jedną (układ sceny) z barwą tokenu × AO, `partId` i kształtami ruchu. Dodaje ją do sceny i do wyboru przez GPU.
- `recolor(mesh, color)`.
- `capGroup(mesh, order, color)`: zalanie przekroju (stencil). Siatka musi być szczelna.
- `setCut(on, normal?, constant?)`: płaszczyzna przekroju `n·x + c = 0`.
- `clippingPlanes`: dla własnych materiałów modułu.
- `addSchematic(geometry, part, material, parent?, position?)`: wybieralna bryła schematu.
- `tissueMaterial(doubleSide, shaderExt)` z `TissueShaderExt`: własne uniformy i GLSL wstawiany po `emissivemap_fragment`, np. fala impulsu. Dostępne są `pid`, `vObj`, `uLight`, `totalEmissiveRadiance`.
- `partIndex(part)`, `scene`, `camera`, `paused`, `reducedMotion`.

Resztę robi gablota i moduł tego nie powtarza:
- kamera po torze, obrót poziomy bez ograniczeń i pionowy ±35°, zoom;
- wybór części przez GPU, wyróżnienie (reszta 35%) i najechanie;
- pętla klatek, `__organBench`, zwalnianie kontekstu WebGL;
- panel, zakładki, quiz, klawiatura, Esc, podpowiedź po najechaniu;
- `onReady` dla ramy AtlasApp;
- wjazd i wyjazd diegetyczny z widoku 3D (`src/atlas3d`).

## 6. Wymagania jakości (warunki odbioru)

- **Wydajność:** Intel UHD, płótno gabloty przy oknie 1440×900, `__organBench(120)` ≥ 60 FPS. Serce: 90 FPS przy 0,95 mln trójkątów razem z krwinkami.
- **Wygląd:** profil `atlas` (bez mapowania tonów), barwy z tokenów palety (`src/atlas/data/palette.json`), materiał matowy. Półprzezroczystość tylko ditheringiem, bez warstw `transparent`. Schematy są bryłą w jednym kolorze z chipem.
- **Treść:** **żadnych tekstów dla ucznia w kodzie** (poza nazwami części i opisami znaków interfejsu w legendzie). Fakty, tytuły kroków, pytania i cel lekcji pochodzą z danych. Brak sprawdzonego wpisu oznacza puste pole, nigdy zdanie robocze.
- **Licencje:** wyłącznie licencje dopuszczające użytek komercyjny (bez NC/ND). Struktury z `NC_BLOCKLIST` (`blender/atlas/atlas_lib.py`) nie mogą trafić do modelu. Jedna licencja na plik GLB, pełna atrybucja w `creditsPl`.
- **Dostępność:** wszystko obsługiwane klawiaturą (zapewnia gablota). Ruch kroku ma stopklatkę przy `reduced-motion`.
- **Dowody w punkcie kontrolnym:**
  - zrzuty każdego kroku i trybu „Zwiedzaj” z wybraną częścią;
  - wejście i wyjście diegetyczne;
  - `__organBench`, czysta konsola;
  - `tsc`, `build`, `check:atlas`, `check:atlas3d`.

## 7. Czyje są pliki

| Plik | Właściciel |
|---|---|
| `src/organs/core/*`, `src/organs/OrganView.tsx`, `src/organs/lesson.ts`, `src/organs/organs.css`, `src/organs/config/index.ts` | Wizualizator. Zmiany wspólnego kodu tylko przez niego; potrzebę zgłasza pomocnik. |
| `src/organs/config/serce*.ts`, `src/organs/config/mozg*.ts` i ich zasoby | Wizualizator |
| `src/organs/config/nerka*.ts`, `src/organs/config/watroba*.ts`, `blender/biomotion/export_{nerka,watroba}.py`, `public/atlas3d/_organs/{nerka,watroba}/*` | Pomocnik (drugi agent 3D) |
| `src/organs/entries.ts` | Wspólny: każdy dopisuje tylko wpis swojego narządu |
| `src/atlas/data/organs/<narzad>.json` (fakty, `interface`, `lesson`), montaż w `AtlasApp.tsx` | Integrator |
| Scenariusz kroków (ID kroków, ruchy, ujęcia) | Reżyser (`docs/…/M8_SCENARIUSZ_<narzad>.md`); autor modułu przenosi go do `steps` |
| Kontrola faktów i tekstów lekcji | Dyrygent |

## 8. Pierwsze kroki pomocnika (nerka, wątroba)

1. Model: HuBMAP VH (CC BY 4.0) z lokalnego `atlas_raw/hubmap`, ustawiony w ramie ciała jak w atlasie 3D (`atlas_lib.align_hubmap`).
   - Dzięki temu wejście diegetyczne nie wymaga podmiany modelu: ten sam plik jest w widoku układu (wzór: serce).
   - Nerka Z-Anatomy jest NC i nie wolno jej użyć.
2. Skrypt `blender/biomotion/export_<narzad>.py`: nazwy siatek, kształty ruchu (jeśli scenariusz ich wymaga), AO.
3. `src/organs/config/<narzad>.parts.ts` (części, nazwy, `sceneKeyOfPanelPart`), potem `src/organs/config/<narzad>.ts` (`load`, kroki, ujęcia, legenda).
4. Wpis w `src/organs/entries.ts`. `meshMatch` dopasowuje meshId struktur narządu w planszy, z której się wchodzi, np. `hra:VH_M_Kidney_L.glb/…`.
5. Punkt kontrolny według §6 do Dyrygenta. Bez push.
