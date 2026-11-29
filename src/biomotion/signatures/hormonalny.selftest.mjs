// Test reguły wyróżnika NADAWCA → ODBIORCA: node src/biomotion/signatures/hormonalny.selftest.mjs (Node ≥ 22, usuwanie typów)
import { readFileSync } from 'node:fs';
import {
  BLOOD_PERIOD_S, BLOOD_WAVE_M, DROP_SPACING_M, ENDO_TRACKS, GLOW_PEAK, counterText, degreeStep, dropSpacingM, dropSpeedMS, glowFor,
} from './hormonalny_rules.ts';
import { PERIOD_S } from './krwionosny_rules.ts';

let fail = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'BŁĄD'}  ${m}`); if (!c) fail++; };

// fakty: tylko checked, wartości jak w pliku faktów
const facts = JSON.parse(readFileSync(new URL('../../atlas/data/facts/hormonalny.json', import.meta.url), 'utf8')).facts;
const f = (id) => facts.find((x) => x.id === id);
const adr = f('hormonalny.metric.adrenalina_we_krwi'), adrRest = f('hormonalny.metric.adrenalina_we_krwi.rest');
ok(adr?.status === 'checked_agent' && adrRest?.status === 'checked_agent', 'fakt adrenaliny (spoczynek i moment) ma status checked_agent');
ok(counterText(adrRest?.value) === '1×' && counterText(adr?.value) === 'ponad 12×', `licznik z faktu: „${counterText(adrRest?.value)}” → „${counterText(adr?.value)}”`);

// kierunek: więcej adrenaliny = gęściej (stopień 1 → 3), gęstość ograniczona do 4×
ok(degreeStep(0) === 1 && degreeStep(1) === 3, 'stopień gęstości 1 → 3');
ok(Math.abs(dropSpacingM(0) / dropSpacingM(1) - 4) < 1e-9, 'gęstość kropli 1× → 4× (ograniczenie stopnia 3, chip „ilustracja”)');
let mono = true;
for (let i = 1; i <= 20; i++) {
  const a = (i - 1) / 20, b = i / 20;
  if (!(dropSpacingM(b) <= dropSpacingM(a) && dropSpeedMS(b) >= dropSpeedMS(a))) mono = false;
}
ok(mono, 'przejście 0 → 1: odstęp maleje, prędkość rośnie monotonicznie (bez skoków)');

// prędkość = skala krwi z ROZDZIAŁU, wolniej niż impuls nerwowy (0,8 m/s)
ok(BLOOD_PERIOD_S.every((v, i) => v === PERIOD_S[i]), 'okresy fali krwi takie same jak w krwionosny_rules.ts (2,6 / 1,6 / 1,0 s)');
const ks = readFileSync(new URL('./krwionosny.ts', import.meta.url), 'utf8').match(/const WAVE_M = ([\d.]+)/);
ok(ks && Number(ks[1]) === BLOOD_WAVE_M, `długość fali krwi taka sama jak WAVE_M w krwionosny.ts (${BLOOD_WAVE_M} m)`);
ok(dropSpeedMS(1) < 0.8 && dropSpeedMS(0) < dropSpeedMS(1), `hormon płynie z krwią: ${dropSpeedMS(0).toFixed(3)} → ${dropSpeedMS(1).toFixed(3)} m/s, wolniej niż impuls (0,8 m/s)`);

// odbiorca: rozbłysk zanika do zera, nie przekracza szczytu
ok(glowFor(0) === GLOW_PEAK && glowFor(10) === 0 && glowFor(0.3) < GLOW_PEAK, 'rozbłysk odbiorcy: szczyt przy dopłynięciu, potem zanik');

// tory istnieją w flows3d.json planszy
const flows = JSON.parse(readFileSync(new URL('../../../public/atlas/hormonalny/flows3d.json', import.meta.url), 'utf8')).flows.map((x) => x.id);
ok(ENDO_TRACKS.every((t) => flows.includes(t)), `tory wyróżnika w flows3d.json: ${ENDO_TRACKS.join(', ')}`);

// budżet kropli: Low ≤ 150, High ≤ 500 przy łącznej długości torów
const pts = JSON.parse(readFileSync(new URL('../../../public/atlas/hormonalny/flows3d.json', import.meta.url), 'utf8')).flows
  .filter((x) => ENDO_TRACKS.includes(x.id)).map((x) => x.points);
const len = pts.reduce((s, p) => s + p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1], q[2] - p[i][2]), 0), 0);
const nSprint = Math.ceil(len / DROP_SPACING_M[2]);
ok(nSprint <= 150, `kropli w sprincie na wszystkich torach: ${nSprint} (tory ${len.toFixed(2)} m; Low ≤ 150)`);

console.log(fail ? `WYNIK: ${fail} błędów` : 'WYNIK: reguła NADAWCA → ODBIORCA OK');
process.exit(fail ? 1 : 0);
