# M8: scenariusze filmów gablot nerki, wątroby i mózgu („Jak to działa”)

Stan na 2026-11-27. Autor: Reżyser. Wzór: `M5_SCENARIUSZ_SERCA.md` (gablota serca jest scalona i działa: `70f9b04`, audyt `docs/atlas_audyt/wizualizator_M5.md`). Bez kodu.

Odbiorcy:
- **mózg:** Wizualizator;
- **nerka i wątroba:** Dyrygent, dla pomocnika (drugi agent 3D);
- agent faktów: tylko przy zdaniach oznaczonych „nowe”. W tych scenariuszach **nie ma ani jednego nowego zdania**, bo każdy podpis to zatwierdzone brzmienie.

## 0. Zasady (te same co w M5)

- **Poziom Podstawowy.** Podpisy wyłącznie w **ostatecznych brzmieniach** z `dyrygent/E1K3_partia3b_kontrola.md` (55 faktów `checked_agent`, `textbook_consensus`, OpenStax A&P 2e `b0058a7`, CC BY 4.0).
  Wiersze z werdyktem POPRAWKA biorę w brzmieniu poprawionym (§A–C kontroli i „trzecia kontrola Dyrygenta”). Liczby w krokach „sprint” pochodzą z faktów `checked_agent` plansz (`src/atlas/data/facts/<uklad>.json`).
- **1 nowy ruch na krok, najwyżej 3 ruchy naraz.** Kamera stoi w czasie kroku i zmienia ujęcie tylko w przejściu (1,2 s, ease-in-out), w którym nic nowego się nie zaczyna.
- **Czas kroku** ≥ max(4 s; 0,3 s × liczba słów + 1,5 s). Pauza ręczna, „Dalej”, „Wstecz”.
- **Gramatyka obrazu** (spór 2):
  - model z danych w materiale realistycznym;
  - **schemat jako bryła 3D** w materiale schematu z chipem „schemat · bez skali”: nefron, zrazik, droga ruchowa w rdzeniu;
  - cząstki w skali umownej z chipem „powiększone”;
  - kreska tylko w „Jak czytać”.
- **Barwy** tylko z `palette.json`:
  - nerka: odcienie `urinary`, naczynia `artery` i `vein`;
  - wątroba: odcienie `digest`, żyła wrotna i żyły wątrobowe `vein`, tętnica `artery`, żółć `digest.light` z kreskowanym wzorem na bryle;
  - mózg: `brain`, a drogi i impuls `nerve` (bursztyn).
- **Wejście:** `OrganDive` z widoku układu 3D (klik w narząd, wjazd 1,2 s, ciało gaśnie, okno kuliste). Wyjście tą samą drogą wstecz.
- **Wnioski z M5, do powtórzenia od razu:** gablota na pełnym ekranie (bez kolumny planszy), narząd z marginesem w kadrze, podpis kroku przy scenie (szczegóły w `POKAZ_SCIEZKA.md` §3).
- **`prefers-reduced-motion`:** 2 stopklatki na krok („przed” i „po”).

Skróty: P = Podstawowy; ID faktu bez prefiksu pliku, np. `nerka.funkcja.filtracja`.

---

## A. Gablota NERKI: od krwi do moczu (P V.5.3)

Model: HuBMAP `VH_M_Kidney_L` (CC BY 4.0), ten sam co w widoku moczowym (bez podmiany osobnika). Nefron to schemat-bryła (własna geometria, decyzja §7 (g) 3). Wejście: widok moczowy 3D → klik w nerkę lewą.

