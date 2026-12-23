/* Fa parlar les veus Piper fora del fil principal, perquè el plafó respongui mentre es prepara una frase.
   Piper (VITS): el fonetitzador eSpeak NG en WebAssembly i després el model ONNX.
   Adaptat d'UTAC LECAA Docs (c1f870a, src/speech/neural/voice.worker.ts). GPL-3.0-or-later. */
import * as ort from 'onnxruntime-web/wasm';
import { createPiperPhonemize, type PiperPhonemizeModule } from './phonemize-glue.js';

/** Els fitxers del motor com a Blob: un treballador obert des de file:// no pot llegir les adreces blob: de la pàgina. */
export interface Motor { fonWasm: Blob; fonDades: Blob; ort: Record<string, Blob> }
export interface Config {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  speaker_id_map?: Record<string, number>;
}
export type Peticio =
  | { tipus: 'carrega'; id: number; clau: string; motor: Motor; model: ArrayBuffer; config: Config }
  | { tipus: 'diu'; id: number; text: string; velocitat: number; locutor?: number };
export type Resposta = { id: number; error?: string; so?: Float32Array<ArrayBuffer>; mostres?: number };

const adreca = (b: Blob): string => URL.createObjectURL(new Blob([b], { type: 'application/wasm' }));

let fonetitzador: PiperPhonemizeModule | null = null, linia: ((l: string) => void) | null = null;
let sessio: ort.InferenceSession | null = null, carregat = '', config: Config | null = null, ortLlest = false;

async function preparaMotor(m: Motor): Promise<void> {
  if (!ortLlest) {
    ort.env.wasm.numThreads = 1;               // sense SharedArrayBuffer: també des de file://
    ort.env.wasm.wasmPaths = Object.fromEntries(Object.entries(m.ort).map(([k, b]) => [k, adreca(b)])) as unknown as string;
    ortLlest = true;
  }
  if (fonetitzador) return;
  const wasm = adreca(m.fonWasm), dades = URL.createObjectURL(m.fonDades);
  fonetitzador = await createPiperPhonemize({
    print: l => linia?.(l), printErr: () => { /* avisos d'eSpeak NG */ },
    locateFile: f => (f.endsWith('.wasm') ? wasm : f.endsWith('.data') ? dades : f),
  });
}

function fonemes(text: string, veu: string): number[] {
  const ids: number[] = [];
  linia = l => { try { ids.push(...(JSON.parse(l) as { phoneme_ids: number[] }).phoneme_ids); } catch { /* no és un resultat */ } };
  // Escriu una línia JSON per cada oració que troba.
  try { fonetitzador!.callMain(['-l', veu, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']); } finally { linia = null; }
  return ids;
}

async function aten(p: Peticio): Promise<Resposta> {
  if (p.tipus === 'carrega') {
    await preparaMotor(p.motor);
    if (carregat !== p.clau) {
      carregat = ''; await sessio?.release(); sessio = null;
      sessio = await ort.InferenceSession.create(new Uint8Array(p.model), { executionProviders: ['wasm'] });
      carregat = p.clau; config = p.config;
    }
    return { id: p.id };
  }
  if (!sessio || !config) throw new Error('cap veu carregada');
  const ids = fonemes(p.text.trim(), config.espeak.voice), mostres = config.audio.sample_rate, inf = config.inference;
  if (!ids.length) return { id: p.id, so: new Float32Array(0), mostres };
  const enters = (l: number[]): ort.Tensor => new ort.Tensor('int64', BigInt64Array.from(l.map(BigInt)));
  const entrada: Record<string, ort.Tensor> = {
    input: enters(ids).reshape([1, ids.length]), input_lengths: enters([ids.length]),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale, inf.length_scale / p.velocitat, inf.noise_w]), [3]),
  };
  if (Object.keys(config.speaker_id_map ?? {}).length) entrada.sid = enters([p.locutor ?? 0]);
  const sortida = await sessio.run(entrada);
  return { id: p.id, so: new Float32Array(sortida.output!.data as Float32Array), mostres };
}

self.onmessage = async (ev: MessageEvent<Peticio>) => {
  let r: Resposta;
  try { r = await aten(ev.data); } catch (e) { r = { id: ev.data.id, error: String((e as Error)?.message ?? e) }; }
  (self as unknown as Worker).postMessage(r, r.so ? [r.so.buffer] : []);
};
