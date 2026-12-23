/* Fitxers de les veus descarregades, a IndexedDB: funcionen sense connexió, tambe si l'app s'obre des d'un fitxer.
   Adaptat d'UTAC Keryx 0.7.4 (KeryxNeural). GPL-3.0-or-later. */

const BASE = 'assist-veus', MAGATZEM = 'fitxers';
let connexio: Promise<IDBDatabase> | null = null;

function base(): Promise<IDBDatabase> {
  return connexio ??= new Promise((be, malament) => {
    const r = indexedDB.open(BASE, 1);
    const falla = (e: unknown): void => { connexio = null; malament(e); };
    r.onupgradeneeded = () => r.result.createObjectStore(MAGATZEM);
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); connexio = null; }; be(r.result); };
    r.onerror = () => falla(r.error);
    r.onblocked = () => falla(new Error('magatzem bloquejat'));
  });
}

async function transaccio<T>(mode: IDBTransactionMode, fes: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await base();
  return new Promise((be, malament) => {
    const tx = db.transaction(MAGATZEM, mode); let r: IDBRequest<T> | void;
    tx.oncomplete = () => be(r ? r.result : undefined);
    tx.onerror = tx.onabort = () => malament(tx.error ?? new Error('magatzem'));
    r = fes(tx.objectStore(MAGATZEM));
  });
}

export const fitxers = {
  claus: async (): Promise<string[]> => ((await transaccio('readonly', s => s.getAllKeys())) ?? []).map(String),
  llegeix: (clau: string): Promise<Blob | undefined> => transaccio<Blob | undefined>('readonly', s => s.get(clau)),
  /** Tots o cap: una veu no queda mai desada a mitges. */
  desa: (f: Record<string, Blob>): Promise<unknown> => transaccio('readwrite', s => { for (const [k, b] of Object.entries(f)) s.put(b, k); }),
  esborra: (claus: string[]): Promise<unknown> => transaccio('readwrite', s => { for (const k of claus) s.delete(k); }),
};

/** Baixa de la primera adreça que respon. `quant` rep els bytes que ja han arribat. */
export async function baixa(urls: string[], minim: number, senyal: AbortSignal, quant: (bytes: number) => void = () => {}): Promise<Blob> {
  let darrer: unknown;
  for (const url of urls) {
    try {
      const r = await fetch(url, { signal: senyal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
      const parts: BlobPart[] = [], lector = r.body.getReader(); let mida = 0;
      for (;;) {
        const { value, done } = await lector.read();
        if (done) break;
        parts.push(value); mida += value.byteLength; quant(mida);
      }
      if (mida < minim) throw new Error('descàrrega incompleta');
      return new Blob(parts);
    } catch (e) {
      if (senyal.aborted) throw e;
      darrer = e; quant(0);
    }
  }
  throw darrer ?? new Error('cap adreça');
}