| # | Tytuł | Ujęcie | NOWY ruch | Ruchy trwające | Podpis (ostateczne brzmienie) | Uczeń ma zrozumieć | Fakty |
|---|---|---|---|---|---|---|---|
| **1** | Nerka czyści krew | nerka w przekroju czołowym: kora, rdzeń z piramidami, miedniczka; tętnica i żyła nerkowa przy wnęce | **krew płynie przez nerkę**: krwinki wpływają tętnicą nerkową (`artery`) i wypływają żyłą nerkową (`vein`) | — | „Nerka nie tylko wytwarza mocz. Najlepiej myśleć o niej jako o narządzie, który reguluje skład osocza krwi.” | nerka to „oczyszczalnia” krwi, a nie tylko „wytwórnia moczu” | `nerka.role.kidney`, `role.renal_artery`, `role.renal_vein` (opisy w podpisach struktur) |
| **2** | Nefron: mały filtr | **przejście**: najazd do kory, potem przenikanie w **schemat-bryłę nefronu** (kłębuszek w torebce, kanalik kręty bliższy, pętla Henlego, kanalik kręty dalszy, kanalik zbiorczy); lokalizator pokazuje miejsce w korze | **krew płynie przez kłębuszek**: krwinki w sieci naczyń włosowatych | — (krwinki z kroku 1 zostały w ujęciu nerki) | „Nefrony to jednostki czynnościowe nerki. Oczyszczają krew i wyrównują jej skład.” | nefron to najmniejsza część nerki, która pracuje; kłębuszek to kłębek naczyń włosowatych | `nerka.role.nephron`, `role.glomerulus`, `role.cortex` |
| **3** | Filtracja | ten sam schemat | **przesącz**: drobne cząstki osocza (`urinary.light`) przechodzą ze światła kłębuszka do torebki; krwinki i duże cząstki (białka) zostają w naczyniu | krwinki | „Gdy krew płynie przez kłębuszek, część osocza przesącza się do torebki kłębuszka. Powstaje przesącz (mocz pierwotny), w którym nie ma komórek ani dużych białek.” | filtr przepuszcza małe cząstki, a zatrzymuje krwinki i duże białka; o przejściu decyduje głównie wielkość cząstek | `nerka.funkcja.filtracja`, `role.bowman_capsule`, `role.glomerulus` |
| **4** | Resorpcja: prawie wszystko wraca | ten sam schemat | **powrót do krwi**: większość cząstek przesączu z kanalików wraca do naczyń wokół nefronu; tylko nieliczne płyną dalej do kanalika zbiorczego | krwinki, przesącz | „Aż 99% przesączu wraca do krwi dzięki resorpcji (wchłanianiu zwrotnemu). Dlatego na dobę powstaje tylko około 1–2 litrów moczu.” **Liczba-bohater:** „nawet 180 L przesączu → ok. 1–2 L moczu na dobę” | z ogromnej ilości przesączu zostaje mało moczu, bo prawie wszystko wraca do krwi | `nerka.funkcja.resorpcja` (99%, 1–2 L), `role.tubules` (do 180 L), `funkcja.tworzenie_moczu` |
| **5** | Mocz spływa do miedniczki | **przejście**: odjazd ze schematu do przekroju nerki | **mocz spływa**: krople moczu (`urinary`) płyną z piramid przez brodawki do kielichów i miedniczki | krwinki w tętnicy i żyle nerkowej (z kroku 1) | „Mocz spływa do kielichów nerkowych, które łączą się w lejkowatą miedniczkę nerkową. Miedniczka zwęża się i przechodzi w moczowód.” | gdzie zbiera się mocz z całej nerki | `nerka.role.renal_pelvis`, `role.renal_papillae`, `role.renal_pyramids` (brzmienie bez liczby 6–8) |
| **6** | Moczowód: fala skurczów | **przejście**: ujęcie na moczowód do pęcherza | **perystaltyka**: fala skurczu przesuwa się po ścianie moczowodu (`TissueMotion`, przemieszczenie w shaderze) i niesie krople moczu | krople moczu, krwinki | „Moczowodem mocz płynie do pęcherza moczowego. Nie spływa sam, tylko przesuwają go fale skurczów ściany moczowodu (perystaltyka).” | mocz nie spływa „sam z siebie”; ruch nadaje mu ściana moczowodu | `nerka.role.ureter` |
| **7** (opcja: łącznik z HIIT) | Sprint: nerka dostaje mniej krwi | **przejście**: powrót do ujęcia z kroku 1; przełącznik momentu Spoczynek → Koniec 45 s pracy | **mniej krwinek** w tętnicy nerkowej (gęstość ∝ przepływ nerkowy) | krople moczu, krwinki | „Ilość wody, którą nerki odzyskują albo tracą z moczem, jest ściśle regulowana.” **Liczba-bohater** z planszy: „przepływ krwi przez nerki: ok. −30% (do −50%)” z dopiskiem momentu pomiaru | w wysiłku krew idzie do mięśni, a nerki pracują oszczędniej (łącznik z wyróżnikiem FILTR) | `nerka.funkcja.regulacja_wody`; `wydalniczy.metric.przeplyw_krwi_przez_nerki` (`checked_agent`, moment: zaraz po 4-min etapie; −51%: 5 min po wysiłku maksymalnym) |

