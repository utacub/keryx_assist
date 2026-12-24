/* Veus Piper dins l'app: es descarreguen una vegada, només quan es demana, i després funcionen sense connexió.
   Cap text no surt d'aquí. Adaptat d'UTAC Keryx 0.7.4 (KeryxNeural) i d'UTAC LECAA Docs. GPL-3.0-or-later. */
import { trossos, type EstatVeu, type Opcions, type VeuPiper } from '../veu';
import type { Llengua } from '../text-keryx';
import { audio, audioLlest } from '../audio';
import { MODELS, type Model } from './cataleg';
import { baixa, fitxers } from './fitxers';
import type { Config, Peticio, Resposta } from './treballador';
import Treballador from './treballador?worker&inline';

const SIMD = (() => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch { return false; } })();
const ORT = SIMD ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm', NPM = 'https://cdn.jsdelivr.net/npm/';
/** El motor que comparteixen totes les veus. Són versions fixades: la mida ha de ser exacta. */
const MOTOR = [
  { clau: 'motor:piper_phonemize.wasm', url: `${NPM}@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm`, bytes: 635_212 },
  { clau: 'motor:piper_phonemize.data', url: `${NPM}@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data`, bytes: 18_077_249 },
  { clau: `motor:${ORT}`, url: `${NPM}onnxruntime-web@1.18.0/dist/${ORT}`, bytes: SIMD ? 10_595_041 : 9_758_086 },
] as const;

export interface Descarrega { rebut: number; total: number }
interface Feina extends Descarrega { atura: AbortController }
type SenseId<T> = T extends Peticio ? Omit<T, 'id'> : never;

/** La pàgina on corre l'app no deixa connectar amb els servidors de les veus (política de seguretat de contingut). */
export class Bloquejada extends Error {}

export class Piper {
  /** Fals fins que s'ha mirat quines veus hi ha desades. */
  readonly llest: Promise<void>;
  private desats = new Set<string>();
  private feines = new Map<string, Feina>();
  private treballador: Worker | null = null;
  private pendents = new Map<number, { be: (r: Resposta) => void; malament: (e: Error) => void }>();
  private numero = 0; private torn = 0;
  private carregat: string | null = null; private carregant: Promise<void> = Promise.resolve();
  private font: AudioBufferSourceNode | null = null; private acaba: (() => void) | null = null;
  private memoria = new Map<string, AudioBuffer>();

  constructor(private estat: (e: EstatVeu) => void, private canvi: () => void) { this.llest = this.mira(); }

  disponible(): boolean { return typeof indexedDB !== 'undefined' && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof AudioContext !== 'undefined'; }

  /* ── Veus instal·lades ── */

  private async mira(): Promise<void> { try { this.desats = new Set(await fitxers.claus()); } catch { /* sense emmagatzematge no hi ha veus per descarregar */ } this.canvi(); }
  installada(m: Model): boolean { return [`model:${m.clau}`, `config:${m.clau}`, ...MOTOR.map(x => x.clau)].every(k => this.desats.has(k)); }
  descarrega(m: Model): Descarrega | null { return this.feines.get(m.clau) ?? null; }
  veusDe(m: Model): VeuPiper[] { return m.veus.map(v => ({ motor: 'piper', name: `${v.nom} · ${v.dialecte}`, lang: m.lang, voiceURI: `piper:${v.id}`, localService: true, model: m.clau, locutor: v.locutor })); }
  veus(ll: Llengua): VeuPiper[] { return MODELS.filter(m => m.per.includes(ll) && this.installada(m)).flatMap(m => this.veusDe(m)); }
  /** Bytes que falten per tenir la veu, amb el motor compartit si encara no hi és. */
  falten(m: Model): number { return m.bytes + MOTOR.filter(x => !this.desats.has(x.clau)).reduce((n, x) => n + x.bytes, 0); }

  async installa(m: Model): Promise<void> {
    await this.llest;
    if (this.feines.has(m.clau) || this.installada(m)) return;
    const atura = new AbortController(), feina: Feina = { rebut: 0, total: this.falten(m), atura };
    const parts = new Map<string, number>(); let pintat = 0, bloquejada = false;
    const progres = (part: string) => (n: number): void => {
      parts.set(part, n); feina.rebut = [...parts.values()].reduce((a, b) => a + b, 0);
      if (Date.now() - pintat > 100) { pintat = Date.now(); this.canvi(); }
    };
    const alerta = (e: SecurityPolicyViolationEvent): void => { if (e.effectiveDirective === 'connect-src') bloquejada = true; };
    document.addEventListener('securitypolicyviolation', alerta);
    this.feines.set(m.clau, feina); this.canvi();
    try {
      for (const x of MOTOR) if (!this.desats.has(x.clau)) { await fitxers.desa({ [x.clau]: await baixa([x.url], x.bytes, atura.signal, progres(x.clau)) }); this.desats.add(x.clau); }
      const config = await baixa(m.urls.map(u => `${u}.json`), 1, atura.signal), c = JSON.parse(await config.text()) as Partial<Config>;
      if (!c.audio?.sample_rate || !c.espeak?.voice || !c.inference) throw new Error('configuració no vàlida');
      // Les dues còpies d'un model no pesen exactament el mateix: només es descarta el que ha quedat clarament curt.
      const model = await baixa(m.urls, m.bytes * 0.99, atura.signal, progres('model'));
      atura.signal.throwIfAborted();
      await fitxers.desa({ [`config:${m.clau}`]: config, [`model:${m.clau}`]: model });
      this.desats.add(`config:${m.clau}`).add(`model:${m.clau}`);
      void navigator.storage?.persist?.().catch(() => false);
    } catch (e) {
      await new Promise(r => setTimeout(r, 60)); // el navegador avisa de la política de seguretat una mica després de l'error
      throw bloquejada ? new Bloquejada() : e;
    } finally {
      document.removeEventListener('securitypolicyviolation', alerta);
      this.feines.delete(m.clau); this.canvi();
    }
  }
  cancella(m: Model): void { this.feines.get(m.clau)?.atura.abort(); }

