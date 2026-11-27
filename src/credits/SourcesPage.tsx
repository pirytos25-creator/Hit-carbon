/**
 * ML1: ekran „Źródła i licencje” pod adresem #zrodla. Jeden ekran dla atlasu, widoku 3D, gablot i filmu.
 * Treść: stopki plansz (creditsPl), manifesty 3D (public/atlas3d/<plansza>/manifest.json), zasoby filmu,
 * licencje źródeł tekstów (ScientificReferences.sourceLicense), czcionki i biblioteki (libraries.generated.json).
 * Stały link: src/credits/SourcesLink.tsx (atlas, widok 3D, gablota, film).
 */
import { useEffect, useMemo, useState } from 'react';
import { ATLAS_SYSTEMS } from '../atlas/plates';
import { SCIENTIFIC_REFERENCES } from '../science/ScientificReferences';
import LIBS from './libraries.generated.json';
import { ATLAS_SOURCES, FILM_SOURCES, FONT_SOURCES, licenseUrl, type SourceEntry } from './sources';

interface ManifestFileLite {
  license: string;
  attribution: string;
}

const RESTRICTED = /NC|ND|reserved/i;
/** 1 źródło, 2–4 źródła, 5+ źródeł (12–14: źródeł). */
const sourcesWord = (n: number) => (n === 1 ? 'źródło' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'źródła' : 'źródeł');
const LICENSE_PL: Record<string, string> = { 'all rights reserved': 'wszelkie prawa zastrzeżone' };

function LicenseLink({ license }: { license: string }) {
  const href = licenseUrl(license);
  return href ? (
    <a className="underline underline-offset-2 hover:text-white" href={href} target="_blank" rel="noreferrer">
      {license}
    </a>
  ) : (
    <span>{license}</span>
  );
}

function Entry({ e }: { e: SourceEntry }) {
  return (
    <li className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 leading-snug">
      <div className="font-display font-semibold text-slate-100">{e.what}</div>
      <div className="text-slate-300">
        {e.url ? (
          <a className="underline underline-offset-2 hover:text-white" href={e.url} target="_blank" rel="noreferrer">
            {e.author}
          </a>
        ) : (
          e.author
        )}
        {' · '}
        <LicenseLink license={e.license} />
      </div>
      {e.changes && <div className="text-sm text-slate-400">Zmiany: {e.changes}.</div>}
      {e.note && <div className="text-sm text-amber-200/90">{e.note}</div>}
    </li>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="font-mono-tech text-[14px] tracking-[0.14em] uppercase text-slate-400">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Atrybucje modeli 3D z manifestów (pliki budowane przez scripts/atlas3d_pack.mjs; w repozytorium ich nie ma). */
function useManifests(ids: string[]) {
  const [rows, setRows] = useState<{ plate: string; items: ManifestFileLite[] }[] | null>(null);
  useEffect(() => {
    let alive = true;
    const base = import.meta.env.BASE_URL;
    Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(`${base}atlas3d/${id}/manifest.json`);
          if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
          const m = (await r.json()) as { files?: ManifestFileLite[] };
          const seen = new Map<string, ManifestFileLite>();
          for (const f of m.files ?? []) seen.set(`${f.attribution}|${f.license}`, { attribution: f.attribution, license: f.license });
          return { plate: id, items: [...seen.values()] };
        } catch {
          return null;
        }
      })
    ).then((all) => alive && setRows(all.filter((x): x is { plate: string; items: ManifestFileLite[] } => !!x && x.items.length > 0)));
    return () => {
      alive = false;
    };
  }, [ids]);
  return rows;
}

