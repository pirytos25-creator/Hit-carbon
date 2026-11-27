/**
 * Wyróżnik 2D układu nerwowego: IMPULS (docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md W3,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3).
 *
 * Znak: pakiet impulsu (sprite wypieczony w Blenderze: biały rdzeń = sygnał, bursztynowa poświata układu,
 * public/atlas/nerwowy/signature/pulse.webp, blender/atlas/plate_nerwowy.py NERW_SIGNATURE_SPRITE=1).
 * Ruch (jeden): salwa pakietów biegnie torem rozkazu ruchu: kora → rdzeń → n. kulszowy → n. strzałkowy → m. piszczelowy
 * przedni (z tyłu), a z przodu od rdzenia. Na końcu toru krótki błysk w mięśniu (koniec tego samego ruchu).
 *
 * Test zmiennej: zmienia się TYLKO odstęp między pakietami, czyli to, jak często motoneuron wysyła impulsy.
 *  - częstotliwość z faktów checked (facts/nerwowy.json): spoczynek „ok. 8–9 przy włączeniu” → 8,5; sprint „ok. 30” → 30;
 *  - odstęp na torze = SPACING_SPRINT_M · f_sprint / f (∝ 1/f): sprint 0,24 m (6 pakietów na torze z tyłu, limit Low),
 *    spoczynek ok. 3,5 raza większy;
 *  - prędkość pakietu jest stała i POGLĄDOWA (0,8 m/s: tor 1,2 m w 1,5 s, chip „ruch poglądowy”), nie koduje prędkości
 *    przewodzenia (nie ma sprawdzonego faktu);
 *  - przy zmianie momentu zmienia się tylko częstość wysyłania nowych pakietów; te, które już biegną, nie przyspieszają.
 * Ta sama reguła jest w src/biomotion/signatures/nerwowy.ts (3D); obie części czytają te same fakty.
 *
 * Licznik: wartość faktu częstotliwości (bez przeróbek tekstu, tylko część przed nawiasem) i jednostka.
 * prefers-reduced-motion: stopklatka, pakiet kolejno w etapach kora → rdzeń → nerw → mięsień (w widoku z przodu od rdzenia),
 * przełączana przyciskiem; częstotliwość jako licznik.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import FACTS from '../data/facts/nerwowy.json';

// ---------------------------------------------------------------- reguła (wspólna z 3D)
const SPEED_M_S = 0.8; // poglądowa: tor 1,2 m w 1,5 s (specyfikacja W3)
const SPACING_SPRINT_M = 0.24; // odstęp przy częstotliwości sprintu: 6 pakietów na torze z tyłu (1,46 m)
const CHECKED = new Set(['checked_agent', 'checked_human', 'checked']);

interface FactRow { id: string; value?: string; unit?: string; status?: string }
const factRows = (FACTS as { facts: FactRow[] }).facts;
function fact(id: string): FactRow | null {
  const f = factRows.find((x) => x.id === id);
  return f && CHECKED.has(f.status ?? '') ? f : null;
}
/** Pierwsza liczba albo średnia przedziału „8–9” z tekstu wartości faktu. */
function firstNumber(v: string | undefined): number | null {
  const m = (v ?? '').match(/(\d+(?:,\d+)?)(?:\s*[–-]\s*(\d+(?:,\d+)?))?/);
  if (!m) return null;
  const a = parseFloat(m[1].replace(',', '.'));
  const b = m[2] ? parseFloat(m[2].replace(',', '.')) : a;
  return (a + b) / 2;
}
const F_ID = 'nerwowy.metric.czestotliwosc_wyladowan_motoneuronu';
const SPRINT = fact(F_ID);
const REST = fact(`${F_ID}.rest`);
const F_SPRINT = firstNumber(SPRINT?.value) ?? 30;
const F_REST = firstNumber(REST?.value) ?? 8.5;
const spacingM = (state01: number) => (SPACING_SPRINT_M * F_SPRINT) / (F_REST + (F_SPRINT - F_REST) * state01);
/** Licznik: wartość faktu do pierwszego nawiasu (np. „ok. 30”), podział po średniku na wiersze. */
const counterLines = (f: FactRow | null) => (f?.value ?? '').split(' (')[0].split('; ').map((s) => s.trim());

// ---------------------------------------------------------------- geometria toru w SVG
interface Track { pts: [number, number][]; cum: number[]; len: number }
function track(pts: [number, number][]): Track {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
function at(t: Track, s: number): [number, number] {
  const { pts, cum } = t;
  if (s <= 0) return pts[0];
  if (s >= t.len) return pts[pts.length - 1];
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid; else hi = mid;
  }
  const k = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * k, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * k];
}
function nearestArc(t: Track, p: [number, number]): number {
  let best = 0, bd = Infinity;
  for (let i = 0; i < t.pts.length; i++) {
    const d = Math.hypot(t.pts[i][0] - p[0], t.pts[i][1] - p[1]);
    if (d < bd) { bd = d; best = t.cum[i]; }
  }
  return best;
}

