# M7: specyfikacje 8 pozostałych wyróżników

Stan na 2026-11-27. Autor: Reżyser. Wzór: `M6_SPECYFIKACJE_WYROZNIKOW.md` (pola §0, wartości `signature` §7). Kontrakt: `docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md` (§1 dane, §3 komponent 2D, §4 wtyczka 3D, §5 test zmiennej). Bez kodu.

Fakty: tylko `checked_agent` z `src/atlas/data/facts/<uklad>.json` (stan `7593945`). Liczby podaję tak, jak stoją w faktach; momenty pomiaru są w faktach (`measuredAt`) i rama je pokazuje.

## 0. Wnioski z pilota M6 (obowiązują w M7)

Z raportów agentów (`kostny_M6.md`, `powlokowy/M6_RAPORT.md`, gałęzie krwionośnego i nerwowego) i kontroli Dyrygenta (`M6_kontrola.md`):

1. **Koszt jest mały.** Wyróżnik na Low kosztuje od 0,05 ms GPU (KONSTRUKCJA, emisja przez teksturę stanu) do 0,49 ms (CIEPŁO, krople). Budżet 1 ms wystarcza, jeśli cząstek jest ≤ ok. 500 i rysujemy tylko widoczne (ROZDZIAŁ).
2. **Cząstki po niewłaściwej stronie ciała prześwitują** przez półprzezroczystą sylwetkę (CIEPŁO: krople z pleców widać z przodu). **Zasada M7:** cząstki na torach i powierzchniach są rysowane tylko po stronie zwróconej do kamery; filtr według normalnej albo kierunku kamery robi wtyczka.
3. **Fala przez teksturę stanu** (KONSTRUKCJA) to najtańszy i bardzo czytelny ruch. Używamy jej wszędzie, gdzie ruch to „który element pracuje teraz” (PRACA, OBSZAR).
4. **Pakiet na nerwie jako „koralik”** (IMPULS: kopia rury odsunięta od osi toru) czyta się lepiej niż świecenie samej rury. Krople hormonu i komórki NK też mają być przesunięte o promień naczynia, żeby nie znikały w środku nieprzezroczystej ściany.
5. **Strzałki toru chowają się, gdy wyróżnik jest aktywny** (host 3D już to robi). W 2D to samo (propozycja agenta krwionośnego do `AtlasPlate`).
6. **2D: ruch kończy się poza wolnym polem kotwic** (promień 14 px, poprawka nerwowego). To samo dotyczy wszystkich 8 wyróżników.
7. **Kontrast** (kontrakt §5a): tekst na `#0D1526` ≥ 85% albo w `onColor`. Biały na nerwowym i powłokowym jest zabroniony.

Wspólne dla 8 wyróżników (jak w M6):
- ruch startuje przy zmianie momentu (0,9 s) i trwa w pętli;
- „Spacja” to pauza;
- `prefers-reduced-motion` daje stopklatki;
- wersja 2D to sprite'y z Blendera w `public/atlas/<uklad>/signature/*.webp` poruszane po torze;
- legenda ma 2–3 pozycje bez cyfr;
- **jeden ruch w pętli na planszę.** Inne zmiany (rozjaśnienie celu, zmiana wielkości śledziony) dzieją się tylko w przejściu momentu.

Kolejność wdrożenia (rekomendacja pod pokaz): **MAGAZYN, NADAWCA → ODBIORCA, OBJĘTOŚĆ, FILTR** (najwięcej ruchu i najlepiej czytelne), potem PRACA, PATROL, OBSZAR, a DŁUGI CZAS na końcu.

---

## W5. Oddechowy: OBJĘTOŚĆ

