# Ścieżka pokazu „wow” (3–5 minut)

Stan na 2026-11-27. Autor: Reżyser. Podstawa: decyzja użytkownika (p) w §7: „to na razie ma być pokazane, żeby zrobić efekt wow”. Bez kodu.

Stan wyjściowy obejrzałem na gałęzi `atlas-uklady` (`7593945`), na własnym porcie 5198, skryptem CDP:
- plansza krwionośna (po M3);
- widok 3D;
- wjazd do gabloty;
- gablota serca;
- 6 kroków filmu gabloty.

Konsola bez błędów. Zrzuty: `docs/atlas_rezyser/pokaz/dzis_1_plansza_3d_wjazd_gablota.jpg`, `dzis_2_film_gabloty_kroki.jpg`.

## 1. Zasada pokazu

**Jedna historia, jedno pytanie:** *„Dokąd płynie krew, gdy mięśnie ciężko pracują, i co robi wtedy serce?”*
Widz przechodzi od płaskiej planszy do wnętrza bijącego serca i z powrotem do ciała, a na końcu wpada do filmu. Każde „wow” niesie fakt: przepływ, zastawki, impuls, ×4–5.

Kolejność według polecenia: **plansza → 3D → gablota → film**. Prowadzi osoba z myszką; widz patrzy i odpowiada na jedno pytanie „przewidź”.

## 2. Scenariusz minuta po minucie

| Czas | Ekran | Co kliknąć | Co mówi ekran (napis lub liczba) | Co powiedzieć (prowadzący, opcjonalnie) | „Wow” |
|---|---|---|---|---|---|
| 0:00–0:15 | ekran startowy BIOGENESIS | „Atlas układów”, potem w menu „Krwionośny” | tytuł planszy i pytanie „Dokąd płynie krew, gdy mięśnie ciężko pracują?” | „Zacznijmy od pytania.” | kadr-plakat: całe ciało w studiu |
| 0:15–0:40 | plansza 2D, Spoczynek | „Sprawdź się”: widz odpowiada ↑/↓ (np. jelita) | liczba-bohater: „udział mięśni w przepływie krwi: poniżej 20%” | „Jak myślisz: do jelit płynie wtedy więcej czy mniej krwi?” | przewidywanie angażuje widza |
| 0:40–1:00 | plansza 2D | „Koniec 45 s pracy”, potem „Co się zmieniło” | „poniżej 20 → ok. 80% rzutu serca”; w kolorze zostaje tylko to, co się zmieniło | „Cztery piąte krwi idzie do mięśni.” | jedna liczba, jedna zmiana |
| 1:00–1:30 | „Obróć w 3D” | przeciągnąć w poziomie (przód → bok), wrócić na przód | strumień w naczyniach (ROZDZIAŁ): nogi jasne i szybkie, jelita przygaszone | „Tak to wygląda w ciele.” | ruch krwi w 3D (po scaleniu M6) |
| 1:30–1:45 | widok 3D | „Gablota: serce ›” | wjazd kamery, ciało gaśnie, okno wokół serca | — (cisza) | **moment 1**: wejście w ciało bez cięcia |
| 1:45–2:15 | gablota, „Zwiedzaj” | najechać lewą komorę, potem zastawkę aortalną | nazwy struktur na ciemnym tle; reszta przygaszona | „Tu jest pompa całego ciała.” | prawdziwe serce w przekroju |
| 2:15–3:30 | gablota, „Jak to działa” | „Dalej” przez kroki 1, 2, 4, 5 (3 i 6 można pominąć) | krok 1: krwinki dwiema drogami; krok 2: zastawki; krok 4: impuls z węzła; krok 5: tempo sprintu i liczby (ok. 60 → do ok. 190/min; ok. 5 → 20–25 L/min) | „Serce samo wytwarza impuls.” / „W sprincie bije szybciej i mocniej.” | **moment 2**: impuls rodzi się w sercu i uruchamia skurcz |
| 3:30–3:50 | wyjazd z gabloty | „Wróć do widoku krwionośnego ›” (krok 6) | odjazd kamery do ciała; strumień do nóg | „I ta krew trafia tutaj.” | domknięcie pętli |
| 3:50–4:30 | film, akt III | „Zobacz w filmie” (szlif S8) albo skrót klawiszowy do aktu III | tunel krwiobiegu z krwinkami, napis filmu | — | **moment 3**: lot w naczyniu |
| 4:30–5:00 | koniec | `Esc` albo powrót do atlasu | ekran atlasu z menu 12 układów | „Tak samo działa 11 innych układów i gabloty nerki, wątroby i mózgu.” | obietnica reszty |

Wersja **3-minutowa**: pominąć 0:15–0:40 (przewidywanie) i 1:45–2:15 (Zwiedzaj), a w filmie gabloty pokazać kroki 1, 4 i 5.

## 3. Szlify, które dadzą „wow” (kolejność według zysku i kosztu)

Koszt: **S** to do pół dnia jednego agenta, **M** około dnia, **L** więcej. Niepewność wynika z tego, że nie widziałem kodu tych miejsc, tylko zachowanie na zrzutach.

