# Źródła otwartych zasobów 3D, danych naukowych i licencje (BIOGENESIS Overdrive)

Wszystkie zasoby zewnętrzne użyte w projekcie pochodzą z bezpłatnych, otwartych repozytoriów naukowych i projektowych (0 PLN kosztów). **Poprawki ML6 (2026-11-27, audyt komercyjny `docs/atlas_audyt/AUDYT_KOMERCYJNY.md`):** mózg filmu (Allen v1.2) i lektor (Edge) nie mają potwierdzonego prawa do użytku komercyjnego i są do wymiany (decyzje użytkownika (m) i (n)); rejestr plików produktu: `docs/ASSET_REGISTRY.json`; zbiorcze podpisy: `NOTICE`; ekran w aplikacji: `#zrodla`. Dane surowe przed przetworzeniem znajdują się tymczasowo w `assets_raw/` (ignorowanym przez Git), natomiast zoptymalizowane zasoby scenowe w `public/models/` i `public/textures/`.

---

## 1. Człowiek i rig anatomiczny
- **Zasób:** **MPFB2 (MakeHuman Plugin For Blender 2)** — bazowa siatka ludzka (`base.obj`), targety morfologiczne oraz szkielet `game_engine` (53 kości).
- **Źródło:** Oficjalne rozszerzenie Blendera `bl_ext.blender_org.mpfb` (lokalna instalacja Blendera 5.2.1 LTS).
- **Licencja:** Dane geometrii, targetów i tekstur MakeHuman/MPFB2 udostępniane są na licencji **CC0 1.0 Universal (Public Domain)**; kod dodatku MPFB2 na GPL-3.0 (użyty wyłącznie offline jako narzędzie build-time do wyeksportowania własnych plików `.glb`).

---

