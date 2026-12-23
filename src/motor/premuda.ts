/* Toc sobre el plafó: tocar assenyala i, si s'ha configurat un temps de premuda, mantenir premut escriu.
 * Un gest que passa d'una tecla a una altra només assenyala, encara que després s'aturi. GPL-3.0-or-later. */

export interface Avisos {
  /** El dit és sobre una altra tecla. */
  assenyala(i: number): void;
  /** Comença a comptar el temps de premuda. */
  comenca(i: number, ms: number): void;
  /** El compte s'ha aturat sense escriure. */
  atura(): void;
  /** S'ha complert el temps. */
  completa(i: number): void;
  /** Toc curt: s'ha aixecat el dit sobre la mateixa tecla. */
  toc(i: number): void;
}

type Rellotge = { posa(f: () => void, ms: number): unknown; treu(id: unknown): void };
const REAL: Rellotge = { posa: (f, ms) => setTimeout(f, ms), treu: id => clearTimeout(id as ReturnType<typeof setTimeout>) };

export class Premuda {
  private dit: number | null = null;
  private tecla: number | null = null;
  private lliscat = false;
  private feta = false;
  private id: unknown = null;

  constructor(private temps: () => number, private avisos: Avisos, private rellotge: Rellotge = REAL) {}

  baixa(dit: number, tecla: number | null): void {
    if (this.dit !== null) { this.cancella(); return; }           // un segon dit anul·la el toc
    this.dit = dit; this.tecla = tecla; this.lliscat = tecla === null; this.feta = false;
    if (tecla === null) return;
    this.avisos.assenyala(tecla);
    const ms = this.temps();
    if (ms > 0) {
      this.avisos.comenca(tecla, ms);
      this.id = this.rellotge.posa(() => { this.id = null; this.feta = true; this.avisos.completa(tecla); }, ms);
    }
  }

  mou(dit: number, tecla: number | null): void {
    if (dit !== this.dit || this.feta || tecla === this.tecla) return;
    this.para(); this.lliscat = true; this.tecla = tecla;
    if (tecla !== null) this.avisos.assenyala(tecla);
  }

  puja(dit: number): void {
    if (dit !== this.dit) return;
    const t = this.tecla, valid = !this.lliscat && !this.feta && t !== null;
    this.para(); this.dit = null; this.tecla = null;
    if (valid) this.avisos.toc(t);
  }

  cancella(): void { this.para(); this.dit = null; this.tecla = null; this.lliscat = true; }

  private para(): void {
    if (this.id === null) return;
    this.rellotge.treu(this.id); this.id = null; this.avisos.atura();
  }
}
