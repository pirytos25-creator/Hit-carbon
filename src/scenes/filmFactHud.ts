/**
 * F5 (M7_WPIECIE_DO_FILMU, zasada 3.2): licznik HUD filmu z faktu checked_agent w ujęciu T3 (akty 1 i 4).
 * Ten sam format co SignatureInsetLayer: „spoczynek → sprint jednostka”, dopisek protokołu z faktu.
 * Przełącznik czyści tylko własny licznik (nie np. CIEPŁO albo wstawkę).
 */
import { useBiogenesisStore } from '../core/SimulationCore';

type Hud = { labelPl: string; value: string; protocolNote?: string };

async function loadFactHud(metricId: string): Promise<Hud | null> {
  const [{ ATLAS_SYSTEMS }, { isShown }] = await Promise.all([import('../atlas/plates'), import('../atlas/palette')]);
  for (const s of ATLAS_SYSTEMS) {
    const m = s.content?.metrics.find((x) => x.id === metricId);
    if (!m) continue;
    if (!isShown(m.status)) return null;
    return { labelPl: m.labelPl, value: `${m.rest && m.rest !== '—' ? `${m.rest} → ` : ''}${m.sprint}${m.unit ? ` ${m.unit}` : ''}`, protocolNote: m.protocolMismatch ?? undefined };
  }
  return null;
}

/** Przełącznik licznika: set(true) pokazuje fakt (po wczytaniu), set(false) chowa tylko własny. */
export function createFactHudSwitch(metricId: string) {
  let data: Hud | null = null, on = false, shown = false, alive = true;
  void loadFactHud(metricId).then((d) => { data = d; });
  const own = () => (useBiogenesisStore.getState().signatureHud as { label?: string } | null)?.label === data?.labelPl;
  return {
    set(want: boolean) {
      on = want && alive;
      if (on && !shown && data) { shown = true; useBiogenesisStore.getState().setSignatureHud(data); }
      else if (!on && shown) { shown = false; if (own()) useBiogenesisStore.getState().setSignatureHud(null); }
    },
    dispose() { this.set(false); alive = false; },
  };
}
