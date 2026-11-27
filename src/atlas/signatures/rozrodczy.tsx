/**
 * Wyróżnik 2D układu rozrodczego: DŁUGI CZAS (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W12,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §3).
 *
 * To karta bez stanów: BEZ ruchu w pętli. Wyróżnik ma dwa elementy, oba tylko w widoku męskim (`side`):
 *  1. Oś czasu (symbol `counter` z legendy): trzy wiersze z faktów `checked_*`, bez własnych liczb:
 *     - „zaraz po sesji” + wartość „chwilowy wzrost” (rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni: measuredAt, value),
 *     - „12 h po sesji” (ten sam fakt, druga część measuredAt; wartości nie pokazujemy, jest w nocie liczby w panelu),
 *     - „długoterminowo (tygodnie, miesiące)” + „REDs” (rozrodczy.metric.reds_…: measuredAt, labelPl).
 *  2. Na żądanie (przycisk ▶ w pierwszym wierszu): JEDNO rozjaśnienie jądra (symbol `glow`, „chwilowa zmiana po
 *     treningu”), potem stop. Bez skali: jasność nie koduje wielkości (fakt nie podaje liczby), tylko „że i kiedy”.
 *
 * Test zmiennej („co zmienia się po jednym treningu, a co po tygodniach”): rozjaśnienie dotyczy tylko wiersza
 * „zaraz po sesji”; wiersze „12 h” i „tygodnie” niczego nie rozjaśniają. U kobiet nie ma faktu o chwilowej zmianie,
 * więc widok żeński (`detail`) zostaje bez rozjaśnienia (uczciwie: brak danych, nie „brak zmiany”).
 * prefers-reduced-motion: bez rozjaśnienia i bez przycisku, tylko oś (specyfikacja `reducedMotion`).
 *
 * Rozjaśnienie jest przycięte maską z kanału alfa renderu (jak KONSTRUKCJA), wokół kotwic podpisów zostaje wolne koło
 * 14 px. Kliknięcie wysyła też zdarzenie okna `atlas:signature-play` ({ plate: 'rozrodczy' }) dla widoku 3D.
 * Koszt: brak pętli; podczas rozjaśnienia (2,4 s) jedna zmiana atrybutu na klatkę.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SignatureProps2D } from './contract';
import type { AtlasAnchorsFile, AtlasView } from '../types';
import factsFile from '../data/facts/rozrodczy.json';

const T_ID = 'rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni';
const R_ID = 'rozrodczy.metric.reds_dawniej_red_s_niedobor_energii_w_sporcie';
export const PLAY_EVENT = 'atlas:signature-play';
const FREE_PX = 14; // wolne koło wokół kotwicy podpisu (kontrakt §3)
const LABEL_BG = '#0D1526'; // kontrakt §5a: tło ≥ 85%, tekst #E6ECF5
const LABEL_FG = '#E6ECF5';
const LABEL_DIM = '#AEB9CC';

/** Obwiednia jednego rozjaśnienia (s): narasta 0,5 s, trwa 0,6 s, gaśnie 1,3 s; potem 0 (bez pętli). */
export const GLOW_SEC = 2.4;
export function glowEnvelope(t: number): number {
  if (t <= 0 || t >= GLOW_SEC) return 0;
  if (t < 0.5) return Math.sin((Math.PI / 2) * (t / 0.5)) ** 2;
  if (t < 1.1) return 1;
  return Math.cos((Math.PI / 2) * ((t - 1.1) / 1.3)) ** 2;
}

/**
 * Obrys jądra i najądrza lewego (strona bliższa kamerze w widoku `side`) w metrach, układ Z-Anatomy
 * (siatki `Testis.l`, `Epididymis.l`; pomiar z wierzchołków w plate_rozrodczy.py / inspekcji K1), z marginesem 4 mm.
 */
const TESTIS_BOX = { yMin: -0.0718, yMax: -0.0397, zMin: 0.7224, zMax: 0.7665, x: 0.03 };

type Fact = { id: string; status?: string; value?: string; measuredAt?: string; labelPl?: string };
const facts = (factsFile as { facts: Fact[] }).facts;
const checked = (id: string) => {
  const f = facts.find((x) => x.id === id);
  return f && f.status?.startsWith('checked') ? f : null;
};

