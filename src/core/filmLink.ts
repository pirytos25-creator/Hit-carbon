/**
 * M9 S6 (most atlas → film): głęboki link do aktu filmu. Postać: `#film/akt3` albo `#film/akt3/45s` (sekunda od
 * początku aktu). Film ustawia się na tym miejscu od razu po wczytaniu; odtwarzanie (z dźwiękiem) rusza po kliknięciu
 * „Rozpocznij”, bo przeglądarka nie pozwala włączyć dźwięku bez gestu użytkownika.
 */
import type { ActId } from '../types/biogenesis';

export interface FilmLink {
  actId: ActId;
  offsetSec: number;
}

export function parseFilmLink(hash: string): FilmLink | null {
  const m = hash.match(/^#film\/akt(\d{1,2})(?:\/(\d{1,4})s)?$/i);
  if (!m) return null;
  const act = Number(m[1]);
  if (act < 1 || act > 12) return null;
  return { actId: act as ActId, offsetSec: m[2] ? Number(m[2]) : 0 };
}

/** Adres do wklejenia w atlasie i gablotach, np. filmLinkHref(3) -> '#film/akt3'. */
export const filmLinkHref = (actId: number, offsetSec = 0): string => `#film/akt${actId}${offsetSec > 0 ? `/${Math.round(offsetSec)}s` : ''}`;
