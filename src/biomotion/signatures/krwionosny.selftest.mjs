// Test reguły wyróżnika ROZDZIAŁ: node src/biomotion/signatures/krwionosny.selftest.mjs (Node ≥ 22, usuwanie typów)
import { ROZDZIAL_DEGREES, PERIOD_S, WHITE_MIX, CELL_DENSITY, degreeAt, degreeStep, byDegree, changedTrack } from './krwionosny_rules.ts';

let fail = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'BŁĄD'}  ${m}`); if (!c) fail++; };
// kierunek z faktów: nogi rosną, jelita maleją, mózg bez zmiany
ok(degreeStep('artery_leg', 0) === 1 && degreeStep('artery_leg', 1) === 3, 'nogi (tętnice): stopień 1 → 3 (mięśnie poniżej 20% → ok. 80% rzutu serca)');
ok(degreeStep('vein_leg', 0) === 1 && degreeStep('vein_leg', 1) === 3, 'nogi (żyły głębokie): stopień 1 → 3');
ok(degreeStep('artery_gut', 0) === 2 && degreeStep('artery_gut', 1) === 1, 'jelita: stopień 2 → 1 (naczynia trzewne się zwężają)');
ok(degreeStep('artery_head', 0) === 2 && degreeStep('artery_head', 1) === 2, 'mózg: stopień 2 → 2 (przepływ prawie stały)');
// test zmiennej: przy wyższym stopniu krótszy okres, jaśniej, gęściej; monotonicznie w przejściu
let mono = true;
for (let i = 1; i <= 20; i++) {
  const a = degreeAt('artery_leg', (i - 1) / 20), b = degreeAt('artery_leg', i / 20);
  if (!(byDegree(PERIOD_S, b) <= byDegree(PERIOD_S, a) && byDegree(WHITE_MIX, b) >= byDegree(WHITE_MIX, a) && byDegree(CELL_DENSITY, b) >= byDegree(CELL_DENSITY, a))) mono = false;
}
ok(mono, 'przejście 0→1 na nogach: okres maleje, jasność i gęstość rosną monotonicznie (bez skoków)');
ok(byDegree(PERIOD_S, 1) === 2.6 && byDegree(PERIOD_S, 2) === 1.6 && byDegree(PERIOD_S, 3) === 1.0, 'okresy 2,6 / 1,6 / 1,0 s (karta §3.1)');
ok(byDegree(CELL_DENSITY, 3) / byDegree(CELL_DENSITY, 1) === 4, 'gęstość krwinek 1× → 4×');
ok(changedTrack('artery_leg') && changedTrack('artery_gut') && !changedTrack('artery_head'), '„Co się zmieniło”: nogi i jelita w pełnym kolorze, mózg wygaszony');
ok(Object.keys(ROZDZIAL_DEGREES).length === 4, 'cztery tory wyróżnika');
console.log(fail ? `WYNIK: ${fail} błędów` : 'WYNIK: reguła ROZDZIAŁ OK');
process.exit(fail ? 1 : 0);