export interface TimelineRow {
  when: string;
  what: string | null;
  glows: boolean;
}

/** Wiersze osi czasu wyłącznie z pól sprawdzonych faktów (brak faktu = brak wiersza). */
export function timelineRows(): TimelineRow[] {
  const rows: TimelineRow[] = [];
  const t = checked(T_ID);
  if (t?.measuredAt) {
    const [now, later] = t.measuredAt.split(';').map((s) => s.trim());
    if (now) rows.push({ when: now, what: t.value ?? null, glows: true });
    if (later) rows.push({ when: later.replace(/^ponownie\s+/, ''), what: null, glows: false });
  }
  const r = checked(R_ID);
  if (r?.measuredAt) rows.push({ when: r.measuredAt, what: r.labelPl ? r.labelPl.split(',')[0].trim() : null, glows: false });
  return rows;
}

// ---------------------------------------------------------------- maska jądra (raz na widok)
let anchorsPromise: Promise<AtlasAnchorsFile> | null = null;
function loadAnchors(): Promise<AtlasAnchorsFile> {
  anchorsPromise ??= fetch(`${import.meta.env.BASE_URL}atlas/rozrodczy/anchors.json`).then((r) => r.json());
  return anchorsPromise;
}
const maskCache = new Map<string, Promise<string>>();
/** Maska z kanału alfa obrazu w wycinku [x0,y0,w,h] (px obrazu): narządy i kości białe, tło przezroczyste. */
function alphaMask(url: string, crop: [number, number, number, number]): Promise<string> {
  const key = `${url}|${crop.join(',')}`;
  let p = maskCache.get(key);
  if (!p) {
    p = new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const [x0, y0, w, h] = crop;
        const c = document.createElement('canvas');
        c.width = Math.max(1, w);
        c.height = Math.max(1, h);
        const g = c.getContext('2d', { willReadFrequently: true });
        if (!g) return reject(new Error('canvas'));
        g.drawImage(img, -x0, -y0);
        const d = g.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < d.data.length; i += 4) {
          const a = Math.min(255, Math.max(0, (d.data[i + 3] - 120) * 2));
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

export default function RozrodczySignature({ view, reducedMotion, anchorPts, project, unit, colors }: SignatureProps2D) {
  const male = view === 'side';
  const [mask, setMask] = useState<{ href: string; x: number; y: number; w: number; h: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const glowRef = useRef<SVGGElement | null>(null);
  const uid = useMemo(() => `repro-${view}-${Math.random().toString(36).slice(2, 8)}`, [view]);
  const projectRef = useRef(project);
  projectRef.current = project;
  const rows = useMemo(timelineRows, []);

  // rzut obrysu jądra (narożniki prostokąta w płaszczyźnie widoku bocznego)
  const corners = male
    ? ([
        [TESTIS_BOX.x, TESTIS_BOX.yMin, TESTIS_BOX.zMax],
        [TESTIS_BOX.x, TESTIS_BOX.yMax, TESTIS_BOX.zMin],
      ] as const).map((c) => project(c))
    : [];
  const box =
    corners.length === 2 && corners[0] && corners[1]
      ? {
          x0: Math.min(corners[0][0], corners[1][0]),
          y0: Math.min(corners[0][1], corners[1][1]),
          x1: Math.max(corners[0][0], corners[1][0]),
          y1: Math.max(corners[0][1], corners[1][1]),
        }
      : null;
  const boxKey = box ? `${box.x0.toFixed(1)},${box.y0.toFixed(1)},${box.x1.toFixed(1)},${box.y1.toFixed(1)}` : '';

  // maska: wycinek obrazu wokół jądra; pozycja obrazu z rzutu środka kamery widoku
  useEffect(() => {
    if (!male || !box || reducedMotion) return;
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
        const x0 = Math.max(0, Math.floor(box.x0 - ox));
        const y0 = Math.max(0, Math.floor(box.y0 - oy));
        const x1 = Math.min(res[0], Math.ceil(box.x1 - ox));
        const y1 = Math.min(res[1], Math.ceil(box.y1 - oy));
        return alphaMask(`${import.meta.env.BASE_URL}atlas/rozrodczy/${img}`, [x0, y0, x1 - x0, y1 - y0]).then((href) => ({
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [male, boxKey, view, reducedMotion]);

  // jedno rozjaśnienie po kliknięciu, potem stop (bez pętli)
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (ms: number) => {
      const t = (ms - t0) / 1000;
      if (glowRef.current) glowRef.current.setAttribute('opacity', (0.85 * glowEnvelope(t)).toFixed(3));
      if (t < GLOW_SEC) raf = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  if (!male || !rows.length) return null;

  const play = () => {
    if (reducedMotion || playing) return;
    setPlaying(true);
    try {
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: { plate: 'rozrodczy' } }));
    } catch {
      /* środowisko bez CustomEvent: 2D działa samo */
    }
  };

  // ---------------------------------------------------------------- oś czasu (pole z własnym tłem, lewy górny róg kadru)
  const origin = project([0, -0.104, 1.028]); // przed miednicą, na wysokości grzebienia biodrowego: puste pole kadru
  const fs = 12 * unit;
  const fsDim = 11 * unit;
  const pad = 8 * unit;
  const rowH = 30 * unit;
  const dotR = 4.5 * unit;
  const btnR = 9 * unit;
  const textX = pad + btnR * 2 + 8 * unit;
  const longest = Math.max(...rows.map((r) => Math.max(r.when.length * 0.56 * fs, (r.what?.length ?? 0) * 0.52 * fsDim)));
  const panelW = textX + longest + pad;
  const panelH = pad * 2 + rows.length * rowH;
  const holes = Object.entries(anchorPts);

  return (
    <g aria-hidden={reducedMotion ? 'true' : undefined} pointerEvents="none">
      {mask && !reducedMotion && (
        <>
          <defs>
            <mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x={mask.x} y={mask.y} width={mask.w} height={mask.h}>
              <image href={mask.href} x={mask.x} y={mask.y} width={mask.w} height={mask.h} />
              {holes.map(([k, [x, y]]) => (
                <circle key={k} cx={x} cy={y} r={FREE_PX * unit} fill="#000" />
              ))}
            </mask>
          </defs>
          <g mask={`url(#${uid}-m)`}>
            <g ref={glowRef} opacity={0}>
              <rect x={mask.x} y={mask.y} width={mask.w} height={mask.h} fill={colors.light} />
            </g>
          </g>
        </>
      )}
      {origin && (
        <g transform={`translate(${origin[0]}, ${origin[1]})`}>
          <rect x={0} y={0} width={panelW} height={panelH} rx={6 * unit} fill={LABEL_BG} fillOpacity={0.9} />
          {rows.map((r, i) => {
            const cy = pad + rowH * i + rowH / 2;
            const lit = r.glows && playing;
            return (
              <g key={r.when}>
                {r.glows && !reducedMotion ? (
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`Pokaż: ${r.when}, ${r.what ?? ''}`.trim()}
                    pointerEvents="all"
                    style={{ cursor: 'pointer' }}
                    onClick={play}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        play();
                      }
                    }}
                  >
                    <circle cx={pad + btnR} cy={cy} r={btnR} fill={lit ? colors.light : colors.system} />
                    <path
                      d={`M${pad + btnR - 3 * unit},${cy - 4.5 * unit} L${pad + btnR + 5 * unit},${cy} L${pad + btnR - 3 * unit},${cy + 4.5 * unit} z`}
                      fill={LABEL_BG}
                    />
                  </g>
                ) : (
                  <circle cx={pad + btnR} cy={cy} r={dotR} fill={r.glows ? colors.system : 'none'} stroke={colors.light} strokeWidth={1.4 * unit} />
                )}
                <text x={textX} y={cy - (r.what ? 2 * unit : -4 * unit)} fill={LABEL_FG} style={{ font: `600 ${fs}px var(--font-display, sans-serif)` }}>
                  {r.when}
                </text>
                {r.what && (
                  <text x={textX} y={cy + 11 * unit} fill={lit ? colors.light : LABEL_DIM} style={{ font: `500 ${fsDim}px var(--font-body, sans-serif)` }}>
                    {r.what}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}
