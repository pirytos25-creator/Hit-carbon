/**
 * Wyróżnik 2D układu mięśniowego: PRACA (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W10,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3).
 *
 * Znak: w przekroju m. obszernego bocznego (widok `detail`, mozaika z renderu) rozbłyskują włókna, które pracują.
 * Włókna jednej jednostki ruchowej leżą rozproszone i błyskają RAZEM (jeden motoneuron = wszystkie jego włókna).
 * Ruch (jeden): migotanie pracujących jednostek ruchowych. Na całym ciele (front/back) wyróżnik 2D nic nie rysuje:
 * mięśnie napędowe są w pełnym kolorze w samym renderze momentu (specyfikacja W10, bez pętli).
 *
 * Test zmiennej („które typy włókien pracują”):
 *  - liczba włókien każdego typu w przekroju według składu 42 / 35 / 23 na 100 (fakt
 *    miesniowy.metric.sklad_wlokien_m_obszernego_bocznego_i_iia_iix; mozaika z blender/atlas/plate_miesniowy.py);
 *  - które pracują: spoczynek „typ I” → sprint „typ I + IIa + część IIx” (fakt miesniowy.metric.rekrutowane_wlokna_miesniowe;
 *    „część IIx” = połowa włókien IIx, jak ok. 50% w cytacie faktu; chip „ilustracja”). W spoczynku migocze tylko część
 *    włókien I (ilustracja słowa „nieliczne”, bez liczby na ekranie);
 *  - tempo migotania: stopień 1 (2,6 s) w spoczynku → stopień 3 (1,0 s) w sprincie (kontrakt §2; ilustracja);
 *  - wielkość jednostek (3 / 5 / 7 włókien dla I / IIa / IIx) jest poglądowa: kierunek z zasady rozmiaru, liczby nie.
 * Licznik (liczba-bohater): wartość faktu miesniowy.metric.zapotrzebowanie_miesni_na_atp („nawet ok. 1000×”).
 * „Co się zmieniło”: stopklatka, zapalone tylko włókna włączone w sprincie (IIa i połowa IIx) + licznik.
 * prefers-reduced-motion: stopklatka, wszystkie pracujące włókna zapalone.
 *
 * Koszt: ok. 45 grup SVG (jednostki), na klatkę zmiana atrybutu `opacity` tych grup (bez renderu React).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import FACTS from '../data/facts/miesniowy.json';

// ---------------------------------------------------------------- reguła (wspólna z 3D: src/biomotion/signatures/miesniowy.ts)
export const PERIOD_REST_SEC = 2.6; // stopień 1 (kontrakt §2)
export const PERIOD_SPRINT_SEC = 1.0; // stopień 3
const FREE_PX = 14; // wolne koło wokół kotwicy podpisu (kontrakt §3)
const LABEL_BG = '#0D1526';
const LABEL_FG = '#E6ECF5';
const HERO_ID = 'miesniowy.metric.zapotrzebowanie_miesni_na_atp';
const CHECKED = new Set(['checked_agent', 'checked_human', 'checked']);

interface FactRow { id: string; value?: string; unit?: string | null; status?: string }
function heroText(): string | null {
  const f = (FACTS as { facts: FactRow[] }).facts.find((x) => x.id === HERO_ID);
  if (!f || !CHECKED.has(f.status ?? '') || !f.value) return null;
  return `${f.value} ${f.unit ?? ''}`.trim();
}

/** Błysk jednostki: krótki rozbłysk raz na okres, faza jednostki przesuwa go w czasie. */
export function flash(t: number, period: number, phase: number): number {
  const x = (((t / period + phase) % 1) + 1) % 1;
  return x < 0.35 ? Math.sin((Math.PI * x) / 0.35) ** 2 : 0;
}

// ---------------------------------------------------------------- dane mozaiki (public/atlas/miesniowy/signature/fibers.json)
interface FiberFile {
  units: { type: 'I' | 'IIa' | 'IIx'; rest: boolean; phase: number }[];
  fibers: { t: 'I' | 'IIa' | 'IIx'; rest: boolean; sprint: boolean; unit: number; c: [number, number]; poly: [number, number][] }[];
}
let fibersPromise: Promise<FiberFile> | null = null;
function loadFibers(): Promise<FiberFile> {
  fibersPromise ??= fetch(`${import.meta.env.BASE_URL}atlas/miesniowy/signature/fibers.json`).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
  return fibersPromise;
}

