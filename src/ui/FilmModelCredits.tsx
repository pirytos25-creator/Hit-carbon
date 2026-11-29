/**
 * ML (m): stopka atrybucji na ekranie filmu, gdy w kadrze aktu jest mózg z Z-Anatomy (kora Brain for Blender,
 * A. M. Winkler). CC BY-SA wymaga podania autora tam, gdzie utwór jest pokazany; pełna lista: ekran #zrodla.
 * Akty z mózgiem: te same co w AssetManager (ACT_ASSETS: brain_macro).
 */
import { useEffect, useState } from 'react';
import { liveSimulationRef } from '../core/SimulationCore';
import { SOURCES_HASH } from '../credits/SourcesLink';

const BRAIN_ACTS = new Set([2, 8, 10, 12]);
export const BRAIN_CREDIT_PL =
  'Mózg: kora Brain for Blender (A. M. Winkler, brainder.org, CC BY-SA 3.0) w modelu Z-Anatomy (CC BY-SA 4.0), na podstawie BodyParts3D © DBCLS (CC BY-SA 2.1 JP); zmiany: BIOGENESIS, CC BY-SA 4.0';

export function FilmModelCredits() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let raf = 0, last = false;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = BRAIN_ACTS.has(liveSimulationRef.actId as number);
      if (v !== last) { last = v; setOn(v); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (!on) return null;
  return (
    <div style={{ position: 'absolute', left: 16, top: 74, zIndex: 6, maxWidth: 'min(46vw, 560px)', font: "400 10px/1.35 'Figtree', system-ui, sans-serif",
      color: '#AEB9CC', background: 'rgba(7,11,20,.55)', borderRadius: 6, padding: '3px 7px' }}>
      {BRAIN_CREDIT_PL}. <a href={SOURCES_HASH} style={{ color: '#7dd3fc' }}>Źródła i licencje</a>
    </div>
  );
}
