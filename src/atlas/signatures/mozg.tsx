/**
 * Wyróżnik 2D mózgu: OBSZAR (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W11,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3).
 *
 * Znak: kropla mleczanu (sprite wypieczony w Blenderze: jasny środek, brzeg w kolorze mózgu, odblask, ciemna obwódka;
 * public/atlas/mozg/signature/lactate.webp, blender/atlas/plate_mozg.py MOZG_SIGNATURE=1).
 * Ruch (jeden, w pętli): krople płyną z krwią torem blood_brain (t. szyjna wewnętrzna → t. środkowa mózgu → t. bruzdy
 * środkowej, flows3d.json) i na końcu wnikają w korę ruchową (maleją i znikają). Odcinek w głębi mózgu (za płatem
 * skroniowym i w szczelinie bocznej) jest przygaszony: na rysunku z boku tę część zasłania kora.
 * Rozjaśnienie kory ruchowej i móżdżku robią obrazy planszy (przenikanie spoczynek → sprint w przejściu 0,9 s), nie pętla.
 *
 * Test zmiennej (zmienna: „skąd mózg bierze energię i które obszary pracują”):
 *  - gęstość kropli ∝ udział mleczanu w energii mózgu z faktów checked: spoczynek „ok. 8” → sprint „do ok. 27”
 *    (ok. 3,4 raza gęściej); odstęp na torze = 9 mm · 27 / udział;
 *  - prędkość kropli stała i POGLĄDOWA (0,07 m/s, tor 0,35 m w ok. 5 s; chip „ruch poglądowy”). Stała, bo przepływ krwi przez
 *    mózg przy ciężkim wysiłku wraca w stronę wyjściowego (fakt mozg.metric.przeplyw_krwi_przez_mozg); nie koduje prędkości krwi;
 *  - przy zmianie momentu zmienia się tylko częstość nowych kropli; płynące nie przyspieszają.
 * Ta sama reguła jest w src/biomotion/signatures/mozg.ts (3D).
 *
 * Licznik (liczba-bohater, spec. W11): wartość faktu i jednostka, z dopiskiem „W badaniu: …” (pole protocolMismatch faktu).
 * prefers-reduced-motion: stopklatka, krople rozłożone na torze z gęstością bieżącego momentu.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { SignatureProps2D } from './contract';
import FACTS from '../data/facts/mozg.json';

// ---------------------------------------------------------------- reguła (wspólna z 3D)
const CHECKED = new Set(['checked_agent', 'checked_human', 'checked']);
interface FactRow { id: string; value?: string; unit?: string | null; status?: string; protocolMismatch?: string | null }
const rows = (FACTS as { facts: FactRow[] }).facts;
function fact(id: string): FactRow | null {
  const f = rows.find((x) => x.id === id);
  return f && CHECKED.has(f.status ?? '') ? f : null;
}
function firstNumber(v: string | undefined): number | null {
  const m = (v ?? '').match(/(\d+(?:,\d+)?)/);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}
const HERO_ID = 'mozg.metric.mleczan_z_krwi_jako_paliwo_mozgu';
const SPRINT = fact(HERO_ID);
const REST = fact(`${HERO_ID}.rest`);
const SHARE_SPRINT = firstNumber(SPRINT?.value) ?? 27;
const SHARE_REST = firstNumber(REST?.value) ?? 8;
/** Udział mleczanu w energii mózgu (%) dla state01 (0 spoczynek, 1 sprint). */
const shareAt = (s01: number) => SHARE_REST + (SHARE_SPRINT - SHARE_REST) * s01;

const SPEED_M_S = 0.07; // poglądowa
const SPACING_SPRINT_M = 0.009; // 2D: ok. 40 kropli na całym torze w sprincie, ok. 12 w spoczynku
const spacingM = (s01: number) => (SPACING_SPRINT_M * SHARE_SPRINT) / shareAt(s01);
/** Tor w flows3d.json jest próbkowany co 4 mm (plate_mozg.py, write_flows3d(step=0.004)): indeks punktu ≈ metry / 0,004. */
const STEP_M = 0.004;
/** Ułamki długości toru (z danych toru, plate_mozg.py): poniżej 0,2 szyja pod mózgiem, 0,2–0,53 w głębi, dalej na korze. */
const DEEP_FROM = 0.2;
const DEEP_TO = 0.53;
const ENTER_FROM = 0.8; // od tego miejsca krople wnikają w korę (maleją do zera na końcu toru)

const SPRITE = `${import.meta.env.BASE_URL}atlas/mozg/signature/lactate.webp`;
const POOL = 48;
const LABEL_BG = '#0D1526';
const LABEL_FG = '#E6ECF5';

/** Wygląd kropli w miejscu u (0..1 wzdłuż toru): [skala, krycie]. */
function look(u: number): [number, number] {
  if (u >= ENTER_FROM) {
    const k = (u - ENTER_FROM) / (1 - ENTER_FROM);
    return [1 - 0.75 * k, 1 - k * k];
  }
  if (u > DEEP_FROM && u < DEEP_TO) return [0.8, 0.38];
  return [1, 1];
}

function wrapWords(text: string, max: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) out.push(cur);
  return out;
}