export default function MiesniowySignature({ view, state01, changeView, reducedMotion, anchorPts, project, unit, colors }: SignatureProps2D) {
  const [data, setData] = useState<FiberFile | null>(null);
  const groupRefs = useRef<(SVGGElement | null)[]>([]);
  const state01Ref = useRef(state01);
  state01Ref.current = state01;
  const uid = useMemo(() => `mies-${view}-${Math.random().toString(36).slice(2, 8)}`, [view]);

  useEffect(() => {
    if (view !== 'detail') return;
    let alive = true;
    loadFibers()
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null));
    return () => {
      alive = false;
    };
  }, [view]);

  // obrysy włókien w jednostkach SVG klatki (rama tworzy `project` przy każdym renderze: klucz z rzutu jednego punktu)
  const probe = data ? project([data.fibers[0].c[0], 0, data.fibers[0].c[1]]) : null;
  const probeKey = probe ? `${probe[0].toFixed(2)},${probe[1].toFixed(2)},${unit.toFixed(4)}` : '';
  const projectRef = useRef(project);
  projectRef.current = project;
  const units = useMemo(() => {
    if (!data || !probeKey) return null;
    const p = projectRef.current;
    const out = data.units.map((u) => ({ ...u, polys: [] as string[], fibers: [] as number[] }));
    data.fibers.forEach((f, i) => {
      if (f.unit < 0) return;
      const pts = f.poly.map(([x, z]) => p([x, 0, z])).filter(Boolean) as [number, number][];
      if (pts.length < 3) return;
      out[f.unit].polys.push(pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' '));
      out[f.unit].fibers.push(i);
    });
    // obwiednia mozaiki (maska wolnych pól kotwic)
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const f of data.fibers) {
      for (const [x, z] of f.poly) {
        const q = p([x, 0, z]);
        if (!q) continue;
        x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]);
      }
    }
    return { list: out, box: [x0, y0, x1, y1] as [number, number, number, number] };
  }, [data, probeKey]);

  const still = reducedMotion || changeView;
  const on = view === 'detail' && !!units;

  // pętla: jasność grup-jednostek; spoczynkowe jednostki I zawsze, pozostałe ze state01
  useEffect(() => {
    if (!on || still || !units) return;
    let raf = 0;
    const tick = (ms: number) => {
      const s = state01Ref.current;
      const period = PERIOD_REST_SEC + (PERIOD_SPRINT_SEC - PERIOD_REST_SEC) * s;
      const t = ms / 1000;
      units.list.forEach((u, i) => {
        const el = groupRefs.current[i];
        if (!el) return;
        const gate = u.rest ? 1 : s;
        const a = gate < 0.01 ? 0 : gate * (0.18 + 0.72 * flash(t, period, u.phase));
        el.setAttribute('opacity', a.toFixed(3));
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, still, units]);

  if (!on || !units) return null;

  const stillOpacity = (u: { rest: boolean; type: string }) => {
    if (changeView) return u.type === 'I' ? 0 : 0.85; // tylko włókna włączone w sprincie (IIa, połowa IIx)
    return (u.rest ? 1 : state01) * 0.7;
  };
  const holes = Object.values(anchorPts);
  const [bx0, by0, bx1, by1] = units.box;
  const hero = heroText();
  const showHero = hero && (changeView || state01 > 0.5);
  const fs = 13 * unit;
  const pad = 6 * unit;
  const textW = (hero?.length ?? 0) * fs * 0.6;
  // licznik po lewej stronie soczewki (podpisy włókien są po prawej), na wysokości jej środka
  const hx = bx0 - textW - pad * 3;
  const hy = (by0 + by1) / 2 + fs * 0.35;

  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x={bx0 - 20} y={by0 - 20} width={bx1 - bx0 + 40} height={by1 - by0 + 40}>
          <rect x={bx0 - 20} y={by0 - 20} width={bx1 - bx0 + 40} height={by1 - by0 + 40} fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={FREE_PX * unit} fill="#000" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${uid}-m)`}>
        {units.list.map((u, i) => (
          <g
            key={i}
            ref={(el) => {
              groupRefs.current[i] = el;
            }}
            opacity={still ? stillOpacity(u) : 0}
          >
            {u.polys.map((pts, j) => (
              <polygon
                key={j}
                points={pts}
                fill={u.type === 'IIx' ? '#FFE3D6' : colors.light}
                stroke={u.type === 'I' ? colors.system : colors.light}
                strokeWidth={1.2 * unit}
                strokeLinejoin="round"
              />
            ))}
          </g>
        ))}
      </g>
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
