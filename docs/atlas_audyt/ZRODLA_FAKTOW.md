## Rekomendacja dla Dyrygenta: źródła faktów

*To analiza techniczna, nie porada prawna.*

### 1. Werdykt: OpenStax
- **Wstrzymanie było konieczne.** Aktualne A&P 2e na openstax.org jest na **CC BY-NC-SA 4.0** (przedmowa, commit fdfa6e2 z 19.03.2026). Stopka dodaje: „may not be used in the training of large language models or otherwise be ingested into large language models…” bez pisemnej zgody.
- **Ustalenie obalone, odrzucam je.** Pierwsze wydanie (webview) nie jest „komercyjne i bez zakazu AI”. Strona wymaga zgody na użytek komercyjny i ma tę samą klauzulę AI.
- **Bezpieczny wariant:** lokalny klon repozytorium GitHub openstax/osbooks-anatomy-physiology na commicie **b0058a7** (11.03.2026). To ostatni commit przed zmianą licencji: LICENSE i collection.xml to CC BY 4.0, a licencja jest nieodwołalna. Na snapshocie 6c4f0f5 w 198 modułach nie znaleziono klauzuli AI. Dla b0058a7 trzeba to jeszcze sprawdzić. Alternatywa: wniosek przez formularz Content Reuse Request.

### 2. Zalecane źródła (w tej kolejności)
1. **OpenStax A&P 2e, snapshot b0058a7**: CC BY 4.0, w plikach brak warunków AI. Źródło główne dla nerki, wątroby, mózgu, naczyń włosowatych i kory ruchowej.
2. **Open Oregon A&P 1e**: CC BY-SA 4.0, potwierdzone. Warunków AI ani robots.txt nie dało się sprawdzić. Źródło drugie, czytane z oficjalnego PDF/EPUB.
3. **Wikipedia**: CC BY-SA 4.0, regulamin dopuszcza użytek komercyjny, brak zakazu AI. Tylko do sprawdzania krzyżowego, z permalinkiem (oldid).
4. **Wikibooks Human Physiology**: licencja jak wyżej. Pomocniczo, bo znaleziono błąd merytoryczny.
5. **ZPE**: terminologia i zakres zgodny z podstawą programową. Nie przeszło drugiej weryfikacji, a licencja tekstu głównego jest nieznana.

### 3. Odrzucone
- **openstax.org (1e i 2e, webview i PDF):** licencja NC i klauzula „ingested”.
- **Open Oregon 2e:** licencja NC-SA.
- **LibreTexts:** licencje zwykle NC, każdą stronę trzeba by sprawdzać osobno.
- **Bartleby:** serwis zamknięty.
- **Wolne Lektury:** nie zawierają anatomii.
- **BCcampus/Douglas:** blokada 401/403 i niejasny zapis use=reference. Do czasu pisemnego potwierdzenia nie używać.

### 4. Procedura dla agentów
1. Czytać tylko z lokalnego klonu na b0058a7 (`modules/*/index.cnxml`), **nie** z openstax.org.
2. W dokumentacji wewnętrznej zapisywać: dosłowny cytat, ID modułu, SHA commitu, datę, URL w GitHub i drugie źródło potwierdzające.
3. W produkcie pisać zdanie od nowa: przenosić fakt, nie strukturę oryginału. Przy bliskiej parafrazie źródeł BY-SA powstaje obowiązek ShareAlike.
4. Podpis w produkcie: „Na podstawie: Betts i in., *Anatomy and Physiology 2e*, OpenStax, CC BY 4.0 (wersja repozytorium b0058a7), tekst opracowany na nowo”, plus link do licencji. Nazwy i logo OpenStax wolno użyć tylko w tym podpisie.
5. Ilustracji nie przenosić bez sprawdzenia licencji każdej z osobna (np. „credit: …/flickr”).
6. Pobierać z Wikimedii z małym ruchem i poprawnym User-Agent.
7. Treści z wersji po 19.03.2026 nie trafiają do produktu.

