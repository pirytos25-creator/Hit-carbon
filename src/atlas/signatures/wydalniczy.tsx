/**
 * Wyróżnik FILTR (układ moczowy), wersja 2D. Kontrakt: docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3,
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W7, reguła (wspólna z 3D):
 * src/biomotion/signatures/wydalniczy_rules.ts.
 *
 * Znak: sprite'y wypieczone w Blenderze (public/atlas/wydalniczy/signature/, blender/atlas/plate_wydalniczy.py
 * WYD_SIGNATURE_SPRITE=1): krwinka (dwuwklęsły krążek Evansa–Funga, powiększona) i kropla przesączu (urinary.light).
 *  - Widok jamy brzusznej: krwinki płyną z aorty tętnicami nerkowymi do obu nerek (tory artery_kidney_R/L).
 *  - Nefron (schemat): krwinki dopływają do kłębuszka (d_blood_in), a krople przesączu płyną kanalikiem (d_filtrate)
 *    i prawie wszystkie wracają do krwi (d_water_back); 1 z 20 spływa kanalikiem zbiorczym dalej jako mocz.
 * Test zmiennej: przy zmianie momentu zmienia się TYLKO gęstość krwinek (ile krwi wpływa do nerek, fakt −30%).
 * Prędkość jest stała i poglądowa. Proporcja powrotu przesączu jest ta sama w obu momentach.
 * „Co się zmieniło”: bez nowego ruchu. prefers-reduced-motion: stopklatka (ta sama gęstość, krople w drodze powrotnej).
 * Wolne pole 14 px wokół kotwic podpisów: cząstka w nim jest ukryta.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { SignatureProps2D } from './contract';
import {
  FILTRATE_CYCLE,
  FILTRATE_TRACK,
  FILTRATE_TRAVEL_S,
  RBC_TRACKS,
  RBC_TRAVEL_S,
  RETURN_TRACK,
  ROUTE_TRAVEL_S,
  URINE_TRACK,
  keep,
  rbcDensity,
  toUrine,
} from '../../biomotion/signatures/wydalniczy_rules';

const BASE = import.meta.env.BASE_URL;
const RBC_SPRITE = `${BASE}atlas/wydalniczy/signature/rbc.webp`;
const DROP_SPRITE = `${BASE}atlas/wydalniczy/signature/filtrate.webp`;
const RBC_PER_TRACK = { body: 16, nephron: 10 };
const DROPS = 2 * FILTRATE_CYCLE; // 2 cykle naraz: dwie krople moczu na całym torze, reszta wraca
const STILL_PHASE = 0.37; // stopklatka

type Pt = [number, number];
interface Poly { pts: Pt[]; cum: number[]; len: number }
function poly(pts: Pt[]): Poly {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
function at(p: Poly, s: number): Pt {
  const x = Math.min(p.len, Math.max(0, s));
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < x) i++;
  const a = p.pts[i - 1], b = p.pts[i];
  const seg = p.cum[i] - p.cum[i - 1] || 1;
  const f = (x - p.cum[i - 1]) / seg;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function nearestIdx(pts: Pt[], q: Pt) {
  let best = Infinity, bi = 0;
  pts.forEach((p, i) => {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < best) { best = d; bi = i; }
  });
  return bi;
}

interface Particle { kind: 'rbc' | 'drop'; route: Poly; offset: number; travelS: number; keepIdx: number; split?: number }

export default function WydalniczyFiltr({ paths, anchorPts, unit, state01, reducedMotion }: SignatureProps2D) {
  const u = unit;
  const byId = useMemo(() => new Map(paths.map((p) => [p.id, p.pts as Pt[]])), [paths]);

  // cząstki tego widoku (stała pula; gęstość krwinek steruje tylko tym, które są widoczne)
  const particles = useMemo<Particle[]>(() => {
    const out: Particle[] = [];
    for (const id of RBC_TRACKS) {
      const pts = byId.get(id);
      if (!pts || pts.length < 2) continue;
      const route = poly(pts);
      const n = id === 'd_blood_in' ? RBC_PER_TRACK.nephron : RBC_PER_TRACK.body;
      for (let i = 0; i < n; i++) out.push({ kind: 'rbc', route, offset: i / n, travelS: RBC_TRAVEL_S, keepIdx: i });
    }
    const filt = byId.get(FILTRATE_TRACK), down = byId.get(URINE_TRACK), back = byId.get(RETURN_TRACK);
    if (filt && down && back && filt.length > 1 && down.length > 1 && back.length > 1) {
      // powrót: z końca kanalika w dół cewki zbiorczej do miejsca wyjścia wody, potem do naczynia
      const k = nearestIdx(down, back[0]);
      const ret = poly([...filt, ...down.slice(0, k + 1), ...back]);
      const uri = poly([...filt, ...down]);
      const split = poly(filt).len; // do tego miejsca wszystkie krople płyną tak samo (kanalik)
      for (let i = 0; i < DROPS; i++) {
        const route = toUrine(i) ? uri : ret;
        out.push({ kind: 'drop', route, offset: i / DROPS, travelS: FILTRATE_TRAVEL_S + ROUTE_TRAVEL_S, keepIdx: i, split });
      }
    }
    return out;
  }, [byId]);

  const anchorList = useMemo(() => Object.values(anchorPts), [anchorPts]);
  // kropla wyraźnie większa od kropek akwaporyn na kanaliku zbiorczym (render), żeby ich nie mylić
  const R = { rbc: 5 * u, drop: 5.2 * u };
  const keepOut = 14 * u;
  const hidden = (p: Pt, r: number) => anchorList.some((a) => Math.hypot(a[0] - p[0], a[1] - p[1]) < keepOut + r * 0.6);

  // położenie cząstki dla czasu t (s); kropla: kanalik w FILTRATE_TRAVEL_S, dalsza droga w ROUTE_TRAVEL_S
  const place = (q: Particle, t: number): Pt => {
    const f = ((t / q.travelS + q.offset) % 1 + 1) % 1;
    if (q.kind === 'rbc' || q.split == null) return at(q.route, f * q.route.len);
    const fa = FILTRATE_TRAVEL_S / q.travelS;
    const s = f < fa ? (f / fa) * q.split : q.split + ((f - fa) / (1 - fa)) * (q.route.len - q.split);
    return at(q.route, s);
  };
  const visible = (q: Particle, s01: number) => q.kind === 'drop' || keep(q.keepIdx) < rbcDensity(s01);

  const refs = useRef<(SVGImageElement | null)[]>([]);
  const live = useRef(state01);
  live.current = state01;
  useEffect(() => {
    if (reducedMotion || particles.length === 0) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const s01 = live.current;
      particles.forEach((q, i) => {
        const el = refs.current[i];
        if (!el) return;
        const r = R[q.kind];
        const p = place(q, t);
        const show = visible(q, s01) && !hidden(p, r);
        el.setAttribute('x', (p[0] - r).toFixed(1));
        el.setAttribute('y', (p[1] - r).toFixed(1));
        el.setAttribute('opacity', show ? '1' : '0');
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // R, place, visible, hidden zależą od u, particles i anchorList
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [particles, reducedMotion, u, anchorList]);

  if (particles.length === 0) return null;
  return (
    <g aria-hidden="true" pointerEvents="none">
      {particles.map((q, i) => {
        const r = R[q.kind];
        // stopklatka (i pierwsza klatka przed pętlą): położenie dla stałej fazy
        const p = place(q, STILL_PHASE * q.travelS);
        const show = visible(q, state01) && !hidden(p, r);
        return (
          <image
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            href={q.kind === 'rbc' ? RBC_SPRITE : DROP_SPRITE}
            x={p[0] - r}
            y={p[1] - r}
            width={2 * r}
            height={2 * r}
            opacity={show ? 1 : 0}
          />
        );
      })}
    </g>
  );
}
