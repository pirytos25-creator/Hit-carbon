/**
 * Wyróżnik 2D układu kostnego: KONSTRUKCJA (docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md W2,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3).
 *
 * Jeden ruch: fala rozjaśnienia biegnie WEWNĄTRZ kości nogi podporowej (stopa → staw skokowy → kolano → biodro →
 * kość krzyżowa) raz na krok biegu. Bez strzałek: kierunek jest tylko w legendzie „Jak czytać”.
 *
 * Test zmiennej (zmienna: „ile i którędy kości przenoszą nacisk podłoża”):
 *  - którędy: fala jedzie po torze load_path_r (flows3d.json) przez węzły-osie stawów (kotwice *_axis);
 *  - ile: liczba na scenie to sprawdzona metryka `kostny.metric.szczyt_nacisku_podloza_na_stope` (ok. 2,5–2,7 × masa
 *    ciała). Jasność szczytu jest jedna i stała (porównania nasilenia nie ma); szczyt jasności w 35–50% przejścia,
 *    bo tam wypada szczyt nacisku (ten sam fakt, `measuredAt`);
 *  - czas przejścia = kontakt stopy `kostny.metric.kontakt_stopy_z_podlozem` (ok. 0,24–0,27 s → 0,25 s) × 4
 *    (chip „zwolnione ×4”) = 1 s. Przerwa między krokami (0,8 s) jest umowna i nic nie koduje.
 *  - spoczynek (state01 = 0): fala nie biegnie (liczby dla stania nie mamy, więc bez liczby).
 * prefers-reduced-motion i „Co się zmieniło”: stopklatka w szczycie (cała noga podporowa jasna) + liczba.
 *
 * Rozjaśnienie jest przycięte maską kości: maska powstaje raz z obrazu planszy (kanał alfa: kości 1, sylwetka 0,12),
 * a wokół kotwic podpisów zostaje wolne koło 14 px (kontrakt §3). Koszt na klatkę: zmiana dwóch atrybutów SVG.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import type { AtlasAnchorsFile, AtlasView } from '../types';
import factsFile from '../data/facts/kostny.json';

// ---------------------------------------------------------------- reguła ruchu (z faktów, patrz nagłówek)
export const CONTACT_SEC = 0.25; // kontakt stopy ok. 0,24–0,27 s (fakt), środek zakresu
export const SLOWDOWN = 4; // chip „zwolnione ×4”
export const WAVE_SEC = CONTACT_SEC * SLOWDOWN; // 1 s
export const GAP_SEC = 0.8; // umowna przerwa do następnego kroku tej nogi (bez informacji; chip „przerwa umowna”)
export const PEAK_AT = 0.42; // szczyt nacisku w 35–50% czasu kontaktu (fakt) → środek przedziału
const HERO_ID = 'kostny.metric.szczyt_nacisku_podloza_na_stope';
const FREE_PX = 14; // wolne koło wokół kotwicy podpisu
const LABEL_BG = '#0D1526';
const LABEL_FG = '#E6ECF5';

/** Obwiednia jasności fali w fazie 0..1 (0 na początku i końcu kontaktu, 1 w szczycie nacisku). */
export function waveEnvelope(phase: number): number {
  if (phase <= 0 || phase >= 1) return 0;
  const s = phase < PEAK_AT ? phase / PEAK_AT : (1 - phase) / (1 - PEAK_AT);
  return Math.sin((Math.PI / 2) * s) ** 2;
}

/** Liczba-bohater ze sprawdzonej metryki (tylko status checked_*). */
function heroText(): string | null {
  const f = (factsFile as { facts: { id: string; status?: string; value?: string; unit?: string }[] }).facts.find((x) => x.id === HERO_ID);
  if (!f || !f.status?.startsWith('checked') || !f.value) return null;
  return `${f.value} ${f.unit ?? ''}`.trim();
}

