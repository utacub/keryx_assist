// Perquè `sistemes.mjs` pugui provar també motors antics, com el de l'iPadOS 15, que ja només es troben amb Playwright: rep les mateixes ordres de WebDriver.
// Cal tenir instal·lat el Playwright de l'època. MOTOR=<webkit | chromium | firefox>
const { default: pw } = await import(process.env.PLAYWRIGHT ?? 'playwright');
let nav, p;
const fes = {
  'POST /session': async () => {
    nav = await pw[process.env.MOTOR ?? 'webkit'].launch(); p = await (await nav.newContext({ hasTouch: true, viewport: { width: 1180, height: 820 } })).newPage();
    return { sessionId: 'x', capabilities: { browserName: process.env.MOTOR ?? 'webkit', browserVersion: nav.version() } };
  },
  'DELETE ': () => nav.close(),
  'POST /window/rect': c => p.setViewportSize({ width: c.width, height: c.height - 60 }),
  'POST /url': async c => { await p.goto(c.url); },
  'GET /screenshot': async () => (await p.screenshot()).toString('base64'),
  'POST /execute/sync': c => p.evaluate(([s, a]) => new Function(s).apply(null, a), [c.script, c.args]),
  'POST /execute/async': c => p.evaluate(([s, a]) => new Promise(be => new Function(s).apply(null, [...a, be])), [c.script, c.args]),
  'POST /actions': async c => {
    let x = 0, y = 0;
    for (const { type, actions } of c.actions) for (const [i, a] of actions.entries()) {
      if (type === 'key') { if (a.type === 'keyDown') await p.keyboard.type(a.value); } else if (a.type === 'pointerMove') { ({ x, y } = a); await p.mouse.move(x, y); }
      else if (a.type === 'pointerDown') await p.mouse.down(); else if (a.type === 'pointerUp') await p.mouse.up(); else if (a.type === 'pause' && i) await p.waitForTimeout(a.duration);
    }
  },
};
export async function ordre(metode, cami, cos) { try { return await fes[`${metode} ${cami}`]?.(cos ?? {}); } catch (e) { throw new Error(`${cami}: ${e.message.split('\n')[0]}`); } }
