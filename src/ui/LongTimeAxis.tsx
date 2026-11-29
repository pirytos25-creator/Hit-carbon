/**
 * F3 (M7_WPIECIE_DO_FILMU, akt 12, T3 bez nowego 3D): oś tygodni pod tryptykiem act12-s1-long-term-triptych.
 * Przystanki wyłącznie z pól sprawdzonych faktów (brak faktu = brak przystanku; przystanek bez wyniku z faktu pomijamy):
 *  - rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni: measuredAt „zaraz po sesji” (pierwsza część), labelPl, value,
 *  - kostny.metric.przebudowa_kosci_po_tygodniach: measuredAt (pierwsza część), labelPl bez nawiasu, value + unit.
 * Jeden ruch: znacznik przesuwa się po osi wraz z postępem aktu (czas rozciąga się od sesji do tygodni).
 * Układ: oś tuż nad belką napisu lektora (pozycja mierzona z <footer> osi filmu), linia tylko w środkowym odcinku
 * ekranu, podpisy NA ZEWNĄTRZ jej końców: nie stoją pod panelami tryptyku (nie czyta się ich jak podpisów paneli),
 * a linia nie przecina aorty sceny.
 * Licznik HUD: przebudowa kości (z faktu, z dopiskiem „W badaniu”). Bez nowych zdań i liczb.
 */
import { useEffect, useRef, useState } from 'react';
import { liveSimulationRef, useBiogenesisStore } from '../core/SimulationCore';
import { clearHudIfOwn, loadHeroHud, type FilmHud } from '../biomotion/r3f/heroHud';

const ACT = 12;
const BONE_ID = 'kostny.metric.przebudowa_kosci_po_tygodniach';
const T_ID = 'rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni';
/** zakres u aktu, w którym znacznik idzie od pierwszego do ostatniego przystanku */
const RUN: [number, number] = [0.08, 0.9];

interface Fact { id: string; status?: string; value?: string; unit?: string | null; measuredAt?: string; labelPl?: string }
interface Stop { when: string; what: string | null }

async function loadStops(): Promise<Stop[]> {
  const [r, k] = await Promise.all([import('../atlas/data/facts/rozrodczy.json'), import('../atlas/data/facts/kostny.json')]);
  const pick = (file: { facts: Fact[] }, id: string) => {
    const f = file.facts.find((x) => x.id === id);
    return f && f.status?.startsWith('checked') ? f : null;
  };
  const stops: Stop[] = [];
  const t = pick(r.default as { facts: Fact[] }, T_ID);
  if (t?.measuredAt) {
    // drugi pomiar faktu („ponownie 12 h po sesji”) nie ma w fakcie osobnego wyniku: bez przystanku
    const now = t.measuredAt.split(';')[0].trim();
    if (now && t.value) stops.push({ when: now, what: t.labelPl ? `${t.labelPl}: ${t.value}` : t.value });
  }
  const b = pick(k.default as { facts: Fact[] }, BONE_ID);
  if (b?.measuredAt && b.value) {
    const label = (b.labelPl ?? '').replace(/\s*\(.*\)\s*$/, '');
    stops.push({ when: b.measuredAt.split(',')[0].trim(), what: `${label}: ${b.value}${b.unit ? ` ${b.unit}` : ''}` });
  }
  return stops;
}

