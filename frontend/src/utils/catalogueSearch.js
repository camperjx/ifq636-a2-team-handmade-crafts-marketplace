export const SEARCH_MAX = 100;
export const SORT_OPTIONS = Object.freeze([
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
]);
export const DEFAULT_CRITERIA = Object.freeze({ q: '', sort: 'newest' });

// Same rule as the server: trimmed, at most 100 Unicode code points.
export function normaliseSearch(text) {
  const q = String(text ?? '').trim();
  if (Array.from(q).length > SEARCH_MAX) return { ok: false, q, error: 'Use at most 100 characters.' };
  return { ok: true, q, error: '' };
}
