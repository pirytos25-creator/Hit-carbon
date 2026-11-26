/**
 * Wyróżnik CIEPŁO (skóra), wersja 2D. Kontrakt: docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3,
 * specyfikacja: docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md §W4.
 *
 * Jeden ruch na planszy: STRUMIEŃ w żyłach skóry (jasne pasy płynące po torach vein_saphenous, vein_small_saphenous,
 * vein_cephalic). Krople potu i poświata skóry zmieniają się tylko przy zmianie momentu (bez pętli).
 *
 * Test zmiennej (variable: „ile krwi płynie pod skórą i gdzie ciało się poci”):
 *  - stopień przepływu skórnego (1 niski, 2 średni, 3 wysoki) → tempo pętli 2,6 / 1,6 / 1,0 s (kontrakt §2) i długość pasa;
 *    kierunek z faktów (powlokowy.summary.sprint: na starcie naczynia skóry się zwężają, po pracy rozszerzają;
 *    role.great_saphenous / cephalic / vessels_sup .sprint: więcej krwi ze skóry), krok między stopniami umowny
 *    → chip „ilustracja”;
 *  - spoczynek = stopień 2; przejście do „Koniec treningu” pokazuje przebieg w czasie: najpierw stopień 1
 *    (start pracy, zwężenie), potem wzrost do 3 i dopiero wtedy pojawiają się krople (pocenie rozkręca się później);
 *  - krople (powiększone, chip „powiększone”): gęstość na m² czoło : dłoń = 14 : 1 z faktu metric.pot_czolo_i_dlon (public/atlas/powlokowy/signature/
 *    drops.json, plate_powlokowy.py); pozostałe obszary 3 stopnie umowne.
 *  - poświata: rendery planszy (spoczynek → koniec treningu) przenika rama; komponent jej nie dubluje.
 * prefers-reduced-motion: stopklatka (pasy w stałych miejscach, gęstość i długość jak dla stopnia; bez przebiegu „start”).
 * Koszt: ok. 20 pasów (2 linie łamane) aktualizowanych w jednym requestAnimationFrame + statyczna grupa kropli.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';

const BASE = import.meta.env.BASE_URL;
/** Tempo pętli (s na odstęp między pasami) dla stopni 1/2/3, kontrakt §2. */
const PERIOD = [2.6, 1.6, 1.0];
/** Przebieg w czasie po zmianie momentu na „Koniec treningu” (s): zwężenie, przytrzymanie, wzrost. */
const STORY = { dipEnd: 0.9, holdEnd: 1.5, riseEnd: 3.0 };
const SKIN_CTX = '#9AA4B5'; // kolor kontekstu skóry (palette.json → context.skin): krople matowe, nieprzezroczyste
const KEEP_FREE_PX = 14; // kontrakt §3: wolny promień wokół kotwic podpisów

