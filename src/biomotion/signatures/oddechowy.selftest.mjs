// Test reguły wyróżnika OBJĘTOŚĆ: node src/biomotion/signatures/oddechowy.selftest.mjs (Node ≥ 22, usuwanie typów)
import {
  RATE_PER_MIN, TIDAL_L, TI, periodAt, rateAt, tidalAt, densityAt, ventilationAt, fillAt, particleU, spreadAt,
  particleSeed, advancePhase, FULL_INSPIRATION_PHASE, R_AIRWAY_M, R_LUNG_M,
} from './oddechowy_rules.ts';

let fail = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'BŁĄD'}  ${m}`); if (!c) fail++; };
const near = (a, b, e = 0.05) => Math.abs(a - b) <= e;

// czas rzeczywisty: okres = 60 / częstość
ok(near(periodAt(0), 60 / 14) && near(periodAt(0), 4.3), 'spoczynek: 14 /min → okres 4,3 s');
ok(near(periodAt(1), 60 / 36) && near(periodAt(1), 1.7), 'koniec 45 s pracy: 36 /min → okres 1,7 s');
ok(RATE_PER_MIN[1] === 36, 'częstość w momencie = fakt „ok. 36” /min');
// liczba cząstek ∝ objętość oddechowa
ok(near(densityAt(1) / densityAt(0), 5, 1e-9), 'cząstek na wdech 5× więcej (0,5 → 2,5 L)');
ok(TIDAL_L[0] === 0.5 && TIDAL_L[1] === 2.5, 'objętość: 0,5 L → 2,5 L (środek „ok. 2–3”)');
// spójność z liczbą-bohaterem (wentylacja ok. 6 → ok. 97 L/min): rząd wielkości i kierunek
ok(ventilationAt(0) >= 5 && ventilationAt(0) <= 9, `wentylacja wynikowa w spoczynku ${ventilationAt(0).toFixed(1)} L/min (metryka: ok. 6)`);
ok(ventilationAt(1) >= 80 && ventilationAt(1) <= 110, `wentylacja wynikowa w momencie ${ventilationAt(1).toFixed(0)} L/min (metryka: ok. 97)`);
// test zmiennej: w przejściu 0→1 rośnie tylko częstość i gęstość, monotonicznie
let mono = true;
for (let i = 1; i <= 20; i++) {
  const a = (i - 1) / 20, b = i / 20;
  if (!(periodAt(b) <= periodAt(a) && densityAt(b) >= densityAt(a) && rateAt(b) >= rateAt(a) && tidalAt(b) >= tidalAt(a))) mono = false;
}
ok(mono, 'przejście 0→1: okres maleje, gęstość rośnie monotonicznie (bez skoków)');
// cykl: wdech do pełna, wydech do zera
ok(fillAt(0) === 0 && near(fillAt(TI), 1, 1e-9) && near(fillAt(0.999), 0, 1e-3), 'cykl: V = 0 na początku, 1 przy końcu wdechu, ~0 na końcu wydechu');
ok(FULL_INSPIRATION_PHASE === TI && fillAt(FULL_INSPIRATION_PHASE) === 1, 'stopklatka = pełny wdech');
let rises = true, falls = true;
for (let i = 1; i <= 40; i++) {
  const p0 = ((i - 1) / 40) * TI, p1 = (i / 40) * TI;
  if (fillAt(p1) < fillAt(p0)) rises = false;
  const q0 = TI + ((i - 1) / 40) * (1 - TI), q1 = TI + (i / 40) * (1 - TI);
  if (fillAt(q1) > fillAt(q0) + 1e-12) falls = false;
}
ok(rises && falls, 'wdech: V rośnie; wydech: V maleje');
// cząstki: przy pełnym wydechu poza drogami oddechowymi, przy pełnym wdechu wszystkie na torze
let outAll = true, inAll = true;
for (let i = 0; i < 300; i++) {
  const s = particleSeed(i);
  if (particleU(s.o, 0) >= 0) outAll = false;
  const u = particleU(s.o, 1);
  if (u < 0 || u >= 1) inAll = false;
}
ok(outAll && inAll, 'pełny wydech: 0 cząstek w drogach oddechowych; pełny wdech: wszystkie na torze');
// pula: udział aktywnych ≈ gęstość (rozkład bez skupisk)
const share = (d) => Array.from({ length: 300 }, (_, i) => particleSeed(i).keep < d).filter(Boolean).length / 300;
ok(near(share(densityAt(0)), 0.2, 0.03) && share(densityAt(1)) === 1, `aktywne: ${(share(densityAt(0)) * 100).toFixed(0)}% → 100% puli`);
// chmura w płucu
ok(spreadAt(0) === R_AIRWAY_M && near(spreadAt(1), R_LUNG_M, 1e-9) && spreadAt(0.5) === R_AIRWAY_M, 'rozrzut: wąsko w tchawicy, chmura na końcu toru');
// faza całkowana: pełny okres wraca do tej samej fazy
let ph = 0.1;
for (let k = 0; k < 100; k++) ph = advancePhase(ph, periodAt(0) / 100, 0);
ok(near(ph, 0.1, 1e-6), 'faza: po jednym okresie ten sam punkt cyklu');
console.log(fail ? `WYNIK: ${fail} błędów` : 'WYNIK: reguła OBJĘTOŚĆ OK');
process.exit(fail ? 1 : 0);
