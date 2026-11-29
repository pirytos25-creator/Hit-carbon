import { defineConfig, searchForWorkspaceRoot } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import { isFactsModule, publicFactsFile } from './scripts/atlas_public_facts.mjs';

// ML2: aplikacja dostaje publiczną wersję faktów (bez cytatów z publikacji i metadanych kontroli).
const atlasPublicFacts = (): Plugin => ({
  name: 'atlas-public-facts',
  enforce: 'pre',
  transform(code, id) {
    if (!isFactsModule(id)) return null;
    return { code: JSON.stringify(publicFactsFile(JSON.parse(code))), map: null };
  },
});

// ML2 (RODO, audyt komercyjny): drei domyślnie wczytuje dekoder Draco z www.gstatic.com. W buildzie adres wskazuje
// lokalny katalog draco/ z dekoderem z pakietu three (Apache-2.0, plik LICENSE.txt obok). Dziś żaden model nie używa
// Draco (film: bez kompresji, atlas 3D: meshopt), ale gdyby użył, uczeń nie łączy się z serwerem Google.
const DRACO_SRC = 'node_modules/three/examples/jsm/libs/draco/gltf';
const localDraco = (): Plugin => {
  let base = '/';
  return {
    name: 'local-draco-decoder',
    apply: 'build',
    configResolved(c) {
      base = c.base;
    },
    transform(code, id) {
      if (!/@react-three[\\/]drei[\\/]core[\\/]Gltf\.js$/.test(id)) return null;
      const url = 'https://www.gstatic.com/draco/versioned/decoders/1.5.5/';
      if (!code.includes(url)) this.error(`local-draco-decoder: w ${id} nie ma adresu ${url} (zmiana wersji drei?)`);
      return { code: code.replace(`'${url}'`, JSON.stringify(`${base}draco/`)), map: null };
    },
    generateBundle() {
      for (const f of ['draco_decoder.wasm', 'draco_wasm_wrapper.js', 'draco_decoder.js'])
        this.emitFile({ type: 'asset', fileName: `draco/${f}`, source: readFileSync(`${DRACO_SRC}/${f}`) });
      this.emitFile({ type: 'asset', fileName: 'draco/LICENSE.txt', source: readFileSync('node_modules/typescript/LICENSE.txt') });
    },
  };
};

// Repozytorium nadrzędne, gdy config leży w .claude/worktrees/<nazwa>/ (tylko wtedy poszerzamy fs.allow).
const HERE = fileURLToPath(new URL('.', import.meta.url));
const WORKTREE_PARENT = /[\\/]\.claude[\\/]worktrees[\\/][^\\/]+[\\/]?$/.test(HERE) ? fileURLToPath(new URL('../../..', import.meta.url)) : null;

export default defineConfig({
  plugins: [atlasPublicFacts(), localDraco(), react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1',
    // Worktree (.claude/worktrees/…) korzysta z node_modules repozytorium nadrzędnego: czcionki @fontsource dawały 403
    // w trybie dev (zgłoszenie Wizualizatora). Dopuszczamy katalog repo nadrzędnego; build tego nie dotyczy.
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), ...(WORKTREE_PARENT ? [WORKTREE_PARENT] : [])] },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three';
          }
          if (
            id.includes('node_modules/@react-three') ||
            id.includes('node_modules/postprocessing')
          ) {
            return 'r3f';
          }
          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules/lucide-react') ||
            id.includes('node_modules/zustand')
          ) {
            return 'ui';
          }
          return undefined;
        },
      },
    },
  },
});
