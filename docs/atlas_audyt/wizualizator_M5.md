# Audyt Dyrygenta: M5, gablota serca (Wizualizator)

Data: 2026-11-27.
- Commity: `6ea17c1`, `3da8d98`, `74a6728` (poprawki) i `107d5fb` (host wyróżników 3D).
- Scalenie do `atlas-uklady`: `70f9b04`.
- Raport: `docs/atlas_wizualizacja/M5_RAPORT.md`.

## Werdykt: **M5 ZALICZONY** (po jednej rundzie poprawek)

| Wymaganie | Wynik |
|---|---|
| Wejście diegetyczne (decyzja (g)) | Kliknięcie serca albo przycisk „Gablota: serce ›”. Wjazd 1,2 s, ciało wygaszane ditheringiem do 0% (warunek kadru końcowego spełniony). Wyjazd wstecz 1,2 s. Render atlasu wstrzymany pod gablotą. |
| Gablota | Ujęcia (przekrój, tył, podstawa, przedsionek), przekrój z zalaniem, ściany „mięsień”, zastawki B, krwinki 3D. Zakładki „Zwiedzaj”, „Jak to działa” (6 kroków według scenariusza Reżysera), „Sprawdź się”. |
| Treść | Panel i podpisy kroków wyłącznie z faktów `serce.json` (bramka `isShown`, „Wiedza podręcznikowa” wynika z faktu). **Cel, tytuły kroków i quiz czytane z pola `lesson` w danych, widoczne tylko po sprawdzeniu.** Zdania robocze dla ucznia usunięte. |
| Wydajność | Gablota 92,6 FPS, atlas 3D 69–71 FPS (Intel UHD, 1440×900). |
| Licencje | Model serca HuBMAP (CC BY 4.0), węzły i pęczek jako schemat własny. Stopka w gablocie. |

**Testy Dyrygenta po scaleniu:**
- build 0, `tsc` 0, `check:atlas` 0, `check:atlas3d` 0, `selftest` 0;
- headless CDP na zbudowanej wersji: „Obróć w 3D” → „Gablota: serce ›” → „Jak to działa”; gablota renderuje serce w przekroju z krwinkami, konsola bez błędów, 0 zdań roboczych.

**Uwaga techniczna:** GLB gabloty (`public/atlas3d/_organs/serce/serce.glb`) jest poza Gitem, tak jak GLB atlasu 3D. Na nowej kopii trzeba go zbudować (`blender/biomotion/export_heart.py`) albo skopiować. W głównym checkoucie skopiowany z worktree Wizualizatora.

**Do zrobienia (nie blokuje):**
- teksty lekcji (`dyrygent/M5_lesson_kontrola.md`, kontrola w toku), potem integrator wpisuje statusy;
- panel planszy zwęża gablotę (integrator, I-3).

**Czas:** zegarowo ok. 3 h 50 min (w tym PR #1 i nagrania) oraz ok. 40 min poprawek.
