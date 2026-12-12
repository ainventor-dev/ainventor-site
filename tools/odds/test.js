'use strict';
// Known answers for the odds calculator. Usage: node tools/odds/test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const t = {};
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1] +
  '\nObject.assign(t, {parseOdds, analyze, shin, american, decimalText, fraction});', {t});
const near = (got, want, label, tol = 1e-12) =>
  assert.ok(Math.abs(got - want) <= tol, label + ': ' + got + ' != ' + want);
const column = (r, key) => Array.from(r.rows, row => row[key]);

// Conversions, by hand: +150 = 1 + 150/100; -170 = 1 + 100/170; 5/2 = 1 + 2.5.
for (const [raw, format, decimal] of [
  ['+150', 'auto', 2.5], ['-170', 'auto', 1 + 100 / 170], ['\u2212110', 'auto', 21 / 11], ['+100', 'auto', 2],
  ['-100', 'auto', 2], ['150', 'american', 2.5], ['2.50', 'auto', 2.5], ['2', 'decimal', 2], ['150', 'decimal', 150],
  ['5/2', 'auto', 3.5], ['10 / 11', 'auto', 21 / 11], ['Evens', 'auto', 2], ['evs', 'fractional', 2]]) {
  const r = t.parseOdds(raw, format);
  assert.equal(r.error, undefined, raw);
  near(r.decimal, decimal, raw + ' ' + format);
}

// -110 / -110: each 110/210 = 11/21 = 52.381%; total 22/21, overround 1/21 = 4.762%; hold 1/22.
let r = t.analyze('-110\n-110', 'auto');
for (const row of r.rows) {
  near(row.implied, 11 / 21, 'implied'); near(row.multiplicative, 0.5, 'mult'); near(row.shin, 0.5, 'shin');
  assert.equal((row.implied * 100).toFixed(3), '52.381');
}
near(r.overround, 1 / 21, 'overround'); near(r.vig, 1 / 22, 'hold');
assert.equal((r.overround * 100).toFixed(3), '4.762');

// Two outcomes: Shin's method equals the additive method, p_i = q_i - (S - 1)/2.
// +150 / -170: q = 2/5 and 17/27; S = (54 + 85)/135 = 139/135; overround 4/135.
// Multiplicative: (54/135)/(139/135) = 54/139 and 85/139.
// Shin: 2/5 - 2/135 = 52/135 and 17/27 - 2/135 = 83/135.
r = t.analyze('+150\n-170', 'auto');
near(r.rows[0].implied, 2 / 5, 'q1'); near(r.rows[1].implied, 17 / 27, 'q2');
near(r.total, 139 / 135, 'total'); near(r.overround, 4 / 135, 'overround'); near(r.vig, 4 / 139, 'hold');
near(r.rows[0].multiplicative, 54 / 139, 'm1'); near(r.rows[1].multiplicative, 85 / 139, 'm2');
near(r.rows[0].shin, 52 / 135, 's1'); near(r.rows[1].shin, 83 / 135, 's2');

// Three outcomes, published worked example: README of the MIT-licensed Python package mberk/shin,
// https://github.com/mberk/shin (read 2026-11-29), decimal odds [2.6, 2.4, 4.3] with full_output=True.
// Its solver is iterative (reported delta about 1e-12), so compare to 1e-9.
r = t.analyze('2.6\n2.4\n4.3', 'decimal');
[0.37299406033208965, 0.4047794109200184, 0.2222265287474275]
  .forEach((p, i) => near(r.rows[i].shin, p, 'published 3-way ' + i, 1e-9));
near(r.z, 0.01694251276407055, 'published z', 1e-9);
// The same README's two-outcome example.
r = t.analyze('1.5\n2.74', 'decimal');
[0.6508515815085157, 0.3491484184914841].forEach((p, i) => near(r.rows[i].shin, p, 'published 2-way ' + i, 1e-9));
near(r.z, 0.03172728540646625, 'published 2-way z', 1e-9);

// Derivation check, independent of that package. Squaring Shin's formula
//   2(1-z)p + z = sqrt(z^2 + 4(1-z) q^2/S)   gives   q^2/S = z p + (1-z) p^2,
// so q_i = sqrt(S) * w_i with w_i = sqrt(z p_i + (1-z) p_i^2). Summing, S = sqrt(S) * sum(w),
// so sqrt(S) = sum(w) and q_i = w_i * sum(w). Start from known p and z, build the prices, recover both.
for (const [p, z] of [[[0.5, 0.3, 0.2], 0.05], [[0.7, 0.2, 0.1], 0.02], [[0.6, 0.25, 0.1, 0.05], 0.2]]) {
  const w = p.map(x => Math.sqrt(z * x + (1 - z) * x * x)), all = w.reduce((a, b) => a + b);
  const got = t.shin(w.map(x => x * all));
  near(got.z, z, 'round-trip z', 1e-10);
  p.forEach((x, i) => near(got.p[i], x, 'round-trip p', 1e-10));
}

