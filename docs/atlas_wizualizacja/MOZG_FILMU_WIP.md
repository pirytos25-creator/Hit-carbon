# Mózg filmu z Brainder (W-4): stan roboczy, WSTRZYMANE decyzją (p) 2026-11-27

Nie scalać. Wrócimy do tego, gdy wrócą prace licencyjne (ML).

## Co jest zrobione (w tym commicie WIP)
- `blender/gen_05_brain_macro_za.py`: budowa `public/models/brain_macro.glb` z Z-Anatomy, czyli kory Brainder i struktur podkorowych.
  - Te same nazwy węzłów i materiałów co stary plik, ta sama rama (przód −Y, góra +Z).
  - `_R` = +X, bo akt 8 przecina półkulę +X.
  - Jądro półleżące, VTA, miejsce sinawe i jądra szwu są schematyczne (elipsoidy w miejscach anatomicznych).
  - Atrybucja jest w `extras` węzła głównego.
  - Uruchomienie: `blender --background --disable-autoexec atlas_raw/z_anatomy/extracted/Z-Anatomy/Startup.blend --python blender/gen_05_brain_macro_za.py` (ok. 5 min).
- Usunięte z bieżącego drzewa:
  - rendery v1.2 `blender/renders/v2_brain_macro.png` i `docs/screenshots/after/act-08-brain.png`;
  - pobieranie Allen v1.2 w `scripts/fetch_open_assets.py`;
  - budowa z Allen w `gen_05_brain_synapse.py`;
  - wpis w `inspect_raw_assets.py`;
  - wzmianki o Allen w komentarzach aktów 2, 8, 12 i w `ShotChoreography.ts`.
- Zrzuty „przed” (stary mózg v1.2, Low): `docs/atlas_wizualizacja/zrzuty/mozg_brainder/przed_akt02_t{100,140}.jpeg`, `przed_akt08_t{645,685}.jpeg`.

## Czego brakuje
1. **`brain_macro.glb` nadal jest starym plikiem v1.2.** Przebudowa nie jest zatwierdzona.
   - Druga budowa dała zbyt niską ramkę: z_min = 1,148 m, bo któraś wybrana struktura schodzi w dół. Przez to mózg w kadrze był przesunięty w górę.
   - Trzecia budowa (odrzucanie obiektów z z_min < 1,525 m, logowanie „BRAIN_ZA low”, mniejsze budżety półkul 11 tys. wielokątów) została przerwana przed końcem.
   - Do zrobienia: uruchomić skrypt, przejrzeć linie „BRAIN_ZA low” i „frame” (oczekiwane za_min z ≈ 1,53), sprawdzić `look` lub render.
2. Zrzuty i nagrania „po” dla aktów 2 i 8, FPS na Low bez spadku względem „przed”.
3. Sprawdzenie, czy w `public/models/brain_macro.glb` nie ma już ciągu „allen” (`git grep -i allen` ma dać zero poza dokumentami).
4. Atrybucja w napisach i na ekranie źródeł filmu (Brainder, Z-Anatomy, BodyParts3D), zgodnie z decyzją (m).
