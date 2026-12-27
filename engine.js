// TrayTrace engine: which dish should the lab test first?
// A table is [ate & ill, ate & well, skipped & ill, skipped & well].

const logFact = [0];
const lf = n => { while (logFact.length <= n) logFact.push(logFact.at(-1) + Math.log(logFact.length)); return logFact[n]; };
const lchoose = (n, k) => lf(n) - lf(k) - lf(n - k);

// Chance of at least this many ill eaters if the dish were harmless.
// One table is Fisher's exact test (one-sided); several tables are the exact stratified version.
function exactP(tables) {
  let dist = [1], low = 0, seen = 0;
  for (const [a, b, c, d] of tables) {
    const ate = a + b, skipped = c + d, ill = a + c;
    const min = Math.max(0, ill - skipped), max = Math.min(ate, ill);
    const next = Array(dist.length + max - min).fill(0);
    for (let k = min; k <= max; k++) {
      const p = Math.exp(lchoose(ate, k) + lchoose(skipped, ill - k) - lchoose(ate + skipped, ill));
      dist.forEach((q, i) => { next[i + k - min] += q * p; });
    }
    dist = next; low += min; seen += a;
  }
  return Math.min(1, dist.slice(seen - low).reduce((s, x) => s + x, 0));
}

// Rank dishes. `judgeable` is false when even the most extreme answers could not reach the cut-off.
function screen(tables) {
  const cut = 0.05 / Object.keys(tables).length;
  return Object.entries(tables).map(([dish, t]) => {
    const [a, b, c, d] = t, shift = Math.min(b, c);
    const p = exactP([t]);
    return { dish, table: t, p, linked: p < cut, judgeable: exactP([[a + shift, b - shift, c - shift, d + shift]]) < cut };
  }).sort((x, y) => x.p - y.p);
}

// rows: [{ ill: true|false, ate: { dish: true|false|null } }], null = does not remember
function analyse(rows, dishes) {
  const table = (dish, keep = () => true) => rows.reduce((t, r) => {
    if (r.ate[dish] != null && keep(r)) t[(r.ate[dish] ? 0 : 2) + (r.ill ? 0 : 1)]++;
    return t;
  }, [0, 0, 0, 0]);
  // Is `dish` still linked to illness among people who made the same choice about `other`?
  const linkedWithin = (dish, other) =>
    exactP([true, false].map(v => table(dish, r => r.ate[other] === v))) < 0.05;

  const ranked = screen(Object.fromEntries(dishes.map(d => [d, table(d)])));
  const top = ranked[0];
  const suspects = !top?.linked ? [] : [top, ...ranked.slice(1).filter(x => x.p < 0.05 &&
    !(linkedWithin(top.dish, x.dish) && !linkedWithin(x.dish, top.dish)))].map(x => x.dish);
  return { verdict: ['unclear', 'one'][suspects.length] ?? 'several', suspects, ranked };
}

const ATE = ['ate it', 'ate', 'yes', 'y', '1', 'makan', 'ya'];
const SKIPPED = ['did not eat it', 'did not eat', 'no', 'n', '0', 'tidak makan', 'tidak'];
const UNSURE = ["don't remember", 'tidak ingat', 'na', ''];
const ILL = ['ill', 'sick', 'yes', 'y', '1', 'sakit', 'ya'];
const WELL = ['well', 'healthy', 'no', 'n', '0', 'sehat', 'tidak'];
const norm = s => (s ?? '').trim().toLowerCase().replace(/’/g, "'");

function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const head = text.split('\n', 1)[0];
  const sep = head.split(';').length > head.split(',').length ? ';' : ',';
  const rows = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { rows.at(-1).push(cell); cell = ''; }
    else if (ch === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (ch !== '\r') cell += ch;
  }
  if (quoted) throw Error('This CSV is cut off: a quoted answer never ends.');
  rows.at(-1).push(cell);
  return rows.filter(r => r.some(c => c.trim()));
}

// Turns a Google Forms export into rows. Throws a readable message instead of guessing.
function readAnswers(text) {
  const [head = [], ...body] = parseCsv(text);
  const values = i => body.map(r => norm(r[i]));
  const only = (i, ...sets) => values(i).every(v => sets.flat().includes(v));

  const illCols = head.flatMap((h, i) => /\b(ill|sick|sakit)\b/i.test(h) && only(i, ILL, WELL, UNSURE) ? [i] : []);
  if (illCols.length !== 1) throw Error(illCols.length
    ? `Two columns could be the ill/well question: ${illCols.map(i => `"${head[i]}"`).join(' and ')}. Keep one.`
    : 'No ill/well column found. Its title needs the word "ill", and its answers must be Ill or Well.');

  // A Google Forms grid exports one column per dish, titled "Question [Dish]".
  const grid = head.flatMap((h, i) => /\[.+\]\s*$/.test(h) ? [i] : []);
  const cols = grid.length ? grid : head.flatMap((h, i) =>
    i !== illCols[0] && only(i, ATE, SKIPPED, UNSURE) && !only(i, UNSURE) ? [i] : []);
  if (!cols.length) throw Error('No dish columns found. Answers must be "Ate it", "Did not eat it" or "Don\'t remember".');

  const name = i => (head[i].match(/\[(.+)\]\s*$/)?.[1] ?? head[i]).trim();
  const dishes = cols.map(name);
  if (new Set(dishes).size < dishes.length) throw Error('Two dishes have the same name. Rename one.');
  for (const i of cols) {
    const bad = values(i).find(v => ![ATE, SKIPPED, UNSURE].flat().includes(v));
    if (bad !== undefined) throw Error(`"${name(i)}" contains an answer I do not understand: "${bad}".`);
  }
  const answered = body.filter(r => [ILL, WELL].flat().includes(norm(r[illCols[0]])));
  return {
    dishes,
    rows: answered.map(r => ({
      ill: ILL.includes(norm(r[illCols[0]])),
      ate: Object.fromEntries(cols.map(i => [name(i), ATE.includes(norm(r[i])) ? true : SKIPPED.includes(norm(r[i])) ? false : null])),
    })),
    dropped: body.length - answered.length,
    ignored: head.filter((h, i) => i !== illCols[0] && !cols.includes(i)),
  };
}

if (typeof module !== 'undefined') module.exports = { exactP, screen, analyse, parseCsv, readAnswers };