interface Drop { p: [number, number, number]; n: [number, number, number]; c: string }
let dropsCache: Promise<Drop[]> | null = null;
function loadDrops(): Promise<Drop[]> {
  dropsCache ??= fetch(`${BASE}atlas/powlokowy/signature/drops.json`)
    .then((r) => (r.ok ? r.json() : { drops: [] }))
    .then((d: { drops: Drop[] }) => d.drops)
    .catch(() => []);
  return dropsCache;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

/** Stopień przepływu (1–3, ciągły) i widoczność kropli (0–1) w chwili `t` od wejścia w moment (null = bez przebiegu). */
export function heatState(state01: number, tSinceUp: number | null): { degree: number; drops: number } {
  if (tSinceUp === null) return { degree: 2 + state01, drops: smooth((state01 - 0.5) / 0.5) };
  const t = tSinceUp;
  if (t < STORY.dipEnd) return { degree: 2 - smooth(t / STORY.dipEnd), drops: 0 };
  if (t < STORY.holdEnd) return { degree: 1, drops: 0 };
  const k = smooth((t - STORY.holdEnd) / (STORY.riseEnd - STORY.holdEnd));
  return { degree: 1 + 2 * k, drops: k };
}

function periodFor(degree: number): number {
  const d = Math.max(1, Math.min(3, degree));
  const i = Math.min(1, Math.floor(d - 1));
  const f = d - 1 - i;
  return PERIOD[i] + (PERIOD[i + 1] - PERIOD[i]) * f;
}

interface PathGeo { pts: [number, number][]; cum: number[]; len: number }
function pathGeo(pts: [number, number][]): PathGeo {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
/** Odcinek toru [s0, s1] (długości wzdłuż toru) jako punkty linii łamanej. */
function subPath(g: PathGeo, s0: number, s1: number): string {
  const out: string[] = [];
  const at = (s: number) => {
    let i = 1;
    while (i < g.cum.length - 1 && g.cum[i] < s) i++;
    const a = g.cum[i - 1], b = g.cum[i];
    const f = b > a ? (s - a) / (b - a) : 0;
    const p = g.pts[i - 1], q = g.pts[i];
    return `${(p[0] + (q[0] - p[0]) * f).toFixed(1)},${(p[1] + (q[1] - p[1]) * f).toFixed(1)}`;
  };
  out.push(at(s0));
  for (let i = 1; i < g.cum.length - 1; i++) if (g.cum[i] > s0 && g.cum[i] < s1) out.push(`${g.pts[i][0].toFixed(1)},${g.pts[i][1].toFixed(1)}`);
  out.push(at(s1));
  return out.join(' ');
}

export default function PowlokowySignature({ view, state01, changeView, reducedMotion, project, paths, anchorPts, unit, colors }: SignatureProps2D) {
  const [drops, setDrops] = useState<Drop[]>([]);
  useEffect(() => { let alive = true; void loadDrops().then((d) => alive && setDrops(d)); return () => { alive = false; }; }, []);

  const bodyView = view === 'front' || view === 'back';
  const geos = useMemo(() => (bodyView ? paths.filter((p) => p.pts.length > 1).map((p) => pathGeo(p.pts)) : []), [paths, bodyView]);
  const spacing = 64 * unit;
  const bandsPerPath = geos.map((g) => Math.max(1, Math.floor(g.len / spacing)));

  // krople widoczne w tym widoku: ściana zwrócona do kamery (przód −Y, tył +Y), poza kołem 14 px wokół kotwic
  const dropPts = useMemo(() => {
    if (!bodyView) return [] as [number, number][];
    const sign = view === 'front' ? -1 : 1;
    const free = (KEEP_FREE_PX + 4) * unit;
    const anchors = Object.values(anchorPts);
    const out: [number, number][] = [];
    for (const d of drops.slice(0, 260)) {
      if (d.n[1] * sign < 0.3) continue;
      const q = project(d.p);
      if (!q) continue;
      if (anchors.some((a) => Math.hypot(a[0] - q[0], a[1] - q[1]) < free)) continue;
      out.push(q);
    }
    return out;
  }, [drops, view, bodyView, project, anchorPts, unit]);

  // przebieg „start pracy → po treningu” liczony od chwili, gdy moment zaczyna rosnąć od spoczynku
  const upRef = useRef<{ t0: number | null; prev: number }>({ t0: null, prev: state01 });
  const u = upRef.current;
  if (!reducedMotion && !changeView && state01 > u.prev && u.prev < 0.05) u.t0 = performance.now();
  if (state01 < u.prev) u.t0 = null; // powrót do spoczynku: bez przebiegu
  u.prev = state01;
  // stan czytany w pętli przez ref: zmiana state01 (co klatkę przejścia) nie restartuje pętli ani fazy pasów
  const live = useRef({ state01, changeView, reducedMotion });
  live.current = { state01, changeView, reducedMotion };

  const bandRefs = useRef<(SVGPolylineElement | null)[]>([]);
  const coreRefs = useRef<(SVGPolylineElement | null)[]>([]);
  const dropsRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!bodyView) return;
    let raf = 0;
    let phase = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const { state01: s01, changeView: chg, reducedMotion: red } = live.current;
      const t = upRef.current.t0 === null ? null : (now - upRef.current.t0) / 1000;
      const st = chg ? { degree: 3, drops: 1 } : heatState(s01, red || t === null || t > STORY.riseEnd + 1 ? null : t);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!red) phase = (phase + dt / periodFor(st.degree)) % 1;
      const bandLen = spacing * (0.22 + 0.12 * (Math.max(1, st.degree) - 1)); // dłuższy pas = więcej krwi (stopień)
      let k = 0;
      geos.forEach((g, gi) => {
        for (let b = 0; b < bandsPerPath[gi]; b++, k++) {
          const s1 = ((b + (red ? 0.5 : phase)) * spacing) % (bandsPerPath[gi] * spacing);
          const head = Math.min(g.len, s1 + (g.len - bandsPerPath[gi] * spacing) / 2 + bandLen);
          const tail = Math.max(0, head - bandLen);
          const pts = subPath(g, tail, head);
          bandRefs.current[k]?.setAttribute('points', pts);
          coreRefs.current[k]?.setAttribute('points', pts);
        }
      });
      dropsRef.current?.setAttribute('opacity', st.drops.toFixed(3));
      // stopklatka (prefers-reduced-motion): jedna klatka na zmianę stanu, bez pętli
      if (!red) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [bodyView, geos, bandsPerPath, spacing, reducedMotion, reducedMotion ? state01 : 0, reducedMotion ? changeView : false]);

  if (!bodyView) return null;
  const vein = colors.flow('vein');
  const r = 3.6 * unit;
  let k = 0;
  return (
    <g className="atlas-signature-cieplo" pointerEvents="none" aria-hidden="true">
      <defs>
        <radialGradient id="pwl-drop" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#F4F7FB" />
          <stop offset="0.45" stopColor={SKIN_CTX} />
          <stop offset="1" stopColor="#5B6476" />
        </radialGradient>
      </defs>
      {/* strumień w żyłach skóry: pas z poświatą (objętość) + jasny rdzeń */}
      {geos.map((_g, gi) =>
        Array.from({ length: bandsPerPath[gi] }, () => {
          const i = k++;
          return (
            <g key={`b-${gi}-${i}`}>
              <polyline ref={(el) => { bandRefs.current[i] = el; }} fill="none" stroke={vein} strokeWidth={6 * unit} strokeOpacity={0.55} strokeLinecap="round" strokeLinejoin="round" />
              <polyline ref={(el) => { coreRefs.current[i] = el; }} fill="none" stroke="#EEF3FF" strokeWidth={2.2 * unit} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })
      )}
      {/* krople potu: kształt z objętością (gradient), matowe, w kolorze kontekstu skóry */}
      <g ref={dropsRef} opacity={0}>
        {dropPts.map(([x, y], i) => (
          <path
            key={i}
            d={`M ${x} ${y - r * 1.5} C ${x + r * 0.9} ${y - r * 0.4}, ${x + r} ${y + r * 0.9}, ${x} ${y + r} C ${x - r} ${y + r * 0.9}, ${x - r * 0.9} ${y - r * 0.4}, ${x} ${y - r * 1.5} Z`}
            fill="url(#pwl-drop)"
            stroke="#1E2533"
            strokeWidth={0.6 * unit}
          />
        ))}
      </g>
    </g>
  );
}