// ---------------------------------------------------------------- maska kości (raz na widok)
let anchorsPromise: Promise<AtlasAnchorsFile> | null = null;
function loadAnchors(): Promise<AtlasAnchorsFile> {
  anchorsPromise ??= fetch(`${import.meta.env.BASE_URL}atlas/kostny/anchors.json`).then((r) => r.json());
  return anchorsPromise;
}
const maskCache = new Map<string, Promise<string>>();
/** Maska z kanału alfa obrazu: kości (alfa ≈ 1) białe, sylwetka i tło przezroczyste; wycinek obrazu [x0,y0,w,h] w px. */
function boneMask(url: string, crop: [number, number, number, number]): Promise<string> {
  const key = `${url}|${crop.join(',')}`;
  let p = maskCache.get(key);
  if (!p) {
    p = new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const [x0, y0, w, h] = crop;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        if (!g) return reject(new Error('canvas'));
        g.drawImage(img, -x0, -y0);
        const d = g.getImageData(0, 0, w, h);
        for (let i = 0; i < d.data.length; i += 4) {
          const a = Math.min(255, Math.max(0, (d.data[i + 3] - 150) * 2.4)); // kość ~255, sylwetka ~31
          d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
          d.data[i + 3] = a;
        }
        g.putImageData(d, 0, 0);
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = reject;
      img.src = url;
    });
    maskCache.set(key, p);
  }
  return p;
}

// ---------------------------------------------------------------- geometria toru
type Pt = [number, number];
function cumulative(pts: Pt[]): number[] {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return L;
}

