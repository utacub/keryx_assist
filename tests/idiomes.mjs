// Proves de les dues llengües en un navegador real: el selector, la veu que hi va lligada i que no quedi res per traduir.
// Ús: npm run build && node tests/idiomes.mjs
import { chromium } from 'playwright-core';
const URL_APP = new URL('../dist/index.html', import.meta.url).href;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let fets = 0; const errors = [];
const cal = (ok, que) => { fets++; if (!ok) errors.push(que); };

const simula = () => {
  const veu = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name, default: false });
  const v = [veu('Montse', 'ca-ES'), veu('Mónica', 'es-ES'), veu('Microsoft Elvira Online (Natural) - Spanish (Spain)', 'es-ES', false), veu('Paulina', 'es-MX')];
  window.dites = []; let ara = null;
  speechSynthesis.getVoices = () => v;
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  speechSynthesis.speak = u => { ara = u; window.dites.push(`${u.voice?.name ?? '?'}|${u.lang}|${u.text}`); setTimeout(() => u.onstart?.({}), 5); };
  speechSynthesis.cancel = () => { const u = ara; ara = null; if (u) { window.aturades = (window.aturades ?? 0) + 1; u.onerror?.({ error: 'canceled' }); } };
};
async function obre(ajustos, mida = { width: 1180, height: 820 }) {
  const c = await b.newContext({ viewport: mida, reducedMotion: 'reduce' }), p = await c.newPage();
  p.on('pageerror', e => errors.push(`error de la pàgina: ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errors.push(`consola: ${m.text()}`); });
  await p.addInitScript(simula);
  if (ajustos) await p.addInitScript(a => { if (!localStorage.getItem('assist.ajustos')) localStorage.setItem('assist.ajustos', JSON.stringify(a)); }, ajustos);
  await p.goto(URL_APP); await p.locator('.titular').waitFor(); return p;
}
const posat = p => p.evaluate(() => [document.documentElement.lang, document.querySelector('.idiomes [aria-pressed=true]').lang, JSON.parse(localStorage.getItem('assist.ajustos') ?? '{}')]);
const tria = (p, nom) => p.getByRole('button', { name: nom, exact: true }).click();
const tanca = async p => { await p.keyboard.press('Escape'); await p.waitForTimeout(30); };

/* El selector: comença en català, canvia també la veu, conserva el missatge i es recorda. */
async function selector() {
  const p = await obre(); let [html, boto] = await posat(p); cal(html === 'ca' && boto === 'ca', 'no comença en català');
  await p.locator('[data-plafo="plafo-aeiou"]').click(); for (const t of 'HOLA') await p.locator(`.tecla[aria-label="${t}"]`).click();
  await tria(p, 'Parla'); await p.waitForFunction(() => dites.length === 1); cal((await p.evaluate(() => dites[0])).startsWith('Montse|ca-ES|'), 'en català no parla la veu catalana');
  await tria(p, 'Canvia de plafó'); await p.locator('.titular').waitFor();
  await tria(p, 'Castellano'); let a; [html, boto, a] = await posat(p);
  cal(html === 'es' && boto === 'es' && a.idioma === 'es' && a.llengua === 'es', `el castellà no queda posat: ${html} ${boto} ${a.idioma} ${a.llengua}`);
  cal(await p.evaluate(() => document.activeElement.closest('.idiomes') && document.activeElement.lang === 'es'), 'el focus es perd en canviar de llengua');
  cal((await p.locator('h1').innerText()) === '¿Qué tablero vas a usar?', 'el títol no és en castellà'); cal((await p.locator('.continua').innerText()).includes('Continúa el mensaje') && (await p.locator('.continua').innerText()).includes('«HOLA»'), 'el missatge no es conserva');
  await p.locator('.continua').click(); await p.locator('.full').waitFor(); cal(await p.title() === 'Tablero AEIOU · Keryx Assist', `títol de la pàgina: ${await p.title()}`);
  await tria(p, 'Hablar'); await p.waitForFunction(() => dites.length === 2); cal((await p.evaluate(() => dites[1])).startsWith('Mónica|es-ES|'), `en castellà parla ${await p.evaluate(() => dites[1])}`);
  // Els ajustos de veu: els mateixos que en català, amb les veus castellanes d'Espanya.
  await tria(p, 'Detener la voz'); await tria(p, 'Ajustes'); const veu = p.getByRole('combobox', { name: 'Voz', exact: true }), idioma = p.getByRole('combobox', { name: 'Idioma de la voz' });
  cal(await idioma.inputValue() === 'es' && (await idioma.locator('option').allInnerTexts()).join() === 'Catalán,Castellano,Euskera,Gallego,Inglés,Francés', `idiomes de la veu: ${await idioma.locator('option').allInnerTexts()}`);
  const ops = (await veu.locator('option').allInnerTexts()).join(); cal(ops === 'Automática · solo voces locales del mismo idioma,Mónica · es-ES,Elvira · es-ES · en línea', `veus en castellà: ${ops}`);
  cal(await p.getByRole('textbox', { name: 'Texto para probar la voz' }).inputValue() === 'Hola, esta es mi voz.', 'la frase de prova no és en castellà');
  await p.getByText('Voces para descargar', { exact: true }).click(); cal((await p.locator('dialog.veus h3').allInnerTexts()).join() === 'Davefx,Sharvard' && (await p.locator('dialog.veus').innerText()).includes('Voz masculina, castellano de España.'), 'veus Piper castellanes'); await tanca(p);
  // La veu en una altra llengua no canvia l'app.
  await idioma.selectOption('ca'); [html, , a] = [await p.evaluate(() => document.documentElement.lang), 0, await p.evaluate(() => JSON.parse(localStorage.getItem('assist.ajustos')))]; cal(html === 'es' && a.idioma === 'es' && a.llengua === 'ca', 'canviar la veu canvia l’app'); await tanca(p);
  await p.reload(); await p.locator('.full').waitFor(); cal(await p.getByRole('button', { name: 'Hablar', exact: true }).count() === 1, 'en recarregar es perd la llengua');
  await tria(p, 'Cambiar de tablero'); await tria(p, 'Català'); [html, boto, a] = await posat(p); cal(html === 'ca' && a.llengua === 'ca' && (await p.locator('h1').innerText()) === 'Quin plafó faràs servir?', 'no torna al català');
  await p.context().close();
}
/* Qui ja tenia l'app hi troba el que tenia. */
async function ajustosVells() {
  const p = await obre({ premuda: 800, llengua: 'gl', velocitat: 1.3, mida: 'grans' }), [html] = await posat(p); cal(html === 'ca', 'uns ajustos sense llengua no obren en català');
  await tria(p, 'Castellano'); const [, , a] = await posat(p); cal(a.premuda === 800 && a.velocitat === 1.3 && a.mida === 'grans' && a.llengua === 'es', 'canviar de llengua toca altres ajustos'); await p.context().close();
}

/* Amb els botons grans i tots a la vista, el text de sota de cada icona hi cap en les dues llengües. */
async function botonsGrans() {
  await Promise.all(['ca', 'es'].map(async idioma => {
    const p = await obre({ idioma, llengua: idioma, mida: 'grans', botons: { mostra: true, copia: true } }); await p.locator('[data-plafo="plafo-blocs"]').click(); await p.locator('.full').waitFor();
    for (const [width, height] of [[1180, 820], [820, 1180], [1024, 768], [844, 390], [390, 844]]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(60);
      const mal = await p.locator('.eina:visible').evaluateAll(l => l.filter(e => { const t = e.querySelector('.text').getBoundingClientRect(), r = e.getBoundingClientRect(); return t.width > 2 && (t.left < r.left || t.right > r.right || t.bottom > r.bottom + 1); }).map(e => e.innerText)); cal(!mal.length, `${idioma} ${width}: no hi cap ${mal}`);
    }
    await p.context().close();
  }));
}

/** Tots els textos de la pantalla, també els que només se senten. */
const textos = p => p.evaluate(() => {
  const l = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) { const e = n.parentElement; if (n.data.trim() && !e.closest('script, style, pre')) l.push(n.data.trim()); } else for (const a of ['aria-label', 'title', 'label', 'alt', 'aria-valuetext']) if (n.getAttribute(a)) l.push(n.getAttribute(a));
  }
  return l;
});
/** Recorre tota l'app sense mirar cap text, perquè serveixi igual en les dues llengües. */
async function recorre(idioma) {
  const p = await obre({ idioma, llengua: idioma, mida: 'grans', botons: { mostra: true, copia: true } }), t = {}, apunta = async nom => { t[nom] = await textos(p); };
  const clic = (sel, n = 0) => p.locator(sel).nth(n).click();
  await apunta('inici'); await clic('.eines-inici .boto:visible', 0); await p.locator('dialog.informacio').waitFor(); await apunta('informació');
  await clic('.informacio .accions .boto', 0); await p.waitForTimeout(50); await apunta('veus en línia'); await tanca(p); await tanca(p);
  for (const id of await p.locator('.graella-plafons [data-plafo]').evaluateAll(l => l.map(x => x.dataset.plafo))) {
    await clic(`.graella-plafons [data-plafo="${id}"]`); await p.locator('.full').waitFor(); await apunta(`${id} full`);
    if (await p.evaluate(() => document.querySelector('.full').dataset.pagina === '0' && !!document.querySelector('.tecla'))) { await clic('.tecla'); await p.waitForTimeout(40); await apunta(`${id} tocat`); }
    await clic('.eines .grup:last-child .eina', 1); await p.locator('dialog.ajuda').waitFor(); await apunta(`${id} ajuda`); await tanca(p);
    await clic('.dalt .eina'); await p.locator('.titular').waitFor();
  }
  await clic('.graella-plafons [data-plafo="plafo-aeiou"]'); await p.locator('.full').waitFor();
  const eines = '.eines .grup:first-child .eina:visible'; for (let i = 0; i < await p.locator(eines).count(); i++) if (await p.locator(eines).nth(i).isEnabled()) { await p.locator(eines).nth(i).click(); await p.waitForTimeout(40); await apunta(`eina ${i} sense text`); if (await p.locator('dialog[open]').count()) await tanca(p); }
  await clic('.dalt .principal'); await p.waitForTimeout(60); await apunta('parla sense text'); await clic('.tecla', 0); await clic('.tecla', 7); await clic('.dalt .principal'); await p.waitForTimeout(60); await apunta('parlant'); await clic('.dalt .principal');
  for (let i = 0; i < await p.locator(eines).count(); i++) if (await p.locator(eines).nth(i).isEnabled()) { await p.locator(eines).nth(i).click(); await p.waitForTimeout(40); await apunta(`eina ${i} amb text`); if (await p.locator('dialog[open]').count()) await tanca(p); }
  await clic('.eines .grup:last-child .eina', 2); await p.locator('dialog[open]').waitFor(); await apunta('ajustos'); await clic('.ajust-temps .boto', 1); await apunta('ajustos amb espera');
  for (let i = 0; i < 3; i++) { await clic('.fila', i); await p.waitForTimeout(50); await apunta(`veus ${i}`); await tanca(p); }
  for (const ll of ['ca', 'es', 'eu', 'gl', 'en', 'fr']) { await p.locator('.camps select').first().selectOption(ll); await apunta(`veu ${ll}`); if (ll === 'gl' || ll === 'eu') { await clic('.fila', 0); await p.waitForTimeout(50); await apunta(`descàrregues ${ll}`); await tanca(p); } }
  await p.context().close(); return t;
}
/* Cada text ha de ser diferent en les dues llengües, menys els noms propis i les paraules que coincideixen. */
const IGUALS = /^([^a-zà-ÿ]*|a|(UTAC )?Keryx( Assist)?|Assist|La idea|Català|Castellano|CA|ES|Error|Privacidad|Número \d|Color verd|Atkinson.*|Lucide.*|Piper.*|ONNX.*|piper-wasm.*|Claude|Anthropic|Keryx 0.*|LECAA Docs.*|UTAC.*|Rhasspy.*|Microsoft · MIT|Microsoft Learn|Diffusion.*|Braille.*|https?:.*|[a-z.]+\.(com|cat|ai|dev|org)(\/\S*)?|GNU GPL.*|CC BY.*|Unitat de.*|Universitat de Barcelona|Fundació.*|kēryx|κῆρυξ|\(|\. .*|\(\S+|Android|Chromebook|Davefx.*|Sharvard( femenina| masculina| · .*)?|Ona.*|Maider.*|Antton.*|Tugão.*|Joana|Montse.*|Mónica.*|Elvira.*|Paulina.*|.* MB|\d.*|BJ Hermes.*|Encyclopaedia.*|MDN .*|Theoi Project.*|SpeechSynth.*|Window:.*|Hermes family.*|ConfigureOnline.*|Pantalla( completa)?|E-Tran|Escrita|Cada frase|Windows|AEIOU|Idioma|Maider: .*|Antton: .*|: itzune.*|Mac|MIT|\)|Microsoft Edge)$/u;
async function resPerTraduir() {
  const [ca, es] = await Promise.all([recorre('ca'), recorre('es')]), catala = new Set(Object.values(ca).flat()), vist = new Set();
  cal(Object.keys(ca).join() === Object.keys(es).join(), `les dues llengües no tenen les mateixes pantalles: ${Object.keys(ca).filter(k => !es[k])} ${Object.keys(es).filter(k => !ca[k])}`);
  // Els accents i les veus que s'ofereixen depenen de la llengua; la resta de pantalles han de tenir el mateix nombre de textos.
  for (const k of Object.keys(ca)) if (!/^(eina 4|ajustos|veus \d)/.test(k)) cal(ca[k].length === es[k]?.length, `${k}: ${ca[k].length} textos en català i ${es[k]?.length} en castellà`);
  for (const [k, l] of Object.entries(es)) for (const t of l) {
    if (vist.has(t)) continue; vist.add(t);
    cal(!catala.has(t) || IGUALS.test(t), `sense traduir a «${k}»: ${t}`);
    // Lletres i paraules que només poden ser catalanes, fora dels noms propis i de les adreces.
    const net = t.replace(/ESPAI|Unitat de Tècniques Augmentatives de Comunicació|Universitat de Barcelona|Fundació Bosch i Gimpera|Departament d’Educació i Formació Professional|Departament de Drets Socials i Inclusió|UTAC (Educació|Sírius)|Generalitat de Catalunya|Català|\S+\/\S+/g, '');
    cal(!/[àèò]|l·l|\p{L}’\p{L}|(?<!\p{L})([Aa]mb|[Ee]ls|[Dd]els|[Dd]els|[Aa]ls|[Aa]quest\p{L}*|[Vv]eus?|[Ll]letr\p{L}*|[Pp]araul\p{L}*|[Ll]lengu\p{L}*|[Pp]ots|[Pp]laf\p{L}*|i)(?!\p{L})/u.test(net), `català dins del castellà a «${k}»: ${t}`);
  }
  console.log(`  ${Object.keys(ca).length} pantalles i ${vist.size} textos diferents en castellà`);
}

await Promise.all([selector, ajustosVells, botonsGrans, resPerTraduir].map(async f => { try { await f(); } catch (e) { errors.push(`${f.name}: ${String(e).replace(/\s+/g, ' ').slice(0, 500)}`); } }));
await b.close();
console.log(`${fets - errors.length} de ${fets} comprovacions passades`);
for (const e of [...new Set(errors)]) console.log(' ✗', e);
process.exit(errors.length ? 1 : 0);
