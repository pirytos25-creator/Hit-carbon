import { StrictMode, lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { assetUrl } from './core/assetUrl';
import PhoneFallback, { filmForced, isPhone } from './ui/PhoneFallback';

// Atlas układów to osobny tryb pod adresem #atlas (bez sceny 3D i 12 aktów).
const AtlasApp = lazy(() => import('./atlas/AtlasApp'));
// ML1: ekran „Źródła i licencje” (#zrodla), wspólny dla atlasu, widoku 3D, gablot i filmu.
const SourcesPage = lazy(() => import('./credits/SourcesPage'));
// ML5: wersja tekstowa filmu (#film-tekst) i ekran zastępczy na telefon.
const FilmTextPage = lazy(() => import('./ui/FilmTextPage'));

// M9 S7: #pokaz to atlas w trybie prezentera (src/atlas/AtlasApp.tsx)
const isAtlas = () => window.location.hash.startsWith('#atlas') || window.location.hash.startsWith('#pokaz');
const isSources = () => window.location.hash.startsWith('#zrodla');
const isFilmText = () => window.location.hash.startsWith('#film-tekst');
type Mode = 'atlas' | 'zrodla' | 'film-tekst' | 'film';
const modeNow = (): Mode => (isAtlas() ? 'atlas' : isSources() ? 'zrodla' : isFilmText() ? 'film-tekst' : 'film');

// Film: wczesne wczytanie modelu siłowni i manifestu narracji (dawniej <link rel="preload"> w index.html, które
// wczytywało je także w #atlas i dawało ostrzeżenia w konsoli). Atlas ich nie potrzebuje.
if (modeNow() === 'film' && (!isPhone() || filmForced())) {
  for (const href of [assetUrl('/models/athlete_gym.glb'), assetUrl('/audio/narration/manifest.json')]) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.href = href;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  }
}

function Root() {
  const [mode] = useState(modeNow);
  const [phoneGate, setPhoneGate] = useState(() => isPhone() && !filmForced());
  useEffect(() => {
    const onHash = () => {
      // Zmiana trybu (film <-> atlas <-> źródła): pełne przeładowanie, żeby każdy tryb startował czysto.
      if (modeNow() !== mode) window.location.reload();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [mode]);

  if (mode === 'film') return phoneGate ? <PhoneFallback onForce={() => setPhoneGate(false)} /> : <App />;
  return <Suspense fallback={null}>{mode === 'atlas' ? <AtlasApp /> : mode === 'film-tekst' ? <FilmTextPage /> : <SourcesPage />}</Suspense>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
