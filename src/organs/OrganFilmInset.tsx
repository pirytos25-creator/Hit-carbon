/**
 * F4 (M7_WPIECIE_DO_FILMU, typ T2): gablota narządu jako wstawka filmu (scene.type = 'organ' w ShotChoreography).
 * Sama scena 3D gabloty: bez panelu, kroków, quizu i wskazywania. Ujęcie i flagi ruchu podaje wpis ujęcia filmu,
 * moment jest stały (state01, zasada 3.1), ruch zatrzymuje się razem z pauzą filmu. Korzysta tylko z publicznego
 * API gablot (loadOrganConfig, OrganStage), więc kod wspólny gablot zostaje bez zmian.
 */
import { useEffect, useRef } from 'react';
import { ATLAS_SYSTEMS } from '../atlas/plates';
import { isShown, systemOfPlate } from '../atlas/palette';
import type { AtlasMetric, AtlasSystemId } from '../atlas/types';
import { useBiogenesisStore } from '../core/SimulationCore';
import { OrganStage } from './core/OrganStage';
import { loadOrganConfig } from './config';

/** Metryka planszy, tylko gdy sprawdzona (ta sama bramka co w gablocie). */
function metric(id: string): AtlasMetric | null {
  for (const s of ATLAS_SYSTEMS) {
    const m = s.content?.metrics.find((x) => x.id === id);
    if (m) return isShown(m.status) ? m : null;
  }
  return null;
}

export interface OrganFilmInsetProps {
  organ: string;
  system: string;
  /** 0 = spoczynek, 1 = sprint */
  state01: number;
  /** ujęcie gabloty (klucz `shots`); brak = pierwsze */
  shot?: string;
  /** flagi ruchu gabloty (applyFlags); brak = flagi zwiedzania */
  flags?: Record<string, boolean>;
  onReady?: () => void;
}

export default function OrganFilmInset({ organ, system, state01, shot, flags, onReady }: OrganFilmInsetProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const flagsKey = JSON.stringify(flags ?? null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let alive = true, sc: OrganStage | null = null, ro: ResizeObserver | null = null, unsub = () => {};
    void loadOrganConfig(organ).then(async (cfg) => {
      if (!alive || !cfg) return;
      sc = new OrganStage(host, cfg, systemOfPlate(system as AtlasSystemId)?.light ?? '#ffffff');
      await sc.load(`${import.meta.env.BASE_URL}atlas3d/_organs/${cfg.id}/`);
      if (!alive) return; // sprzątanie (dispose) już zrobił cleanup
      const c = sc.content!;
      c.setMoment(state01 >= 0.5 ? 'sprint' : 'rest', metric);
      c.applyFlags(flags ?? cfg.exploreFlags);
      if (shot) sc.goShot(shot, 0);
      const syncPause = () => { if (sc) sc.paused = !useBiogenesisStore.getState().isPlaying; };
      syncPause();
      unsub = useBiogenesisStore.subscribe(syncPause);
      sc.start();
      ro = new ResizeObserver(() => sc?.resize());
      ro.observe(host);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (alive) onReady?.(); }));
    }).catch(() => { /* wstawka bez gabloty: film gra dalej pod tłem atlasu */ });
    return () => { alive = false; unsub(); ro?.disconnect(); sc?.dispose(); };
  }, [organ, system, state01, shot, flagsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />;
}