Czasy (wzór z §0): kroki 1–7 to odpowiednio ≥ 6,3 / 5,1 / 8,7 / 7,8 / 6,9 / 6,9 / 5,1 s. Razem ok. 47 s bez pauz.

„Sprawdź się” (wskaż lub ↑/↓):
1. „Wskaż kłębuszek nerkowy” (na schemacie);
2. „Wskaż miedniczkę nerkową”;
3. „Większość przesączu: wraca do krwi czy staje się moczem?” (wraca; `funkcja.resorpcja`).

„Jak czytać”:
- krwinka czerwona / niebieska: krew utlenowana / odtlenowana (kolor umowny);
- drobne cząstki w kolorze nerki: przesącz, a potem mocz;
- bryła w jednym kolorze: nefron jako schemat, bez skali.

Uwaga: zdania o hormonach (`regulacja_hormonalna`, `_2`) trafiają do „Więcej”, bo na Podstawowym nie nazywamy hormonów (kontrola §E.4). W filmie zastępuje je `regulacja_wody`.

---

## B. Gablota WĄTROBY: magazyn i przetwórnia

Model: HuBMAP `VH_M_Liver` + `VH_M_Gallbladder` + `VH_M_Biliary_Tree` + naczynia (CC BY 4.0). Zrazik to schemat-bryła: sześciokąt, żyła środkowa w środku, triady na obrzeżach. **Tylko według glosariusza** („wokół żyły środkowej”); zdania z Histology o „portal vein” nie używamy (kontrola §E.1). Wejście: widok pokarmowy 3D → klik w wątrobę.

