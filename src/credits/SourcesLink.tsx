/** ML1: stały link do ekranu „Źródła i licencje” (#zrodla) – atlas, widok 3D, gablota, film. */
export const SOURCES_HASH = '#zrodla';

export default function SourcesLink({ className = '' }: { className?: string }) {
  return (
    <a href={SOURCES_HASH} className={`underline underline-offset-2 hover:text-white ${className}`}>
      Źródła i licencje
    </a>
  );
}
