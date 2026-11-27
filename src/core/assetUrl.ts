/**
 * ML5: adres pliku z public/ z uwzględnieniem BASE_URL (Vite `base`), żeby film działał także w podkatalogu
 * (np. szkolny serwer, LMS: https://szkola.example/biogenesis/). Adresy pełne (http…, //…) zostają bez zmian.
 */
export function assetUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) return path;
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '');
}
