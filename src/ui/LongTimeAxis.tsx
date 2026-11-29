/**
 * F3 (M7_WPIECIE_DO_FILMU, akt 12, T3 bez nowego 3D): oś tygodni pod tryptykiem act12-s1-long-term-triptych.
 * Przystanki wyłącznie z pól sprawdzonych faktów (brak faktu = brak przystanku):
 *  - rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni: measuredAt „zaraz po sesji; ponownie 12 h po sesji”, value,
 *  - kostny.metric.przebudowa_kosci_po_tygodniach: measuredAt (pierwsza część), labelPl bez nawiasu, value + unit.
 * Jeden ruch: znacznik przesuwa się po osi wraz z postępem aktu (czas rozciąga się od sesji do tygodni).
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
    const [now, later] = t.measuredAt.split(';').map((s) => s.trim());
    if (now) stops.push({ when: now, what: t.labelPl && t.value ? `${t.labelPl}: ${t.value}` : t.value ?? null });
    if (later) stops.push({ when: later.replace(/^ponownie\s+/, ''), what: null });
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
  const hud = useRef<FilmHud | null>(null);
  const hudOn = useRef(false);

  useEffect(() => {
    let raf = 0;
    let last = { on: false, p: -1 };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const on = liveSimulationRef.actId === ACT;
      const u = liveSimulationRef.actProgress;
      if (on !== last.on) { last.on = on; setActive(on); }
      const p = Math.min(1, Math.max(0, (u - RUN[0]) / (RUN[1] - RUN[0])));
      if (on && Math.abs(p - last.p) > 0.002) { last.p = p; setPos(p); }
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
  const n = stops.length;
  const at = (i: number) => (i / (n - 1)) * 100;
  return (
    <div aria-hidden style={{ position: 'absolute', left: '50%', bottom: 236, transform: 'translateX(-50%)', width: 'min(1040px, 94vw)', zIndex: 4, pointerEvents: 'none',
      fontFamily: "'Figtree', system-ui, sans-serif", color: '#E6ECF5' }}>
      <div style={{ position: 'relative', height: 50, margin: '0 12%' }}>
        {stops.map((s, i) => {
          const reached = pos * 100 >= at(i) - 0.5;
          return (
            <div key={s.when} style={{ position: 'absolute', left: `${at(i)}%`, bottom: 10, transform: `translateX(${i === 0 ? '-30%' : i === n - 1 ? '-70%' : '-50%'})`,
              width: 'max-content', maxWidth: 380, textAlign: 'center', background: 'rgba(13,21,38,.88)', borderRadius: 7, padding: '4px 9px',
              opacity: reached ? 1 : 0.55, transition: 'opacity .4s ease' }}>
              <div style={{ font: "600 11px/1.2 'JetBrains Mono', ui-monospace, monospace", letterSpacing: '.05em', textTransform: 'uppercase', color: '#AEB9CC' }}>{s.when}</div>
              {s.what && <div style={{ fontSize: 13, lineHeight: 1.3, marginTop: 2 }}>{s.what}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'relative', height: 2, margin: '0 12%', background: 'rgba(174,185,204,.45)', borderRadius: 1 }}>
        <div style={{ position: 'absolute', left: 0, top: 0, height: 2, width: `${pos * 100}%`, background: '#E6ECF5', borderRadius: 1 }} />
        {stops.map((s, i) => (
          <div key={s.when} style={{ position: 'absolute', left: `${at(i)}%`, top: -4, width: 10, height: 10, marginLeft: -5, borderRadius: '50%',
            background: pos * 100 >= at(i) - 0.5 ? '#E6ECF5' : '#0D1526', border: '2px solid #E6ECF5' }} />
        ))}
        <div style={{ position: 'absolute', left: `${pos * 100}%`, top: -7, width: 16, height: 16, marginLeft: -8, borderRadius: '50%', background: '#fff',
          boxShadow: '0 0 0 3px rgba(255,255,255,.25)' }} />
      </div>
    </div>
  );
}
