/**
 * Rejestr gablot: src/organs/config/<narzad>.ts eksportuje `organ: OrganConfig` (KONTRAKT_GABLOTY.md).
 * Pliki pomocnicze narządu nazywamy <narzad>.<cokolwiek>.ts (np. serce.parts.ts): nie są gablotami.
 * Ładowanie leniwe: kod narządu trafia do osobnego kawałka i wczytuje się dopiero przy otwarciu gabloty.
 */
import type { OrganConfig } from '../core/types';

const loaders = import.meta.glob<{ organ: OrganConfig }>(['./*.ts', '!./index.ts', '!./*.*.ts']);

export const ORGANS_WITH_CABINET: string[] = Object.keys(loaders).map((k) => k.replace(/^\.\/|\.ts$/g, ''));

export async function loadOrganConfig(organ: string): Promise<OrganConfig | null> {
  const load = loaders[`./${organ}.ts`];
  return load ? (await load()).organ : null;
}