| # | Tytuł | Ujęcie | NOWY ruch | Ruchy trwające | Podpis (ostateczne brzmienie) | Uczeń ma zrozumieć | Fakty |
|---|---|---|---|---|---|---|---|
| **1** | Największy gruczoł | wątroba z przodu: płat prawy i lewy, pęcherzyk żółciowy pod spodem | **krew wpływa dwiema drogami**: żyłą wrotną (`vein`) i tętnicą wątrobową (`artery`); wypływa żyłami wątrobowymi do żyły głównej dolnej | — | „Wątroba to największy gruczoł w ciele. Oprócz udziału w trawieniu pełni wiele funkcji w przemianie materii i regulacji.” | wątroba to nie tylko „trawienie”, ale też przemiany całego ciała | `watroba.role.liver`, `role.lobes`, `role.portal_vein`, `role.hepatic_artery`, `role.hepatic_veins` |
| **2** | Najpierw do wątroby | **przejście**: odjazd, by w kadrze była żyła wrotna od jelita cienkiego | **składniki pokarmowe**: krople (`digest`) płyną z jelita żyłą wrotną do wątroby | krew w naczyniach | „Wchłonięte składniki pokarmowe i niektóre odpady nie trafiają od razu do krążenia. Najpierw płyną do wątroby, gdzie są przetwarzane.” | wątroba „sprawdza” wszystko, co wchłonie jelito, zanim trafi to do reszty ciała | `watroba.funkcja.przetwarzanie_droga`, `role.portal_vein` |
| **3** | Zrazik | **przejście**: najazd w miąższ i przenikanie w **schemat-bryłę zrazika** (lokalizator pokazuje miejsce) | **krew płynie od obrzeża do środka**: z triad (gałąź żyły wrotnej i tętnicy) naczyniami zatokowymi do żyły środkowej | krople składników (teraz w naczyniach zatokowych) | „Zrazik wątroby ma kształt sześciokąta. Tworzą go komórki wątrobowe ułożone promieniście wokół żyły środkowej.” | budowa zrazika i kierunek krwi do środka | `watroba.role.lobule`, `role.portal_triad`, `role.central_vein`, `role.hepatocytes` (ok. 80% objętości w „Więcej”) |
| **4** | Magazyn glikogenu | ten sam schemat | **glikogen**: krople glukozy wnikają do komórek wątroby i zbierają się w granulki, które rosną | krew do żyły środkowej, krople w naczyniach | „Komórki wątroby przekazują glukozę dalej do krwi albo magazynują jej nadmiar w postaci glikogenu.” | wątroba to magazyn cukru na później | `watroba.funkcja.glikogen`, `funkcja.przetwarzanie_zapasy` |
| **5** | Żółć | ten sam schemat | **żółć** (`digest.light`) płynie **w przeciwną stronę niż krew**: od komórek do przewodzika żółciowego w triadzie na obrzeżu | krew, granulki glikogenu (już nieruchome, widoczne) | „W trawieniu wątroba wytwarza żółć i wysyła ją do dwunastnicy.” | ta sama komórka robi dwie rzeczy: magazynuje cukier i wytwarza żółć | `watroba.funkcja.zolc` |
| **6** | Droga żółci | **przejście**: odjazd ze schematu do wątroby z pęcherzykiem i dwunastnicą | **żółć płynie przewodami**: z wątroby do pęcherzyka i przewodem żółciowym wspólnym do dwunastnicy | krew w naczyniach | „Pęcherzyk żółciowy magazynuje i zagęszcza żółć, a potem ją uwalnia. Wypycha ją przewodem żółciowym wspólnym do dwunastnicy.” | gdzie żółć jest przechowywana i dokąd płynie; do czego służy, mówi „Więcej” (emulgowanie tłuszczów) | `watroba.role.gallbladder`, `role.bile_ducts`, `funkcja.trawienie_tluszczow` (w „Więcej”) |
| **7** (opcja: łącznik z HIIT) | Sprint: magazyn otwiera się | **przejście**: powrót do ujęcia z kroku 1; Spoczynek → Koniec 45 s pracy | **glukoza wypływa** z wątroby żyłami wątrobowymi do krwi, gęściej niż w spoczynku | krew w naczyniach (mniej w żyle wrotnej: przepływ maleje) | „Po przetworzeniu składników pokarmowych i toksyn z krwi wątroba oddaje do krwi składniki potrzebne innym komórkom.” **Liczba-bohater** z planszy: „tempo oddawania glukozy do krwi: 4–6× spoczynku” | magazyn z kroku 4 otwiera się, gdy pracują mięśnie (łącznik z wyróżnikiem MAGAZYN) | `watroba.funkcja.oddawanie_skladnikow`; `pokarmowy.metric.tempo_oddawania_glukozy_do_krwi` (1× → 4–6×), `pokarmowy.metric.przeplyw_krwi_przez_watrobe` (ok. 1,6 → 0,4 L/min; w „Więcej” z dopiskiem momentu) |

Czasy: kroki 1–7 to ≥ 6,0 / 6,6 / 6,0 / 5,1 / 5,1 / 6,0 / 6,3 s. Razem ok. 41 s.

„Sprawdź się”:
1. „Wskaż żyłę wrotną”;
2. „Wskaż pęcherzyk żółciowy”;
3. „W sprincie wątroba oddaje glukozę do krwi: szybciej czy wolniej?” (szybciej; fakt planszy).

„Jak czytać”:
- krople w kolorze układu pokarmowego: składniki pokarmowe i glukoza;
- jasny strumień w kreskowanej rurce: żółć;
- bryła w jednym kolorze: zrazik jako schemat, bez skali.

