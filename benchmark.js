// Run: node benchmark.js   Checks the engine against published outbreak tables.
// Scoring, fixed before any of the tables had been seen:
//   right   = the dish investigators named is ranked first and passes the cut-off
//   wrong   = another dish is ranked first and passes the cut-off
//   unclear = no dish passes the cut-off
// Added afterwards, without changing that scoring: outbreaks where investigators named no dish (any pick
// counts as wrong), and a comparison that asks only ill people and picks the dish most of them ate.
const { readFileSync } = require('node:fs');
const { screen, parseCsv } = require('./engine.js');

const load = name => {
  const [head, ...body] = parseCsv(readFileSync(`${__dirname}/benchmark/${name}.csv`, 'utf8'));
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const dishes = load('dishes');
const results = load('outbreaks').map(o => {
  const tables = Object.fromEntries(dishes.filter(d => d.outbreak_id === o.outbreak_id)
    .map(d => [d.dish, [d.ate_ill, d.ate_well, d.not_ill, d.not_well].map(Number)]));
  if ((o.named_dish && !(o.named_dish in tables)) || Object.values(tables).flat().some(n => !Number.isInteger(n) || n < 0))
    throw Error(`Bad data for ${o.outbreak_id}`);
  const ranked = screen(tables), top = ranked[0];
  const eatenByIll = ([a, , c]) => a / (a + c), most = Math.max(...Object.values(tables).map(eatenByIll));
  const popular = Object.keys(tables).filter(d => eatenByIll(tables[d]) === most);
  return { ...o, basis: o.named_dish ? o.basis : 'no dish named', dishes: ranked.length, top: top.dish, p: top.p, rank: ranked.findIndex(x => x.dish === o.named_dish) + 1,
    illOnly: !popular.includes(o.named_dish) ? 'wrong' : popular.length > 1 ? 'tied' : 'right',
    outcome: !top.linked ? 'unclear' : top.dish === o.named_dish ? 'right' : 'wrong' };
});
module.exports = results;

// The 38 outbreaks shown on the page. After a change: node benchmark.js --page > evidence.js
const page = `const EVIDENCE = ${JSON.stringify(results.filter(r => r.basis === 'lab_food')
  .map(({ year, country, setting, named_dish: dish, outcome, top, url }) => ({ year, country, setting, dish, outcome, top, url })), null, 1)};\n`;
module.exports.page = page;

if (process.argv.includes('--page')) process.stdout.write(page);
else if (require.main === module) {
  console.table(results.map(r => ({ outbreak: r.outbreak_id, basis: r.basis, dishes: r.dishes, named: r.named_dish, top: r.top, rank: r.rank, p: r.p.toExponential(1), outcome: r.outcome })));
  for (const basis of new Set(results.map(r => r.basis))) {
    const of = results.filter(r => r.basis === basis), n = (k, by = 'outcome') => of.filter(r => r[by] === k).length;
    console.log(`${basis}: ${n('right')} right, ${n('wrong')} wrong, ${n('unclear')} unclear, of ${of.length}. Asking only ill people: ${n('right', 'illOnly')} right, ${n('tied', 'illOnly')} tied.`);
  }
}