| Pole | Specyfikacja |
|---|---|
| `sign` | cząstki powietrza (małe, jasne kule `resp.light`, chip „powiększone”) wpływają tchawicą do oskrzeli głównych i płuc przy wdechu, a wypływają przy wydechu; licznik objętości w panelu (liczba z metryki) |
| `motion` | **cykl oddechu**: fala cząstek w głąb (wdech), potem na zewnątrz (wydech) |
| `variable` | jak często i jak głęboko oddychamy |
| `magnitudeSource` | `oddechowy.metric.czestosc_oddechow` (ok. 12–16 → ok. 36 /min), `metric.objetosc_oddechowa` (ok. 0,5 → ok. 2–3 L na oddech), `metric.wentylacja_minutowa` (ok. 6 → ok. 97 L/min) |
| `rule` | **czas rzeczywisty, bez zwolnienia**: okres cyklu = 60 s / częstość. Spoczynek 14/min to 4,3 s, sprint 36/min to 1,7 s; oba tempa da się śledzić okiem, więc bez chipu „zwolnione”. Liczba cząstek na wdech ∝ objętość oddechowa (0,5 → 2,5 L, czyli ok. 5×). Liczba-bohater: „ok. 6 → ok. 97 L powietrza na minutę” |
| `moments` | Spoczynek: wolny, płytki cykl. Koniec 45 s pracy: szybki, gęsty. **Co się zmieniło:** pełny kolor tchawicy, oskrzeli i przepony, reszta 35% |
| `tracks` | **nowe** (dziś brak `flows3d` oddechowego): `air_trachea_r`, `air_trachea_l` (krtań → tchawica → oskrzele główne prawe/lewe → płuco), osie z krzywych lub siatek HuBMAP (`3d-vh-m-trachea`, `3d-vh-m-main-bronchus`); robi je agent oddechowy w swoim skrypcie |
| `anchors` | `trachea`, `main_bronchus`, `lung`, `diaphragm` |
| `low` | ≤ 300 cząstek, bez cieni |
| `high` | ≤ 2000 cząstek; w zbliżeniu pęcherzyka cząstki dochodzą do pęcherzyka (ten sam ruch, inne ujęcie) |
| `view2d` | sprite'y cząstek po rzucie torów na widok `front` (kadr tułowia, orto 0,56) |
| `legend` | `particle`: „cząstka powietrza (powiększona)”; `flow`: „kierunek wdechu i wydechu”; `counter`: „litry powietrza na minutę” |
| `reducedMotion` | 2 stopklatki (pełny wdech, pełny wydech) + liczba |
| `acts` | [3] |
| `chips` | ['powiększone'] |
| Uwaga | ruch płuc i przepony **tylko** po fakcie `checked_agent` o wielkości ruchu i z chipem „ruch poglądowy” (decyzja Wizualizatora); w M7 bez ruchu tkanek |

## W6. Pokarmowy: MAGAZYN

| Pole | Specyfikacja |
|---|---|
| `sign` | krople glukozy (`digest`, chip „powiększone”) wypływają z wątroby żyłami wątrobowymi do żyły głównej dolnej; strumień krwi w żyle wrotnej (wzór jasności w ścianie, `vascularFlowShader`) |
| `motion` | **krople glukozy płyną z wątroby do krwi**. Strumień wrotny zmienia jasność tylko w przejściu momentu, bez osobnej pętli |
| `variable` | ile glukozy wątroba oddaje do krwi i ile krwi do niej wpływa |
| `magnitudeSource` | `pokarmowy.metric.tempo_oddawania_glukozy_do_krwi` (1× → 4–6×), `metric.przeplyw_krwi_przez_watrobe` (ok. 1,6 → ok. 0,4 L/min; w trakcie wysiłku od 5. min), `metric.glukoza_we_krwi` (Rozszerzony) |
| `rule` | gęstość kropli: spoczynek stopień 1, sprint stopień 3 (5×, środek przedziału 4–6×); jasność strumienia wrotnego: spoczynek stopień 3, sprint stopień 1 (ok. 4× mniej); kontrakt §2 `stopień = clamp(round(1 + 2·x), 1, 3)`. Liczba-bohater: „wątroba oddaje glukozę 4–6× szybciej” |
| `moments` | Spoczynek: krople rzadko, jasny strumień wrotny. Koniec 45 s pracy: krople gęsto, strumień wrotny przygaszony. **Co się zmieniło:** pełny kolor wątroby i żył wątrobowych, jelita 35% |
| `tracks` | istniejące: `glucose_right`, `glucose_middle`, `glucose_left`, `hepatic_out` (krople); `portal_smv`, `portal_splenic` (strumień). W Rozszerzonym opcjonalnie `lactate_portal` i `lactate_artery` (cykl Cori, nie w pilocie M7) |
| `anchors` | `liver`, `hepatic_veins`, `portal_vein`, `small_intestine` |
| `low` | ≤ 150 kropli, strumień w ścianie |
| `high` | ≤ 600 kropli, połysk |
| `view2d` | sprite'y kropli po rzucie torów glukozy; strumień jako gradient w masce żyły wrotnej |
| `legend` | `particle`: „kropla glukozy (powiększona)”; `flow`: „krew w żyle wrotnej: jaśniej znaczy więcej”; `counter`: „ile razy szybciej wątroba oddaje glukozę” |
| `reducedMotion` | stopklatka z gęstością kropli dla momentu + liczba |
| `acts` | [5, 11] |
| `chips` | ['powiększone'] |

