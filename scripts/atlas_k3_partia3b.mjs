/**
 * E1-K3 partia 3b: 55 faktów podręcznikowych dla gablot nerki, wątroby i mózgu (M8) do src/atlas/data/organs/
 * nerka.json, watroba.json, mozg_gablota.json (organ mozg_gablota, klucz gabloty M8c). Wejście (notatki zespołu, poza repozytorium):
 *  - dyrygent/E1K3_partia3b_wyszukane.md: id, zdanie PL, cytat (OpenStax b0058a7), moduł, sekcja;
 *  - dyrygent/E1K3_partia3b_kontrola.md: werdykty; wiersze POPRAWKA dostają brzmienie sprawdzającego (pierwszy
 *    cytat „…” w kolumnie), trzecia kontrola Dyrygenta zatwierdziła wszystkie 55 (międzymózgowie: wariant krótki).
 * Status checked_agent, provenance textbook_consensus, źródło openstax_ap2e_b0058a7, tier primary; żyła środkowa
 * i triada wątrobowa: student (Rozszerzony). Idempotentny (nadpisuje te trzy pliki).
 * Uruchomienie: node scripts/atlas_k3_partia3b.mjs <folder notatek …/local_522be64d-…>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const notes = process.argv[2];
if (!notes) throw new Error('podaj folder notatek (…/side-session-notes/local_522be64d-…)');
const W = readFileSync(join(notes, 'dyrygent/E1K3_partia3b_wyszukane.md'), 'utf-8').replace(/\r\n/g, '\n');
const K = readFileSync(join(notes, 'dyrygent/E1K3_partia3b_kontrola.md'), 'utf-8').replace(/\r\n/g, '\n');
const cells = (l) => l.replace(/^\| /, '').replace(/ \|$/, '').split(' | ').map((x) => x.trim());
const rows = (txt) => txt.split('\n').filter((l) => /^\| (nerka|watroba|mozg_gablota)\.(role|funkcja)\.[a-z_0-9]+ \|/.test(l)).map(cells);

const found = rows(W);
const verdict = new Map(rows(K).map((c) => [c[0], c]));
if (found.length !== 55) throw new Error(`oczekiwano 55 wierszy wyszukania, jest ${found.length}`);
// Kolejność sekcji przy cytatach dwuczęściowych (kontrola, „Metoda”): kolumna wyszukującego podawała odwrotnie.
const SECTION_FIX = {
  'mozg_gablota.role.cerebellum': '13.2 The Central Nervous System › The Cerebellum ; Chapter Review',
  'mozg_gablota.role.midbrain': '13.2 The Central Nervous System › Brain Stem › Midbrain ; Brain Stem',
};
const STUDENT = new Set(['watroba.role.central_vein', 'watroba.role.portal_triad']);
const REPO = 'https://github.com/openstax/osbooks-anatomy-physiology/blob/b0058a743bdd2cc08196abaaa7d5469970c0d80c/modules';
const ORGANS = {
  nerka: { file: 'nerka.json', prefix: 'nerka', name: 'nerki', curriculum: 'P V.5.3' },
  watroba: { file: 'watroba.json', prefix: 'watroba', name: 'wątroby', curriculum: 'P V.2.7' },
  mozg_gablota: { file: 'mozg_gablota.json', prefix: 'mozg_gablota', name: 'mózgu i rdzenia kręgowego', curriculum: 'P V.7.5' },
};

let poprawki = 0;
const byOrgan = { nerka: [], watroba: [], mozg_gablota: [] };
for (const [id, , textW, quoteCell, module, section] of found) {
  const v = verdict.get(id);
  if (!v) throw new Error(`brak werdyktu kontroli dla ${id}`);
  const kind = v[1].replace(/\*/g, '');
  if (!/^(OK|POPRAWKA)$/.test(kind)) throw new Error(`${id}: werdykt ${kind}`);
  let textPl = textW;
  if (kind === 'POPRAWKA') {
    const m = v[2].match(/„([^”]+)”/);
    if (!m) throw new Error(`${id}: POPRAWKA bez brzmienia w „…”`);
    textPl = m[1];
    poprawki++;
  }
  const quote = quoteCell.replace(/^"/, '').replace(/"$/, '').replace(/" \[…\] "/g, ' […] ');
  const organKey = id.split('.')[0];
  const [, kindPart, name] = id.split('.');
  const sec = SECTION_FIX[id] ?? section;
  byOrgan[organKey].push({
    id,
    kind: kindPart === 'role' ? 'organ_role' : 'organ_function',
    plate: null,
    organ: organKey,
    ...(kindPart === 'role' ? { part: name } : {}),
    textPl,
    status: 'checked_agent',
    provenance: 'textbook_consensus',
    accessMode: 'full_text',
    quote,
    locator: `OS 2e (b0058a7), ${module}, ${sec}`,
    url: `${REPO}/${module}/index.cnxml`,
    referenceIds: ['openstax_ap2e_b0058a7'],
    tier: STUDENT.has(id) ? 'student' : 'primary',
    checkedBy: {
      report: 'side-session-notes/dyrygent/E1K3_partia3b_kontrola.md',
      rows: [id],
      note: `E1-K3 partia 3b: cytat dosłowny w b0058a7 (dwie niezależne metody + kontrola); ${kind === 'POPRAWKA' ? 'brzmienie sprawdzającego (POPRAWKA), zatwierdzone w trzeciej kontroli Dyrygenta' : 'brzmienie wyszukującego, OK w kontroli'} (2026-11-27)`,
    },
  });
}
// M8c: lekcja gabloty mózgu, zatwierdzona (dyrygent/M8c_lesson_kontrola.md, wersja AKTUALIZACJA z 3 poprawkami).
const cbL = (row) => ({ report: 'side-session-notes/dyrygent/M8c_lesson_kontrola.md', rows: [row], note: `M8c_lesson_kontrola.md ${row}: zatwierdzone (kontrola + trzecia kontrola Dyrygenta, 2026-11-27)` });
const R = (s) => `mozg_gablota.role.${s}`;
const step = (id, titlePl, parts) => ({ id, titlePl, status: 'checked_agent', derivedFrom: parts.map(R), checkedBy: cbL(id) });
// M8b: lekcja gabloty nerki, zatwierdzona (dyrygent/M8b_lesson_kontrola.md, 4 poprawki + decyzja Dyrygenta 2026-11-29).
const cbN = (row) => ({ report: 'side-session-notes/dyrygent/M8b_lesson_kontrola.md', rows: [row], note: `M8b_lesson_kontrola.md ${row}: zatwierdzone (kontrola + decyzja Dyrygenta, 2026-11-29)` });
const N = (s) => `nerka.${s}`;
const stepN = (id, titlePl, facts) => ({ id, titlePl, status: 'checked_agent', derivedFrom: facts, checkedBy: cbN(id) });
const INTERFACES = {
  nerka: { legendBloodPl: 'Krew uboga w tlen jest tu niebieska (kolor umowny).' },
  watroba: { legendBloodPl: 'Krew uboga w tlen jest tu niebieska (kolor umowny).' },
};
// M8b-K3: lekcja gabloty wątroby, zatwierdzona (dyrygent/M8b_lesson_watroba_kontrola.md; pytanie 3 poprawione).
const cbW = (row) => ({ report: 'side-session-notes/dyrygent/M8b_lesson_watroba_kontrola.md', rows: [row], note: `M8b_lesson_watroba_kontrola.md ${row}: zatwierdzone (kontrola Dyrygenta, 2026-11-29)` });
const Wf = (s) => `watroba.${s}`;
const stepW = (id, titlePl, facts) => ({ id, titlePl, status: 'checked_agent', derivedFrom: facts, checkedBy: cbW(id) });
const GLUKOZA = 'pokarmowy.metric.tempo_oddawania_glukozy_do_krwi';
const LESSON_WATROBA = {
  goal: { id: 'watroba.lesson.goal', textPl: 'Co wątroba robi z krwią z jelit?', status: 'checked_agent', derivedFrom: [Wf('funkcja.przetwarzanie_droga')], checkedBy: cbW('cel') },
  steps: [
    stepW('najwiekszy_gruczol', 'Największy gruczoł', [Wf('role.liver')]),
    stepW('najpierw_do_watroby', 'Najpierw do wątroby', [Wf('role.portal_vein'), Wf('funkcja.przetwarzanie_droga')]),
    stepW('zrazik', 'Zrazik', [Wf('role.lobule')]),
    stepW('glikogen', 'Magazyn glikogenu', [Wf('funkcja.glikogen')]),
    stepW('zolc', 'Żółć', [Wf('funkcja.zolc')]),
    stepW('droga_zolci', 'Droga żółci', [Wf('role.gallbladder'), Wf('role.bile_ducts')]),
    stepW('sprint', 'Sprint: magazyn otwiera się', [Wf('funkcja.oddawanie_skladnikow'), GLUKOZA]),
  ],
  quiz: [
    { id: 'watroba.quiz.zyla_wrotna', kind: 'pick_part', questionPl: 'Wskaż żyłę wrotną.', answerPart: 'portal_vein', factId: Wf('role.portal_vein'), status: 'checked_agent', derivedFrom: [Wf('role.portal_vein')], checkedBy: cbW('quiz żyła wrotna') },
    { id: 'watroba.quiz.pecherzyk', kind: 'pick_part', questionPl: 'Wskaż pęcherzyk żółciowy.', answerPart: 'gallbladder', factId: Wf('role.gallbladder'), status: 'checked_agent', derivedFrom: [Wf('role.gallbladder')], checkedBy: cbW('quiz pęcherzyk') },
    { id: 'watroba.quiz.glukoza_sprint', kind: 'metric_direction', questionPl: 'W sprincie tempo, w jakim wątroba oddaje glukozę do krwi: rośnie czy maleje?', metricId: GLUKOZA, status: 'checked_agent', derivedFrom: [GLUKOZA], checkedBy: cbW('quiz glukoza (POPRAWKA)') },
  ],
};
const LESSONS = {
  watroba: LESSON_WATROBA,
  nerka: {
    goal: { id: 'nerka.lesson.goal', textPl: 'Jak nerka tworzy mocz z krwi?', status: 'checked_agent', derivedFrom: [N('funkcja.filtracja'), N('funkcja.tworzenie_moczu')], checkedBy: cbN('nerka.lesson.goal') },
    steps: [
      stepN('czysci_krew', 'Nerka czyści krew', [N('role.nephron'), N('role.renal_vein'), N('role.kidney')]),
      stepN('nefron', 'Nefron: tu powstaje mocz', [N('role.nephron'), N('funkcja.tworzenie_moczu')]),
      stepN('filtracja', 'Filtracja', [N('funkcja.tworzenie_moczu'), N('funkcja.filtracja')]),
      stepN('resorpcja', 'Resorpcja: prawie cały przesącz wraca do krwi', [N('funkcja.resorpcja')]),
      stepN('mocz_miedniczka', 'Mocz spływa do miedniczki', [N('role.renal_pelvis')]),
      stepN('moczowod', 'Moczowód: fala skurczów', [N('role.ureter')]),
      stepN('sprint', 'Ciężki wysiłek: nerki dostają mniej krwi', ['wydalniczy.metric.przeplyw_krwi_przez_nerki']),
    ],
    quiz: [
      // Warunek Dyrygenta (kłębuszek widoczny i klikalny) spełniony po 428402b pomocnika – pytanie pierwsze w quizie.
      { id: 'nerka.quiz.klebuszek', kind: 'pick_part', questionPl: 'Wskaż kłębuszek nerkowy.', answerPart: 'glomerulus', factId: N('role.glomerulus'), status: 'checked_agent', derivedFrom: [N('role.glomerulus')], checkedBy: cbN('quiz kłębuszek (OK; warunek wzrokowy spełniony po poprawce pomocnika 428402b: 6 trafień kłębuszka, 0 torebki)') },
      { id: 'nerka.quiz.miedniczka', kind: 'pick_part', questionPl: 'Wskaż miedniczkę nerkową.', answerPart: 'renal_pelvis', factId: N('role.renal_pelvis'), status: 'checked_agent', derivedFrom: [N('role.renal_pelvis')], checkedBy: cbN('quiz miedniczka') },
      { id: 'nerka.quiz.przeplyw_sprint', kind: 'metric_direction', questionPl: 'Jak zmienia się przepływ krwi przez nerki kilka minut po ciężkim wysiłku na rowerze, w którym obciążenie rośnie co 4 minuty?', metricId: 'wydalniczy.metric.przeplyw_krwi_przez_nerki', status: 'checked_agent', derivedFrom: ['wydalniczy.metric.przeplyw_krwi_przez_nerki'], checkedBy: cbN('quiz przepływ (POPRAWKA, brzmienie wydalniczy.quiz)') },
    ],
  },
  mozg_gablota: {
    goal: { id: 'mozg_gablota.lesson.goal', textPl: 'Jak mózg wysyła polecenie ruchu do mięśni?', status: 'checked_agent', derivedFrom: [R('precentral_gyrus'), R('spinal_cord')], checkedBy: cbL('mozg_gablota.lesson.goal') },
    steps: [
      step('kresomozgowie', 'Kresomózgowie i półkule', ['hemispheres', 'cerebrum']),
      step('platy', 'Płaty', ['frontal_lobe', 'parietal_lobe', 'temporal_lobe', 'occipital_lobe']),
      step('kora_ruchowa', 'Kora ruchowa i czuciowa', ['precentral_gyrus', 'postcentral_gyrus']),
      step('droga_w_dol', 'Droga w dół', ['brainstem', 'midbrain', 'pons', 'medulla']),
      step('mozdzek', 'Móżdżek może poprawiać polecenia ruchowe', ['cerebellum']),
      step('do_nogi', 'Wyjście: do nogi', ['spinal_cord']),
      // NEURO 2 (decyzja użytkownika „neuroprzekaźniki w 3D”): tytuł zatwierdzony w dyrygent/NEURO_fakty_kontrola.md
      { id: 'neuroprzekazniki', titlePl: 'Cząsteczki, które przenoszą sygnał', status: 'checked_agent', derivedFrom: [R('acetylcholine'), 'nerwowy.metric.noradrenalina_w_osoczu', 'nerwowy.metric.adrenalina_w_osoczu'], checkedBy: { report: 'side-session-notes/dyrygent/NEURO_fakty_kontrola.md', rows: ['neuroprzekazniki'], note: 'NEURO_fakty_kontrola.md: tytuł kroku zatwierdzony (Dyrygent, 2026-11-29)' } },
    ],
    quiz: [
      { id: 'mozg_gablota.quiz.kora_ruchowa', kind: 'pick_part', questionPl: 'Wskaż zakręt, który jest pierwszorzędową korą ruchową.', answerPart: 'precentral_gyrus', factId: R('precentral_gyrus'), status: 'checked_agent', derivedFrom: [R('precentral_gyrus')], checkedBy: cbL('quiz 1 (POPRAWKA)') },
      { id: 'mozg_gablota.quiz.mozdzek', kind: 'pick_part', questionPl: 'Wskaż móżdżek.', answerPart: 'cerebellum', factId: R('cerebellum'), status: 'checked_agent', derivedFrom: [R('cerebellum')], checkedBy: cbL('quiz 2') },
      // Warunek kontroli: zakręt przedśrodkowy jest w scenie osobną częścią, a anatomicznie leży w płacie czołowym –
      // klik w niego też jest poprawny (answerPartsAlso; obsługa w src/organs po stronie Wizualizatora).
      { id: 'mozg_gablota.quiz.plat_ruchowy', kind: 'pick_part', questionPl: 'Wskaż płat, który wiąże się głównie z czynnościami ruchowymi.', answerPart: 'frontal_lobe', answerPartsAlso: ['precentral_gyrus'], factId: R('frontal_lobe'), status: 'checked_agent', derivedFrom: [R('frontal_lobe')], checkedBy: cbL('quiz 3 (POPRAWKA)') },
    ],
  },
};
// NEURO 2: fakty o acetylocholinie (OpenStax A&P 2e 10.2 Skeletal Muscle › Excitation-Contraction Coupling, moduł m46476
// w b0058a7; cytaty sprawdzone u źródła przez Dyrygenta i skryptem integratora w klonie). Drafty: integrator/NEURO/.
const NEURO_CB = (id) => ({ report: 'side-session-notes/dyrygent/NEURO_fakty_kontrola.md', rows: [id], note: 'NEURO_fakty_kontrola.md: cytaty dosłowne w b0058a7, zatwierdzone (Dyrygent, 2026-11-29)' });
const neuroFact = (name, part, textPl, quote) => ({
  id: `mozg_gablota.role.${name}`, kind: 'organ_role', plate: null, organ: 'mozg_gablota', part, textPl,
  status: 'checked_agent', provenance: 'textbook_consensus', accessMode: 'full_text', quote: quote.join(' […] '),
  locator: 'OS 2e (b0058a7), m46476, 10.2 Skeletal Muscle › Excitation-Contraction Coupling',
  url: `${REPO}/m46476/index.cnxml`, referenceIds: ['openstax_ap2e_b0058a7'], tier: 'primary', checkedBy: NEURO_CB(`mozg_gablota.role.${name}`),
});
byOrgan.mozg_gablota.push(
  neuroFact('acetylcholine', 'neurotransmitter',
    'Na złączu nerwowo-mięśniowym zakończenie nerwu ruchowego wydziela acetylocholinę. Jej cząsteczki przechodzą przez szczelinę synaptyczną i łączą się z receptorami włókna mięśniowego, co uruchamia jego pobudzenie i skurcz.',
    ['At the NMJ, the axon terminal releases a chemical messenger, or neurotransmitter, called acetylcholine (ACh).',
     'The ACh molecules diffuse across a minute space called the synaptic cleft and bind to ACh receptors located within the motor end-plate of the sarcolemma on the other side of the synapse.',
     'Once ACh binds, a channel in the ACh receptor opens and positively charged ions can pass through into the muscle fiber',
     'Propagation of an action potential along the sarcolemma is the excitation portion of excitation-contraction coupling.']),
  neuroFact('acetylcholinesterase', 'synapse',
    'W szczelinie enzym acetylocholinesteraza rozkłada acetylocholinę, więc nie może ona ponownie pobudzić receptora.',
    ['Meanwhile, the ACh in the synaptic cleft is degraded by the enzyme acetylcholinesterase (AChE) so that the ACh cannot rebind to a receptor and reopen its channel']),
);
// DROBIAZGI 2: dopamina i serotonina – fakty bez części (organ_function, trafiają do factById gabloty; krok
// dopamina_serotonina podpina je przez facts: [...]). Źródło: A&P 2e 12.5 › Neurotransmitter Systems (m46503, b0058a7).
// Zdanie z Psychology 2e (tab. 3.1) NIE weszło: licencja wersji e061043bf2 to CC BY 4.0, ale źródło nie ma ISBN, którego
// walidator wymaga dla textbook_consensus – zdania zastępcze z A&P 12.5 według NEURO_fakty_kontrola.md (DROBIAZGI 2).
const neuroFn = (name, textPl, quote) => ({
  ...neuroFact(name, undefined, textPl, quote),
  kind: 'organ_function',
  locator: 'OS 2e (b0058a7), m46503, 12.5 Communication Between Neurons › Neurotransmitter Systems',
  url: `${REPO}/m46503/index.cnxml`,
});
byOrgan.mozg_gablota.push(
  neuroFn('dopamine',
    'Dopamina to neuroprzekaźnik z grupy amin biogennych, wytwarzany w organizmie z aminokwasu tyrozyny. Działa przez własny układ receptorów (układ dopaminergiczny).',
    ['Other biogenic amines are made from tyrosine, and include dopamine, norepinephrine, and epinephrine.',
     'Dopamine is part of its own system, the dopaminergic system, which has dopamine receptors.']),
  neuroFn('serotonin',
    'Serotonina to neuroprzekaźnik wytwarzany w organizmie z aminokwasu tryptofanu. Działa przez własny układ receptorów (układ serotoninergiczny).',
    ['Serotonin is made from tryptophan.',
     'It is the basis of the serotonergic system, which has its own specific receptors.']),
);
for (const f of byOrgan.mozg_gablota) if (f.part === undefined) delete f.part;
for (const [key, o] of Object.entries(ORGANS)) {
  const data = {
    schemaVersion: 1,
    plate: null,
    organ: key,
    description: `Gablota ${o.name} (M8): fakty podręcznikowe do panelu „budowa i funkcja” (E1-K3 partia 3b, zakres ${o.curriculum}). Źródło: OpenStax A&P 2e, wersja repozytorium b0058a7 (CC BY 4.0). Panel pokazuje tylko statusy checked_* z dopiskiem „Wiedza podręcznikowa”.${key === 'mozg_gablota' ? ' Klucz mozg_gablota (gablota M8c Wizualizatora), żeby nie mylić z faktami planszy mozg.' : ''}`,
    ...(INTERFACES[key] ? { interface: INTERFACES[key] } : {}),
    ...(LESSONS[key] ? { lesson: LESSONS[key] } : {}),
    facts: byOrgan[key],
  };
  writeFileSync(join(root, 'src/atlas/data/organs', o.file), JSON.stringify(data, null, 1) + '\n');
}
console.log(`partia 3b: nerka ${byOrgan.nerka.length}, wątroba ${byOrgan.watroba.length}, mózg ${byOrgan.mozg_gablota.length}; POPRAWKA ${poprawki}`);
