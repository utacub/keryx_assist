// Treu dels fulls el que només serveix per preparar el paper: les línies discontínues de retall i el text de les
// finestres («retalla-la per veure els ulls de la persona»). En una pantalla no hi ha res per retallar.
// Retorna l'SVG sense aquestes marques i les zones que ocupaven, en punts del full.

/** Rectangle que ocupa un traç. Els extrems de cada tram són suficients: totes les marques són rectangles. */
function caixa(d) {
  const xs = [], ys = []; let x = 0, y = 0;
  for (const [, c, resta] of d.matchAll(/([MLHVCSAZ])([^MLHVCSAZ]*)/gi)) {
    const n = (resta.match(/-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/gi) ?? []).map(Number), rel = c === c.toLowerCase(), k = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, A: 7, Z: 0 }[c.toUpperCase()];
    for (let i = 0; k && i < n.length; i += k) {
      if (c.toUpperCase() === 'H') x = n[i] + (rel ? x : 0);
      else if (c.toUpperCase() === 'V') y = n[i] + (rel ? y : 0);
      else { x = n[i + k - 2] + (rel ? x : 0); y = n[i + k - 1] + (rel ? y : 0); }
      xs.push(x); ys.push(y);
    }
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export function treuRetall(svg) {
  const zones = [];
  let net = svg.replace(/<path [^>]*stroke-dasharray[^>]*\/>/g, t => { zones.push(caixa(t.match(/ d="([^"]*)"/)[1])); return ''; });
  // El text de les notes és gris; les lletres del plafó, que també poden ser dins d'una peça, són negres o blanques.
  const treu = usos => usos.replace(/<use [^>]*\/>/g, t => {
    const [x, y] = ['x', 'y'].map(k => Number(t.match(new RegExp(` ${k}="([^"]*)"`))[1]));
    return zones.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) ? '' : t;
  });
  net = net.replace(/<g fill="#5b6877">(?:<use [^>]*\/>)+<\/g>|<use [^>]*fill="#5b6877"[^>]*\/>/g, treu).replaceAll('<g fill="#5b6877"></g>', '');
  return { svg: net, zones };
}
