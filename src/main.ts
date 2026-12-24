import './estil.css';
import icona from './marca/icona.png';
import iconaApple from './marca/icona-apple.png';
import { desaSessio, sessio, sessioActual, type Sessio } from './ajustos';
import { desbloquejaAudio } from './motor/audio';
import { desbloquejaVeu } from './motor/parla';
import { esWeb } from './pwa';
import { plafo } from './plafons';
import { apareix, canviaPantalla, vola } from './moviment';
import { inici } from './ui/inici';
import { treball, type Pantalla } from './ui/treball';

if (!esWeb) for (const [rel, href] of [['icon', icona], ['apple-touch-icon', iconaApple]] as const) document.head.append(Object.assign(document.createElement('link'), { rel, href }));
document.getElementById('antic')?.remove(); // l'app s'ha engegat: no cal l'avís de navegador massa antic
desbloquejaAudio(); desbloquejaVeu();
const arrel = document.getElementById('app')!;
let ara: Pantalla | null = null;

let alt = 0;                                   // fins on s'havia desplaçat l'inici

/** Obre un plafó. `des`: la miniatura que s'ha tocat, d'on surt. */
async function obre(id: string, des?: DOMRect): Promise<void> {
  const p = plafo(id);
  if (!p) { torna(sessio().text); return; }
  if (ara) return;
  const nova = ara = treball(p, sessio().text, t => torna(t, id));
  await nova.llest();                          // que el plafó ja es pugui dibuixar a la primera imatge
  if (ara !== nova) return;
  if (des) alt = scrollY;
  canviaPantalla(arrel, nova.el, 0);
  if (des) { vola(nova.el.querySelector<HTMLElement>('.full')!, des); apareix(nova.el.querySelectorAll('.dalt, .eines'), 60); }
  document.title = `${p.fitxa.nom} · Keryx Assist`;
}
/** Torna a l'inici, al mateix punt d'on s'havia sortit, i el plafó torna a la seva targeta. */
function torna(text: string, des?: string): void {
  const full = ara?.el.querySelector<HTMLElement>('.full');
  ara?.tanca(); ara = null;
  desaSessio({ text, plafo: null });
  canviaPantalla(arrel, inici(text, (id, d) => { void obre(id, d); }), alt, full, () => {
    const m = des && arrel.querySelector(`[data-plafo="${des}"] .miniatura`);
    if (!m) return undefined;
    const r = m.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) m.scrollIntoView({ block: 'center' });
    return m.getBoundingClientRect();
  });
  document.title = 'Keryx Assist';
}

function comenca(s: Partial<Sessio>): void {
  const d = typeof s.text === 'string' ? { text: s.text, plafo: s.plafo ?? null } : sessio();
  desaSessio(d);
  if (d.plafo) void obre(d.plafo); else torna(d.text);
}

// Publicada com a Artifact, una versió nova recarrega la pàgina: el missatge i el plafó oberts es conserven.
interface Recarrega { data?: Partial<Sessio>; snapshot?(f: () => Sessio): void; ready?(f: (d: Partial<Sessio>) => void): void }
const recarrega = (window as { claude?: { hot?: Recarrega } }).claude?.hot;
recarrega?.snapshot?.(sessioActual);
if (recarrega?.ready) recarrega.ready(d => comenca(d ?? {})); else comenca(recarrega?.data ?? {});