### 5. Co jest niepewne
- Czy klauzulę AI na b0058a7 jest czysta (do sprawdzenia grepem jak dla 6c4f0f5).
- Ryzyko w relacji z OpenStax mimo licencji CC BY. Skuteczność warunków strony typu browsewrap (prawo Teksasu).
- Regulamin i robots.txt Open Oregon. Cytat „Images… CC BY” oraz daty rewizji i archiwizacji nie są potwierdzone.
- Licencja tekstu głównego lekcji ZPE (zapytać ORE) i zapis regulaminu „wyłącznie do celów edukacyjnych”.
- Gdzie przebiega granica między przeniesieniem faktu a utworem zależnym (ShareAlike). To powinien ocenić prawnik przed sprzedażą.
- PMC: licencję trzeba sprawdzać dla każdego artykułu. Gray 1918: status w UE.

---
## Weryfikacja
- [potwierdzone] OpenStax: Poprawka do rekomendacji (ii) i do wymienionego tam minusa.

Snapshot z 2022 r. nie jest ostatnią wersją na CC BY. Ostatni commit przed zmianą licencji to b0058a743bdd2cc08196abaaa7d5469970c0d80c z 2026-03-11T14:58:31Z, czyli rodzic fdfa6e2. W nim:
- LICENSE to "Attribution 4.0 International";
- col
- [potwierdzone] A&P 2e, repozytorium GitHub, snapshot sprzed zmiany licencji (tag 6c4f0f5, 19.09.2022): Ustalenie się potwierdza, ale trzeba je uzupełnić o kilka zastrzeżeń:
(a) Licencja CC BY wymaga uznania autorstwa. Przedmowa wymaga "provide attribution to OpenStax and its content contributors". Każdy odnośnik do źródła powinien więc zawierać tytuł, autorów i OpenStax, link do licencji CC BY 4.0 or
- [obalone] OpenStax Anatomy and Physiology (1. wydanie, wycofane): Według obecnych oficjalnych zapisów na stronie OpenStax to wydanie nie spełnia kryteriów (1) i (2). Tekst przy książce podaje warunki faktycznie niekomercyjne z wymogiem tych samych warunków (ShareAlike), mimo linku do CC BY 4.0. Stopka witryny podaje CC BY-NC-SA 4.0. Użytek komercyjny wymaga zgody 
- [potwierdzone] Creative Commons: CC BY 4.0 Legal Code + FAQ (dodatkowe ograniczenia): Trzy zastrzeżenia, które warto zapisać w ustaleniu.

(a) Cytat z FAQ jest wyrwany z kontekstu i tak naprawdę ostrzega. Zdanie tuż przed nim brzmi: "your terms of use may apply to visitors to that website". Regulamin strony, na której leży podręcznik CC BY, może więc nadal wiązać nas jako umowa, jeśl
- [potwierdzone] Open Oregon State – Anatomy & Physiology, wydanie 1e (Biga i in., 2019, rewizja 2022, zarchiwizowane 10/2026): Rdzeń się zgadza (CC BY-SA 4.0, użytek komercyjny dozwolony). Trzeba jednak poprawić kilka rzeczy.

(a) Nie znalazłem zdania „Images, from Anatomy & Physiology by OpenStax, are licensed under CC BY except where otherwise noted” na sprawdzonych stronach, czyli na stronie głównej i na stronie licencji
- [potwierdzone] Wikibooks „Human Physiology”: Rdzeń ustalenia się zgadza. Uzupełnienia i doprecyzowania:

(a) Stopka strony podaje tylko CC BY-SA 4.0. GFDL wynika z regulaminu, a nie ze strony. Regulamin ostrzega, że tekst zaimportowany z zewnątrz może być "under a compatible CC BY-SA license but not GFDL" i trzeba wtedy sprawdzić stopkę, histo
- [potwierdzone] Wikipedia (angielska/polska): To uzupełnienia, nie obalenie.

(a) ShareAlike. Strona pl.wikipedia podaje, że „dzieła, w których są wykorzystane, muszą same być objęte licencją CC BY-SA 4.0”. Sama parafraza nie musi wystarczyć. Jeśli zdanie w produkcie jest bliską przeróbką tekstu z Wikipedii, czyli opracowaniem, to te zdania trz