---

## C. Gablota MÓZGU: decyzja „sprint” (odbiorca: Wizualizator)

Model: Z-Anatomy / Brainder (CC BY-SA, ten sam mózg co w widoku układów; decyzja Dyrygenta). Droga ruchowa i impuls w `nerve` (bursztyn). Rdzeń kręgowy z widoku nerwowego. Wejście: widok nerwowy albo mózgu 3D → klik w mózg.

| # | Tytuł | Ujęcie | NOWY ruch | Ruchy trwające | Podpis (ostateczne brzmienie) | Uczeń ma zrozumieć | Fakty |
|---|---|---|---|---|---|---|---|
| **1** | Kresomózgowie i półkule | mózg z góry i z boku (przejście w ujęciu startowym); szczelina podłużna widoczna | **obrót na szynie** ok. 60° w poziomie (jedyny raz, gdy kamera rusza się w kroku: bez innych ruchów w scenie, więc to jest ten 1 nowy ruch) | — | „Szczelina podłużna dzieli kresomózgowie na dwie wyraźne połowy: prawą i lewą półkulę mózgu.” | mózg ma dwie półkule; kresomózgowie to największa część | `mozg_gablota.role.hemispheres`, `role.cerebrum` |
| **2** | Płaty | widok z boku (lewa półkula) | **płaty zapalają się kolejno**: czołowy → ciemieniowy → skroniowy → potyliczny (emisja `brain`, odcienie; nazwy w podpisach struktur) | — | „Płat czołowy leży przed bruzdą środkową. Wiąże się głównie z czynnościami ruchowymi.” (zdania pozostałych płatów w podpisach struktur przy zapaleniu) | cztery płaty i co robią (OBSZAR) | `role.frontal_lobe`, `role.parietal_lobe`, `role.temporal_lobe`, `role.occipital_lobe` |
| **3** | Kora ruchowa i czuciowa | ten sam widok; zakręt przed- i zaśrodkowy | **decyzja „sprint”**: zakręt przedśrodkowy rozjaśnia się od góry do dołu (pas kory ruchowej); zaśrodkowy w odcieniu przygaszonym | zapalone płaty (tło, przygaszone) | „Zakręt przedśrodkowy to pierwszorzędowa kora ruchowa. Jej neurony przekazują komórkom rdzenia kręgowego polecenia poruszania mięśniami szkieletowymi.” | skąd wychodzi rozkaz ruchu; obok leży kora czuciowa (zdanie w podpisie struktury) | `role.precentral_gyrus`, `role.postcentral_gyrus` |
| **4** | Droga w dół | **przejście**: przekrój pośrodkowy (pień, móżdżek, międzymózgowie widoczne) | **impuls** (jasny rdzeń, poświata `nerve`) biegnie z kory ruchowej w dół przez pień mózgu do rdzenia kręgowego; droga to **schemat-bryła** | pas kory ruchowej | „Pień mózgu tworzą śródmózgowie, most i rdzeń przedłużony. Przez nerwy czaszkowe steruje głową i szyją, a jego ośrodki regulują pracę układu krążenia i układu oddechowego.” | droga rozkazu biegnie przez pień do rdzenia; pień ma też własne ważne zadania | `role.brainstem`, `role.midbrain` (brzmienie poprawione: „informacje z czucia ciała”), `role.pons` (zatwierdzone brzmienie: „Most to główne połączenie między móżdżkiem a pniem mózgu.”; prostszy wariant z kontroli nie ma statusu `checked_agent`, więc go nie używamy), `role.medulla` |
| **5** | Móżdżek poprawia ruch | ten sam przekrój | **pętla korekty**: krótka fala z rdzenia (czucie z ciała) do móżdżku i z móżdżku z powrotem w stronę drogi ruchowej | impuls w drodze w dół, pas kory | „Móżdżek w dużej mierze odpowiada za porównywanie informacji z kresomózgowia z informacjami czuciowymi, które docierają z ciała przez rdzeń kręgowy. Wysyła sygnały, które mogą poprawiać polecenia ruchowe, tak aby ruchy były skoordynowane.” | sprint to nie tylko rozkaz, ale i ciągła korekta | `role.cerebellum` (brzmienie poprawione) |
| **6** | Wyjście: do nogi | **przejście**: odjazd z gabloty do widoku nerwowego (wyjście `OrganDive` wstecz) | **IMPULS** (wyróżnik W3) biegnie torem `back_motor` przez rdzeń i nerw kulszowy do łydki | — (gablota zniknęła) | „Drogi wstępujące rdzenia kręgowego niosą informacje czuciowe do mózgu, a drogi zstępujące niosą polecenia ruchowe z mózgu. Od połączenia dróg czuciowych i ruchowych w rdzeniu kręgowym zależy koordynacja odruchów.” | rozkaz z kory dociera do mięśni nogi; łącznik z planszą nerwową i aktem 2 filmu | `role.spinal_cord` |
| **7** (opcja: łącznik z HIIT) | W sprincie mózg zmienia paliwo | **przejście**: powrót do widoku z boku; Spoczynek → Koniec 45 s pracy | **krople mleczanu** (kształt kropli, barwa `brain.light`, chip „powiększone”) wpływają z krwi do mózgu | — | **bez nowego zdania**: na ekranie etykieta i liczba z metryki planszy, „Mleczan z krwi jako paliwo mózgu: ok. 8 → do ok. 27% energii mózgu”, z dopiskiem „W badaniu: …” | mózg w wysiłku używa też mleczanu z mięśni | `mozg.metric.mleczan_z_krwi_jako_paliwo_mozgu` (`protocolMismatch`: „W badaniu: …”) |