| # | Szlif | Co dziś (zrzut) | Co zrobić | Kto | Koszt |
|---|---|---|---|---|---|
| S1 | **Gablota na pełnym ekranie** | gablota jest wciśnięta między menu układów a panel planszy; scena zajmuje ok. 40% szerokości (`dzis_1`, prawy dolny) | w gablocie chować menu układów i panel planszy; scena ok. 70% szerokości, panel gabloty po prawej | integrator (rama) + Wizualizator | S |
| S2 | **Kadr narządu z marginesem** | serce dotyka górnej i lewej krawędzi, aorta ucięta | pierwsze ujęcie gabloty: narząd w ≤ 80% wysokości kadru, środek masy w środku kadru | Wizualizator (`shots.json`) | S |
| S3 | **Wjazd bez „siatki”** | w połowie wjazdu widać grubą siatkę ditheringu i rozmyte rury (`dzis_1`, lewy dolny) | szum niebieski albo przesuwany wzór zamiast stałej siatki Bayera; wcześniejsze okno kuliste; mgła w kolorze tła na końcu wjazdu | Wizualizator (`ScaleTransition`, `OrganDive`) | M |
| S4 | **Napis kroku przy scenie** | tekst kroku stoi w wąskiej kolumnie; krok 4 ma 7 linii (`dzis_2`) | napis kroku pod sceną w belce jak w filmie (najwyżej 2 linie widoczne, reszta w „Więcej”); w kolumnie tylko numer kroku i przyciski. Treść faktu bez zmian | integrator + Wizualizator | S–M |
| S5 | **Dźwięk serca** | cisza | w gablocie bicie serca (WebAudio, bez plików) w tempie z `BioClock`, czyli z faktu tętna; ciche tło z motywu aktu III filmu; przycisk wyciszenia, start po pierwszym kliknięciu | Wizualizator albo agent dźwięku | M |
| S6 | **Most do filmu** | jedyne przejście to „← Podróż filmowa” | „Zobacz w filmie: akt III” w gablocie serca i na planszy krwionośnej: głęboki link do aktu i sekundy, zasłona w kolorze aktu (plan Reżysera §4.7) | agent filmu (`src/main.tsx`, chip aktu) | M |
| S7 | **Tryb prezentera** | prowadzący szuka przycisków | `#pokaz`: ten sam atlas, ale klawisz → przechodzi do następnego kroku ścieżki z §2; podpowiedzi techniczne ukryte („Sprint HIIT · zmiana w panelu obok lub klawiszem S”, „Przeciągnij w poziomie…”) | integrator | M |
| S8 | **ROZDZIAŁ w 3D scalony** | w 3D dziś nieruchome rury | scalić pilota M6 (krwionośny), bo bez tego punkt 1:00–1:30 nie robi wrażenia | agent krwionośny, Dyrygent | (w toku) |
| S9 | **Przełącznik jakości „Pokaz”** | — | na mocnym komputerze poziom High (MSAA, SSAO, sheen, więcej krwinek); na UHD Low | Wizualizator (`quality`) | S |
| S10 | **Przejście plansza 2D → 3D** | twarde cięcie | 0,6 s przenikania: render 2D gaśnie, a canvas 3D w tym samym kadrze się pojawia (kamera przodu ma te same parametry co plansza) | Wizualizator | M |
| S11 | **Słowa przycisków gabloty** | „Ściany: mięsień”, „Przekrój wł.” | „Ściany serca”, „Przekrój: włączony” | Wizualizator | S |
| S12 | **Wczytywanie bez pustego ekranu** | pierwsze 3D bywa wolne | pasek postępu z rozmiarem pliku; przed pokazem otworzyć raz każdy widok (rozgrzewka pamięci podręcznej) | integrator | S |
| S13 | **Wygląd filmu (decyzja użytkownika)** | film ma połysk i niebieskie nerwy | pokazać akt III w macie atlasu i z bursztynowymi nerwami (nagranie M4 już jest); decyzja użytkownika | użytkownik | — |

**Minimum na pierwszy pokaz:** S1, S2, S4, S8, S11 (wszystkie S albo w toku). **Największe „wow” za rozsądny koszt:** S3, S5, S6.

## 4. Przygotowanie sprzętu (lista przed pokazem)

1. Komputer z kartą dedykowaną (poziom High). Na Intel UHD działa Low (≥ 50 FPS według pomiarów M2–M6), ale „wow” jest mniejsze.
2. Przeglądarka Chrome na pełnym ekranie (F11), powiększenie 100%, rozdzielczość ≥ 1440×900.
3. Dźwięk włączony (gdy będzie S5), wyciszone powiadomienia systemu.
4. Rozgrzewka: 2 minuty wcześniej przejść całą ścieżkę raz, żeby modele i shadery były w pamięci (pierwsze wczytanie 3D bywa wolne).
5. Zapas: nagranie ekranu całej ścieżki (headless albo OBS) na wypadek awarii sprzętu.

## 5. Co jeszcze może zrobić „wow” po pierwszym pokazie

- **Gablota mózgu** (scenariusz `M8_SCENARIUSZE_GABLOT.md` §C): decyzja „sprint” w korze ruchowej → impuls w dół → nerw do nogi (łączy się z IMPULSEM i aktem 2).
- **Przewodnik „Jeden interwał”** (`ATLAS_REZYSER_PLAN.md`): 90 s ciała w sprincie z dźwiękiem serca i oddechu.
- **Nerka i wątroba** jako druga ścieżka pokazu: „co się dzieje z jedzeniem i wodą w sprincie”.
