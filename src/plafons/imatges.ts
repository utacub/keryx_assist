const FULLS = import.meta.glob<string>('./fulls/*.svg', { query: '?raw', import: 'default', eager: true });
const fets = new Map<string, string>();

/** Adreça del dibuix d'un full: els traços del PDF imprès, nítids a qualsevol mida. */
export function imatge(full: string): string {
  let u = fets.get(full);
  if (!u) { u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(FULLS[`./fulls/${full}.svg`]!); fets.set(full, u); }
  return u;
}
