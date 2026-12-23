import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
const { default: pw } = await import(process.env.PLAYWRIGHT);
createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(readFileSync(new URL('../../dist-web/index.html', import.meta.url))); }).listen(4199);
const b = await pw.webkit.launch(), p = await b.newPage({ viewport: { width: 1180, height: 760 } }); await p.goto('http://localhost:4199/'); await p.click('[lang=ca][aria-pressed]'); await p.waitForTimeout(500); await p.click('button[aria-label="Ajustos"]'); await p.waitForTimeout(900);
console.log(await p.evaluate(() => {
  const i = document.querySelector('dialog .interior'), que = [], d = () => i.scrollWidth - i.clientWidth, tot = d();
  const mira = e => { for (const f of e.children) { const v = f.style.display; f.style.display = 'none'; const x = d(); f.style.display = v; if (x < tot) { que.push(`${f.tagName}.${f.className} ${f.type ?? ''} → ${x} «${f.textContent.slice(0, 40)}» ${JSON.stringify(f.getBoundingClientRect())} sw ${f.scrollWidth}/${f.clientWidth}`); mira(f); return; } } };
  mira(i); const prova = {}; for (const css of ['.interior select{overflow:hidden!important}', '.interior select{text-overflow:ellipsis}', '.interior{overflow-x:hidden}', '.interior label{overflow:hidden}', '.interior select{max-width:100%;min-width:0;width:100%}', '.interior .camps{overflow:hidden}']) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); prova[css] = d(); s.remove(); }
  return { tot, que, prova };
})); await b.close(); process.exit();