## 2. Modele anatomiczne narządów (HuBMAP / Allen Brain / Visible Human)
- **Zasób:** Human Reference Atlas (HRA) 3D Reference Object Library (`ccf-3d-reference-object-library`):
  - `VH_Male/v1.2/VH_M_Heart.glb` (serce dorosłego człowieka)
  - `VH_Male/v1.2/VH_M_Blood_Vasculature_Heart.glb` (naczynia wieńcowe i pnie naczyniowe serca)
  - `VH_Male/v1.2/VH_M_Lung.glb` (płuca i drzewo oskrzelowe)
  - `VH_Male/v1.2/Allen_M_Brain.glb` (mózg z zakrętami, bruzdami, móżdżkiem, hipokampem i strukturami podkorowymi na bazie Allen Human Brain Atlas & Visible Human). **Uwaga (ML6):** wersja **v1.2** tego modelu **nie** była na CC BY 4.0; warunki Allen Institute dla tej wersji nie dopuszczają użytku komercyjnego. Licencję CC BY 4.0 Allen podaje dopiero od 1.09.2022 (HRA v1.3, https://3d.nih.gov/entries/20960). `public/models/brain_macro.glb` z v1.2 jest **do wymiany**: decyzja użytkownika (m) – przebudowa z kory Brain for Blender (Z-Anatomy, CC BY-SA).
- **Źródło:** https://github.com/hubmapconsortium/ccf-3d-reference-object-library
- **Licencja:** **Creative Commons Attribution 4.0 International (CC BY 4.0)** dla serca, naczyń serca i płuc (z wyjątkiem Allen_M_Brain v1.2, wyżej).
- **Atrybucja wymagana:** Human Biomolecular Atlas Program (HuBMAP) / Indiana University Cyberscience & DBCLS / NIH Visible Human / Allen Institute for Brain Science (modyfikacja: decymacja, nadanie shape keys skurczu/oddechu/przekroju oraz tekstur PBR w Blenderze 5.2).

---

## 3. Struktury molekularne cryo-EM / rentgenograficzne (RCSB Protein Data Bank)
Wszystkie pliki atomowe z bazy **RCSB PDB / wwPDB** należą do **domeny publicznej / CC0 1.0** (brak ograniczeń praw autorskich dla danych współrzędnych strukturalnych):
- **PDB `8H9T`** (*Homo sapiens* mitochondrialna syntaza $F_1F_o$-ATP w wysokiej rozdzielczości cryo-EM 2,77 Å) — baza do rekonstrukcji pierścienia $c_8$, asymetrycznego trzonka $\gamma$, statora i heksameru katalitycznego $\alpha_3\beta_3$.
  - Źródło: https://files.rcsb.org/download/8H9T.cif (Lai et al., *Nature*, 2023 / wwPDB).
- **PDB `5XTD`** (*Homo sapiens* mitochondrialny superkompleks oddechowy $\mathrm{I_1III_2IV_1}$, cryo-EM) — baza do rekonstrukcji kompleksów łańcucha transportu elektronów.
  - Źródło: https://files.rcsb.org/download/5XTD.cif (Guo et al., *Cell*, 2017 / wwPDB).
- **PDB `3KG2`** (tetrameryczny receptor glutaminergiczny AMPA GluA2) — baza do rekonstrukcji postsynaptycznych receptorów AMPA.
  - Źródło: https://files.rcsb.org/download/3KG2.pdb (Sobolevsky et al., *Nature*, 2009 / wwPDB).
- **PDB `1B8M`** (ludzki czynnik neurotroficzny pochodzenia mózgowego **BDNF** — heterodimer / homodimer z NT-4) — baza do modelu cząsteczki BDNF dokującej do dimeryzujących receptorów TrkB w Akcie X.
  - Źródło: https://files.rcsb.org/download/1B8M.pdb (Robinson et al., *Protein Science*, 1999 / wwPDB).

---

## 4. Oświetlenie środowiskowe HDRI
- **Zasób:** `studio_small_09_1k.hdr` (rozdzielczość 1K HDR do realistycznego IBL).
- **Źródło:** https://polyhaven.com/a/studio_small_09 (`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr`).
- **Licencja:** **CC0 1.0 Universal (Public Domain)**.

---

## 5. Tekstury, modele proceduralne, narracja i ścieżka dźwiękowa
- **Proceduralne tekstury PBR i shadery** (`src/shaders/bioPbrTextures.ts`, `src/shaders/cutawayShader.ts`, `vascularFlowShader.ts`, `actionPotentialShader.ts`, `membraneProtonShader.ts`): napisane od zera w ramach projektu BIOGENESIS (własne / MIT-kompatybilne).
- **Ścieżka dźwiękowa i SFX** (`AdaptiveMusicEngine.ts`, `SpatialAudioSystem.ts`): syntezowana lokalnie w czasie rzeczywistym za pomocą Web Audio API (0 zewnętrznych próbek płatnych).
- **Lektor polski** (`public/audio/narration/*.mp3`): **nie lokalnie** – `edge-tts` wysyła tekst do usługi „Czytaj na głos” przeglądarki Microsoft Edge (głosy `pl-PL-MarekNeural` i `pl-PL-ZofiaNeural`) i zapisuje odpowiedź. Nie znaleziono dokumentu Microsoftu, który dopuszcza komercyjne użycie tych nagrań (komercję wprost dopuszcza płatna usługa Azure). **Do wymiany:** decyzja użytkownika (n) – lokalny syntezator Piper (kod MIT) z głosem o licencji dopuszczającej komercję; w filmie informacja „głos syntetyczny”.
- **Oprogramowanie i biblioteki UI/3D** (pełna lista z wersjami: `src/credits/libraries.generated.json`, generowana przy buildzie): React, React DOM, Three.js, React Three Fiber, Drei, @react-three/postprocessing, Zustand, Tailwind CSS – **MIT**; Lucide (`lucide-react`) – **ISC**; `postprocessing` – **Zlib**; dekoder Draco (z pakietu three, kopiowany do `dist/draco/`) – **Apache-2.0**. **GSAP usunięty** (ML4; był na własnej licencji GreenSock „Standard no-charge”, nie MIT, i nie był używany).
- **Czcionki:** Figtree, JetBrains Mono, Noto Sans – **SIL Open Font License 1.1**, z własnego serwera przez pakiety `@fontsource/*` (ML4; wcześniej Google Fonts CDN, co przekazywało adres IP ucznia do Google).
- Blender 5.2.1 LTS oraz FFmpeg 9.0 użyte wyłącznie jako lokalne narzędzia produkcyjne offline.

---

## 6. Atlas układów (`#atlas`, 12 plansz)
**Zmiany w modelach (wymóg CC BY / CC BY-SA):** dopasowanie modeli HuBMAP do szkieletu Z-Anatomy (`align_hubmap`), wybór i uproszczenie struktur, przekroje, kolory układów i render 2D. Stopka każdej planszy podaje to samo i linkuje do treści licencji.

Rendery plansz (`public/atlas/<układ>/*.webp`) powstały lokalnie w Blenderze 5.2.1 z trzech źródeł. Każda plansza ma atrybucję w stopce (`creditsPl` w `src/atlas/plates/<układ>.ts`, pokazywaną pod panelem informacji) i wspólny wiersz licencji (`AtlasApp`). Lista plików źródłowych: `docs/ATLAS_ASSETS.md`.

**Licencja plansz:** rendery i opracowanie BIOGENESIS udostępniamy na **CC BY-SA 4.0**. To wymóg licencji Z-Anatomy (na tych samych warunkach), a HuBMAP (CC BY 4.0) na to pozwala.

### Źródła i licencje (osobno)
| Źródło | Licencja | Wymagana atrybucja | Użycie w atlasie |
|---|---|---|---|
| **Z-Anatomy** (`Startup.blend`) | **CC BY-SA 4.0** | Z-Anatomy (Gauthier Kervyn, Marcin Zieliński) | szkielet, mięśnie, naczynia (krzywe), nerwy, narządy, mózg, gruczoły |
| **BodyParts3D** (baza większości modeli Z-Anatomy) | **CC BY-SA 2.1 JP** (wersja, z której korzysta Z-Anatomy); dziś DBCLS udostępnia BodyParts3D na **CC BY 4.0** | © The Database Center for Life Science (DBCLS) | pośrednio, przez Z-Anatomy |
| **HuBMAP Human Reference Atlas**, CCF 3D Reference Object Library (VH Male / VH Female) | **CC BY 4.0** | HuBMAP; NIH Visible Human / Indiana University | narządy w zbliżeniach i wybrane narządy w widokach całego ciała (tabela niżej) |
| **RCSB PDB** (`5H53`, przez Molecular Nodes) | domena publiczna / CC0 | Fujii i Namba 2017 (źródło struktury) | mięśniowy: mostek poprzeczny |
| Modele dołączone do Z-Anatomy (wg `Readme.md` Z-Anatomy): „White matter” (University of Washington), „Cranial Nerves and Foramina” (University of Dundee, CAHID, **CC BY 4.0**) | w ramach Z-Anatomy | University of Washington; University of Dundee, CAHID | istota biała i nerwy czaszkowe (wzór lub część modeli Z-Anatomy) |
| ↳ **Kora mózgu: Brain for Blender** (w Z-Anatomy jako „Brainder”), https://brainder.org/brain-for-blender | **CC BY-SA 3.0** (autor); w utworze zależnym **CC BY-SA 4.0** (BY-SA 3.0 §4(b) pozwala na późniejszą wersję) | Anderson M. Winkler, brainder.org | kora z podziałem Destrieux (np. `Precentral gyrus`, `Lat_Fis-post`): plansze mózg i nerwowy, `public/atlas3d/mozg/za_body.glb`. To siatki wygenerowane w FreeSurfer 5.2.0 z MRI **jednej osoby** (Research Imaging Institute, UT Health San Antonio), wydane przez autora na CC BY-SA 3.0; **nie** dane fsaverage ani inne pliki z dystrybucji FreeSurfera. Z-Anatomy przypisuje je błędnie University of Washington. Decyzja użytkownika (k′): zostaje, z pełną atrybucją. |

### Lokalizator (M6)
Mini-sylwetka w rogu sceny (`public/atlas/_lokalizator/front.webp`, `side.webp`, `locator.json`) to osobny wypiek
(`blender/atlas/bake_lokalizator.py`): powłoka z mięśni, kości i trzewi Z-Anatomy (`atlas_lib.build_silhouette`, struktury NC
zablokowane przez `license_check`), render płaski jednym kolorem. To utwór zależny, więc **CC BY-SA 4.0**; atrybucja w pliku
`public/atlas/_lokalizator/ATRYBUCJA.txt` i we wspólnym wierszu licencji atlasu. Ten sam plik posłuży gablotom narządów.

### Blokada licencji NC
Z-Anatomy zawiera dwa modele na licencjach niekomercyjnych: **nerkę (CC BY-NC)** i **ucho wewnętrzne (CC BY-NC-SA)**. `blender/atlas/atlas_lib.py` (`NC_BLOCKLIST`, `license_check`) przerywa render (`LicenseError`), gdy którykolwiek z tych obiektów (nerka, miedniczka nerkowa, ślimak, przedsionek, naczynia wewnątrznerkowe) trafiłby na planszę. Nerki na planszach moczowej i hormonalnej pochodzą więc z HuBMAP (CC BY 4.0).

### Układy
| Plansza | Z-Anatomy (CC BY-SA 4.0, na bazie BodyParts3D) | HuBMAP (CC BY 4.0) | Inne |
|---|---|---|---|
| Nerwowy | nerwy, rdzeń, mózg, szkielet | – | kora: Brain for Blender (A. M. Winkler, CC BY-SA 3.0) |
| Mózg | półkule, móżdżek, pień, struktury przekroju | – | kora: Brain for Blender (A. M. Winkler, CC BY-SA 3.0) |
| Dokrewny (hormonalny) | gruczoły dokrewne, naczynia, szkielet | nerki (VH Male) | schemat kory i rdzenia nadnercza: BIOGENESIS |
| Mięśniowy | mięśnie, szkielet | – | PDB 5H53 (domena publiczna) |
| Kostny | szkielet | – | schemat wnętrza kości: BIOGENESIS |
| Krwionośny | naczynia całego ciała, jamy serca, szkielet | serce z naczyniami w zbliżeniu | – |
| Oddechowy | szkielet, mięśnie oddechowe | płuca, tchawica, oskrzela główne, krtań (VH Male v1.4) | schemat pęcherzyka: BIOGENESIS |
| Pokarmowy | narządy jamy brzusznej, naczynia, szkielet | wątroba z naczyniami, drogi żółciowe, pęcherzyk, trzustka, dwunastnica (zbliżenie) | – |
| Powłokowy | szkielet, mięśnie, żyły powierzchowne (sylwetka skóry z nich) | – | schemat przekroju skóry: BIOGENESIS |
| Moczowy (wydalniczy) | pęcherz, cewka, nadnercza, aorta, żyła główna dolna, szkielet, mięśnie | nerki, miedniczki, kielichy, moczowody, naczynia nerkowe | schemat nefronu: BIOGENESIS |
| Limfatyczny | węzły chłonne, śledziona, grasica, migdałki, szkielet, żyły | węzeł chłonny (NIH_M_Lymph_Node) | schemat naczyń chłonnych: BIOGENESIS |
| Rozrodczy | miednica i narządy płciowe mężczyzny | narządy żeńskie, pęcherz moczowy, miednica i kręgi (VH Female) | – |

Sprawdzenie: `blender/atlas/tools_license_test.py` (render z obiektem NC musi zakończyć się błędem).