## W7. Moczowy: FILTR

| Pole | Specyfikacja |
|---|---|
| `sign` | **widok tułowia:** krwinki (profil Evansa–Funga, jak ROZDZIAŁ) wpływają tętnicami nerkowymi do nerek; **zbliżenie (nefron, schemat-bryła):** drobne cząstki przesączu (`urinary.light`) wracają z kanalika do krwi |
| `motion` | widok tułowia: **krwinki płyną do nerki**; zbliżenie: **przesącz wraca do krwi** (jeden ruch w każdym ujęciu, jak ROZDZIAŁ: strumień na skali ciała, krwinki w zbliżeniu) |
| `variable` | ile krwi wpływa do nerek i że większość przesączu wraca do krwi |
| `magnitudeSource` | `wydalniczy.metric.przeplyw_krwi_przez_nerki` (100% → ok. −30%, do −50%; zaraz po 4-min etapie; −51%: 5 min po wysiłku maksymalnym); w zbliżeniu fakty gabloty nerki (`nerka.funkcja.resorpcja`, 99%), jeśli integrator dopuści fakty `nerka.*` na planszy moczowej, a jeśli nie, `kind: 'illustration'` z chipem |
| `rule` | gęstość krwinek w tętnicy nerkowej: spoczynek stopień 3, sprint stopień 2 (−30%); w zbliżeniu z 10 cząstek przesączu 9–10 zawraca, 0–1 płynie dalej (proporcja z 99%, zaokrąglona do widocznej). Liczba-bohater: „przepływ krwi przez nerki: ok. −30%” |
| `moments` | Spoczynek / Koniec 45 s pracy. **Co się zmieniło:** pełny kolor tętnic nerkowych i nerek, reszta 35% |
| `tracks` | istniejące: `artery_kidney_R`, `artery_kidney_L` (krwinki); `urine_R`, `urine_L` (krople moczu w Rozszerzonym); w zbliżeniu `d_blood_in`, `d_filtrate`, `d_water_back`, `d_urine_down` |
| `anchors` | `renal_artery`, `kidney`, `ureter`; zbliżenie: `glomerulus`, `bowman`, `tubule` |
| `low` | ≤ 200 krwinek; zbliżenie ≤ 100 cząstek |
| `high` | ≤ 800 krwinek; zbliżenie ≤ 400 cząstek |
| `view2d` | sprite'y krwinek po rzucie torów nerkowych; w zbliżeniu (schemat nefronu 2D) cząstki po `d_filtrate` → `d_water_back` |
| `legend` | `particle`: „krwinka: krew płynąca do nerki (powiększona)”; `particle`: „drobna cząstka: przesącz wracający do krwi”; `flow`: „kierunek przepływu” |
| `reducedMotion` | stopklatka z gęstością dla momentu; w zbliżeniu cząstki zatrzymane w drodze powrotnej |
| `acts` | [6, 11] |
| `chips` | ['powiększone'], w zbliżeniu dodatkowo ['schemat · bez skali'] |

## W8. Limfatyczny: PATROL

