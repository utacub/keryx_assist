import { ALT, AMPLE, type Casella, type Pagina, type Rect } from './tipus';

const MARGE = 30, AIRE = 16;
/** Quant creix un bloc en obrir-lo: prou per veure'l bé i poc perquè se'n pugui seguir el moviment. */
const AUGMENT = 1.5;

export function unio(rs: Rect[]): Rect {
  const x = Math.min(...rs.map(r => r[0])), y = Math.min(...rs.map(r => r[1]));
  return [x, y, Math.max(...rs.map(r => r[0] + r[2])) - x, Math.max(...rs.map(r => r[1] + r[3])) - y];
}

/** El bloc ampliat, centrat al full. Si no hi cap sense tapar cap senyal, creix menys. */
function lloc([, , w, h]: Rect, senyals: Rect[]): Rect {
  let k = Math.min(AUGMENT, (AMPLE - 2 * MARGE) / w, (ALT - 2 * MARGE) / h);
  for (const [x, y, sw, sh] of senyals) {
    // Distància del centre del full a la vora del senyal, en cada eix: n'hi ha prou que un dels dos el deixi fora.
    const dx = Math.max(x - AMPLE / 2, AMPLE / 2 - x - sw) - AIRE, dy = Math.max(y - ALT / 2, ALT / 2 - y - sh) - AIRE;
    k = Math.min(k, Math.max(2 * dx / w, 2 * dy / h));
  }
  return [(AMPLE - k * w) / 2, (ALT - k * h) / 2, k * w, k * h];
}

/** El mateix full amb un sol bloc, ampliat i al centre. Si el plafó té codi, els sis senyals es queden al seu lloc. */
function obert(p: Pagina, g: number): Pagina {
  const seves = p.caselles.filter(c => c.g === g), de = unio(seves.map(c => c.r)), senyals = p.codis ?? [], a = lloc(de, senyals.map(s => s.r)), k = a[2] / de[2];
  const caselles = seves.map((c): Casella => ({ ...c, g: 0, r: [a[0] + (c.r[0] - de[0]) * k, a[1] + (c.r[1] - de[1]) * k, c.r[2] * k, c.r[3] * k] }));
  return { full: p.full, caselles, grups: [{ r: a }], ...(p.codis ? { codis: senyals } : {}), obert: { de, a } };
}

/** Als plafons de blocs, tocar un bloc l'obre: el primer full només tria bloc i n'hi ha un altre per a cadascun. */
export function perBlocs({ codis, ...p }: Pagina): Pagina[] {
  const primer: Pagina = { ...p, grups: p.grups.map((g, i) => ({ ...g, va: i + 1 })) };
  return [primer, ...p.grups.map((_, g) => obert({ ...p, ...(codis ? { codis } : {}) }, g))];
}
