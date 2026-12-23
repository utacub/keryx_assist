/** x, y, amplada i alçada, en punts del full A4 horitzontal (841,89 × 595,28). */
export type Rect = [number, number, number, number];
/** t: text de la casella; g: fila o bloc; k: color, número o codi de dues xifres. */
export interface Casella { t: string; r: Rect; g: number; k?: string }
/** va: pàgina que obre aquest bloc. */
export interface Grup { r: Rect; va?: number }
/** Color o número de fora de les lletres. */
export interface Codi { k: string; r: Rect; rodo?: boolean }
/** obert: d'on surt i on es dibuixa, ampliat, l'únic bloc que es veu. Sense això, es veu el full sencer. */
export interface Pagina { full: string; caselles: Casella[]; grups: Grup[]; codis?: Codi[]; obert?: { de: Rect; a: Rect } }

export const AMPLE = 841.89;
export const ALT = 595.28;
