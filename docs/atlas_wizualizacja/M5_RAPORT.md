# M5: gablota serca z wejściem diegetycznym (raport wizualizatora)

Stan na 27.11.2026, 00:35. Gałąź `claude/atlas-wizualizacja-3d-1dc29a`, commit lokalny, bez push.

## Co działa

- **Wejście diegetyczne** w widoku krwionośnym 3D: kliknięcie serca (raycast) albo przycisk „Gablota: serce ›”.
  - Kamera wjeżdża do serca po torze `Rail` w 1,2 s.
  - Reszta ciała gaśnie ditheringiem do 0% krycia, bez półprzezroczystych nakładek.
  - Na koniec wjazdu `onOpenOrgan('serce')`.
  - Po wjeździe widok układu stoi w kadrze serca pod gablotą, a jego render jest wstrzymany (`frameloop="never"`). Karta graficzna pracuje wtedy tylko dla gabloty.
- **`onReady` (rama AtlasApp):** gablota zgłasza gotowość po dwóch narysowanych klatkach. AtlasApp odsłania ją dopiero wtedy, więc nie widać pustego płótna. Zmierzony czas od kliknięcia do odsłonięcia: 1,8 s (wjazd 1,2 s + wczytanie `serce.glb`). Zapas 5 s w AtlasApp nie był potrzebny.
- **`returnFromOrgan` (wyjazd wstecz):** po zamknięciu gabloty kamera wraca do ujęcia głównego w 1,2 s, a ciało pojawia się ditheringiem. Zrzuty: `zrzuty/m5/m5_powrot_w_trakcie.jpeg` i `m5_powrot_koniec.jpeg`.
- **`changeView`** jest przyjęty i zapisany w kontrolerze (`ctrl.changeView`). Na razie nie ma wtyczek wyróżnika, które by go czytały (kontrakt §4, pole `Signature3DFrame.changeView`).
- **Gablota:** zakładki „Zwiedzaj”, „Jak to działa” (6 kroków) i „Sprawdź się” (3 pytania).
  - Panel pokazuje tylko fakty z `serce.json` i metryki układu krwionośnego, z bramką `isShown`.
  - Moment (spoczynek / sprint) pochodzi z ramy AtlasApp. Krok 5 wymusza sprint.
  - Ściany domyślnie w barwie mięśnia, zastawki w wariancie B.

## Zrzuty (1440×900, Intel UHD, `docs/atlas_wizualizacja/zrzuty/m5/`)

| Plik | Co pokazuje |
|---|---|
| `m5_krok2.jpeg` … `m5_krok6.jpeg` | kroki 2–6 zakładki „Jak to działa” (krok 1 ma to samo ujęcie co krok 2) |
| `m5_zwiedzaj_chipy_przed_poprawka.jpeg` | błąd przed poprawką: chipy pod przyciskami ujęć |
| `m5_powrot_w_trakcie.jpeg`, `m5_powrot_koniec.jpeg` | wyjazd wstecz: ciało w trakcie ditheringu i po nim |
| `m5_wejscie_i_gablota.mp4` | nagranie wjazdu (wcześniejsze, 26.11) |

## Pomiary

- Gablota: **92,6 FPS** (`__organBench`, render + `readPixels`, płótno 584×608, 831 tys. trójkątów razem z krwinkami, 21 wywołań rysowania). W widocznym oknie rAF trzymał 100 kl./s.
- Widok 3D układu: **69–71 FPS** (`__atlas3dBench`).
- Uwaga o pomiarze: w zasłoniętym oknie Chrome dławi `requestAnimationFrame` do ok. 1,5 kl./s, nawet na zwykłej planszy bez 3D. Wartości benchmarków (render z synchronizacją) są od tego niezależne.

## Kontrole

`tsc --noEmit` OK · `npm run build` OK · `check:atlas` OK · `check:atlas3d` OK (12 układów, 0 struktur NC) · `src/biomotion/__tests__/selftest.mjs` OK.

## Poprawki w tej części

- Chipy „krwinki powiększone / schemat · bez skali / ruch poglądowy” przeniesione do prawego dolnego rogu sceny. Wcześniej nachodziły na przyciski ujęć, gdy scena była zwężona przez panel planszy.
- `OrganScene.dispose()` woła `forceContextLoss()`, więc kontekst WebGL gabloty jest zwalniany od razu.

## Dla integratora (AtlasApp)

- Panel planszy po prawej („PLANSZA · Układ krwionośny”) zostaje widoczny obok gabloty i zwęża jej scenę do ok. 720 px. Propozycja: w trakcie gabloty ukryć panel planszy albo rozciągnąć nakładkę na pełną szerokość. Gablota ma własny panel faktów.

## Czas

M5 zaczęte ok. 20:45 26.11, zakończone ok. 00:35 27.11 (zegarowo ok. 3 h 50 min, w tym PR #1, ustawienie gałęzi domyślnej i nieudane próby nagrań przez współdzielony chrome-devtools).

## Dalej

Przebudowa `brain_macro.glb` filmu z kory Brainder (decyzja m) i usunięcie z bieżącego drzewa starego mózgu Allen v1.2 razem z renderami v1.2.
