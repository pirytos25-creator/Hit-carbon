// Test reguły wyróżnika MAGAZYN: node src/biomotion/signatures/pokarmowy.selftest.mjs (Node ≥ 22, usuwanie typów)
import {
  DROP_TRACKS, PORTAL_TRACKS, PERIOD_S, byDegree, degreeStep, dropDegree, dropDensity, glucoseRatio, keep,
  liverFlow, portalBrightness, portalDegree,
} from './pokarmowy_rules.ts';

let fail = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'BŁĄD'}  ${m}`); if (!c) fail++; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// fakty: tempo glukozy 1× → 4–6× (środek 5×), przepływ przez wątrobę 1,6 → 0,4 L/min
ok(glucoseRatio(0) === 1 && glucoseRatio(1) === 5, 'tempo oddawania glukozy: 1× → 5× (środek przedziału 4–6× z faktu)');
ok(glucoseRatio(1) >= 4 && glucoseRatio(1) <= 6, 'moment mieści się w przedziale faktu 4–6×');
ok(degreeStep(dropDegree(0)) === 1 && degreeStep(dropDegree(1)) === 3, 'krople: stopień 1 → 3');
ok(near(dropDensity(1) / dropDensity(0), 5), 'gęstość kropli w momencie 5× większa niż w spoczynku');
ok(near(liverFlow(0), 1.6) && near(liverFlow(1), 0.4), 'przepływ przez wątrobę 1,6 → 0,4 L/min');
ok(degreeStep(portalDegree(0)) === 3 && degreeStep(portalDegree(1)) === 1, 'strumień wrotny: stopień 3 → 1');
ok(near(portalBrightness(0) / portalBrightness(1), 4), 'jasność strumienia wrotnego ok. 4× mniejsza w momencie (∝ przepływ)');
// test zmiennej: monotonicznie w przejściu, bez skoków
let mono = true;
for (let i = 1; i <= 20; i++) {
  const a = (i - 1) / 20, b = i / 20;
  if (!(dropDensity(b) >= dropDensity(a) && byDegree(PERIOD_S, dropDegree(b)) <= byDegree(PERIOD_S, dropDegree(a)) && portalBrightness(b) <= portalBrightness(a))) mono = false;
}
ok(mono, 'przejście 0→1: gęstość kropli rośnie, okres pętli maleje, jasność wrotna maleje monotonicznie');
ok(byDegree(PERIOD_S, 1) === 2.6 && byDegree(PERIOD_S, 3) === 1.0, 'okresy pętli 2,6 s (spoczynek) i 1,0 s (moment)');
// rozproszenie puli: przy gęstości 0,2 widać ok. 1/5 kropli
const pool = 600;
let vis = 0;
for (let i = 0; i < pool; i++) if (keep(i) < dropDensity(0)) vis++;
ok(Math.abs(vis / pool - 0.2) < 0.01, `spoczynek: widoczne ${vis}/${pool} kropli (ok. 1/5 puli)`);
ok(DROP_TRACKS.length === 4 && PORTAL_TRACKS.length === 2, 'tory: 4 kropli glukozy, 2 strumienia wrotnego');
console.log(fail ? `WYNIK: ${fail} błędów` : 'WYNIK: reguła MAGAZYN OK');
process.exit(fail ? 1 : 0);