export default function SourcesPage() {
  const plates = useMemo(() => ATLAS_SYSTEMS.filter((s) => s.content), []);
  const plateIds = useMemo(() => plates.map((s) => s.id), [plates]);
  const manifests = useManifests(plateIds);
  const refs = Object.values(SCIENTIFIC_REFERENCES);
  const byLicense = new Map<string, number>();
  for (const r of refs) if (r.sourceLicense) byLicense.set(r.sourceLicense, (byLicense.get(r.sourceLicense) ?? 0) + 1);
  const openText = refs.filter((r) => r.sourceLicense && !RESTRICTED.test(r.sourceLicense));

  useEffect(() => {
    document.title = 'Źródła i licencje – BIOGENESIS';
  }, []);

  const back = () => {
    if (window.history.length > 1) window.history.back();
    else window.location.hash = 'atlas';
  };

  return (
    <div className="h-screen overflow-y-auto bg-[var(--atlas-bg)] text-slate-200 font-body">
      <div className="mx-auto max-w-3xl px-4 py-6 lg:py-10 flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <button type="button" onClick={back} className="self-start rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-display font-semibold text-slate-100 hover:bg-slate-700">
            ← Wróć
          </button>
          <h1 className="font-display text-3xl font-bold text-slate-50">Źródła i licencje</h1>
          <p className="leading-relaxed text-slate-300">
            Aplikacja korzysta z otwartych modeli, danych i bibliotek. Każdy wpis podaje autora, licencję z odnośnikiem do jej treści i to, co
            zmieniliśmy. Plansze atlasu i modele 3D zrobione z modeli Z-Anatomy udostępniamy na licencji{' '}
            <LicenseLink license="CC BY-SA 4.0" />: wolno je kopiować i rozpowszechniać na tych samych warunkach.
          </p>
        </header>

        <Section id="zr-atlas" title="Atlas układów: modele">
          <ul className="flex flex-col gap-2">
            {ATLAS_SOURCES.map((e) => (
              <Entry key={e.what} e={e} />
            ))}
          </ul>
        </Section>

        <Section id="zr-plansze" title="Atlas układów: stopki plansz">
          <ul className="flex flex-col gap-2">
            {plates.map((s) => (
              <li key={s.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 leading-snug">
                <a className="font-display font-semibold text-slate-100 underline-offset-2 hover:underline" href={`#atlas/${s.id}`}>
                  {s.content!.titlePl}
                </a>
                <div className="text-sm text-slate-300">{s.content!.creditsPl}</div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="zr-3d" title="Atlas: widok 3D i gabloty narządów">
          {manifests === null ? (
            <p className="text-slate-400">Wczytywanie opisów modeli 3D…</p>
          ) : manifests.length === 0 ? (
            <p className="text-slate-400">
              Modele 3D nie są dołączone do tej wersji. Gdy są, korzystają z tych samych źródeł co plansze (wyżej).
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {manifests.map((m) => (
                <li key={m.plate} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 leading-snug">
                  <div className="font-display font-semibold text-slate-100">{plates.find((s) => s.id === m.plate)?.content?.titlePl ?? m.plate}</div>
                  <ul className="text-sm text-slate-300">
                    {m.items.map((it) => (
                      <li key={`${it.attribution}|${it.license}`}>
                        {it.attribution} · <LicenseLink license={it.license} />
                      </li>
                    ))}
                    {/* decyzja k′: kora Brainder także w 3D, dopóki manifest nie podaje autora */}
                    {plates.find((s) => s.id === m.plate)?.content?.creditsPl.includes('Brain for Blender') &&
                      !m.items.some((it) => it.attribution.includes('Winkler')) && (
                        <li>
                          Kora mózgu:{' '}
                          <a className="underline underline-offset-2 hover:text-white" href="https://brainder.org/brain-for-blender" target="_blank" rel="noreferrer">
                            Brain for Blender, A. M. Winkler, brainder.org
                          </a>{' '}
                          · <LicenseLink license="CC BY-SA 3.0" />; w utworze zależnym CC BY-SA 4.0
                        </li>
                      )}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="zr-film" title="Podróż filmowa (12 aktów)">
          <ul className="flex flex-col gap-2">
            {FILM_SOURCES.map((e) => (
              <Entry key={e.what} e={e} />
            ))}
          </ul>
        </Section>

        <Section id="zr-teksty" title="Teksty i źródła naukowe">
          <p className="leading-relaxed text-slate-300">
            Opisy w atlasie i filmie napisaliśmy sami na podstawie publikacji naukowych i podręczników. Przy każdej liczbie i opisie jest
            odnośnik do źródła (przycisk ⓘ i „Więcej”). Z publikacji na licencjach z zakazem użytku komercyjnego lub zmian (NC, ND) albo z
            zastrzeżonymi prawami podajemy tylko odnośnik, bez cytatów.
          </p>
          {byLicense.size > 0 && (
            <ul className="text-sm text-slate-300">
              {[...byLicense.entries()].map(([lic, n]) => (
                <li key={lic}>
                  {LICENSE_PL[lic] ? LICENSE_PL[lic] : <LicenseLink license={lic} />}: {n} {sourcesWord(n)}
                </li>
              ))}
            </ul>
          )}
          {openText.length > 0 && (
            <ul className="flex flex-col gap-2">
              {openText.map((r) => (
                <li key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm leading-snug text-slate-300">
                  {r.attributionPl ?? `${r.authors} (${r.year}). ${r.title}. ${r.journal}.`}{' '}
                  {!r.attributionPl && r.url && (
                    <a className="underline underline-offset-2 hover:text-white" href={r.url} target="_blank" rel="noreferrer">
                      {r.url}
                    </a>
                  )}{' '}
                  · <LicenseLink license={r.sourceLicense!} />
                  {r.sourceVersion && (
                    <>
                      {' '}
                      ·{' '}
                      <a className="underline underline-offset-2 hover:text-white" href={r.sourceVersion.url} target="_blank" rel="noreferrer">
                        wersja źródła ({r.sourceVersion.date})
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="zr-czcionki" title="Czcionki">
          <ul className="flex flex-col gap-2">
            {FONT_SOURCES.map((e) => (
              <Entry key={e.what} e={e} />
            ))}
          </ul>
        </Section>

        <Section id="zr-biblioteki" title="Biblioteki programistyczne">
          <ul className="text-sm text-slate-300 columns-1 sm:columns-2">
            {LIBS.libraries.map((l) => (
              <li key={l.name} className="break-inside-avoid">
                {l.url ? (
                  <a className="underline underline-offset-2 hover:text-white" href={l.url} target="_blank" rel="noreferrer">
                    {l.name}
                  </a>
                ) : (
                  l.name
                )}{' '}
                {l.version} · {licenseUrl(l.license) ? <LicenseLink license={l.license} /> : l.license.length > 40 ? 'licencja własna producenta' : l.license}
              </li>
            ))}
          </ul>
        </Section>

        <footer className="text-sm text-slate-500">
          Spis zasobów i licencji dla zespołu: docs/LICENSES_AND_ASSETS.md. Plansze atlasu: CC BY-SA 4.0.
        </footer>
      </div>
    </div>
  );
}