| Pole | Specyfikacja |
|---|---|
| `sign` | komórki NK (kulki z jądrem, `lymph`, chip „powiększone”) płyną w strumieniu krwi w dużych naczyniach tułowia; śledziona zmniejsza się w przejściu momentu |
| `motion` | **komórki NK krążą z krwią** (pętla); śledziona zmienia wielkość tylko w przejściu |
| `variable` | ile komórek NK jest we krwi i że śledziona się kurczy |
| `magnitudeSource` | `limfatyczny.metric.komorki_nk_we_krwi` (1× → ok. 2,8×; 3 min po wysiłku), `metric.objetosc_sledziony` (100% → ok. 44%; zaraz po wysiłku), `metric.limfocyty_we_krwi` (Rozszerzony) |
| `rule` | gęstość komórek ∝ 2,8× (spoczynek stopień 1, sprint stopień 3); skala śledziony 1 → 0,76 liniowo (objętość 44% to ok. 0,76 w każdym wymiarze); to przekształcenie prawdziwej siatki z wielkością z faktu, więc bez chipu „ruch poglądowy”. Liczba-bohater: „komórki NK we krwi: ok. 2,8×” |
| **Uczciwość** | **nie pokazujemy, skąd komórki przychodzą.** To, czy dostarcza je śledziona, jest sporne (`metric.czy_sledziona_dostarcza_limfocytow_w_wysilku`, `contested_debate`), tak samo „otwarte okno” po wysiłku. Oba tylko w „Więcej” z chipem „naukowcy się spierają”; wyróżnik nie łączy kurczenia śledziony z napływem komórek |
| `moments` | Spoczynek / Koniec 45 s pracy (moment pomiaru: 3 min po wysiłku, dopisek ramy). Rozszerzony: trzeci moment „1 h po” (limfocyty poniżej spoczynku, `contested_debate`) |
| `tracks` | **nowy** tor krwi `blood_trunk` (aorta brzuszna i żyła główna dolna w tułowiu, z krzywych Z-Anatomy jak w krwionośnym) w `flows3d.json` limfatycznego; tory limfy (`lymph_leg_r`, `lymph_thoracic_duct` i in.) zostają dla Rozszerzonego |
| `anchors` | `spleen`, `thoracic_duct`, `venous_angle`, `cisterna` |
| `low` | ≤ 100 komórek (koralik przy ścianie naczynia, wniosek M6 pkt 4) |
| `high` | ≤ 400 komórek |
| `view2d` | sprite'y komórek po rzucie `blood_trunk`; śledziona: przenikanie dwóch renderów (spoczynek i po), bez skalowania obrazu |
| `legend` | `particle`: „komórka odpornościowa NK (powiększona)”; `counter`: „ile razy więcej komórek NK we krwi”; `glow`: „śledziona: mniejsza po wysiłku” |
| `reducedMotion` | stopklatka z gęstością dla momentu + śledziona w wielkości momentu |
| `acts` | [7] |
| `chips` | ['powiększone'] |

## W9. Hormonalny: NADAWCA → ODBIORCA