// Totals add to 1 at 20 outcomes, with a lopsided book, and at the extreme odds allowed.
for (const text of [Array.from({length: 20}, (_, i) => (5 + i) + '.0').join('\n'),
  '1.5\n' + Array(19).fill('30.0').join('\n'), '1.01\n15.0\n501.0', Array(20).fill('1.0001').join('\n'), '1.0001\n1.5']) {
  r = t.analyze(text, 'decimal');
  assert.equal(r.error, undefined, text);
  for (const key of ['multiplicative', 'shin']) {
    near(column(r, key).reduce((a, b) => a + b), 1, key + ' sum', 1e-9);
    assert.ok(column(r, key).every(x => x > 0 && x < 1), key + ' range');
  }
}
// Shin takes proportionally more off the longshot than the multiplicative method does.
r = t.analyze('1.25\n6.0\n12.0', 'decimal');
assert.ok(r.rows[2].shin < r.rows[2].multiplicative && r.rows[0].shin > r.rows[0].multiplicative);

// Under 100%: multiplicative still works, Shin is not applied. Exactly 100%: nothing to remove.
r = t.analyze('+110\n+110', 'auto');
assert.deepEqual([r.under, r.z, r.rows[0].shin], [true, null, null]);
near(r.rows[0].multiplicative, 0.5, 'under mult');
r = t.analyze('-110\n+110', 'auto');
assert.deepEqual([r.under, r.z], [false, 0]);
near(r.rows[0].shin, 11 / 21, 'fair book unchanged');

// Fair odds in three formats. p = 0.4: +150, 2.500, 3/2. p = 0.6: -150, 1.667, 2/3.
assert.deepEqual([t.american(0.5), t.decimalText(0.5), t.fraction(0.5)], ['+100', '2.000', '1/1']);
assert.deepEqual([t.american(0.4), t.decimalText(0.4), t.fraction(0.4)], ['+150', '2.500', '3/2']);
assert.deepEqual([t.american(0.6), t.decimalText(0.6), t.fraction(0.6)], ['-150', '1.667', '2/3']);
// 52/135: decimal 135/52 = 2.596; American (83/52)*100 = 159.6; 83/52 exact.
assert.deepEqual([t.american(52 / 135), t.decimalText(52 / 135), t.fraction(52 / 135)], ['+159.6', '2.596', '83/52']);
assert.equal(t.fraction(1 / (1 + Math.PI)).slice(0, 2), '≈ ');
assert.equal(t.fraction(1 / 1.001), '1/1000');
assert.equal(t.fraction(1 / 100001), '100000/1');

// Names, blank lines and CRLF.
r = t.analyze('  Home = -110\r\n\r\nAway=+100\r\nDraw = 5 / 2', 'auto');
assert.deepEqual(column(r, 'name'), ['Home', 'Away', 'Draw']);
assert.deepEqual(column(r, 'format'), ['american', 'american', 'fractional']);

// Bad rows are rejected, with the line number.
const bad = [['150', 'auto'], ['2', 'auto'], ['+99', 'auto'], ['-50', 'auto'], ['0', 'decimal'], ['1', 'decimal'],
  ['1.0', 'auto'], ['0.5', 'auto'], ['1,91', 'auto'], ['5/0', 'auto'], ['0/5', 'auto'], ['5/', 'auto'], ['1/2/3', 'auto'],
  ['5:2', 'auto'], ['Home -110', 'auto'], ['Home 2.5', 'decimal'], ['Home =', 'auto'], ['abc', 'auto'], ['NaN', 'decimal'],
  ['Infinity', 'decimal'], ['1e3', 'decimal'], ['0x10', 'american'], ['5/2', 'decimal'], ['2.5', 'american'],
  ['2.5', 'fractional'], ['-110', 'decimal'], ['100002', 'decimal'], ['1.00001', 'decimal'], ['x'.repeat(41) + ' = 2.0', 'auto']];
for (const [line, format] of bad) {
  const good = format === 'american' ? '-110' : format === 'fractional' ? '1/1' : format === 'decimal' ? '2.0' : '-110';
  const out = t.analyze(good + '\n' + line, format);
  assert.match(out.error || '', /^Line 2: /, 'rejects ' + format + ' ' + line);
  assert.equal(out.rows, undefined);
}
for (const text of ['', ' \n ', '-110']) assert.match(t.analyze(text, 'auto').error, /at least 2/);
assert.equal(t.analyze(Array(20).fill('21.0').join('\n'), 'auto').rows.length, 20);
assert.match(t.analyze(Array(21).fill('21.0').join('\n'), 'auto').error, /limit is 20/);
assert.match(t.analyze(' '.repeat(5001), 'auto').error, /too large/);

assert.match(html, /This is a calculator, not betting advice\. AInventor places no bets\./);
assert.doesNotMatch(html, /USDC|0x[0-9a-f]{40}|gumroad|localStorage|innerHTML/i);
console.log('PASS odds known answers: conversions, -110/-110, +150/-170, published Shin 2- and 3-way, ' +
  'derivation round-trips, ' + bad.length + ' rejected rows');
