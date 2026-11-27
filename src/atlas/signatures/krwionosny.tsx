import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import { PALETTE } from '../palette';
import { DUTY, PERIOD_S, WHITE_MIX, byDegree, changedTrack, degreeAt, isRozdzialTrack } from '../../biomotion/signatures/krwionosny_rules';

/**
 * Wyróżnik ROZDZIAŁ (układ krwionośny), wersja 2D. Kontrakt: docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3,
 * specyfikacja: docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md W1.
 *
 * Znak: strumień, czyli jasny wzór płynący WEWNĄTRZ naczynia (maska tętnic i żył z renderu Blendera, ta sama kamera
 * co plansza: public/atlas/krwionosny/signature/mask_*.webp). Tętnice od serca, żyły do serca (kierunek z torów).
 * Zmienna (test zmiennej): DOKĄD PŁYNIE KREW, czyli stopień przepływu na torze (1 niski, 2 średni, 3 wysoki).
 * Stopnie, kierunek z faktów i normalizacja: src/biomotion/signatures/krwionosny_rules.ts (wspólne z 3D).
 * Parametry stopni 1/2/3: okres wzoru 2,6 / 1,6 / 1,0 s, jasność +0 / +15 / +30% (domieszka bieli), długość jasnego pasa.
 * Przy state01 między 0 a 1 (przejście 0,9 s liczone przez ramę) stopień zmienia się płynnie.
 * „Co się zmieniło”: tory bez zmiany stopnia (mózg) są wygaszone. prefers-reduced-motion: stopklatka (ten sam wzór, bez ruchu).
 */

const WAVE = 120; // długość fali wzoru w pikselach renderu (ok. 13 cm w widoku całego ciała)
const STROKE = 15; // szerokość pędzla przed maską (maska przycina do pikseli naczynia)
const ANCHOR_FREE = 14; // promień wolny wokół kotwic podpisów (kontrakt §3), w pikselach ekranu

function mixWhite(hex: string, k: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

interface Cam { center: [number, number, number] }
interface AnchorsLite { resolution: [number, number]; views: Record<string, { camera?: Cam; resolution?: [number, number] }> }

const BASE = import.meta.env.BASE_URL;
let anchorsPromise: Promise<AnchorsLite | null> | null = null;
const loadAnchors = () =>
  (anchorsPromise ??= fetch(`${BASE}atlas/krwionosny/anchors.json`)
    .then((r) => (r.ok ? (r.json() as Promise<AnchorsLite>) : null))
    .catch(() => null));

export default function KrwionosnySignature(props: SignatureProps2D) {
  const { view, paths, anchorPts, unit, state01, changeView, reducedMotion, project } = props;
  const [anch, setAnch] = useState<AnchorsLite | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAnchors().then((a) => alive && setAnch(a));
    return () => {
      alive = false;
    };
  }, []);

  // Położenie obrazu maski = położenie renderu planszy: środek kamery rzutuje się na środek obrazu.
  const frame = useMemo(() => {
    const v = anch?.views[view];
    if (!anch || !v?.camera) return null;
    const [W, H] = v.resolution ?? anch.resolution;
    const c = project(v.camera.center);
    if (!c) return null;
    return { x: c[0] - W / 2, y: c[1] - H / 2, W, H };
  }, [anch, view, project]);

  const tracks = useMemo(
    () =>
      paths
        .filter((p) => isRozdzialTrack(p.id) && p.pts.length > 1)
        .map((p) => ({ ...p, d: p.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') })),
    [paths]
  );

  // Pętla ruchu: tylko atrybuty własnych elementów (bez renderu Reacta co klatkę).
  const refs = useRef<Record<string, SVGPathElement | null>>({});
  const live = useRef({ state01, reducedMotion });
  live.current = { state01, reducedMotion };
  const phase = useRef<Record<string, number>>({});
  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (const t of tracks) {
        const deg = degreeAt(t.id, live.current.state01);
        const ph = (phase.current[t.id] = ((phase.current[t.id] ?? 0) + dt / byDegree(PERIOD_S, deg)) % 1);
        const el = refs.current[t.id];
        if (el) el.setAttribute('stroke-dashoffset', String(-ph * WAVE));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tracks, reducedMotion]);

  if (!frame || tracks.length === 0) return null;
  const maskId = (sys: 'arteries' | 'veins') => `krw-sig-${view}-${sys}`;
  const holes = Object.values(anchorPts);

  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        {(['arteries', 'veins'] as const).map((sys) => (
          <mask key={sys} id={maskId(sys)} maskUnits="userSpaceOnUse" x={frame.x} y={frame.y} width={frame.W} height={frame.H}>
            <image href={`${BASE}atlas/krwionosny/signature/mask_${sys}.webp`} x={frame.x} y={frame.y} width={frame.W} height={frame.H} />
            {holes.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={ANCHOR_FREE * unit} fill="#000" />
            ))}
          </mask>
        ))}
      </defs>
      {tracks.map((t) => {
        const deg = degreeAt(t.id, state01);
        const dim = changeView && !changedTrack(t.id); // „Co się zmieniło”: bez zmiany stopnia = wygaszony
        const core = WAVE * byDegree(DUTY, deg); // dłuższy jasny pas = więcej krwi
        // barwa: jasny wariant układu z palety (hex; colors.flow daje zmienną CSS, której nie da się rozjaśnić)
        const hex = PALETTE.systems.find((x) => x.key === (t.kind === 'vein' ? 'vein' : 'artery'))?.light ?? '#F07A84';
        const col = mixWhite(hex, byDegree(WHITE_MIX, deg));
        return (
          <path
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            d={t.d}
            fill="none"
            stroke={col}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${core.toFixed(1)} ${(WAVE - core).toFixed(1)}`}
            strokeDashoffset={-(phase.current[t.id] ?? 0) * WAVE}
            strokeOpacity={dim ? 0.18 : 0.95}
            mask={`url(#${maskId(t.kind === 'vein' ? 'veins' : 'arteries')})`}
          />
        );
      })}
    </g>
  );
}