| Pole | Specyfikacja |
|---|---|
| `sign` | krople adrenaliny (`endo`, chip „powiększone”) wypływają z rdzenia nadnerczy do żyły głównej dolnej i płyną z krwią do mięśni i wątroby; narząd odbiorca rozjaśnia się, gdy dopłyną (koniec tego samego ruchu, jak błysk mięśnia w IMPULSIE) |
| `motion` | **krople hormonu płyną od nadawcy do odbiorcy** |
| `variable` | ile adrenaliny jest we krwi i kto odbiera sygnał |
| `magnitudeSource` | `hormonalny.metric.adrenalina_we_krwi` (1× → ponad 12×; w czasie wysiłku), `metric.glukoza_wypuszczana_do_krwi_glownie_z_watroby` (1× → 4–6×), w Rozszerzonym `metric.hormon_wzrostu_we_krwi`, `metric.kortyzol_we_krwi` (inne momenty: 60 min po, 30 min wysiłku) |
| `rule` | gęstość kropli: spoczynek stopień 1, sprint stopień 3 (ponad 12×; licznik pokazuje „ponad 12×”, a gęstość jest ograniczona do stopnia 3); prędkość kropli = prędkość strumienia krwi z ROZDZIAŁU (ta sama umowna skala, chip „ilustracja” przy prędkości). **Lekcja:** sygnał hormonalny płynie z krwią, wolniej niż impuls nerwowy |
| `moments` | Spoczynek / Koniec 45 s pracy. **Co się zmieniło:** nadnercza i wątroba w pełnym kolorze, reszta 35% |
| `tracks` | istniejące: `adrenalina_nadnercze_prawe`, `adrenalina_nadnercze_lewe`, `hormony_do_miesni`, `hormony_do_watroby`; w Rozszerzonym `trzustka_zyla_wrotna` (insulina i glukagon) |
| `anchors` | `adrenal`, `ivc`, `liver`, `pancreas` |
| `low` | ≤ 150 kropli, koralik przy ścianie (M6 pkt 4) |
| `high` | ≤ 500 kropli |
| `view2d` | sprite'y kropli po rzucie torów; rozjaśnienie wątroby jako przenikanie warstwy |
| `legend` | `particle`: „kropla hormonu: adrenalina płynie z krwią (powiększona)”; `glow`: „narząd, który odbiera sygnał”; `counter`: „ile razy więcej adrenaliny we krwi” |
| `reducedMotion` | stopklatka: krople w połowie drogi, odbiorca rozjaśniony |
| `acts` | [2, 7, 8] |
| `chips` | ['powiększone', 'ilustracja'] |

## W10. Mięśniowy: PRACA

| Pole | Specyfikacja |
|---|---|
| `sign` | **zbliżenie (udo → włókna):** pojedyncze włókna w przekroju rozbłyskują, gdy pracują (I, IIa, IIx w odcieniach `muscle`); **całe ciało:** mięśnie napędowe w pełnym kolorze (stan z tekstury, bez pętli) |
| `motion` | **migotanie pracujących włókien** w przekroju (fala przez teksturę stanu, wniosek M6 pkt 3) |
| `variable` | które typy włókien pracują |
| `magnitudeSource` | `miesniowy.metric.rekrutowane_wlokna_miesniowe` (typ I → typ I + IIa + część IIx), `metric.sklad_wlokien_m_obszernego_bocznego_i_iia_iix` (42 / 35 / 23%), `metric.zapotrzebowanie_miesni_na_atp` (1× → nawet ok. 1000×, licznik) |
| `rule` | liczba włókien w przekroju według składu (42 / 35 / 23 na 100); spoczynek: migocze część włókien I; sprint: I + IIa + **część IIx** (połowa IIx, chip „ilustracja”, bo „część” nie ma liczby); tempo migotania stopień 1 / 3 (ilustracja). Liczba-bohater: „zapotrzebowanie na ATP: nawet ok. 1000×” |
| `moments` | Spoczynek / Koniec 45 s pracy. **Co się zmieniło:** w przekroju w pełnym kolorze tylko włókna włączone w sprincie (IIa, część IIx) |
| `tracks` | brak (`flows: []`); ruch po kotwicach włókien |
| `anchors` | `d_fiber_I`, `d_fiber_IIa`, `d_fiber_IIx`, `d_vastus_lateralis`; ciało: `rectus_femoris`, `vastus_lateralis` |
| `low` | migotanie przez teksturę stanu (ok. 0 ms) |
| `high` | + lekkie odkształcenie brzuśca w rytmie kroku (cele morph, chip „ruch poglądowy”) |
| `view2d` | migotanie elips włókien w kolażu zbliżenia (dzisiejszy render `detail`), maska z renderu |
| `legend` | `glow`: „włókno, które pracuje”; `counter`: „ile razy więcej energii (ATP) potrzebują mięśnie” |
| `reducedMotion` | stopklatka: pracujące włókna zapalone |
| `acts` | [4, 1] |
| `chips` | ['ilustracja'] |
| Uwaga | 3D zbliżenia mięśniowego jest dziś częściowe (audyt E3-K3: „zbliżenia-kolaże 2D w 3D częściowe”). W M7 wyróżnik PRACA jest więc **najpierw 2D**, a w 3D tylko stan na całym ciele |

