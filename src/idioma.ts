/* Llengua de l'app. Com a UTAC Keryx, cada text porta al costat la versió en l'altra llengua i es tria en el moment de dibuixar-lo. */
export type Idioma = 'ca' | 'es';
/** Cada llengua, amb el nom que té en la mateixa llengua. */
export const IDIOMES: Record<Idioma, string> = { ca: 'Català', es: 'Castellano' };

let ara: Idioma = 'ca';
export const idioma = (): Idioma => ara;
export function posaIdioma(i: Idioma): void { ara = i; if (typeof document !== 'undefined') document.documentElement.lang = i; }

export const tr = (ca: string, es: string): string => (ara === 'es' ? es : ca);
