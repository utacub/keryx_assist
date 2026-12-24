/* Un sol context d'àudio per a les veus de dins l'app. Adaptat d'UTAC LECAA Docs (src/speech/audio.ts). GPL-3.0-or-later.
   Safari, a l'iPad i a l'iPhone, només deixa sonar una pàgina després d'un toc, i silencia Web Audio amb l'interruptor de
   silenci si la pàgina no declara que reprodueix contingut. Per això el context es desbloqueja amb el primer toc. */
let ctx: AudioContext | null = null;
/** L'últim context no ha arribat a engegar-se. */
let encallat = false;

export function audio(): AudioContext | null {
  if (ctx) return ctx;
  encallat = false;
  try {
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (s) s.type = 'playback';
    ctx = new AudioContext();
  } catch { ctx = null; }
  return ctx;
}

/** Safari també l'atura després d'una trucada o en segon pla. Si el dispositiu no té cap sortida de so, Firefox no l'engega
    mai ni ho diu: passats uns segons, es deixa córrer. A l'iPad de vegades un context es queda encallat i ja no engega mai
    (bugs.webkit.org/281566): es llença, i el toc següent en fa un de nou. */
export async function audioLlest(): Promise<AudioContext | null> {
  const c = audio();
  if (c && c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise(fi => setTimeout(fi, 5000))]);
  if (c && c === ctx && c.state !== 'running') { ctx = null; encallat = true; void c.close().catch(() => {}); }
  return c;
}

export function desbloquejaAudio(): void {
  const repren = (): void => { if (encallat) audio(); if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {}); };
  for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, repren, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) repren(); });
}