## W11. Mózg: OBSZAR

| Pole | Specyfikacja |
|---|---|
| `sign` | obszary kory w pełnym kolorze (`brain`): kora ruchowa i móżdżek rozjaśnione w przejściu do sprintu; w pętli krople mleczanu (`brain.light`, chip „powiększone”) wpływają z krwi do mózgu |
| `motion` | **krople mleczanu płyną do mózgu** (pętla); obszary rozjaśniają się tylko w przejściu |
| `variable` | jaką część energii mózg bierze z mleczanu i które obszary pracują |
| `magnitudeSource` | `mozg.metric.mleczan_z_krwi_jako_paliwo_mozgu` (ok. 8 → do ok. 27% energii mózgu; `protocolMismatch`), `metric.przeplyw_krwi_przez_mozg` (najpierw ↑, przy ciężkim wysiłku w stronę wyjściowego), opisy ról kory ruchowej i móżdżku z planszy |
| `rule` | gęstość kropli ∝ udział (8 → 27%, ok. 3,4×; stopień 1 → 3). Liczba-bohater: „mleczan: do ok. 27% energii mózgu” z dopiskiem „W badaniu: …” |
| `moments` | Spoczynek / Koniec 45 s pracy. **Co się zmieniło:** kora ruchowa i móżdżek w pełnym kolorze |
| `tracks` | **nowy** `blood_brain` (tętnica szyjna wewnętrzna → tętnica środkowa mózgu, krzywe Z-Anatomy) w `flows3d.json` mózgu |
| `anchors` | `motor_cortex`, `cerebellum`, `prefrontal`, `brainstem` |
| `low` | ≤ 100 kropli |
| `high` | ≤ 300 kropli |
| `view2d` | sprite'y kropli po rzucie `blood_brain` na widok `side` |
| `legend` | `particle`: „kropla mleczanu: paliwo z mięśni (powiększona)”; `glow`: „obszar mózgu, który pracuje”; `counter`: „jaka część energii mózgu pochodzi z mleczanu” |
| `reducedMotion` | stopklatka z gęstością dla momentu i zapalonymi obszarami |
| `acts` | [2, 8] |
| `chips` | ['powiększone'] |

## W12. Rozrodczy: DŁUGI CZAS

| Pole | Specyfikacja |
|---|---|
| `sign` | **bez pętli** (plansza-karta, bez stanów sprintu); oś czasu w panelu: sesja → 12 h → tygodnie |
| `motion` | **brak ruchu w pętli.** Na żądanie („▶ pokaż”) jedno, krótkie rozjaśnienie jądra z opisem „chwilowy wzrost testosteronu”, potem stop |
| `variable` | to, co dzieje się po jednym treningu, jest chwilowe, a zmiany w tym układzie liczy się w tygodniach |
| `magnitudeSource` | `rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni` (chwilowy wzrost; zaraz po sesji i 12 h po), `metric.faza_cyklu_miesiaczkowego_a_wydolnosc` (efekt znikomy), `metric.reds_dawniej_red_s_niedobor_energii_w_sporcie` (skutek tygodni) |
| `rule` | bez wielkości ruchu (jedno rozjaśnienie, bez skali); liczby i oś tylko w panelu |
| `moments` | brak (karta); rama pokazuje „Ta plansza nie ma stanu sprintu” (tekst ramy, nie fakt) |
| `tracks` | brak |
| `anchors` | `testis`, `ovary` (zbliżenie) |
| `low` / `high` | to samo, koszt ~0 |
| `view2d` | rozjaśnienie jądra jako przenikanie warstwy na żądanie |
| `legend` | `glow`: „chwilowa zmiana po treningu”; `counter`: „oś czasu: zaraz po treningu, kilka godzin później, po tygodniach” (bez cyfr; momenty pokazuje oś w panelu z metryki) |
| `reducedMotion` | bez rozjaśnienia, tylko oś |
| `acts` | [12] |
| `chips` | [] |

