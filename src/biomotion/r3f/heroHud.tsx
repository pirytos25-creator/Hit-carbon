/**
 * Licznik HUD filmu z faktu (M7_WPIECIE_DO_FILMU §3.2): metryka-bohater planszy atlasu, tylko sprawdzona.
 * Wspólne dla wstawek (T2), odbiornika wtyczki (T1) i stylu bez wtyczki (T3). Dane planszy ładują się leniwie.
 * Brak wartości spoczynkowej (w danych „—” albo puste) = sama wartość wysiłku, bez strzałki.
 */
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { liveSimulationRef, useBiogenesisStore } from '../../core/SimulationCore';

export interface FilmHud { labelPl: string; value: string; protocolNote?: string }

/**
 * Licznik z metryki planszy: domyślnie metryka-bohater, albo wskazana `metricId` (np. akt 12: przebudowa kości).
 * `after`: obraz pokazuje moment PO wysiłku (wstawka ze state01 = 0, akt 11): bez strzałki spoczynek → sprint,
 * tylko „w sprincie: <wartość sprintu>” (przegląd filmu, Dyrygent).
 */
export async function loadHeroHud(system: string, metricId?: string, after = false): Promise<FilmHud | null> {
  const [{ ATLAS_SYSTEMS }, { isShown }] = await Promise.all([import('../../atlas/plates'), import('../../atlas/palette')]);
  const c = ATLAS_SYSTEMS.find((s) => s.id === system)?.content;
  const m = c?.metrics.find((x) => x.id === (metricId ?? c.heroMetricId));
  if (!m || !isShown(m.status)) return null;
  const sprint = `${m.sprint}${m.unit ? ` ${m.unit}` : ''}`;
  if (after) return { labelPl: m.labelPl, value: `w sprincie: ${sprint}`, protocolNote: m.protocolMismatch ?? undefined };
  const rest = m.rest && m.rest !== '—' ? `${m.rest} → ` : '';
  return { labelPl: m.labelPl, value: `${rest}${sprint}`, protocolNote: m.protocolMismatch ?? undefined };
}

/** Sam napis wyróżnika (namePl), bez liczby: gdy żaden fakt sprawdzony nie opisuje tego, co pokazuje obraz. */
export async function loadSignatureNameHud(system: string): Promise<FilmHud | null> {
  const { ATLAS_SYSTEMS } = await import('../../atlas/plates');
  const name = ATLAS_SYSTEMS.find((s) => s.id === system)?.content?.signature?.namePl;
  return name ? { labelPl: name, value: '' } : null;
}

/** Czyści HUD tylko wtedy, gdy pokazuje ten licznik (nie kasuje licznika innego wpięcia). */
export function clearHudIfOwn(hud: FilmHud | null) {
  if (!hud) return;
  const st = useBiogenesisStore.getState();
  const cur = st.signatureHud as { label?: string; labelPl?: string } | null;
  if ((cur?.label ?? cur?.labelPl) === hud.labelPl) st.setSignatureHud(null);
}

/** Licznik z faktu w zakresie postępu aktu (u), wewnątrz Canvas aktu (T3: styl bez wtyczki). */
export function FilmHudWindow({ system, uRange }: { system: string; uRange: [number, number] }) {
  const data = useRef<FilmHud | null>(null);
  const shown = useRef(false);
  useEffect(() => {
    let alive = true;
    void loadHeroHud(system).then((h) => { if (alive) data.current = h; });
    return () => { alive = false; if (shown.current) clearHudIfOwn(data.current); shown.current = false; };
  }, [system]);
  useFrame(() => {
    const u = liveSimulationRef.actProgress;
    const on = !!data.current && u >= uRange[0] && u <= uRange[1];
    if (on === shown.current) return;
    shown.current = on;
    if (on) useBiogenesisStore.getState().setSignatureHud(data.current);
    else clearHudIfOwn(data.current);
  });
  return null;
}
