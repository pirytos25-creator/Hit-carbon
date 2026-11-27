/**
 * ML5: ekran zastępczy filmu na telefonie. Film 3D (12 aktów, WebGL, postprocessing) jest robiony pod komputer
 * i tablet; na telefonie proponujemy atlas i wersję tekstową, z możliwością uruchomienia filmu mimo to.
 */
import SourcesLink from '../credits/SourcesLink';

export const FORCE_FILM_KEY = 'biogenesis.forceFilm';

/** Telefon: wąski ekran i dotyk jako główne wskazywanie. Tablet (≥ 768 px) dostaje film. */
export function isPhone(): boolean {
  try {
    return window.matchMedia('(max-width: 767px) and (pointer: coarse)').matches;
  } catch {
    return false;
  }
}

export function filmForced(): boolean {
  try {
    return window.sessionStorage.getItem(FORCE_FILM_KEY) === '1';
  } catch {
    return false;
  }
}

export default function PhoneFallback({ onForce }: { onForce: () => void }) {
  const force = () => {
    try {
      window.sessionStorage.setItem(FORCE_FILM_KEY, '1');
    } catch {
      /* bez pamięci sesji: film i tak startuje */
    }
    onForce();
  };
  return (
    <div className="h-screen overflow-y-auto bg-[#04070d] text-slate-200 font-body">
      <main className="mx-auto max-w-md px-4 py-8 flex flex-col gap-5">
        <h1 className="font-display text-3xl font-bold text-slate-50">BIOGENESIS</h1>
        <p className="leading-relaxed text-slate-300">
          Podróż filmowa to scena 3D na komputer albo tablet. Na telefonie może działać wolno albo wcale. Tutaj polecamy:
        </p>
        <a href="#atlas" className="rounded-xl bg-slate-800 px-4 py-3 font-display font-semibold text-slate-50 hover:bg-slate-700">
          Atlas układów
          <span className="block text-sm font-normal text-slate-400">12 plansz: jak organizm pracuje w sprincie</span>
        </a>
        <a href="#film-tekst" className="rounded-xl bg-slate-800 px-4 py-3 font-display font-semibold text-slate-50 hover:bg-slate-700">
          Tekst filmu
          <span className="block text-sm font-normal text-slate-400">narracja 12 aktów do przeczytania</span>
        </a>
        <button type="button" onClick={force} className="rounded-xl border border-slate-700 px-4 py-3 text-left font-display font-semibold text-slate-300 hover:text-white">
          Uruchom film mimo to
          <span className="block text-sm font-normal text-slate-400">w najniższej jakości</span>
        </button>
        <p className="text-sm text-slate-400">
          <SourcesLink />
        </p>
      </main>
    </div>
  );
}