export function LongTimeAxis() {
  const [active, setActive] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]);
  const [pos, setPos] = useState(0);
  /** odległość osi od dołu okna: górna krawędź belki napisu lektora (footer CinematicTimeline) + odstęp */
  const [bottom, setBottom] = useState(236);
  const hud = useRef<FilmHud | null>(null);
  const hudOn = useRef(false);

  useEffect(() => {
    let raf = 0;
    let last = { on: false, p: -1, b: -1 };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const on = liveSimulationRef.actId === ACT;
      const u = liveSimulationRef.actProgress;
      if (on !== last.on) { last.on = on; setActive(on); }
      const p = Math.min(1, Math.max(0, (u - RUN[0]) / (RUN[1] - RUN[0])));
      if (on && Math.abs(p - last.p) > 0.002) { last.p = p; setPos(p); }
      if (on) {
        const foot = [...document.querySelectorAll('footer')].map((f) => f.getBoundingClientRect()).filter((r) => r.height > 0 && r.top > window.innerHeight * 0.5).pop();
        const b = foot ? Math.round(window.innerHeight - foot.top + 14) : 236;
        if (Math.abs(b - last.b) > 1) { last.b = b; setBottom(b); }
      }
      // licznik HUD z faktu w czasie aktu (poza krótkimi brzegami przejść)
      const want = on && u > 0.02 && u < 0.98 && !!hud.current;
      if (want !== hudOn.current) {
        hudOn.current = want;
        if (want) useBiogenesisStore.getState().setSignatureHud(hud.current);
        else clearHudIfOwn(hud.current);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); if (hudOn.current) clearHudIfOwn(hud.current); hudOn.current = false; };
  }, []);

  // dane ładowane raz, przy pierwszym wejściu w akt (dwa osobne efekty: przystanki nie unieważniają licznika)
  useEffect(() => {
    if (!active) return;
    let alive = true;
    void loadStops().then((s) => { if (alive) setStops((cur) => (cur.length ? cur : s)); });
    return () => { alive = false; };
  }, [active]);
  useEffect(() => {
    if (!active || hud.current) return;
    void loadHeroHud('kostny', BONE_ID).then((h) => { hud.current ??= h; });
  }, [active]);

  if (!active || stops.length < 2) return null;
  // linia w środkowym odcinku ekranu (między panelami tryptyku), dwa przystanki na jej końcach
  const L = 40, R = 60;
  const label = (st: Stop, reached: boolean, side: 'left' | 'right') => (
    <div key={st.when} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', ...(side === 'left' ? { right: `calc(${100 - L}% + 16px)`, textAlign: 'right' } : { left: `calc(${R}% + 16px)`, textAlign: 'left' }),
      width: 'max-content', maxWidth: `calc(${L}% - 28px)`, background: 'rgba(13,21,38,.88)', borderRadius: 7, padding: '4px 9px', opacity: reached ? 1 : 0.55, transition: 'opacity .4s ease' }}>
      <div style={{ font: "600 11px/1.2 'JetBrains Mono', ui-monospace, monospace", letterSpacing: '.05em', textTransform: 'uppercase', color: '#AEB9CC' }}>{st.when}</div>
      {st.what && <div style={{ fontSize: 13, lineHeight: 1.3, marginTop: 2 }}>{st.what}</div>}
    </div>
  );
  const first = stops[0], last = stops[stops.length - 1];
  const x = L + (R - L) * pos;
  return (
    <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom, height: 44, zIndex: 4, pointerEvents: 'none', fontFamily: "'Figtree', system-ui, sans-serif", color: '#E6ECF5' }}>
      {label(first, true, 'left')}
      {label(last, pos >= 0.995, 'right')}
      <div style={{ position: 'absolute', top: 21, left: `${L}%`, width: `${R - L}%`, height: 2, background: 'rgba(174,185,204,.45)', borderRadius: 1 }} />
      <div style={{ position: 'absolute', top: 21, left: `${L}%`, width: `${(R - L) * pos}%`, height: 2, background: '#E6ECF5', borderRadius: 1 }} />
      {[L, R].map((p, i) => (
        <div key={p} style={{ position: 'absolute', top: 17, left: `${p}%`, width: 10, height: 10, marginLeft: -5, borderRadius: '50%',
          background: i === 0 || pos >= 0.995 ? '#E6ECF5' : '#0D1526', border: '2px solid #E6ECF5' }} />
      ))}
      <div style={{ position: 'absolute', top: 14, left: `${x}%`, width: 16, height: 16, marginLeft: -8, borderRadius: '50%', background: '#fff', boxShadow: '0 0 0 3px rgba(255,255,255,.25)' }} />
    </div>
  );
}