  async esborra(m: Model): Promise<void> {
    this.cancella(m); if (this.carregat === m.clau) { this.calla(); this.tomba(new Error('veu esborrada')); }
    const claus = [`model:${m.clau}`, `config:${m.clau}`];
    await fitxers.esborra(claus); for (const k of claus) this.desats.delete(k);
    this.canvi();
  }

  /* ── Parlar ── */

  private tomba(e: Error): void {
    this.treballador?.terminate(); this.treballador = null; this.carregat = null; this.memoria.clear();
    const p = [...this.pendents.values()]; this.pendents.clear(); for (const x of p) x.malament(e);
  }
  private demana(m: SenseId<Peticio>, cedeix: Transferable[] = []): Promise<Resposta> {
    if (!this.treballador) {
      const t = this.treballador = new Treballador();
      t.onmessage = (ev: MessageEvent<Resposta>) => { const p = this.pendents.get(ev.data.id); this.pendents.delete(ev.data.id); if (ev.data.error) p?.malament(new Error(ev.data.error)); else p?.be(ev.data); };
      t.onerror = ev => { ev.preventDefault(); this.tomba(new Error(ev.message || 'el motor de veu ha fallat')); };
    }
    return new Promise((be, malament) => {
      const id = ++this.numero, massa = setTimeout(() => this.tomba(new Error('la veu triga massa')), 90_000);
      this.pendents.set(id, { be: r => { clearTimeout(massa); be(r); }, malament: e => { clearTimeout(massa); malament(e); } });
      this.treballador!.postMessage({ ...m, id }, cedeix);
    });
  }
  private carrega(clau: string): Promise<void> {
    return this.carregant = this.carregant.catch(() => {}).then(async () => {
      if (this.carregat === clau) return;
      const [model, config, fonWasm, fonDades, ort] = await Promise.all([`model:${clau}`, `config:${clau}`, ...MOTOR.map(x => x.clau)].map(k => fitxers.llegeix(k)));
      if (!model || !config || !fonWasm || !fonDades || !ort) throw new Error('falten fitxers de la veu');
      const dades = await model.arrayBuffer();
      this.carregat = null;
      await this.demana({ tipus: 'carrega', clau, model: dades, config: JSON.parse(await config.text()) as Config, motor: { fonWasm, fonDades, ort: { [ORT]: ort } } }, [dades]);
      this.carregat = clau;
    });
  }
  private async so(text: string, v: VeuPiper, velocitat: number): Promise<AudioBuffer | null> {
    const clau = `${v.voiceURI}|${velocitat}|${text}`, ja = this.memoria.get(clau);
    if (ja) return ja;
    await this.carrega(v.model);
    const r = await this.demana({ tipus: 'diu', text, velocitat, locutor: v.locutor });
    if (!r.so?.length) return null;
    const b = audio()!.createBuffer(1, r.so.length, r.mostres!); b.copyToChannel(r.so, 0);
    // Els noms de les lletres es repeteixen: es guarden perquè sonin a l'instant.
    if (text.length <= 30) { if (this.memoria.size > 300) this.memoria.delete(this.memoria.keys().next().value!); this.memoria.set(clau, b); }
    return b;
  }

  /** Carrega la veu abans que calgui, perquè la primera vegada no faci esperar. */
  escalfa(v: VeuPiper): void { this.carrega(v.model).catch(() => { /* es tornarà a provar en parlar */ }); }

  parla(text: string, v: VeuPiper, o: Opcions): boolean {
    this.calla();
    const torn = this.torn, parts = trossos(text, 190), viu = (): boolean => torn === this.torn;
    if (!audio() || !parts.length) { this.estat('error'); return false; }
    const llest = audioLlest();                // dins del toc: si no, Safari no el deixa sonar
    this.estat('prepara');
    void (async () => {
      const ctx = (await llest)!; if (!viu()) return;
      if (ctx.state !== 'running') throw new Error('el dispositiu no deixa sonar res');
      const prepara = (i: number): Promise<AudioBuffer | null> | null => { const p = parts[i] === undefined ? null : this.so(parts[i]!, v, o.velocitat); p?.catch(() => {}); return p; };
      for (let i = 0, ara = prepara(0); ara && viu(); i++) {
        const b = await ara; if (!viu()) return;
        ara = prepara(i + 1);                  // el tros següent es prepara mentre sona aquest
        if (!b) continue;
        this.estat('parla');
        await new Promise<void>(fet => {
          const f = ctx.createBufferSource(), g = ctx.createGain();
          f.buffer = b; g.gain.value = o.volum; f.connect(g).connect(ctx.destination);
          this.font = f; this.acaba = fet; f.onended = () => { g.disconnect(); fet(); }; f.start();
        });
      }
      if (viu()) { this.font = null; this.estat('fet'); }
    })().catch((e: unknown) => { console.warn('[veu]', e); if (viu()) { this.torn++; this.estat('error'); } });
    return true;
  }
  /** El que ja s'estava preparant s'acaba i es descarta: així la veu no s'ha de tornar a carregar. */
  calla(): void {
    this.torn++; const f = this.font, a = this.acaba; this.font = this.acaba = null;
    if (f) { f.onended = null; try { f.stop(); } catch { /* no havia començat */ } f.disconnect(); }
    a?.();
  }
}
