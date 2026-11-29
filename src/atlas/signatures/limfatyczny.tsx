/**
 * Wyróżnik PATROL (układ limfatyczny i odpornościowy), wersja 2D. Kontrakt: docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3,
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W8; reguła (wspólna z 3D): src/biomotion/signatures/limfatyczny_rules.ts.
 *
 * Jeden ruch w pętli: KOMÓRKI NK (kulka z jądrem, powiększona: chip „powiększone”) krążą z krwią po torze blood_trunk
 * (aorta piersiowa i brzuszna w dół, żyła główna dolna w górę; flows3d.json z plate_limfatyczny.py). Tempo stałe.
 * Test zmiennej („ile komórek NK krąży we krwi”): zmienia się tylko liczba widocznych komórek, 1× → ok. 2,8×
 * (fakt limfatyczny.metric.komorki_nk_we_krwi). Nowe komórki pojawiają się miękko w równych odstępach wzdłuż CAŁEGO toru,
 * bez wskazywania źródła (uczciwość: udział śledziony jest sporny).
 * Śledziona: zmniejszenie (44% objętości = 0,76 w każdym wymiarze) jest w renderach planszy, które przenika rama;
 * komponent go nie dubluje (bez skalowania obrazu).
 * Liczba-bohater „ok. 2,8×” (tylko ze sprawdzonej metryki) przy torze, gdy moment jest pokazany.
 * prefers-reduced-motion i „Co się zmieniło”: stopklatka (komórki w stałych miejscach, gęstość dla momentu) + liczba.
 * Koszt: do 56 grup SVG, w pętli zmiana atrybutu transform i opacity (bez renderu Reacta co klatkę).
 */
import { useEffect, useMemo, useRef } from 'react';
import type { SignatureProps2D } from './contract';
import factsFile from '../data/facts/limfatyczny.json';
import { cellU, cellVisibility, keepThreshold, nkDensity } from '../../biomotion/signatures/limfatyczny_rules';

const TRACK = 'blood_trunk';
const HERO_ID = 'limfatyczny.metric.komorki_nk_we_krwi';
/** Pula komórek w 2D (przy gęstości momentu wszystkie widoczne; w spoczynku ok. 1/2,8). */
const POOL = 56;
/** Promień komórki w pikselach ekranu (powiększona: realnie ok. 10 µm średnicy). */
const CELL_PX = 4.6;
/** Rozrzut w poprzek toru (piksele ekranu): komórki w świetle naczynia, nie na jednej linii. */
const SPREAD_PX = 3.2;
const FREE_PX = 14; // kontrakt §3: wolne koło wokół kotwic podpisów
const LABEL_BG = '#0D1526';
const LABEL_FG = '#E6ECF5';

/** Liczba-bohater ze sprawdzonej metryki (tylko status checked_*). */
function heroText(): string | null {
  const f = (factsFile as { facts: { id: string; status?: string; value?: string }[] }).facts.find((x) => x.id === HERO_ID);
  if (!f || !f.status?.startsWith('checked') || !f.value) return null;
  return f.value;
}

type Pt = [number, number];
interface Geo { pts: Pt[]; cum: number[]; len: number }
function geoOf(pts: Pt[]): Geo {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
/** Punkt i normalna (w prawo od kierunku toru) w miejscu u ∈ [0, 1). */
function at(g: Geo, u: number): { p: Pt; n: Pt } {
  const s = u * g.len;
  let i = 1;
  while (i < g.cum.length - 1 && g.cum[i] < s) i++;
  const a = g.cum[i - 1], b = g.cum[i];
  const f = b > a ? (s - a) / (b - a) : 0;
  const p0 = g.pts[i - 1], p1 = g.pts[i];
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
  const l = Math.hypot(dx, dy) || 1;
  return { p: [p0[0] + dx * f, p0[1] + dy * f], n: [-dy / l, dx / l] };
}

/** Stały rozrzut w poprzek toru dla komórki i (−1..1), deterministyczny. */
const lateral = (i: number) => Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 4.1414) * 0.5;