Czasy: kroki 1–7 to ≥ 6,0 / 5,4 / 6,6 / 9,0 / 10,2 / 9,3 / ok. 6 s. Razem ok. 52 s.

Uwagi dla Wizualizatora:
- **międzymózgowie:** tylko krótkie brzmienie „Dwie główne części międzymózgowia to wzgórze i podwzgórze.” (podpis struktury w kroku 4), bez zdania o przepływie informacji (kontrola §E.5);
- **wzgórze** (`role.thalamus`) i **podwzgórze** (`role.hypothalamus`) jako podpisy struktur w przekroju, bez ruchu;
- **krok 7, krople mleczanu:** barwa nie może sugerować innego układu. Proponuję jasny wariant `brain` dla kropli i chip „powiększone”. Jeśli to zbyt dwuznaczne, krok 7 odpada (jest opcją);
- **kolejność zapalania płatów (krok 2)** to porządek opisu, nie fizjologia. Podpis mówi o funkcji, a nie o kolejności, więc ruch nie sugeruje kolejności zdarzeń. Zgodne z testem zmiennej, bo zmienną jest „który płat za co odpowiada”.

„Sprawdź się”:
1. „Wskaż korę ruchową” (zakręt przedśrodkowy);
2. „Wskaż móżdżek”;
3. „Który płat wiąże się głównie z ruchem?” (czołowy).

„Jak czytać”:
- jasny punkt z bursztynową poświatą: rozkaz w drodze;
- rozjaśniony obszar kory: tu powstaje rozkaz ruchu;
- bryła w jednym kolorze: droga jako schemat, bez skali.

---

## D. Wspólne otwarte sprawy

1. **Kroki 7 (łączniki z HIIT)** są opcjonalne. Dla pokazu „wow” rekomenduję je **włączyć** (spinają gabloty z atlasem i filmem). Wymagają tylko faktów planszy, które są już `checked_agent`.
2. **Schematy-bryły** (nefron, zrazik, droga ruchowa) to własna geometria. Proporcje są umowne, a chip „schemat · bez skali” jest obowiązkowy.
3. **Barwa mleczanu w mózgu** (krok C7): do decyzji Wizualizatora (zamiennik albo rezygnacja z kroku).
