// Test reguły wyróżnika PATROL: node src/biomotion/signatures/limfatyczny.selftest.mjs (Node ≥ 22, usuwanie typów)
import { readFileSync } from 'node:fs';
import { NK_RATIO, SPLEEN_VOLUME_SPRINT, SPLEEN_SCALE_SPRINT, LOOP_S, nkRatio, nkDensity, nkDegree, keepThreshold, cellVisibility, spleenScale, cellU } from './limfatyczny_rules.ts';

let fail = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'BŁĄD'}  ${m}`); if (!c) fail++; };
const facts = JSON.parse(readFileSync(new URL('../../atlas/data/facts/limfatyczny.json', import.meta.url), 'utf8')).facts;
const fact = (id) => facts.find((f) => f.id === id);
const num = (s) => parseFloat(String(s).match(/\d+(?:[.,]\d+)?/)[0].replace(',', '.'));

// wielkości tylko z faktów checked_*
const nk = fact('limfatyczny.metric.komorki_nk_we_krwi'), nkRest = fact('limfatyczny.metric.komorki_nk_we_krwi.rest');
const sp = fact('limfatyczny.metric.objetosc_sledziony'), spRest = fact('limfatyczny.metric.objetosc_sledziony.rest');
ok(nk?.status?.startsWith('checked') && nkRest?.status?.startsWith('checked'), 'fakt komórek NK (moment i spoczynek) ma status checked_*');
ok(sp?.status?.startsWith('checked') && spRest?.status?.startsWith('checked'), 'fakt objętości śledziony (moment i spoczynek) ma status checked_*');
ok(Math.abs(num(nk.value) / num(nkRest.value) - NK_RATIO) < 1e-9, `NK_RATIO = ${NK_RATIO} = „${nk.value}” / „${nkRest.value}” (fakt)`);
ok(Math.abs(num(sp.value) / num(spRest.value) - SPLEEN_VOLUME_SPRINT) < 1e-9, `objętość śledziony ${SPLEEN_VOLUME_SPRINT} = „${sp.value}” / „${spRest.value}” (fakt)`);
ok(Math.abs(SPLEEN_SCALE_SPRINT - 0.7606) < 1e-3, `skala liniowa śledziony 0,44^(1/3) = ${SPLEEN_SCALE_SPRINT.toFixed(3)} (specyfikacja: ok. 0,76)`);

// test zmiennej: gęstość 1× → 2,8×, stopień 1 → 3, monotonicznie; tempo stałe
ok(nkRatio(0) === 1 && Math.abs(nkRatio(1) - NK_RATIO) < 1e-12, 'krotność: spoczynek 1×, moment 2,8×');
ok(Math.abs(nkDensity(1) / nkDensity(0) - NK_RATIO) < 1e-12, 'widoczna pula: moment / spoczynek = 2,8');
ok(nkDegree(0) === 1 && nkDegree(1) === 3, 'stopień (kontrakt §2): spoczynek 1, moment 3');
let mono = true;
for (let i = 1; i <= 40; i++) if (nkDensity(i / 40) < nkDensity((i - 1) / 40) || spleenScale(i / 40) > spleenScale((i - 1) / 40)) mono = false;
ok(mono, 'przejście 0→1: gęstość rośnie, śledziona maleje monotonicznie (bez skoków)');
ok(Math.abs(cellU(3, 100, 0) - cellU(3, 100, LOOP_S)) < 1e-9, `tempo obiegu stałe: okres ${LOOP_S} s niezależny od stanu`);

// równomierność (uczciwość: komórki nie wypływają z jednego miejsca, np. ze śledziony)
const pool = 400;
for (const d of [nkDensity(0), nkDensity(1)]) {
  const vis = [...Array(pool).keys()].filter((i) => cellVisibility(keepThreshold(i), d) > 0.5);
  const bins = new Array(10).fill(0);
  for (const i of vis) bins[Math.floor(cellU(i, pool, 0) * 10)]++;
  const mean = vis.length / 10;
  ok(Math.max(...bins) <= mean * 1.35 + 1 && Math.min(...bins) >= mean * 0.65 - 1, `gęstość ${d.toFixed(2)}: komórki równomiernie na całym torze (dziesiątki toru: ${bins.join('/')})`);
}
const nRest = [...Array(pool).keys()].filter((i) => cellVisibility(keepThreshold(i), nkDensity(0)) > 0.5).length;
const nSprint = [...Array(pool).keys()].filter((i) => cellVisibility(keepThreshold(i), nkDensity(1)) > 0.5).length;
ok(Math.abs(nSprint / nRest - NK_RATIO) < 0.1, `pula 400: widocznych ${nRest} → ${nSprint} (×${(nSprint / nRest).toFixed(2)})`);

console.log(fail ? `WYNIK: ${fail} błędów` : 'WYNIK: reguła PATROL OK');
process.exit(fail ? 1 : 0);
