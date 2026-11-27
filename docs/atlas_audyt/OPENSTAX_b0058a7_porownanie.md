# OpenStax A&P 2e, wersja CC BY 4.0 (b0058a7): pobranie i porównanie cytatów

Data: 2026-11-27. Pobrano za zgodą użytkownika („Tak, pobierz”, w tej sesji i przez koordynatora).

## Pobranie
- Repozytorium: `github.com/openstax/osbooks-anatomy-physiology`, commit `b0058a743bdd2cc08196abaaa7d5469970c0d80c` (2026-03-11 14:58:31 +0000).
- Klon częściowy i rzadki (`--filter=blob:none`, sparse-checkout): `LICENSE`, `collections/`, `modules/*/index.cnxml`. Bez obrazków, bez uruchamiania skryptów z repozytorium.
- Miejsce: `atlas_raw/openstax_ap2e_b0058a7/` (poza Gitem). **Rozmiar na dysku: 7,7 MB**, 198 modułów.

## Licencja i zastrzeżenie wobec AI
- `LICENSE`: „Attribution 4.0 International” (CC BY 4.0), bez „NonCommercial”. Kolekcja: `license url="http://creativecommons.org/licenses/by/4.0/"`.
- Klauzula AI: grep po „large language”, „language model”, „generative AI”, „artificial intelligence” i „LLM” w LICENSE, collections i modules nie dał **żadnego trafienia**. 20 trafień słowa „ingested” to wyłącznie znaczenie biologiczne (np. „ingested food”).
- Licencja CC BY 4.0 udzielona dla tej wersji jest nieodwołalna (sekcja 2(a)(1) CC BY 4.0).

## Porównanie cytatów
Źródło cytatów: `dyrygent/E1K3_serce_wyszukane.md` i `dyrygent/E1K3_podpisy_wyszukane.md` (wiersze z OpenStax). Skrypt normalizował tekst: tagi XML, białe znaki, cudzysłowy i myślniki.

| Wynik | Liczba |
|---|---|
| fragmenty cytatów w wierszach z OpenStax | 99 |
| zgodne dosłownie (skrypt) | 94 |
| zgodne po sprawdzeniu ręcznym | 3 (`skurcz_przedsionkow_dopelnia`: myślnik w „70–80”; `pulmonary_veins`: myślnik po znaczniku terminu; `rectus_abdominis`: komórki tabeli 11.6) |
| nie z OpenStax (cytaty StatPearls w tym samym wierszu) | 2 (`vastus_lateralis`, `d_femur`) |
| **cytaty OpenStax niezgodne z b0058a7** | **0** |

## Wniosek
Wszystkie nasze cytaty z OpenStax występują dosłownie w wersji b0058a7 na licencji CC BY 4.0. Mogą wrócić do danych z odnośnikiem do tej wersji. Atrybucja według CC BY 4.0:
- autorzy i tytuł: Betts i in., Anatomy and Physiology 2e, OpenStax;
- licencja z linkiem;
- wersja repozytorium `b0058a7`;
- informacja o zmianach: „tekst przetłumaczony i opracowany na nowo”.

Partia 3 faktów czyta wyłącznie z tego klonu.
