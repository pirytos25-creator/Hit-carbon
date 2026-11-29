/**
 * Wyróżnik MAGAZYN (układ pokarmowy i wątroba), wersja 2D. Kontrakt: docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3,
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W6, reguła (wspólna z 3D):
 * src/biomotion/signatures/pokarmowy_rules.ts.
 *
 * Jeden ruch w pętli: KROPLE GLUKOZY (kształt z objętością: gradient + obrys; powiększone, chip „powiększone”) płyną
 * z wątroby do krwi po torach żył wątrobowych: w zbliżeniu glucose_right / _middle / _left (żyły wątrobowe HuBMAP
 * w półprzezroczystej torebce wątroby), z przodu hepatic_out (żyły wątrobowe → ż. główna dolna).
 * Test zmiennej („ile glukozy wątroba oddaje do krwi”): gęstość kropli = tempo oddawania glukozy (1× → 5×, środek
 * przedziału 4–6× z faktu), tempo pętli 2,6 → 1,0 s na odstęp kropli.
 * Bez pętli: STRUMIEŃ w żyle wrotnej (z przodu, portal_smv i portal_splenic): stały wzór pasów, którego jasność ∝
 * przepływ krwi przez wątrobę (1,6 → 0,4 L/min, ok. 4× ciemniej); zmienia się tylko w przejściu momentu.
 *
 * Z przodu żyły leżą głównie za wątrobą i jelitami, więc krople i strumień są przycięte maskami widocznych pikseli
 * tych naczyń (render Blendera, ta sama kamera: public/atlas/pokarmowy/signature/mask_front_{hepatic,portal}.webp).
 * W zbliżeniu torebka wątroby jest półprzezroczysta, więc żyły wątrobowe widać: krople bez maski.
 * Wolne koło 14 px wokół kotwic podpisów (kontrakt §3). prefers-reduced-motion: stopklatka (gęstość jak dla momentu).
 * Koszt: ≤ 150 kropli (transform w jednym requestAnimationFrame) + 2 statyczne linie łamane.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import { PALETTE } from '../palette';
import { PERIOD_S, byDegree, dropDegree, dropDensity, isDropTrack, isPortalTrack, keep, portalBrightness } from '../../biomotion/signatures/pokarmowy_rules';

const BASE = import.meta.env.BASE_URL;
const MAX_DROPS = 150;
const DROP_R_PX = 4.2; // promień kropli (px ekranu)
const SPACING_PX = 15; // odstęp kropli przy pełnej gęstości (px ekranu)
const ANCHOR_FREE_PX = 14;
const PORTAL_W_PX = 9; // szerokość pędzla strumienia przed maską
const PORTAL_SPACING_PX = 26;

interface Cam { center: [number, number, number] }
interface AnchorsLite { resolution: [number, number]; views: Record<string, { camera?: Cam; resolution?: [number, number] }> }
let anchorsPromise: Promise<AnchorsLite | null> | null = null;
const loadAnchors = () =>
  (anchorsPromise ??= fetch(`${BASE}atlas/pokarmowy/anchors.json`)
    .then((r) => (r.ok ? (r.json() as Promise<AnchorsLite>) : null))
    .catch(() => null));

const hexRgb = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixHex = (a: string, b: string, k: number) => {
  const A = hexRgb(a), B = hexRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

interface Geo { id: string; pts: [number, number][]; cum: number[]; len: number }
function geo(id: string, pts: [number, number][]): Geo {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { id, pts, cum, len: cum[cum.length - 1] };
}
function at(g: Geo, s: number): [number, number] {
  let i = 1;
  while (i < g.cum.length - 1 && g.cum[i] < s) i++;
  const a = g.cum[i - 1], b = g.cum[i];
  const f = b > a ? (s - a) / (b - a) : 0;
  const p = g.pts[i - 1], q = g.pts[i];
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
}

export default function PokarmowySignature({ view, state01, changeView, reducedMotion, project, paths, anchorPts, unit }: SignatureProps2D) {
  const [anch, setAnch] = useState<AnchorsLite | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAnchors().then((a) => alive && setAnch(a));
    return () => { alive = false; };
  }, []);
  const front = view === 'front';

  // obraz maski = położenie renderu planszy (środek kamery rzutuje się na środek obrazu), jak w krwionośnym
  const frame = useMemo(() => {
    const v = anch?.views[view];
    if (!anch || !v?.camera) return null;
    const [W, H] = v.resolution ?? anch.resolution;
    const c = project(v.camera.center);
    if (!c) return null;
    return { x: c[0] - W / 2, y: c[1] - H / 2, W, H };
  }, [anch, view, project]);

  const dropGeos = useMemo(() => paths.filter((p) => isDropTrack(p.id) && p.pts.length > 1).map((p) => geo(p.id, p.pts)), [paths]);
  const portalGeos = useMemo(() => paths.filter((p) => isPortalTrack(p.id) && p.pts.length > 1).map((p) => geo(p.id, p.pts)), [paths]);

  // pula kropli: proporcjonalnie do długości torów, odstęp ≥ SPACING_PX, łącznie ≤ MAX_DROPS
  const slots = useMemo(() => {
    const total = dropGeos.reduce((a, g) => a + g.len, 0);
    const per = total > 0 ? Math.min(1 / (SPACING_PX * unit), MAX_DROPS / total) : 0;
    let first = 0;
    return dropGeos.map((g) => {
      const n = Math.max(1, Math.min(MAX_DROPS - first, Math.round(g.len * per)));
      const s = { n, first };
      first += n;
      return s;
    });
  }, [dropGeos, unit]);
  const nDrops = slots.reduce((a, s) => a + s.n, 0);

  const live = useRef({ state01, changeView, reducedMotion });
  live.current = { state01, changeView, reducedMotion };
  const dropRefs = useRef<(SVGGElement | null)[]>([]);
  const phase = useRef<number[]>([]);
  const holes = useMemo(() => Object.values(anchorPts), [anchorPts]);

  useEffect(() => {
    if (nDrops === 0) return;
    let raf = 0;
    let last = performance.now();
    const free = (ANCHOR_FREE_PX + DROP_R_PX) * unit;
    const draw = (now: number) => {
      const { state01: s, changeView: chg, reducedMotion: red } = live.current;
      const s01 = chg ? Math.max(1, s) : s;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const period = byDegree(PERIOD_S, dropDegree(s01));
      const density = dropDensity(s01);
      dropGeos.forEach((g, gi) => {
        const { n, first } = slots[gi];
        const ph = (phase.current[gi] = red ? 0.5 : ((phase.current[gi] ?? 0) + dt / period) % n);
        for (let j = 0; j < n; j++) {
          const el = dropRefs.current[first + j];
          if (!el) continue;
          const [x, y] = at(g, (((j + ph) / n) % 1) * g.len);
          const hidden = keep(first + j) >= density || holes.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < free);
          el.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
          el.setAttribute('visibility', hidden ? 'hidden' : 'visible');
        }
      });
      if (!red) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [dropGeos, slots, nDrops, unit, holes, reducedMotion, reducedMotion ? state01 : 0, reducedMotion ? changeView : false]);

  if (dropGeos.length === 0 && portalGeos.length === 0) return null;
  const glucose = PALETTE.systems.find((x) => x.key === 'digest')?.light ?? '#D6D6B3';
  const veinLight = PALETTE.systems.find((x) => x.key === 'vein')?.light ?? '#86A6EE';
  const b = portalBrightness(changeView ? 1 : state01);
  // jasność ∝ przepływ: kolor pasa od ciemnego tła żyły do jasnego (bez przezroczystości)
  const portalCol = mixHex('#1B2A4E', mixHex(veinLight, '#FFFFFF', 0.35), b);
  const masked = front && frame;
  const mid = (k: 'hepatic' | 'portal') => `pok-sig-${view}-${k}`;
  const r = DROP_R_PX * unit;

  return (
    <g aria-hidden="true" pointerEvents="none" className="atlas-signature-magazyn">
      <defs>
        <radialGradient id={`pok-drop-${view}`} cx="0.36" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#FFFFF4" />
          <stop offset="0.45" stopColor={glucose} />
          <stop offset="1" stopColor="#7A7A4E" />
        </radialGradient>
        {masked &&
          (['hepatic', 'portal'] as const).map((k) => (
            <mask key={k} id={mid(k)} maskUnits="userSpaceOnUse" x={frame.x} y={frame.y} width={frame.W} height={frame.H}>
              <image href={`${BASE}atlas/pokarmowy/signature/mask_front_${k}.webp`} x={frame.x} y={frame.y} width={frame.W} height={frame.H} />
              {holes.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={ANCHOR_FREE_PX * unit} fill="#000" />
              ))}
            </mask>
          ))}
      </defs>
      {/* strumień w żyle wrotnej: stały wzór pasów, jasność ∝ przepływ krwi przez wątrobę */}
      {portalGeos.map((g) => (
        <polyline
          key={g.id}
          points={g.pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
          fill="none"
          stroke={portalCol}
          strokeWidth={PORTAL_W_PX * unit}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${(PORTAL_SPACING_PX * 0.45 * unit).toFixed(1)} ${(PORTAL_SPACING_PX * 0.55 * unit).toFixed(1)}`}
          mask={masked ? `url(#${mid('portal')})` : undefined}
        />
      ))}
      {/* krople glukozy */}
      <g mask={masked ? `url(#${mid('hepatic')})` : undefined}>
        {Array.from({ length: nDrops }, (_, i) => (
          <g key={i} ref={(el) => { dropRefs.current[i] = el; }} visibility="hidden">
            <circle r={r} fill={`url(#pok-drop-${view})`} stroke="#2A2A18" strokeWidth={0.7 * unit} />
          </g>
        ))}
      </g>
    </g>
  );
}
