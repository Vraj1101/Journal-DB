/**
 * Consistent "missing data" display across the app. The backend sends an
 * empty string / null when a real database value genuinely doesn't exist
 * (e.g. a journal with no SCImago classification has no subject) — this
 * turns that into an honest label instead of a blank space, and is the
 * single place that decision is made.
 */
export function displayOrNA(value) {
  if (value === null || value === undefined) return 'Not available';
  if (typeof value === 'string' && value.trim() === '') return 'Not available';
  return value;
}
