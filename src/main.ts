import './estil.css';
import icona from './icona.png';
import { desaSessio, sessio, sessioActual, type Sessio } from './ajustos';
import { plafo } from './plafons';
import { inici } from './ui/inici';
import { treball, type Pantalla } from './ui/treball';

document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href: icona }));
const arrel = document.getElementById('app')!;
let ara: Pantalla | null = null;

function obre(id: string): void {
  const p = plafo(id);
  if (!p) { torna(sessio().text); return; }
  ara?.tanca();
  ara = treball(p, sessio().text, torna);
  arrel.replaceChildren(ara.el);
  document.title = `${p.fitxa.nom} · Keryx Assistit`;
}
function torna(text: string): void {
  ara?.tanca(); ara = null;
  desaSessio({ text, plafo: null });
  arrel.replaceChildren(inici(text, obre));
  document.title = 'Keryx Assistit';
  scrollTo(0, 0);
}

function comenca(s: Partial<Sessio>): void {
  const d = typeof s.text === 'string' ? { text: s.text, plafo: s.plafo ?? null } : sessio();
  desaSessio(d);
  if (d.plafo) obre(d.plafo); else torna(d.text);
}

// Publicada com a Artifact, una versió nova recarrega la pàgina: el missatge i el plafó oberts es conserven.
interface Recarrega { data?: Partial<Sessio>; snapshot?(f: () => Sessio): void; ready?(f: (d: Partial<Sessio>) => void): void }
const recarrega = (window as { claude?: { hot?: Recarrega } }).claude?.hot;
recarrega?.snapshot?.(sessioActual);
if (recarrega?.ready) recarrega.ready(d => comenca(d ?? {})); else comenca(recarrega?.data ?? {});