---

## 13. Wartości `signature` (kontrakt §1)

Gotowe dane do `src/atlas/plates/<uklad>.ts`. Wpisuje je agent układu, gdy jego tory istnieją (walidator `flows`). Legendy są bez cyfr; liczby przychodzą z metryk.

```ts
// oddechowy (najpierw tory air_trachea_r, air_trachea_l)
signature: { id: 'OBJETOSC', namePl: 'Objętość oddechu',
  variable: { kind: 'metric', labelPl: 'jak często i jak głęboko oddychamy',
    factIds: ['oddechowy.metric.czestosc_oddechow', 'oddechowy.metric.objetosc_oddechowa', 'oddechowy.metric.wentylacja_minutowa'] },
  flows: ['air_trachea_r', 'air_trachea_l'], anchors: ['trachea', 'main_bronchus', 'lung', 'diaphragm'],
  legend: [{ symbol: 'particle', labelPl: 'cząstka powietrza (powiększona)' }, { symbol: 'flow', labelPl: 'kierunek wdechu i wydechu' },
           { symbol: 'counter', labelPl: 'litry powietrza na minutę' }],
  chips: ['powiększone'], acts: [3] }

// pokarmowy
signature: { id: 'MAGAZYN', namePl: 'Magazyn glukozy',
  variable: { kind: 'metric', labelPl: 'ile glukozy wątroba oddaje do krwi',
    factIds: ['pokarmowy.metric.tempo_oddawania_glukozy_do_krwi', 'pokarmowy.metric.przeplyw_krwi_przez_watrobe'] },
  flows: ['glucose_right', 'glucose_middle', 'glucose_left', 'hepatic_out', 'portal_smv', 'portal_splenic'],
  anchors: ['liver', 'hepatic_veins', 'portal_vein', 'small_intestine'],
  legend: [{ symbol: 'particle', labelPl: 'kropla glukozy (powiększona)' }, { symbol: 'flow', labelPl: 'krew w żyle wrotnej: jaśniej znaczy więcej' },
           { symbol: 'counter', labelPl: 'ile razy szybciej wątroba oddaje glukozę' }],
  chips: ['powiększone'], acts: [5, 11] }

// wydalniczy (moczowy)
signature: { id: 'FILTR', namePl: 'Filtr krwi',
  variable: { kind: 'metric', labelPl: 'ile krwi wpływa do nerek',
    factIds: ['wydalniczy.metric.przeplyw_krwi_przez_nerki'] },
  flows: ['artery_kidney_R', 'artery_kidney_L', 'd_blood_in', 'd_filtrate', 'd_water_back'],
  anchors: ['renal_artery', 'kidney', 'ureter', 'glomerulus', 'bowman', 'tubule'],
  legend: [{ symbol: 'particle', labelPl: 'krwinka: krew płynąca do nerki (powiększona)' }, { symbol: 'particle', labelPl: 'drobna cząstka: przesącz wracający do krwi' },
           { symbol: 'flow', labelPl: 'kierunek przepływu' }],
  chips: ['powiększone', 'schemat · bez skali'], acts: [6, 11] }

// limfatyczny (najpierw tor blood_trunk)
signature: { id: 'PATROL', namePl: 'Patrol odporności',
  variable: { kind: 'metric', labelPl: 'ile komórek NK krąży we krwi',
    factIds: ['limfatyczny.metric.komorki_nk_we_krwi', 'limfatyczny.metric.objetosc_sledziony'] },
  flows: ['blood_trunk'], anchors: ['spleen', 'thoracic_duct', 'venous_angle', 'cisterna'],
  legend: [{ symbol: 'particle', labelPl: 'komórka odpornościowa NK (powiększona)' }, { symbol: 'counter', labelPl: 'ile razy więcej komórek NK we krwi' },
           { symbol: 'glow', labelPl: 'śledziona: mniejsza po wysiłku' }],
  chips: ['powiększone'], acts: [7] }

// hormonalny
signature: { id: 'NADAWCA_ODBIORCA', namePl: 'Nadawca i odbiorca',
  variable: { kind: 'metric', labelPl: 'ile adrenaliny płynie z krwią i kto ją odbiera',
    factIds: ['hormonalny.metric.adrenalina_we_krwi', 'hormonalny.metric.glukoza_wypuszczana_do_krwi_glownie_z_watroby'] },
  flows: ['adrenalina_nadnercze_prawe', 'adrenalina_nadnercze_lewe', 'hormony_do_miesni', 'hormony_do_watroby'],
  anchors: ['adrenal', 'ivc', 'liver', 'pancreas'],
  legend: [{ symbol: 'particle', labelPl: 'kropla hormonu: adrenalina płynie z krwią (powiększona)' }, { symbol: 'glow', labelPl: 'narząd, który odbiera sygnał' },
           { symbol: 'counter', labelPl: 'ile razy więcej adrenaliny we krwi' }],
  chips: ['powiększone', 'ilustracja'], acts: [2, 7, 8] }

// miesniowy
signature: { id: 'PRACA', namePl: 'Praca włókien',
  variable: { kind: 'metric', labelPl: 'które typy włókien pracują',
    factIds: ['miesniowy.metric.rekrutowane_wlokna_miesniowe', 'miesniowy.metric.sklad_wlokien_m_obszernego_bocznego_i_iia_iix', 'miesniowy.metric.zapotrzebowanie_miesni_na_atp'] },
  flows: [], anchors: ['d_fiber_I', 'd_fiber_IIa', 'd_fiber_IIx', 'd_vastus_lateralis', 'rectus_femoris'],
  legend: [{ symbol: 'glow', labelPl: 'włókno, które pracuje' }, { symbol: 'counter', labelPl: 'ile razy więcej energii potrzebują mięśnie' }],
  chips: ['ilustracja'], acts: [4, 1] }

// mozg (najpierw tor blood_brain)
signature: { id: 'OBSZAR', namePl: 'Obszary mózgu',
  variable: { kind: 'metric', labelPl: 'skąd mózg bierze energię i które obszary pracują',
    factIds: ['mozg.metric.mleczan_z_krwi_jako_paliwo_mozgu', 'mozg.metric.przeplyw_krwi_przez_mozg'] },
  flows: ['blood_brain'], anchors: ['motor_cortex', 'cerebellum', 'prefrontal', 'brainstem'],
  legend: [{ symbol: 'particle', labelPl: 'kropla mleczanu: paliwo z mięśni (powiększona)' }, { symbol: 'glow', labelPl: 'obszar mózgu, który pracuje' },
           { symbol: 'counter', labelPl: 'jaka część energii mózgu pochodzi z mleczanu' }],
  chips: ['powiększone'], acts: [2, 8] }

// rozrodczy
signature: { id: 'DLUGI_CZAS', namePl: 'Długi czas',
  variable: { kind: 'metric', labelPl: 'co zmienia się po jednym treningu, a co po tygodniach',
    factIds: ['rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni', 'rozrodczy.metric.reds_dawniej_red_s_niedobor_energii_w_sporcie'] },
  flows: [], anchors: ['testis', 'ovary'],
  legend: [{ symbol: 'glow', labelPl: 'chwilowa zmiana po treningu' }, { symbol: 'counter', labelPl: 'oś czasu: zaraz po treningu, kilka godzin później, po tygodniach' }],
  chips: [], acts: [12] }
```

Do potwierdzenia przez integratora (zgodnie z kontraktem):
1. `id` z podkreśleniem: `NADAWCA_ODBIORCA` i `DLUGI_CZAS` (WIELKIE_LITERY, bez polskich znaków).
2. Czy FILTR może wskazywać fakty gabloty `nerka.*` (inny plik niż plansza moczowa). Dziś tylko fakt planszy; zbliżenie nefronu ma wtedy wielkość „ilustracja”.
3. Nowe tory: `air_trachea_r` i `air_trachea_l` (oddechowy), `blood_trunk` (limfatyczny), `blood_brain` (mózg). Robią je agenci układów przed wpisaniem `signature`.
