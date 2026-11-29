/**
 * E1-K3 partia 3a: potwierdzenie 47 opisów plansz cytatami z OpenStax A&P 2e (wersja repozytorium b0058a7, CC BY 4.0).
 * Wejście (notatki zespołu, poza repozytorium):
 *  - dyrygent/E1K3_partia3a_wyszukane.md: id, proponowany tekst, cytat „…” […] „…”, moduł(y), sekcja, rozdz.sekcja;
 *  - dyrygent/E1K3_partia3a_kontrola.md: werdykty rundy 1 i 2 oraz trzecia kontrola Dyrygenta (49 zatwierdzonych:
 *    47 rekordów danych + twierdzenia B1 i B2, które nie są rekordami danych).
 * Rekord zatwierdzony: textPl według kontroli, status checked_agent, provenance textbook_consensus, accessMode
 * full_text, quote, locator, url (moduł w repozytorium na b0058a7), referenceIds [openstax_ap2e_b0058a7].
 * 15 wierszy BRAK: treść i status bez zmian, tylko provenanceNote zapisuje wynik (brak w podręczniku).
 * Przed zapisem każdy fragment cytatu jest sprawdzany jako podciąg modułu w lokalnym klonie (tagi usunięte, encje
 * rozwinięte, białe znaki zwinięte). Idempotentny.
 * Uruchomienie: node scripts/atlas_k3_partia3a.mjs <folder notatek …/local_522be64d-…> <klon atlas_raw/openstax_ap2e_b0058a7>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [notes, clone] = process.argv.slice(2);
if (!notes || !clone) throw new Error('podaj folder notatek i ścieżkę klonu OpenStax b0058a7');
const W = readFileSync(join(notes, 'dyrygent/E1K3_partia3a_wyszukane.md'), 'utf-8').replace(/\r\n/g, '\n');
const cells = (l) => l.replace(/^\| /, '').replace(/ \|$/, '').split(' | ').map((x) => x.trim());
const rows = new Map(W.split('\n').filter((l) => /^\| [a-z]+\.(role|summary|metric)\./.test(l)).map(cells).map((c) => [c[0], c]));
const frags = (cell) => [...cell.matchAll(/„([^”]+)”/g)].map((m) => m[1]);

// Brzmienia ostateczne (kontrola rundy 1, runda 2 i trzecia kontrola Dyrygenta) i cytaty dodane w kontroli.
const KEEP = 'keep'; // OK „bez zmian”: obecny textPl zostaje
const PROPOSED = 'proposed'; // CZĘŚCIOWO + OK: tekst proponowany wyszukiwacza
const T = {
  'nerwowy.role.lumbar_plexus.sprint': PROPOSED,
  'nerwowy.role.femoral.sprint': {
    text: 'Nerw przedniej strony kończyny dolnej; wychodzi ze splotu lędźwiowego',
    quote: ['systemic nerve of the anterior leg that arises from the lumbar plexus'],
    modules: [['m46553', '13.4 The Peripheral Nervous System › Key Terms (glosariusz)']],
  },
  'nerwowy.role.motor_cortex.sprint': { text: 'Pobudza neurony rdzenia kręgowego, by wywołać skurcz mięśni szkieletowych; ma m.in. pole dla mięśni stóp i podudzi' },
  'nerwowy.role.spinal_cord.sprint': KEEP,
  'nerwowy.role.cauda_equina.sprint': PROPOSED,
  'nerwowy.role.spinal_cord.rest': PROPOSED,
  'nerwowy.role.cauda_equina.rest': PROPOSED,
  'rozrodczy.summary.rest': PROPOSED,
  'wydalniczy.summary.rest': {
    text: 'W spoczynku nerki dostają około jednej piątej krwi wypompowywanej przez serce. W kłębuszkach nerkowych przesącza się z niej część osocza: około 180 litrów na dobę u mężczyzn i 150 litrów u kobiet. Około 99% tego przesączu wraca do krwi, a reszta, około 1–2 litrów na dobę, to mocz. Mocz spływa przez kielichy do miedniczki nerkowej, a dalej moczowody przesuwają go do pęcherza moczowego falami skurczów.',
    quote: [
      'The heart pumps about 5 L blood per min under resting conditions. Approximately 20 percent',
      'As blood passes through the glomerulus, 10 to 20 percent of the plasma filters',
      'about 180 L/day in males and 150 L/day in females. Ninety-nine percent of this filtrate is returned to the circulation by reabsorption so that only about 1–2 liters of urine are produced per day',
      'it drains into the calyces of the kidney, which merge to form the funnel-shaped renal pelvis',
      'renal pelvis narrows to become the ureter',
      'As urine passes through the ureter, it does not passively drain into the bladder but rather is propelled by waves of peristalsis.',
      'The urinary bladder collects urine from both ureters',
    ],
    modules: [['m46433', '25.5 Physiology of Urine Formation'], ['m46431', '25.4 Microscopic Anatomy of the Kidney'], ['m46427', '25.2 Gross Anatomy of Urine Transport']],
  },
  'krwionosny.metric.cisnienie_skurczowe.rest': KEEP,
};
for (const s of ['rest', 'sprint']) {
  for (const a of ['testis', 'epididymis', 'ductus_deferens', 'ejaculatory_duct', 'urethra_m', 'uterine_tube', 'uterus', 'cervix', 'ovarian_ligament', 'uterine_artery', 'bladder_f']) T[`rozrodczy.role.${a}.${s}`] = KEEP;
  T[`rozrodczy.role.penis.${s}`] = { text: null, extraQuote: { frag: 'It is flaccid for non-sexual actions, such as urination', module: 'm46400' } };
  T[`rozrodczy.role.seminal_gland.${s}`] = PROPOSED;
  T[`rozrodczy.role.prostate.${s}`] = PROPOSED;
  T[`rozrodczy.role.bladder_m.${s}`] = PROPOSED;
  T[`rozrodczy.role.testicular_vessels.${s}`] = { text: 'Tętnica i żyła jądra; obie biegną w powrózku nasiennym' };
  T[`rozrodczy.role.ovary.${s}`] = { text: 'Rozwijają się w nim komórki jajowe; wytwarza hormony (estrogeny i progesteron)' };
  T[`rozrodczy.role.vagina.${s}`] = { text: 'Wnika do niej szyjka macicy' };
}
// Metryka ciśnienia skurczowego (runda 2 + trzecia kontrola): wartość z kwalifikatorem w notePl, źródło OpenStax 20.4.
const CISNIENIE = {
  id: 'krwionosny.metric.cisnienie_skurczowe',
  value: 'ok. 185',
  notePl: 'U zdrowego młodego dorosłego, który nie trenuje, przy wysiłku maksymalnym; u wytrenowanych sportowców wytrzymałościowych ok. 200. Ciśnienie rozkurczowe: z ok. 80 do ok. 75 (u wytrenowanych sportowców wytrzymałościowych do ok. 90).',
  quote: [
    'Accompanying this will be an increase in blood pressure from about 120/80 to 185/75. However, well-trained aerobic athletes can increase these values substantially.',
    'blood pressure increases from 120/80 at rest to 200/90 at maximum values',
  ],
  modules: [['m46603', '20.4 Homeostatic Regulation of the Vascular System']],
};
const BRAK = [
  'nerwowy.role.obturator.sprint', 'nerwowy.role.deep_fibular.sprint', 'nerwowy.role.sciatic.sprint', 'nerwowy.role.common_fibular.sprint',
  'nerwowy.role.tibial.sprint', 'miesniowy.metric.udzial_miesni_w_przeplywie_krwi', 'miesniowy.metric.udzial_miesni_w_przeplywie_krwi.rest',
  'nerwowy.role.lumbar_plexus.rest', 'nerwowy.role.femoral.rest', 'nerwowy.role.obturator.rest', 'nerwowy.role.deep_fibular.rest',
  'nerwowy.role.common_fibular.rest', 'nerwowy.role.motor_cortex.rest', 'nerwowy.role.sciatic.rest', 'nerwowy.role.tibial.rest',
];

// ---- sprawdzenie dosłowności w klonie
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const modText = new Map();
// Dwie normalizacje: znacznik -> spacja (bloki) albo znacznik usunięty (znaczniki w zdaniu, np. <term>…</term>—).
const textOf = (m) => [textOfWith(m, ' '), textOfWith(m, '')].join(' \u0000 ');
const textOfWith = (m, tagRepl) => {
  const key = `${m}|${tagRepl}`;
  if (!modText.has(key)) {
    const raw = readFileSync(join(clone, 'modules', m, 'index.cnxml'), 'utf-8').replace(/<metadata[\s\S]*?<\/metadata>/, '');
    const t = raw
      .replace(/<[^>]+>/g, tagRepl)
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
      .replace(/&(\w+);/g, (x, n) => ENT[n] ?? x)
      .replace(/\s+/g, ' ');
    modText.set(key, t);
  }
  return modText.get(key);
};
const norm = (s) => s.replace(/\s+/g, ' ').replace(/ ([,.;:)])/g, '$1').replace(/\( /g, '(');
const verify = (id, quote, modules) => {
  for (const f of quote) {
    const ok = modules.some((m) => norm(textOf(m)).includes(norm(f)) || norm(textOf(m)).replace(/[’‘]/g, "'").includes(norm(f).replace(/[’‘]/g, "'")));
    if (!ok) throw new Error(`${id}: fragment nie występuje w ${modules.join(', ')}: „${f.slice(0, 80)}”`);
  }
};

// ---- zastosowanie
const REPO = 'https://github.com/openstax/osbooks-anatomy-physiology/blob/b0058a743bdd2cc08196abaaa7d5469970c0d80c/modules';
const NOTE = 'side-session-notes/dyrygent/E1K3_partia3a_kontrola.md';
const plates = {};
const load = (plate) => (plates[plate] ??= JSON.parse(readFileSync(join(root, 'src/atlas/data/facts', `${plate}.json`), 'utf-8')));
const factOf = (id) => {
  const f = load(id.split('.')[0]).facts.find((x) => x.id === id);
  if (!f) throw new Error(`brak faktu ${id}`);
  return f;
};
const confirm = (f, { text, quote, modules, round }) => {
  verify(f.id, quote, modules.map((m) => m[0]));
  const old = (f.referenceIds ?? []).filter((r) => r !== 'openstax_ap2e_b0058a7');
  if (text) f.textPl = text;
  f.status = 'checked_agent';
  f.provenance = 'textbook_consensus';
  f.accessMode = 'full_text';
  f.quote = quote.join(' […] ');
  f.locator = `OS 2e (b0058a7), ${modules.map(([m, s]) => `${m}, ${s}`).join('; ')}`;
  f.url = `${REPO}/${modules[0][0]}/index.cnxml`;
  f.referenceIds = ['openstax_ap2e_b0058a7'];
  f.checkedBy = { report: NOTE, rows: [f.id], note: `E1-K3 partia 3a: cytat dosłowny w b0058a7 (wyszukiwacz, kontrola, ${round}; trzecia kontrola Dyrygenta 2026-11-27)` };
  f.provenanceNote = `E1-K3 partia 3a: potwierdzone w OpenStax A&P 2e (b0058a7)${old.length ? `; wcześniejsze źródła: ${old.join(', ')}` : ''}`;
  if (Array.isArray(f.auto)) f.auto = f.auto.filter((k) => !['provenance', 'accessMode'].includes(k));
};

let n = 0;
for (const [id, spec] of Object.entries(T)) {
  const row = rows.get(id);
  if (!row) throw new Error(`brak wiersza wyszukania ${id}`);
  const f = factOf(id);
  const mods = row[5].split(', ');
  const secs = row[6].split('; ');
  const nums = row[7].split('; ');
  let modules = mods.map((m, i) => [m, `${nums[i] ?? nums[0]} ${secs[i] ?? secs[0]}`]);
  let quote = frags(row[4]);
  let text = null;
  let round = 'runda 1';
  if (spec === PROPOSED) text = row[3];
  else if (spec !== KEEP) {
    if (spec.text) text = spec.text;
    if (spec.quote) quote = spec.quote;
    if (spec.modules) modules = spec.modules;
    if (spec.extraQuote) {
      quote = [...quote, spec.extraQuote.frag];
      if (!modules.some((m) => m[0] === spec.extraQuote.module)) modules.push([spec.extraQuote.module, '']);
    }
    round = 'runda 2';
  }
  if (!quote.length) throw new Error(`${id}: brak cytatu`);
  confirm(f, { text, quote, modules, round });
  n++;
}
{
  const f = factOf(CISNIENIE.id);
  confirm(f, { text: null, quote: CISNIENIE.quote, modules: CISNIENIE.modules, round: 'runda 2' });
  f.value = CISNIENIE.value;
  f.notePl = CISNIENIE.notePl;
  n++;
}
for (const id of BRAK) {
  const f = factOf(id);
  f.provenanceNote = 'E1-K3 partia 3a: brak potwierdzenia w OpenStax A&P 2e (b0058a7), sprawdzone grepem całego klonu; bez etykiety „Wiedza podręcznikowa”';
}
for (const [plate, data] of Object.entries(plates)) {
  const p = join(root, 'src/atlas/data/facts', `${plate}.json`);
  const raw = readFileSync(p, 'utf-8');
  writeFileSync(p, (JSON.stringify(data, null, 1) + '\n').replace(/\n/g, raw.includes('\r\n') ? '\r\n' : '\n'));
}
console.log(`partia 3a: potwierdzone ${n} rekordów (cytaty sprawdzone w klonie), BRAK ${BRAK.length} (bez zmian treści)`);
