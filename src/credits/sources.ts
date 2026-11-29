/**
 * ML1: dane ekranu „Źródła i licencje” (#zrodla).
 * - atlas 2D: stopki plansz (creditsPl w src/atlas/plates/*.ts) – czytane wprost z ATLAS_SYSTEMS;
 * - atlas 3D i gabloty: public/atlas3d/<plansza>/manifest.json (pole attribution i license plików) – w przeglądarce;
 * - film: lista niżej (modele z public/models, HDRI, lektor) – zgodna z docs/LICENSES_AND_ASSETS.md;
 * - biblioteki: libraries.generated.json (scripts/gen_credits.mjs z package.json i node_modules).
 */

/** Adres treści licencji dla nazw używanych w projekcie (stopki, manifesty, rejestr). */
export const LICENSE_URL: Record<string, string> = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.pl',
  'CC-BY-SA-4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.pl',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/deed.pl',
  'CC BY-SA 2.1 JP': 'https://creativecommons.org/licenses/by-sa/2.1/jp/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.pl',
  'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/deed.pl',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.pl',
  'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.pl',
  'CC BY-NC-ND 4.0': 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.pl',
  MIT: 'https://opensource.org/license/mit',
  ISC: 'https://opensource.org/license/isc-license-txt',
  Zlib: 'https://opensource.org/license/zlib',
  'OFL-1.1': 'https://openfontlicense.org/open-font-license-official-text/',
};

export interface SourceEntry {
  /** Co to jest w aplikacji (np. „Serce, naczynia i płuca w filmie”). */
  what: string;
  /** Źródło i autor, tak jak wymaga licencja. */
  author: string;
  license: string;
  /** Strona źródła. */
  url?: string;
  /** Zmiany wprowadzone przez BIOGENESIS (wymóg CC BY / CC BY-SA). */
  changes?: string;
  /** Uwaga (np. zasób do wymiany). */
  note?: string;
}

/** Zasoby wspólne plansz atlasu 2D, gablot i widoku 3D (pełne atrybucje; stopki plansz mówią, który gdzie jest). */
export const ATLAS_SOURCES: SourceEntry[] = [
  {
    what: 'Modele anatomiczne całego ciała (szkielet, mięśnie, nerwy, narządy, mózg)',
    author: 'Z-Anatomy (Gauthier Kervyn, Marcin Zieliński)',
    license: 'CC BY-SA 4.0',
    url: 'https://github.com/Z-Anatomy/Models-of-human-anatomy',
    changes: 'wybór i uproszczenie struktur, przekroje, kolory układów, render 2D i eksport 3D',
  },
  {
    what: 'Baza większości modeli Z-Anatomy',
    author: 'BodyParts3D, © The Database Center for Life Science (DBCLS)',
    license: 'CC BY-SA 2.1 JP',
    url: 'https://lifesciencedb.jp/bp3d/',
  },
  {
    what: 'Kora mózgu (plansze mózg i nerwowy, widok 3D mózgu)',
    author: 'Brain for Blender, Anderson M. Winkler, brainder.org',
    license: 'CC BY-SA 3.0',
    url: 'https://brainder.org/brain-for-blender',
    note: 'W utworze zależnym CC BY-SA 4.0. Siatki wygenerowane w FreeSurfer 5.2.0 z MRI jednej osoby.',
  },
  {
    what: 'Nerwy czaszkowe (w Z-Anatomy)',
    author: '„Cranial Nerves and Foramina”, University of Dundee, CAHID',
    license: 'CC BY 4.0',
  },
  {
    what: 'Narządy w zbliżeniach i część narządów w widokach całego ciała',
    author: 'HuBMAP Human Reference Atlas, 3D Reference Object Library; NIH Visible Human / Indiana University',
    license: 'CC BY 4.0',
    url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
    changes: 'dopasowanie do szkieletu Z-Anatomy, wybór i uproszczenie struktur, kolory, render',
  },
  {
    what: 'Mostek poprzeczny (plansza mięśniowa)',
    author: 'RCSB Protein Data Bank, struktura 5H53 (Fujii i Namba 2017)',
    license: 'CC0 1.0',
    url: 'https://www.rcsb.org/structure/5H53',
  },
];

