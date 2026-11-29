/**
 * F2 (M7_WPIECIE_DO_FILMU, typ T2): wstawka wyróżnika atlasu w filmie. Gdy ujęcie aktu ma `signatureInset`
 * (ShotChoreography, activeSignatureInset), nad sceną filmu pojawia się widok 3D układu atlasu z jego wtyczką
 * (np. ROZDZIAŁ krwionośnego) w stałym momencie ujęcia. Podmiana dzieje się pod pełnym zasłonięciem kadru:
 * najpierw kadr ciemnieje (tło atlasu), pod zasłoną montuje się widok 3D, który wyłania się po pierwszych klatkach;
 * wyjście w odwrotnej kolejności. Akt trwa dalej (90 s): zegar, narracja i muzyka bez zmian.
 * Napis wstawki = licznik HUD z faktu (metryka-bohater planszy, sprawdzona); bez pasków, podpisów i nowych zdań.
 */
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { liveSimulationRef, useBiogenesisStore } from '../core/SimulationCore';
import { activeSignatureInset, type SignatureInset } from '../director/ShotChoreography';
import type { ActId } from '../types/biogenesis';
import type { AtlasSystemId } from '../atlas/types';
import { loadHeroHud, loadSignatureNameHud } from '../biomotion/r3f/heroHud';

const Atlas3DView = lazy(() => import('../atlas3d/Atlas3DView'));

/**
 * Wstawka gabloty narządu (scene.type 'organ'): komponent src/organs/OrganFilmInset.tsx (pomocnik 3D, M8b/F4).
 * Kontrakt: gablota bez panelu i bez wskazywania, moment ze state01, ujęcie `shot`, flagi ruchu `flags`, pauza jak w filmie.
 * Ładowany opcjonalnie (import.meta.glob): bez pliku wstawka 'organ' pokazuje samo tło (build nie zależy od pliku).
 */
export interface OrganFilmInsetProps { organ: string; system: string; state01: number; shot?: string; flags?: Record<string, boolean> }
type OrganInsetModule = { default?: ComponentType<OrganFilmInsetProps>; OrganFilmInset?: ComponentType<OrganFilmInsetProps> };
const organInsetLoader = Object.values(import.meta.glob<OrganInsetModule>('../organs/OrganFilmInset.tsx'))[0];
const OrganFilmInset = organInsetLoader
  ? lazy(() => organInsetLoader().then((m) => ({ default: (m.default ?? m.OrganFilmInset) as ComponentType<OrganFilmInsetProps> })))
  : null;

/** wyprzedzenie montażu (część lokalnego u ujęcia), żeby zasoby zdążyły się wczytać pod zasłoną */
const PREWARM = 0.04;

export function SignatureInsetLayer() {
  const [inset, setInset] = useState<SignatureInset | null>(null);
  const [shown, setShown] = useState(false);
  const cur = useRef<{ inset: SignatureInset | null; shown: boolean }>({ inset: null, shown: false });
  /** licznik HUD ustawiony przez tę warstwę (czyścimy tylko własny, nie np. CIEPŁO z aktu) */
  const ownHud = useRef<string | null>(null);
  const clearOwn = () => {
    const st = useBiogenesisStore.getState();
    const cur = st.signatureHud as { label?: string; labelPl?: string } | null;
    if (ownHud.current && (cur?.label ?? cur?.labelPl) === ownHud.current) st.setSignatureHud(null);
    ownHud.current = null;
  };

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const actId = liveSimulationRef.actId as ActId;
      const u = liveSimulationRef.actProgress;
      // wstawka właściwa i wyprzedzenie montażu (ta sama wstawka chwilę wcześniej, jeszcze ukryta)
      const now = activeSignatureInset(actId, u);
      const soon = now ?? activeSignatureInset(actId, Math.min(1, u + PREWARM));
      const want = soon?.inset ?? null;
      const wantShown = !!now;
      if (want !== cur.current.inset) { cur.current.inset = want; setInset(want); }
      if (wantShown !== cur.current.shown) { cur.current.shown = wantShown; setShown(wantShown); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // licznik HUD z faktu (metryka-bohater planszy) tylko w czasie wstawki
  useEffect(() => {
    let alive = true;
    if (!inset || !shown) { clearOwn(); return; }
    const load = inset.hud === 'name' ? loadSignatureNameHud(inset.system) : loadHeroHud(inset.system, undefined, inset.state01 < 0.5);
    void load.then((h) => {
      if (!alive) return;
      ownHud.current = h?.labelPl ?? null;
      useBiogenesisStore.getState().setSignatureHud(h);
    });
    return () => { alive = false; };
  }, [inset, shown]);
  useEffect(() => () => clearOwn(), []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!inset) return null;
  const sc = inset.scene;
  return (
    <div className="film-inset" aria-hidden={!shown}
      style={{ position: 'absolute', inset: 0, zIndex: 5, background: 'var(--atlas-bg, #070b14)', opacity: shown ? 1 : 0, transition: 'opacity .5s ease', pointerEvents: 'none' }}>
      <style>{'.film-inset .atlas3d-bar, .film-inset .atlas3d-labels, .film-inset .atlas3d-lines, .film-inset .atlas3d-lic, .film-inset .atlas3d-hint { display: none !important; }'}</style>
      <Suspense fallback={null}>
        {sc.type === 'atlas3d' && (
          <Atlas3DView key={inset.system} system={inset.system as AtlasSystemId} state={inset.state01 >= 0.5 ? 'sprint' : 'rest'} level="basic" onClose={() => {}} filmFocus={sc.focus} />
        )}
        {sc.type === 'organ' && OrganFilmInset && (
          <OrganFilmInset key={sc.organ} organ={sc.organ} system={inset.system} state01={inset.state01} shot={sc.shot} flags={sc.flags} />
        )}
      </Suspense>
    </div>
  );
}