const POOL = 8;
const FLASH_SEC = 0.4;
const SPRITE = `${import.meta.env.BASE_URL}atlas/nerwowy/signature/pulse.webp`;

export default function NerwowyImpuls({ view, state01, changeView, reducedMotion, project, paths, anchorPts, unit }: SignatureProps2D) {
  const u = unit;
  const tr = useMemo(() => (paths[0] ? track(paths[0].pts) : null), [paths]);
  // piksele SVG na metr (rzut ortograficzny: pionowy odcinek 1 m)
  const pxPerM = useMemo(() => {
    const a = project([0, 0, 0]), b = project([0, 0, 1]);
    return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
  }, [project]);
  const R = 9 * u; // promień sprite'a na ekranie (poświata), rdzeń ok. 40% tego
  const keepOut = 14 * u + R * 0.6; // wolne pole wokół kotwic podpisów (kontrakt §3)
  const anchorList = useMemo(() => Object.values(anchorPts), [anchorPts]);
  const hidden = (p: [number, number]) => anchorList.some((a) => Math.hypot(a[0] - p[0], a[1] - p[1]) < keepOut);
  // Koniec ruchu: ostatni punkt toru poza wolnym polem kotwic (tor kończy się w mięśniu tuż przy podpisie
  // n. strzałkowego głębokiego; błysk i stopklatka „mięsień” nie mogą go zasłaniać).
  const endArc = useMemo(() => {
    if (!tr) return 0;
    let s = tr.len;
    while (s > 0 && anchorList.some((a) => { const p = at(tr, s); return Math.hypot(a[0] - p[0], a[1] - p[1]) < keepOut; })) s -= 2 * u;
    return Math.max(0, s);
  }, [tr, anchorList, keepOut, u]);

  // etapy: kora (start toru z tyłu), rdzeń, nerw, mięsień (koniec); z przodu tor zaczyna się w rdzeniu
  const stages = useMemo(() => {
    if (!tr) return [];
    const near = (a: string, fallback: number) => (anchorPts[a] ? nearestArc(tr, anchorPts[a]) : fallback * tr.len);
    const s = view === 'back'
      ? [0.02 * tr.len, near('spinal_cord', 0.2), near('sciatic', 0.55), endArc]
      : [0.04 * tr.len, near('sciatic', 0.4), endArc];
    // etap w wolnym polu kotwicy (np. kora tuż przy podpisie) przesuwamy do najbliższego widocznego punktu toru
    const free = (x: number) => !anchorList.some((a) => { const p = at(tr, x); return Math.hypot(a[0] - p[0], a[1] - p[1]) < keepOut; });
    return s.map((x0) => {
      const x = Math.max(0, Math.min(endArc, x0));
      for (let d = 0; d < tr.len; d += 2 * u) {
        if (x + d <= endArc && free(x + d)) return x + d;
        if (x - d >= 0 && free(x - d)) return x - d;
      }
      return x;
    });
  }, [tr, anchorPts, view, endArc, anchorList, keepOut, u]);

  const pulseRefs = useRef<(SVGImageElement | null)[]>([]);
  const flashRef = useRef<SVGImageElement | null>(null);
  const stateRef = useRef(state01);
  stateRef.current = state01;
  const [stage, setStage] = useState(stages.length - 1);
  useEffect(() => setStage(stages.length - 1), [stages.length]);

  // pętla: pakiety pojawiają się na początku toru co odstęp (∝ 1/f) i biegną ze stałą prędkością
  useEffect(() => {
    if (!tr || !pxPerM || reducedMotion) return;
    const speed = SPEED_M_S * pxPerM;
    const live: number[] = []; // położenia (px) biegnących pakietów
    // start w stanie ustalonym bieżącego momentu (bez pustego toru po wejściu)
    const sp0 = spacingM(stateRef.current) * pxPerM;
    for (let s = endArc - 1e-3; s >= 0; s -= sp0) live.push(s);
    let phase = 0; // ułamek odstępu przebyty od ostatniego pakietu
    let flashAge = FLASH_SEC;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const step = speed * dt;
      for (let i = 0; i < live.length; i++) live[i] += step;
      for (let i = live.length - 1; i >= 0; i--) if (live[i] >= endArc) { live.splice(i, 1); flashAge = 0; }
      phase += step / (spacingM(stateRef.current) * pxPerM);
      while (phase >= 1) { phase -= 1; live.push((phase * spacingM(stateRef.current) * pxPerM)); }
      for (let i = 0; i < POOL; i++) {
        const el = pulseRefs.current[i];
        if (!el) continue;
        if (i < live.length) {
          const p = at(tr, live[i]);
          el.setAttribute('x', String(p[0] - R));
          el.setAttribute('y', String(p[1] - R));
          el.setAttribute('opacity', hidden(p) ? '0' : '1');
        } else el.setAttribute('opacity', '0');
      }
      flashAge += dt;
      const fl = flashRef.current;
      if (fl) {
        const e = at(tr, endArc);
        const k = Math.min(1, flashAge / FLASH_SEC);
        const r = R * (1.2 + 1.6 * k);
        fl.setAttribute('x', String(e[0] - r));
        fl.setAttribute('y', String(e[1] - r));
        fl.setAttribute('width', String(2 * r));
        fl.setAttribute('height', String(2 * r));
        fl.setAttribute('opacity', hidden(e) ? '0' : String(0.85 * (1 - k)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // hidden/R zależą od unit i kotwic, które zmieniają się razem z tr
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tr, pxPerM, reducedMotion, R, endArc]);

  if (!tr || !pxPerM) return null;

  // licznik: na końcu toru, po stronie osi ciała (między nogami), na własnym tle (§5a)
  const end = at(tr, endArc);
  const start = at(tr, 0);
  const side = Math.sign(start[0] - end[0]) || 1;
  const sprintOn = state01 >= 0.5;
  const lines = changeView ? [...counterLines(REST), '→', ...counterLines(SPRINT)] : counterLines(sprintOn ? SPRINT : REST);
  const fs = 13 * u;
  // tło licznika na całą długość tekstu (czcionka mono: ok. 0,62 em na znak) + marginesy (§5a: własne tło ≥ 85%)
  const boxW = Math.max(...lines.map((t) => t.length), 4) * fs * 0.62 + 20 * u;
  const boxH = (lines.length * 1.25 + 1.6) * fs;
  const bx = side > 0 ? end[0] + 22 * u : end[0] - 22 * u - boxW;
  const by = end[1] - boxH - 18 * u;
  const showCounter = SPRINT && REST;

  return (
    <g pointerEvents="none" aria-hidden={reducedMotion ? undefined : true}>
      {reducedMotion ? (
        (() => {
          const p = at(tr, stages[stage] ?? endArc);
          return (
            <>
              {!hidden(p) && <image href={SPRITE} x={p[0] - R} y={p[1] - R} width={2 * R} height={2 * R} />}
              {/* przełącznik etapów: kropki bez tekstu, bieżąca wypełniona */}
              <g
                pointerEvents="auto"
                role="button"
                tabIndex={0}
                aria-label="Następny etap drogi rozkazu ruchu"
                style={{ cursor: 'pointer' }}
                onClick={() => setStage((s) => (s + 1) % stages.length)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStage((s) => (s + 1) % stages.length); } }}
              >
                <rect x={bx} y={by + boxH + 6 * u} width={boxW} height={22 * u} rx={6 * u} fill="#0D1526" fillOpacity={0.9} />
                {stages.map((_, i) => (
                  <circle key={i} cx={bx + boxW / 2 + (i - (stages.length - 1) / 2) * 18 * u} cy={by + boxH + 17 * u} r={5 * u}
                    fill={i === stage ? '#E6ECF5' : 'none'} stroke="#E6ECF5" strokeWidth={1.4 * u} />
                ))}
              </g>
            </>
          );
        })()
      ) : (
        <>
          {Array.from({ length: POOL }, (_, i) => (
            <image key={i} ref={(el) => { pulseRefs.current[i] = el; }} href={SPRITE} width={2 * R} height={2 * R} opacity={0} />
          ))}
          <image ref={flashRef} href={SPRITE} opacity={0} />
        </>
      )}
      {showCounter && (
        <g>
          <rect x={bx} y={by} width={boxW} height={boxH} rx={6 * u} fill="#0D1526" fillOpacity={0.9} />
          {lines.map((t, i) => (
            <text key={i} x={bx + 10 * u} y={by + fs * (1.3 + i * 1.25)} fill="#E6ECF5"
              style={{ font: `${i === lines.length - 1 && !changeView ? 700 : 500} ${fs}px var(--font-mono, monospace)` }}>
              {t}
            </text>
          ))}
          <text x={bx + 10 * u} y={by + fs * (1.3 + lines.length * 1.25)} fill="#94A3B8" style={{ font: `500 ${fs * 0.85}px var(--font-body)` }}>
            {SPRINT!.unit}
          </text>
        </g>
      )}
    </g>
  );
}
