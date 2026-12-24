const { default: pw } = await import(process.env.PLAYWRIGHT);
const b = await pw.webkit.launch(), p = await b.newPage(); await p.setContent('<button style="width:300px;height:200px">x</button>');
await p.evaluate(() => { window.l = []; document.addEventListener('fullscreenchange', () => l.push('canvi ' + !!document.fullscreenElement)); document.querySelector('button').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => l.push('fet'), e => l.push(String(e))); });
for (let i = 0; i < 2; i++) { await p.click('button'); await p.waitForTimeout(6000); console.log('CONTROL', b.version(), await p.evaluate(() => [l.join(' '), !!document.fullscreenElement])); }
await b.close(); process.exit();
