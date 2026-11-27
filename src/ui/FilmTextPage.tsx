/**
 * ML5 (WCAG 2.1 AA, 1.2.x: alternatywa dla treści czasowych): wersja tekstowa 12 aktów filmu pod adresem #film-tekst.
 * Treść: tytuły aktów (TimelineEngine) i tekst narracji (NarrationScript), wariant popularny oraz rozwijany akademicki.
 * Działa bez WebGL i bez dźwięku (telefon, słaby komputer, czytnik ekranu).
 */
import { useEffect, useState } from 'react';
import { ACT_DEFINITIONS } from '../core/TimelineEngine';
import { NARRATION_SEGMENTS } from '../science/NarrationScript';
import SourcesLink from '../credits/SourcesLink';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export default function FilmTextPage() {
  const [academic, setAcademic] = useState(false);
  useEffect(() => {
    document.title = 'Tekst filmu – BIOGENESIS';
  }, []);
  const back = () => {
    if (window.history.length > 1) window.history.back();
    else window.location.hash = '';
  };

  return (
    <div className="h-screen overflow-y-auto bg-[#04070d] text-slate-200 font-body">
      <div className="mx-auto max-w-3xl px-4 py-6 lg:py-10 flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={back} className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-display font-semibold text-slate-100 hover:bg-slate-700">
              ← Wróć
            </button>
            <a href="#atlas" className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-display font-semibold text-slate-100 hover:bg-slate-700">
              Atlas układów
            </a>
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-50">Podróż filmowa: wersja tekstowa</h1>
          <p className="leading-relaxed text-slate-300">
            Tekst narracji wszystkich 12 aktów filmu „BIOGENESIS: The HIIT Experience”, w tej samej kolejności co w filmie. Czas przy akapicie
            to moment w filmie (minuty:sekundy).
          </p>
          <div className="inline-grid grid-cols-2 self-start rounded-lg bg-slate-900 p-0.5 text-sm" role="radiogroup" aria-label="Wariant tekstu">
            {[
              [false, 'Popularny'],
              [true, 'Akademicki'],
            ].map(([v, label]) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={academic === v}
                onClick={() => setAcademic(v as boolean)}
                className={`rounded-md px-3 py-1 font-display font-semibold ${academic === v ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                {label as string}
              </button>
            ))}
          </div>
        </header>

        <nav aria-label="Akty" className="flex flex-wrap gap-1.5 text-sm">
          {ACT_DEFINITIONS.map((a) => (
            <a key={a.id} href={`#film-tekst`} onClick={(e) => { e.preventDefault(); document.getElementById(`akt-${a.id}`)?.scrollIntoView(); }} className="rounded bg-slate-900 px-2 py-0.5 text-slate-300 hover:text-white">
              {a.roman}
            </a>
          ))}
        </nav>

        {ACT_DEFINITIONS.map((a) => {
          const segs = NARRATION_SEGMENTS.filter((s) => s.actId === a.id).sort((x, y) => x.startSec - y.startSec);
          return (
            <section key={a.id} id={`akt-${a.id}`} aria-labelledby={`akt-${a.id}-t`} className="flex flex-col gap-2 border-t border-slate-800 pt-4">
              <h2 id={`akt-${a.id}-t`} className="font-display text-xl font-bold text-slate-50">
                Akt {a.roman}: {a.title}
              </h2>
              <p className="text-slate-400">{a.subtitle}</p>
              {segs.map((s) => (
                <p key={s.id} className="leading-relaxed text-slate-200">
                  <span className="mr-2 font-mono-tech text-[13px] text-slate-500">{mmss(s.startSec)}</span>
                  {academic ? s.academicDisplayPl : s.popularDisplayPl}
                </p>
              ))}
            </section>
          );
        })}

        <footer className="border-t border-slate-800 pt-4 text-sm text-slate-400">
          Głos lektora w filmie jest syntetyczny. <SourcesLink />
        </footer>
      </div>
    </div>
  );
}
