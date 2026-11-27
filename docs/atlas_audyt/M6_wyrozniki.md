# Audyt Dyrygenta: M6, rama i pilot 4 wyróżników

Data: 2026-11-27. Scalenia do `atlas-uklady`:
- rama (`75666a2`, `555ae67`, `e4b4312`);
- host 3D (`70f9b04`);
- rama bez strzałek przy wyróżniku (`7f7bbcd`, commit integratora `982ae8d`);
- wyróżniki: kostny `39711a3`, skóra `9652d16`, krwionośny `21f6779`, nerwowy `86782cb` (ostatni merge `c8f103f`).

## Werdykt: **M6 ZALICZONY**

| Wyróżnik | Co się rusza i z jakiej zmiennej | Koszt Low (UHD) |
|---|---|---|
| kostny KONSTRUKCJA | fala obciążenia w kościach nogi podporowej. Czas z kontaktu stopy, szczyt z czasu szczytu nacisku (fakty), „ok. 2,5–2,7 × masa ciała”; „zwolnione ×4”; przerwa umowna | 0,05 ms |
| skóra CIEPŁO | krew w żyłach skóry: najpierw spadek (zwężenie na starcie), potem wzrost; pot czoło:dłoń 14:1 z faktu, reszta „ilustracja” | 0,49 ms |
| krwionośny ROZDZIAŁ | strumień w naczyniach (stopnie z factIds, „ilustracja”); w zbliżeniu krwinki 3D, v ~ 1/r²; tory żyłami głębokimi i `artery_gut` | 0,2 ms |
| nerwowy IMPULS | pakiety impulsu, odstęp ∝ 1/f z faktów (8,5 → 30 Hz); świecenie po prawdziwej rurze nerwu (koncepcja z NeuroAtlasu, kod własny); prędkość poglądowa | 0,07–0,42 ms |

**Rama:**
- lokalizator, chip skali, „Co się zmieniło” (najwyżej 4 struktury);
- „Sprawdź się” (12 pytań po trzech kontrolach);
- przy aktywnym wyróżniku brak strzałek, strzałki tylko w legendzie.

**Testy Dyrygenta po scaleniu:**
- build 0, tsc 0, `check:atlas` 0, `check:atlas3d` 0, selftest 0;
- headless CDP na zbudowanej wersji: 4 plansze w 2D (moment wysiłku) i 3D, wszystkie się otwierają, 0 strzałek, konsola bez błędów.

## Uwagi na M9 (szlif pod pokaz)
- Impuls w 3D jest za słaby wizualnie, a fala kostnego w 3D też subtelna. Wzmocnić świecenie lub kontrast na pokaz.
- Krwionośny: ponowny eksport `flows3d.json` z torami `vein_leg` i `artery_gut` oraz dithering ścian w zbliżeniu. Zlecone Wizualizatorowi.
- Kostny: chip „przerwa umowna” wymaga szóstego chipu w typie (integrator).
- `check:licencje`: brak wpisów rejestru dla plików gabloty serca (integrator; ML wstrzymany, ale strażnik ma być zielony).
- Etykieta nerwu udowego („Czworogłowy prostuje kolano”) zostanie podmieniona przy wpisie partii 3a („nerw przedniej strony kończyny dolnej”).
