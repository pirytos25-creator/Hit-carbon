import { StrictMode, lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Atlas układów to osobny tryb pod adresem #atlas (bez sceny 3D i 12 aktów).
const AtlasApp = lazy(() => import('./atlas/AtlasApp'));
// ML1: ekran „Źródła i licencje” (#zrodla), wspólny dla atlasu, widoku 3D, gablot i filmu.
const SourcesPage = lazy(() => import('./credits/SourcesPage'));

const isAtlas = () => window.location.hash.startsWith('#atlas');
const isSources = () => window.location.hash.startsWith('#zrodla');
type Mode = 'atlas' | 'zrodla' | 'film';
const modeNow = (): Mode => (isAtlas() ? 'atlas' : isSources() ? 'zrodla' : 'film');

// Film: wczesne wczytanie modelu siłowni i manifestu narracji (dawniej <link rel="preload"> w index.html, które
// wczytywało je także w #atlas i dawało ostrzeżenia w konsoli). Atlas ich nie potrzebuje.
if (modeNow() === 'film') {
  for (const href of ['/models/athlete_gym.glb', '/audio/narration/manifest.json']) {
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
  useEffect(() => {
    const onHash = () => {
      // Zmiana trybu (film <-> atlas <-> źródła): pełne przeładowanie, żeby każdy tryb startował czysto.
      if (modeNow() !== mode) window.location.reload();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [mode]);

  if (mode === 'film') return <App />;
  return <Suspense fallback={null}>{mode === 'atlas' ? <AtlasApp /> : <SourcesPage />}</Suspense>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
