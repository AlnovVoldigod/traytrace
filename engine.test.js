// Run: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const EXAMPLES = require('./examples.js');
const { exactP, analyse, readAnswers } = require('./engine.js');

const near = (x, y) => assert.ok(Math.abs(x / y - 1) < 1e-6, `${x} vs ${y}`);
const people = (n, ill, ate) => Array.from({ length: n }, () => ({ ill, ate }));

test('exact p-values match SciPy', () => {
  near(exactP([[43, 11, 3, 18]]), 2.5974506918372874e-07);
  near(exactP([[8, 4, 1, 7], [5, 5, 2, 9]]), 0.006953889212896776);
  assert.equal(exactP([[0, 0, 0, 0]]), 1);
});

test('Oswego 1940: points to vanilla ice cream only', () => {
  const { rows, dishes } = readAnswers(EXAMPLES[0].csv);
  const r = analyse(rows, dishes);
  assert.equal(rows.length, 75);
  assert.equal(dishes.length, 14);
  assert.deepEqual(r.suspects, ['Vanilla ice cream']);
  assert.deepEqual(r.ranked[0].table, [43, 11, 3, 18]);
});

test('school party, Stegen 1998: keeps the tiramisu, but cannot single it out', () => {
  const { rows, dishes } = readAnswers(EXAMPLES[1].csv);
  assert.equal(rows.length, 291);
  assert.deepEqual(analyse(rows, dishes).suspects, ['Tiramisu', 'Dark chocolate mousse', 'White chocolate mousse']);
});

test('high-school dinner, Copenhagen 2006: pasta salad leads, but the evidence is too thin', () => {
  const { rows, dishes } = readAnswers(EXAMPLES[2].csv);
  const r = analyse(rows, dishes);
  assert.equal(rows.length, 377);
  assert.equal(r.verdict, 'unclear');
  assert.equal(r.ranked[0].dish, 'Pasta salad with pesto');
});

test('a side dish that only travels with the guilty dish is cleared', () => {
  const rows = [
    ...people(30, true, { rice: true, egg: true }), ...people(10, false, { rice: true, egg: true }),
    ...people(9, true, { rice: false, egg: true }), ...people(3, false, { rice: false, egg: true }),
    ...people(1, true, { rice: true, egg: false }), ...people(9, false, { rice: true, egg: false }),
    ...people(1, true, { rice: false, egg: false }), ...people(29, false, { rice: false, egg: false }),
  ];
  assert.deepEqual(analyse(rows, ['rice', 'egg']).suspects, ['egg']);
});

test('two dishes always eaten together are never separated', () => {
  const rows = [...people(30, true, { rice: true, egg: true }), ...people(5, false, { rice: true, egg: true }),
    ...people(2, true, { rice: false, egg: false }), ...people(30, false, { rice: false, egg: false })];
  const r = analyse(rows, ['rice', 'egg']);
  assert.equal(r.verdict, 'several');
  assert.deepEqual(r.suspects.sort(), ['egg', 'rice']);
});

test('asking only ill people, or a dish everyone ate, gives no answer', () => {
  assert.equal(analyse(people(50, true, { egg: true }), ['egg']).verdict, 'unclear');
  const rows = [...people(20, true, { egg: true }), ...people(20, false, { egg: true })];
  const r = analyse(rows, ['egg']);
  assert.equal(r.verdict, 'unclear');
  assert.equal(r.ranked[0].judgeable, false);
});

test('reads Indonesian answers, semicolons, a BOM, quotes and blanks', () => {
  const r = readAnswers('\uFEFFTimestamp;Apakah Anda sakit?;"Menu [Ayam ""suwir""; pedas]"\r\n1;Sakit;Makan\r\n2;Sehat;Tidak makan\r\n3;Sehat;Tidak ingat\r\n4;;Makan\r\n');
  assert.deepEqual(r.dishes, ['Ayam "suwir"; pedas']);
  assert.deepEqual(r.rows.map(x => [x.ill, Object.values(x.ate)[0]]), [[true, true], [false, false], [false, null]]);
  assert.equal(r.dropped, 1);
  assert.deepEqual(r.ignored, ['Timestamp']);
});

test('the accuracy figures printed on the page and in the README still hold', () => {
  const all = require('./benchmark.js'), lab = all.filter(r => r.basis === 'lab_food');
  assert.deepEqual(all.filter(r => r.basis === 'no dish named').map(r => r.outcome).sort(), [...Array(5).fill('unclear'), ...Array(3).fill('wrong')]);
  const n = (by, k) => lab.filter(r => r[by] === k).length;
  assert.deepEqual([lab.length, n('outcome', 'right'), n('outcome', 'unclear'), n('outcome', 'wrong')], [38, 25, 8, 5]);
  assert.ok(lab.filter(r => r.outcome === 'wrong').every(r => r.rank === 2));
  assert.deepEqual([n('illOnly', 'right'), n('illOnly', 'tied')], [14, 5]);
  const schools = require('./benchmark.js').filter(r => r.basis === 'lab_food' && /school|college/i.test(r.setting));
  assert.deepEqual(['right', 'unclear', 'wrong'].map(o => schools.filter(r => r.outcome === o).length), [9, 3, 2]);
  assert.equal(require('node:fs').readFileSync(`${__dirname}/evidence.js`, 'utf8'), require('./benchmark.js').page);
});

test('the practice file, in Google Forms format, gives the Oswego answer', () => {
  const { rows, dishes } = readAnswers(require('node:fs').readFileSync(`${__dirname}/practice-answers.csv`, 'utf8'));
  assert.equal(rows.length, 75);
  assert.deepEqual(analyse(rows, dishes).suspects, ['Vanilla ice cream']);
});

test('refuses to guess', () => {
  assert.throws(() => readAnswers('Name,Rice\nA,Ate it\n'), /No ill\/well column/);
  assert.throws(() => readAnswers('Were you ill?,Food [Rice]\nIll,maybe\n'), /do not understand: "maybe"/);
  assert.throws(() => readAnswers('Were you ill?,Food [Rice]\nIll,"Ate it\n'), /cut off/);
  assert.throws(() => readAnswers('Were you ill?,A [Rice],B [Rice]\nIll,Ate it,Ate it\n'), /same name/);
});
