// Test reguły wyróżnika DŁUGI CZAS: node src/biomotion/signatures/rozrodczy.selftest.mjs (Node ≥ 22, usuwanie typów)
import { readFileSync } from 'node:fs';
import { glowEnvelope, GLOW_SEC, PLAY_EVENT } from './rozrodczy.ts';

let fail = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'BŁĄD'}  ${m}`); if (!c) fail++; };

// jedno rozjaśnienie, potem stop: obwiednia 0 przed startem i po GLOW_SEC (brak pętli)
ok(glowEnvelope(0) === 0 && glowEnvelope(-1) === 0, 'przed startem: 0');
ok(glowEnvelope(0.8) === 1, 'szczyt w środku rozjaśnienia: 1');
ok([GLOW_SEC, GLOW_SEC + 0.1, GLOW_SEC + 5, GLOW_SEC * 3 + 0.8].every((t) => glowEnvelope(t) === 0), 'po rozjaśnieniu: 0 (bez pętli)');
let mono = true;
for (let i = 1; i <= 20; i++) if (glowEnvelope((0.5 * i) / 20) < glowEnvelope((0.5 * (i - 1)) / 20)) mono = false;
for (let i = 1; i <= 20; i++) if (glowEnvelope(1.1 + (1.3 * i) / 20) > glowEnvelope(1.1 + (1.3 * (i - 1)) / 20)) mono = false;
ok(mono, 'narastanie i gaśnięcie monotoniczne (bez migotania)');
ok(PLAY_EVENT === 'atlas:signature-play', 'zdarzenie „pokaż” wspólne dla 2D i 3D');

// test zmiennej: wyróżnik opiera się tylko na sprawdzonych faktach planszy
const facts = JSON.parse(readFileSync(new URL('../../atlas/data/facts/rozrodczy.json', import.meta.url), 'utf-8')).facts;
const plate = readFileSync(new URL('../../atlas/plates/rozrodczy.ts', import.meta.url), 'utf-8');
const ids = [...plate.matchAll(/'(rozrodczy\.metric\.[a-z_]+)'/g)].map((m) => m[1]);
ok(ids.length === 2, `signature.variable.factIds: ${ids.length} fakty`);
for (const id of ids) {
  const f = facts.find((x) => x.id === id);
  ok(!!f && f.status.startsWith('checked'), `${id}: status ${f?.status}`);
}
const t = facts.find((x) => x.id === ids[0]);
ok(/zaraz po/.test(t.measuredAt) && /12 h/.test(t.measuredAt), 'oś czasu: „zaraz po” i „12 h” z measuredAt testosteronu');
const r = facts.find((x) => x.id === ids[1]);
ok(/tygodnie/.test(r.measuredAt), 'oś czasu: „tygodnie” z measuredAt REDs');

console.log(fail ? `WYNIK: ${fail} błędów` : 'WYNIK: reguła DŁUGI CZAS OK');
process.exit(fail ? 1 : 0);
