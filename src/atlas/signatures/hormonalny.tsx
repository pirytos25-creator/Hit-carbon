/**
 * Wyróżnik 2D układu hormonalnego: NADAWCA → ODBIORCA (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W9,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3). Reguła wspólna z 3D: src/biomotion/signatures/hormonalny_rules.ts.
 *
 * Znak: krople adrenaliny (sprite wypieczony w Blenderze: public/atlas/hormonalny/signature/drop.webp, powiększone) wypływają
 * z nadnerczy do żyły głównej dolnej i płyną z krwią (tory flows3d: nadnercze → serce, serce → mięśnie nóg, serce → wątroba).
 * Odbiorca: kropla, która dopłynie do wątroby, rozjaśnia ją (warstwa z Blendera, ta sama kamera co plansza:
 * signature/liver_glow.webp, przenikanie jasności); kropla u końca toru do mięśni krótko rozbłyska (koniec tego samego ruchu).
 *
 * Test zmiennej: zmienia się tylko GĘSTOŚĆ kropli (ile adrenaliny we krwi; stopień 1 → 3 z faktu 1× → ponad 12×,
 * ograniczony, chip „ilustracja”) i ich prędkość, która jest prędkością krwi z ROZDZIAŁU (ta sama umowna skala).
 * Licznik: wartość faktu adrenaliny („1×” / „ponad 12×”) i jednostka z faktu.
 * Tylko widok „front” (głowa i tułów). W zbliżeniu nadnercza ta sama prędkość w metrach dawałaby kroplę przelatującą przez
 * kadr w ok. 1 s, więc zbliżenie pokazuje sam podpis rdzenia (bez ruchu).
 * prefers-reduced-motion: stopklatka – krople rozłożone na torach co odstęp bieżącego stanu, wątroba rozjaśniona do połowy.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import FACTS from '../data/facts/hormonalny.json';
import {
  GLOW_PEAK, RECEIVER_TRACKS, counterText, dropSpacingM, dropSpeedMS, glowFor, isEndoTrack,
} from '../../biomotion/signatures/hormonalny_rules';

const CHECKED = new Set(['checked_agent', 'checked_human', 'checked']);
interface FactRow { id: string; value?: string; unit?: string; status?: string }
const rows = (FACTS as { facts: FactRow[] }).facts;
const fact = (id: string) => {
  const f = rows.find((x) => x.id === id);
  return f && CHECKED.has(f.status ?? '') ? f : null;
};
const ADR = fact('hormonalny.metric.adrenalina_we_krwi');
const ADR_REST = fact('hormonalny.metric.adrenalina_we_krwi.rest');

const BASE = import.meta.env.BASE_URL;
const DROP = `${BASE}atlas/hormonalny/signature/drop.webp`;
const LIVER = `${BASE}atlas/hormonalny/signature/liver_glow.webp`;
const FLASH_SEC = 0.5;

// ---------------------------------------------------------------- geometria toru w SVG
interface Track { id: string; pts: [number, number][]; cum: number[]; len: number }
function track(id: string, pts: [number, number][]): Track {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { id, pts, cum, len: cum[cum.length - 1] };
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

// położenie warstwy wątroby = położenie renderu planszy (środek kamery rzutuje się na środek obrazu)
interface AnchorsLite { resolution: [number, number]; views: Record<string, { camera?: { center: [number, number, number] } }> }
let anchorsPromise: Promise<AnchorsLite | null> | null = null;
const loadAnchors = () =>
  (anchorsPromise ??= fetch(`${BASE}atlas/hormonalny/anchors.json`)
    .then((r) => (r.ok ? (r.json() as Promise<AnchorsLite>) : null))
    .catch(() => null));

export default function HormonalnySignature({ view, state01, changeView, reducedMotion, project, paths, anchorPts, unit }: SignatureProps2D) {
  const u = unit;
  const front = view === 'front';
  const tracks = useMemo(
    () => (front ? paths.filter((p) => isEndoTrack(p.id) && p.pts.length > 1).map((p) => track(p.id, p.pts)) : []),
    [paths, front]
  );
  const pxPerM = useMemo(() => {
    const a = project([0, 0, 0]), b = project([0, 0, 1]);
    return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
  }, [project]);

  const [anch, setAnch] = useState<AnchorsLite | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAnchors().then((a) => alive && setAnch(a));
    return () => {
      alive = false;
    };
  }, []);
  const frame = useMemo(() => {
    const v = anch?.views[view];
    if (!anch || !v?.camera || !front) return null;
    const [W, H] = anch.resolution;
    const c = project(v.camera.center);
    return c ? { x: c[0] - W / 2, y: c[1] - H / 2, W, H } : null;
  }, [anch, view, project, front]);

  const R = 5.5 * u; // promień kropli na ekranie (sprite z poświatą)
  const keepOut = 14 * u + R * 0.6; // wolne pole wokół kotwic podpisów (kontrakt §3)
  const anchorList = useMemo(() => Object.values(anchorPts), [anchorPts]);
  const hidden = (p: [number, number]) => anchorList.some((a) => Math.hypot(a[0] - p[0], a[1] - p[1]) < keepOut);

  // pula sprite'ów na tor: tyle, ile mieści się przy największej gęstości (+2)
  const pool = useMemo(
    () => tracks.map((t) => (pxPerM ? Math.ceil(t.len / (dropSpacingM(1) * pxPerM)) + 2 : 0)),
    [tracks, pxPerM]
  );
  const dropRefs = useRef<(SVGImageElement | null)[][]>([]);
  const liverRef = useRef<SVGImageElement | null>(null);
  const flashRef = useRef<SVGImageElement | null>(null);
  const stateRef = useRef(state01);
  stateRef.current = state01;

  /** Stan ustalony (start, stopklatka): krople co odstęp bieżącego stanu, przesunięte o `off` (0–1 odstępu). */
  const steady = (t: Track, s01: number, off: number) => {
    const sp = dropSpacingM(s01) * pxPerM;
    const out: number[] = [];
    for (let s = off * sp; s < t.len; s += sp) out.push(s);
    return out;
  };

  useEffect(() => {
    if (!tracks.length || !pxPerM || reducedMotion) return;
    const live = tracks.map((t) => steady(t, stateRef.current, 0.5));
    const phase = tracks.map(() => 0.5);
    let liverAge = 10, flashAge = 10;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s01 = stateRef.current;
      const step = dropSpeedMS(s01) * pxPerM * dt;
      const sp = dropSpacingM(s01) * pxPerM;
      tracks.forEach((t, k) => {
        const L = live[k];
        for (let i = 0; i < L.length; i++) L[i] += step;
        for (let i = L.length - 1; i >= 0; i--) {
          if (L[i] >= t.len) {
            L.splice(i, 1);
            if (t.id === RECEIVER_TRACKS.liver) liverAge = 0;
            if (t.id === RECEIVER_TRACKS.muscle) flashAge = 0;
          }
        }
        phase[k] += step / sp;
        while (phase[k] >= 1) {
          phase[k] -= 1;
          if (L.length < pool[k]) L.push(phase[k] * sp);
        }
        const refs = dropRefs.current[k] ?? [];
        for (let i = 0; i < refs.length; i++) {
          const el = refs[i];
          if (!el) continue;
          if (i < L.length) {
            const p = at(t, L[i]);
            el.setAttribute('x', String(p[0] - R));
            el.setAttribute('y', String(p[1] - R));
            el.setAttribute('opacity', hidden(p) ? '0' : '1');
          } else el.setAttribute('opacity', '0');
        }
      });
      liverAge += dt;
      flashAge += dt;
      liverRef.current?.setAttribute('opacity', String(glowFor(liverAge)));
      const fl = flashRef.current;
      const mt = tracks.find((t) => t.id === RECEIVER_TRACKS.muscle);
      if (fl && mt) {
        const e = at(mt, mt.len);
        const kf = Math.min(1, flashAge / FLASH_SEC);
        const r = R * (1.1 + 1.6 * kf);
        fl.setAttribute('x', String(e[0] - r));
        fl.setAttribute('y', String(e[1] - r));
        fl.setAttribute('width', String(2 * r));
        fl.setAttribute('height', String(2 * r));
        fl.setAttribute('opacity', hidden(e) ? '0' : String(0.9 * (1 - kf)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // hidden/R/pool zależą od unit, kotwic i torów, które zmieniają się razem z tracks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks, pxPerM, reducedMotion, R]);

  if (!front || !tracks.length || !pxPerM) return null;

  // licznik: przy sercu (koniec toru z prawego nadnercza), po stronie prawej ciała (lewa strona obrazu), na własnym tle (§5a)
  const heartT = tracks.find((t) => t.id === 'adrenalina_nadnercze_prawe') ?? tracks[0];
  const heart = at(heartT, heartT.len);
  const lines = changeView
    ? [`${counterText(ADR_REST?.value)} → ${counterText(ADR?.value)}`]
    : [counterText((state01 >= 0.5 ? ADR : ADR_REST)?.value)];
  const fs = 13 * u;
  const boxW = Math.max(...lines.map((t) => t.length), 4) * fs * 0.62 + 20 * u;
  const boxH = (lines.length * 1.25 + 1.6) * fs;
  const bx = heart[0] - 34 * u - boxW;
  const by = heart[1] - boxH / 2 - 26 * u;
  const showCounter = !!(ADR && ADR_REST);

  // maska warstwy wątroby: wolne pole 14 px wokół kotwic (kontrakt §3)
  const maskId = 'endo-sig-liver';

  return (
    <g pointerEvents="none" aria-hidden="true">
      {frame && (
        <>
          <defs>
            <mask id={maskId} maskUnits="userSpaceOnUse" x={frame.x} y={frame.y} width={frame.W} height={frame.H}>
              <rect x={frame.x} y={frame.y} width={frame.W} height={frame.H} fill="#fff" />
              {anchorList.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={14 * u} fill="#000" />
              ))}
            </mask>
          </defs>
          <image
            ref={liverRef}
            href={LIVER}
            x={frame.x}
            y={frame.y}
            width={frame.W}
            height={frame.H}
            opacity={reducedMotion ? GLOW_PEAK / 2 : 0}
            mask={`url(#${maskId})`}
          />
        </>
      )}
      {reducedMotion
        ? tracks.map((t) =>
            steady(t, state01, 0.5).map((s, i) => {
              const p = at(t, s);
              return hidden(p) ? null : <image key={`${t.id}-${i}`} href={DROP} x={p[0] - R} y={p[1] - R} width={2 * R} height={2 * R} />;
            })
          )
        : tracks.map((t, k) =>
            Array.from({ length: pool[k] }, (_, i) => (
              <image
                key={`${t.id}-${i}`}
                ref={(el) => {
                  (dropRefs.current[k] ??= [])[i] = el;
                }}
                href={DROP}
                width={2 * R}
                height={2 * R}
                opacity={0}
              />
            ))
          )}
      {!reducedMotion && <image ref={flashRef} href={DROP} opacity={0} />}
      {showCounter && (
        <g>
          <rect x={bx} y={by} width={boxW} height={boxH} rx={6 * u} fill="#0D1526" fillOpacity={0.9} />
          {lines.map((t, i) => (
            <text key={i} x={bx + 10 * u} y={by + fs * (1.3 + i * 1.25)} fill="#E6ECF5"
              style={{ font: `700 ${fs}px var(--font-mono, monospace)` }}>
              {t}
            </text>
          ))}
          <text x={bx + 10 * u} y={by + fs * (1.3 + lines.length * 1.25)} fill="#94A3B8" style={{ font: `500 ${fs * 0.85}px var(--font-body)` }}>
            {ADR!.unit}
          </text>
        </g>
      )}
    </g>
  );
}