export default function LimfatycznySignature({ view, state01, changeView, reducedMotion, paths, anchorPts, unit, colors }: SignatureProps2D) {
  const track = paths.find((p) => p.id === TRACK && p.pts.length > 1);
  // rama tworzy `paths` od nowa przy każdym renderze: geometria po kluczu punktów
  const key = track ? track.pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(() => (track ? geoOf(track.pts) : null), [key]);
  const holes = useMemo(() => Object.values(anchorPts), [anchorPts]);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const live = useRef({ state01, still: reducedMotion || changeView, unit, holes });
  live.current = { state01, still: reducedMotion || changeView, unit, holes };
  const uid = useMemo(() => `lym-${view}-${Math.random().toString(36).slice(2, 7)}`, [view]);

  useEffect(() => {
    if (!geo) return;
    let raf = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      const { state01: s01, still, unit: u, holes: hs } = live.current;
      const t = still ? 0.37 * 6 : (now - t0) / 1000; // stopklatka: stała chwila (komórki w stałych miejscach)
      const density = nkDensity(s01);
      const free = FREE_PX * u;
      for (let i = 0; i < POOL; i++) {
        const el = refs.current[i];
        if (!el) continue;
        const vis = cellVisibility(keepThreshold(i), density);
        if (vis < 0.01) {
          el.setAttribute('opacity', '0');
          continue;
        }
        const { p, n } = at(geo, cellU(i, POOL, t));
        const off = lateral(i) * SPREAD_PX * u;
        const x = p[0] + n[0] * off, y = p[1] + n[1] * off;
        // kontrakt §3 i wniosek M6 pkt 6: komórka nie wchodzi w wolne koło kotwicy podpisu
        let k = 1;
        for (const h of hs) {
          const d = Math.hypot(h[0] - x, h[1] - y);
          if (d < free + 4 * u) k = Math.min(k, Math.max(0, (d - free) / (4 * u)));
        }
        el.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
        el.setAttribute('opacity', (vis * k).toFixed(3));
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // stopklatka: jedna klatka na zmianę stanu; w ruchu stan czytany z ref (bez restartu pętli i fazy)
  }, [geo, reducedMotion || changeView, (reducedMotion || changeView) ? state01 : 0, holes]);

  if (!geo || view !== 'front') return null;
  const r = CELL_PX * unit;
  const hero = heroText();
  const showHero = !!hero && state01 > 0.5;
  // licznik przy aorcie brzusznej, po lewej stronie obrazu (prawa strona ciała), z dala od śledziony (lewa strona ciała)
  const anchorAt = at(geo, 0.42).p;
  const fs = 13 * unit;
  const pad = 6 * unit;
  const textW = (hero?.length ?? 0) * fs * 0.6;
  const hx = anchorAt[0] - textW - pad * 2 - 26 * unit;
  const hy = anchorAt[1];

  return (
    <g className="atlas-signature-patrol" aria-hidden="true" pointerEvents="none">
      <defs>
        {/* komórka NK: kulka z objętością (cieniowanie) i ciemniejsze jądro przesunięte w stronę światła planszy */}
        <radialGradient id={`${uid}-body`} cx="0.36" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#F2FBF1" />
          <stop offset="0.35" stopColor={colors.light} />
          <stop offset="0.8" stopColor={colors.system} />
          <stop offset="1" stopColor="#24502C" />
        </radialGradient>
        <radialGradient id={`${uid}-nuc`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#5E9C62" />
          <stop offset="1" stopColor="#1E4426" />
        </radialGradient>
      </defs>
      {Array.from({ length: POOL }, (_, i) => (
        <g
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          opacity={0}
        >
          <circle r={r} fill={`url(#${uid}-body)`} stroke="#123018" strokeWidth={0.7 * unit} />
          <ellipse cx={r * 0.12} cy={r * 0.1} rx={r * 0.48} ry={r * 0.38} fill={`url(#${uid}-nuc)`} />
        </g>
      ))}
      {showHero && (
        <g transform={`translate(${hx}, ${hy})`}>
          <rect x={-pad} y={-fs - pad * 0.6} width={textW + pad * 2} height={fs + pad * 1.8} rx={4 * unit} fill={LABEL_BG} fillOpacity={0.9} />
          <text x={0} y={0} fill={LABEL_FG} style={{ font: `600 ${fs}px var(--font-mono, monospace)` }}>
            {hero}
          </text>
        </g>
      )}
    </g>
  );
}
