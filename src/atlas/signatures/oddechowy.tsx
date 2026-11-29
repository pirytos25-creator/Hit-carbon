import { useEffect, useMemo, useRef } from 'react';
import type { SignatureProps2D } from './contract';
import {
  FULL_INSPIRATION_PHASE, PARTICLE_R_M, advancePhase, densityAt, fillAt, particleSeed, particleU, spreadAt,
} from '../../biomotion/signatures/oddechowy_rules';

/**
 * Wyróżnik OBJĘTOŚĆ (układ oddechowy), wersja 2D. Kontrakt: docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3,
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W5, reguła: src/biomotion/signatures/oddechowy_rules.ts.
 *
 * Znak: cząstki powietrza (sprite kuli z Blendera: public/atlas/oddechowy/signature/air.webp, kolor --sys-resp-light,
 * chip „powiększone”) na torach air_trachea_r i air_trachea_l rzuconych na widok `front`. Przy wdechu fala cząstek
 * wchodzi od krtani przez tchawicę i oskrzela główne w głąb płuc (tam rozchodzi się w chmurę), przy wydechu wraca.
 * Zmienna (test zmiennej): jak często i jak głęboko oddychamy: tempo cyklu w czasie rzeczywistym (14 → 36 /min,
 * okres 4,3 → 1,7 s) i liczba cząstek w jednym wdechu ∝ objętość oddechowa (0,5 → 2,5 L, 5×). Nic więcej się nie zmienia.
 * prefers-reduced-motion: stopklatka pełnego wdechu (gęstość zgodna ze stanem). „Co się zmieniło”: ten sam ruch.
 * Koszt: pula 150 obrazów, co klatkę tylko atrybuty własnych elementów (bez renderu Reacta).
 */

const POOL = 150;
const ANCHOR_FREE = 14; // promień wolny wokół kotwic podpisów (kontrakt §3), w pikselach ekranu
const MIN_R_PX = 3.2; // najmniejszy promień cząstki na ekranie (czytelność na telefonie)
const BASE = import.meta.env.BASE_URL;

interface Track2D {
  pts: [number, number][];
  cum: number[];
  len: number;
}

function track(pts: [number, number][]): Track2D {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}

function pointAt(t: Track2D, u: number): [number, number] {
  const s = Math.min(1, Math.max(0, u)) * t.len;
  let lo = 0, hi = t.cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (t.cum[m] <= s) lo = m; else hi = m;
  }
  const seg = t.cum[hi] - t.cum[lo] || 1;
  const k = (s - t.cum[lo]) / seg;
  const a = t.pts[lo], b = t.pts[hi];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

export default function OddechowySignature(props: SignatureProps2D) {
  const { paths, anchorPts, unit, state01, reducedMotion, project } = props;

  const tracks = useMemo(() => {
    const byId = (id: string) => paths.find((p) => p.id === id && p.pts.length > 1);
    return [byId('air_trachea_r'), byId('air_trachea_l')].filter(Boolean).map((p) => track(p!.pts));
  }, [paths]);

  // Skala metry → jednostki SVG z rzutu widoku (rzut ortograficzny: ta sama w całym kadrze).
  const pxPerM = useMemo(() => {
    const a = project([0, 0, 1.35]), b = project([0.1, 0, 1.35]);
    return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1 : 0;
  }, [project]);
  const rPx = Math.max(PARTICLE_R_M * pxPerM, MIN_R_PX * unit);
  const seeds = useMemo(() => Array.from({ length: POOL }, (_, i) => particleSeed(i)), []);
  const holes = useMemo(() => Object.values(anchorPts), [anchorPts]);

  const refs = useRef<(SVGImageElement | null)[]>([]);
  const live = useRef({ state01, rPx });
  live.current = { state01, rPx };
  const phase = useRef(FULL_INSPIRATION_PHASE);

  useEffect(() => {
    if (!tracks.length || !pxPerM) return;
    const free = (ANCHOR_FREE * unit) ** 2;
    const draw = (ph: number) => {
      const { state01: s, rPx: r } = live.current;
      const fill = fillAt(ph);
      const dens = densityAt(s);
      for (let i = 0; i < POOL; i++) {
        const el = refs.current[i];
        if (!el) continue;
        const sd = seeds[i];
        const t = tracks[sd.side % tracks.length];
        const u = particleU(sd.o, fill);
        if (sd.keep >= dens || u < 0 || u > 1) {
          el.setAttribute('visibility', 'hidden');
          continue;
        }
        const [cx, cy] = pointAt(t, u);
        const rr = spreadAt(u) * pxPerM * sd.r;
        const x = cx + Math.cos(sd.a) * rr, y = cy + Math.sin(sd.a) * rr * 0.8;
        if (holes.some(([hx, hy]) => (hx - x) ** 2 + (hy - y) ** 2 < free)) {
          el.setAttribute('visibility', 'hidden');
          continue;
        }
        el.setAttribute('visibility', 'visible');
        el.setAttribute('x', (x - r).toFixed(1));
        el.setAttribute('y', (y - r).toFixed(1));
        el.setAttribute('width', (2 * r).toFixed(1));
        el.setAttribute('height', (2 * r).toFixed(1));
      }
    };
    if (reducedMotion) {
      draw(FULL_INSPIRATION_PHASE); // stopklatka: pełny wdech
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      phase.current = advancePhase(phase.current, dt, live.current.state01);
      draw(phase.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // state01 restartuje efekt tylko w stopklatce (pętla czyta go z `live` bez restartu w przejściu 0,9 s)
  }, [tracks, pxPerM, seeds, holes, unit, reducedMotion, reducedMotion ? state01 : -1]);

  if (!tracks.length || !pxPerM) return null;
  return (
    <g aria-hidden="true" pointerEvents="none">
      {seeds.map((_, i) => (
        <image
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          href={`${BASE}atlas/oddechowy/signature/air.webp`}
          visibility="hidden"
          width={2 * rPx}
          height={2 * rPx}
        />
      ))}
    </g>
  );
}