export default function MozgObszar({ state01, changeView, reducedMotion, project, paths, anchorPts, unit }: SignatureProps2D) {
  const u = unit;
  const pts = paths[0]?.pts ?? null;
  const n = pts?.length ?? 0;
  const lenM = Math.max(STEP_M, (n - 1) * STEP_M);
  const R = 8 * u; // promień sprite'a na ekranie
  const keepOut = 14 * u + R * 0.6; // wolne pole wokół kotwic podpisów (kontrakt §3)
  const anchorList = useMemo(() => Object.values(anchorPts), [anchorPts]);

  /** Punkt toru w miejscu u (0..1), liniowo między próbkami. */
  const at = useMemo(() => (uu: number): [number, number] => {
    if (!pts || !n) return [0, 0];
    const x = Math.max(0, Math.min(n - 1, uu * (n - 1)));
    const i = Math.min(n - 2, Math.floor(x)), k = x - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
  }, [pts, n]);
  // dolna krawędź obrazu planszy (rama kadru ok. z = 1,534 m): niżej krople wchodziłyby na tytuł widoku
  const bottomY = useMemo(() => project([0, 0, 1.54])?.[1] ?? Infinity, [project]);
  const hidden = (p: [number, number]) => p[1] > bottomY || anchorList.some((a) => Math.hypot(a[0] - p[0], a[1] - p[1]) < keepOut);

  const refs = useRef<(SVGImageElement | null)[]>([]);
  const stateRef = useRef(state01);
  stateRef.current = state01;

  useEffect(() => {
    if (!pts || reducedMotion) return;
    const live: number[] = []; // położenia kropli 0..1
    const sp0 = spacingM(stateRef.current) / lenM;
    for (let x = 1 - 1e-3; x >= 0; x -= sp0) live.push(x); // start w stanie ustalonym (bez pustego toru)
    let phase = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const step = (SPEED_M_S * dt) / lenM;
      for (let i = 0; i < live.length; i++) live[i] += step;
      for (let i = live.length - 1; i >= 0; i--) if (live[i] >= 1) live.splice(i, 1);
      phase += (SPEED_M_S * dt) / spacingM(stateRef.current);
      while (phase >= 1) {
        phase -= 1;
        if (live.length < POOL) live.push((phase * spacingM(stateRef.current)) / lenM);
      }
      for (let i = 0; i < POOL; i++) {
        const el = refs.current[i];
        if (!el) continue;
        if (i >= live.length) { el.setAttribute('opacity', '0'); continue; }
        const p = at(live[i]);
        const [s, o] = look(live[i]);
        const r = R * s;
        el.setAttribute('x', String(p[0] - r));
        el.setAttribute('y', String(p[1] - r * 0.86));
        el.setAttribute('width', String(2 * r));
        el.setAttribute('height', String(2 * r * 0.86));
        el.setAttribute('opacity', hidden(p) ? '0' : String(o));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // hidden/R/at zależą od unit, kotwic i toru, które zmieniają się razem z pts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pts, reducedMotion, R, lenM]);

  if (!pts || n < 2) return null;

  // stopklatka: krople co odstęp bieżącego momentu
  const still: number[] = [];
  if (reducedMotion) for (let x = 0.5 * spacingM(state01) / lenM; x < 1; x += spacingM(state01) / lenM) still.push(x);

  // licznik (liczba-bohater) w lewym górnym rogu kadru, nad płatem czołowym (bez kotwic i linii podpisów)
  const corner = project([0.07, -0.083, 1.703]);
  const sprintOn = state01 >= 0.5;
  const value = changeView ? `${REST?.value ?? ''} → ${SPRINT?.value ?? ''}` : (sprintOn ? SPRINT?.value : REST?.value) ?? '';
  const fs = 13 * u;
  const note = SPRINT?.protocolMismatch ? wrapWords(`W badaniu: ${SPRINT.protocolMismatch}`, 26) : [];
  const boxW = Math.max(value.length * 0.62 * fs * 1.25, ...note.map((t) => t.length * 0.5 * fs * 0.82), 8 * fs) + 20 * u;
  const boxH = fs * (1.2 + 1.6 + 1.2 + note.length * 1.05 + 0.9);
  const showCounter = !!(SPRINT && REST && corner);

  return (
    <g pointerEvents="none" aria-hidden="true">
      {reducedMotion
        ? still.map((x, i) => {
          const p = at(x);
          if (hidden(p)) return null;
          const [s, o] = look(x);
          const r = R * s;
          return <image key={i} href={SPRITE} x={p[0] - r} y={p[1] - r * 0.86} width={2 * r} height={2 * r * 0.86} opacity={o} />;
        })
        : Array.from({ length: POOL }, (_, i) => (
          <image key={i} ref={(el) => { refs.current[i] = el; }} href={SPRITE} width={2 * R} height={2 * R * 0.86} opacity={0} />
        ))}
      {showCounter && (
        <g>
          <rect x={corner![0]} y={corner![1]} width={boxW} height={boxH} rx={6 * u} fill={LABEL_BG} fillOpacity={0.9} />
          <text x={corner![0] + 10 * u} y={corner![1] + fs * 1.25} fill="#94A3B8" style={{ font: `500 ${fs * 0.85}px var(--font-body)` }}>
            mleczan
          </text>
          <text x={corner![0] + 10 * u} y={corner![1] + fs * 2.75} fill={LABEL_FG} style={{ font: `700 ${fs * 1.25}px var(--font-mono, monospace)` }}>
            {value}
          </text>
          <text x={corner![0] + 10 * u} y={corner![1] + fs * 3.95} fill={LABEL_FG} style={{ font: `500 ${fs * 0.85}px var(--font-body)` }}>
            {SPRINT!.unit}
          </text>
          {note.map((t, i) => (
            <text key={i} x={corner![0] + 10 * u} y={corner![1] + fs * (5.15 + i * 1.05)} fill="#94A3B8"
              style={{ font: `italic 400 ${fs * 0.8}px var(--font-body)` }}>
              {t}
            </text>
          ))}
        </g>
      )}
    </g>
  );
}