/** Zasoby filmu (12 aktów). Stan na 2026-11-27; mózg i lektor czekają na wymianę (audyt komercyjny). */
export const FILM_SOURCES: SourceEntry[] = [
  {
    what: 'Postać sportowca',
    author: 'MakeHuman / MPFB2 (siatka bazowa, targety, szkielet)',
    license: 'CC0 1.0',
    url: 'https://static.makehumancommunity.org/mpfb.html',
    changes: 'sylwetka sportowca, animacje biegu, narządy wewnątrz (HuBMAP, niżej)',
  },
  {
    what: 'Serce, naczynia serca i płuca',
    author: 'HuBMAP Human Reference Atlas (VH_M_Heart, VH_M_Blood_Vasculature_Heart, VH_M_Lung); NIH Visible Human / Indiana University',
    license: 'CC BY 4.0',
    url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
    changes: 'uproszczenie siatek, ruch skurczu i oddechu, przekrój, materiały',
  },
  {
    what: 'Mózg w filmie (akty 2, 8, 10, 12)',
    author: 'Kora: Brain for Blender, Anderson M. Winkler, brainder.org (CC BY-SA 3.0); model Z-Anatomy (Gauthier Kervyn, Marcin Zieliński; CC BY-SA 4.0), na podstawie BodyParts3D © DBCLS (CC BY-SA 2.1 JP)',
    license: 'CC BY-SA 4.0',
    url: 'https://brainder.org/brain-for-blender',
    changes: 'wybór i scalenie struktur, decymacja, skalowanie do kadru filmu, materiały; jądra VTA, miejsce sinawe, jądra szwu i jądro półleżące jako schematyczne elipsoidy (decyzja (m); zastępuje model Allen v1.2)',
  },
  {
    what: 'Struktury białek (syntaza ATP, łańcuch oddechowy, receptor AMPA, BDNF)',
    author: 'RCSB Protein Data Bank / wwPDB: 8H9T, 5XTD, 3KG2, 1B8M',
    license: 'CC0 1.0',
    url: 'https://www.rcsb.org/',
    changes: 'uproszczone modele zbudowane na podstawie współrzędnych',
  },
  {
    what: 'Oświetlenie (HDRI studio_small_09)',
    author: 'Poly Haven',
    license: 'CC0 1.0',
    url: 'https://polyhaven.com/a/studio_small_09',
  },
  {
    what: 'Pozostałe modele, tekstury, shadery, muzyka i efekty dźwiękowe',
    author: 'BIOGENESIS (własne, proceduralne; dźwięk syntezowany w przeglądarce)',
    license: 'własne',
  },
  {
    what: 'Głos lektora',
    author: 'głos syntetyczny (edge-tts; głosy pl-PL-MarekNeural i pl-PL-ZofiaNeural, Microsoft)',
    license: 'do wymiany',
    note: 'Nagrania zostaną wygenerowane od nowa lokalnym syntezatorem Piper (kod MIT) głosem z licencją dopuszczającą użytek komercyjny (decyzja (n)).',
  },
];

/** Czcionki interfejsu (SIL Open Font License 1.1). */
export const FONT_SOURCES: SourceEntry[] = [
  { what: 'Czcionka Figtree', author: 'Erik Kennedy', license: 'OFL-1.1', url: 'https://github.com/erikdkennedy/figtree' },
  { what: 'Czcionka JetBrains Mono', author: 'JetBrains', license: 'OFL-1.1', url: 'https://github.com/JetBrains/JetBrainsMono' },
  { what: 'Czcionka Noto Sans', author: 'Google, Noto Project', license: 'OFL-1.1', url: 'https://github.com/notofonts/latin-greek-cyrillic' },
];

export const licenseUrl = (license: string): string | undefined => LICENSE_URL[license.trim()];