export default function KostnySignature({ view, state01, changeView, reducedMotion, paths, anchorPts, project, unit, colors }: SignatureProps2D) {
  const track = paths.find((p) => p.id === 'load_path_r');
  const [mask, setMask] = useState<{ href: string; x: number; y: number; w: number; h: number } | null>(null);
  const [axes, setAxes] = useState<Pt[] | null>(null);
  const segRefs = useRef<(SVGPolylineElement | null)[]>([]);
  const groupRef = useRef<SVGGElement | null>(null);
  const uid = useMemo(() => `kost-${view}-${Math.random().toString(36).slice(2, 8)}`, [view]);

  // węzły fali: podparcie stopy → osie stawów (kotwice *_axis z anchors.json) → koniec toru (kość krzyżowa).
  // Rama tworzy `paths`, `anchorPts` i `project` od nowa przy każdym renderze, więc pamiętamy je po kluczu.
  let nodes: Pt[] = [];
  if (track && track.pts.length >= 2) {
    nodes = axes && axes.length === 3 ? [track.pts[0], ...axes, track.pts[track.pts.length - 1]] : track.pts;
  }
  const geomKey = nodes.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pts: Pt[] = useMemo(() => nodes, [geomKey]);
  const projectRef = useRef(project);
  projectRef.current = project;
  const state01Ref = useRef(state01);
  state01Ref.current = state01;
  const cum = useMemo(() => cumulative(pts), [pts]);
  const total = cum[cum.length - 1] ?? 0;
  // pasmo szersze niż kość: kształt rozjaśnienia wyznacza maska kości (cała kość jaśnieje, a nie kreska na osi)
  const width = total * 0.16;

  // maska: wycinek obrazu wokół toru (mniejsza maska = taniej), pozycja obrazu z rzutu środka kamery
  useEffect(() => {
    if (!pts.length) return;
    let alive = true;
    loadAnchors()
      .then((a) => {
        const v = a.views[view as AtlasView];
        const cam = v?.camera;
        const img = v?.images.sprint ?? v?.images.rest;
        if (!cam || !img) return null;
        const res = (v as { resolution?: [number, number] }).resolution ?? a.resolution;
        const c = projectRef.current(cam.center);
        if (!c) return null;
        const ox = c[0] - res[0] / 2;
        const oy = c[1] - res[1] / 2;
        const ax = ['ankle_axis', 'knee_axis', 'hip_axis'].map((k) => v.anchors[k]).filter(Boolean);
        if (ax.length === 3 && alive) setAxes(ax.map(([u, w]) => [ox + u * res[0], oy + w * res[1]] as Pt));
        const xs = pts.map((p) => p[0] - ox);
        const ys = pts.map((p) => p[1] - oy);
        const m = total * 0.16;
        const x0 = Math.max(0, Math.floor(Math.min(...xs) - m));
        const y0 = Math.max(0, Math.floor(Math.min(...ys) - m));
        const x1 = Math.min(res[0], Math.ceil(Math.max(...xs) + m));
        const y1 = Math.min(res[1], Math.ceil(Math.max(...ys) + m));
        return boneMask(`${import.meta.env.BASE_URL}atlas/kostny/${img}`, [x0, y0, x1 - x0, y1 - y0]).then((href) => ({
          href,
          x: ox + x0,
          y: oy + y0,
          w: x1 - x0,
          h: y1 - y0,
        }));
      })
      .then((m) => alive && m && setMask(m))
      .catch(() => alive && setMask(null));
    return () => {
      alive = false;
    };
  }, [view, pts, total]);

  const still = reducedMotion || changeView;
  const on = state01 > 0.001;

  // pętla: jedna fala na krok; aktualizacja dwóch atrybutów (dashoffset, przezroczystość) bez renderu React
  useEffect(() => {
    if (!on || still || !total) return;
    let raf = 0;
    const seg = total * 0.34;
    const tick = (ms: number) => {
      const t = (ms / 1000) % (WAVE_SEC + GAP_SEC);
      const phase = t / WAVE_SEC;
      const env = waveEnvelope(phase) * state01Ref.current;
      const front = Math.min(1, phase) * total;
      const off = -(front - seg / 2);
      for (const el of segRefs.current) {
        if (!el) continue;
        el.setAttribute('stroke-dashoffset', String(off));
      }
      if (groupRef.current) groupRef.current.setAttribute('opacity', env.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, still, total]);

  if (!track || pts.length < 2 || !mask || !on) return null;

  const polyline = pts.map((p) => p.join(',')).join(' ');
  const seg = total * 0.34;
  // stopklatka: cała noga podporowa jasna (bez kreski przerywanej), jasność szczytu × state01
  const dash = still ? undefined : `${seg} ${total * 3}`;
  const startOff = still ? undefined : String(seg / 2);
  const holes = Object.entries(anchorPts).filter(([k]) => !k.endsWith('_axis'));
  const hero = heroText();
  const showHero = hero && view === 'front' && (still || state01 > 0.5);
  const sole = pts[0];
  const fs = 13 * unit;
  const pad = 6 * unit;
  const textW = (hero?.length ?? 0) * fs * 0.56;

  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x={mask.x} y={mask.y} width={mask.w} height={mask.h}>
          <image href={mask.href} x={mask.x} y={mask.y} width={mask.w} height={mask.h} />
          {holes.map(([k, [x, y]]) => (
            <circle key={k} cx={x} cy={y} r={FREE_PX * unit} fill="#000" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${uid}-m)`}>
        <g ref={groupRef} opacity={still ? state01 : 0}>
          {/* trzy pasma: miękka poświata w barwie bone.light i jasny rdzeń (objętość bez rozmycia) */}
          {[
            { w: 1.0, c: 'light', o: 0.5 },
            { w: 0.6, c: 'light', o: 0.6 },
            { w: 0.32, c: '#EFE6CF', o: 0.55 },
          ].map((s, i) => (
            <polyline
              key={i}
              ref={(el) => {
                segRefs.current[i] = el;
              }}
              points={polyline}
              fill="none"
              stroke={s.c === 'light' ? colors.light : s.c}
              strokeOpacity={s.o}
              strokeWidth={width * s.w}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={dash}
              strokeDashoffset={startOff}
            />
          ))}
        </g>
      </g>
      {showHero && (
        <g transform={`translate(${sole[0] - textW - pad * 4}, ${sole[1] - fs * 0.4})`}>
          <rect x={-pad} y={-fs - pad * 0.6} width={textW + pad * 2} height={fs + pad * 1.8} rx={4 * unit} fill={LABEL_BG} fillOpacity={0.9} />
          <text x={0} y={0} fill={LABEL_FG} style={{ font: `600 ${fs}px var(--font-mono, monospace)` }}>
            {hero}
          </text>
        </g>
      )}
    </g>
  );
}
