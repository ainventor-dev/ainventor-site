'use strict';
// Known answers worked by hand. The cases use weights and speeds that make the cube exact.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const t = {};
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1] +
  '\nObject.assign(t, {number, toLb, hpFromTrap, hpFromEt, trapFromHp, etFromHp, split, car, estimate, predict});', {t});
let known = 0;
const near = (got, want, label, tol = 1e-6) => {
  assert.ok(Math.abs(got - want) < tol, label + ': ' + got + ' != ' + want);
  known++;
};
// 117/234 = 1/2, cubed 1/8; 3200/8 = 400.
near(t.hpFromTrap(3200, 117), 400, 'trap 117 mph, 3200 lb');
// 11.65/5.825 = 2, cubed 8; 3000/8 = 375.
near(t.hpFromEt(3000, 11.65), 375, 'ET 11.65 s, 3000 lb');
// 17.475/5.825 = 3, cubed 27; 2700/27 = 100.
near(t.hpFromEt(2700, 17.475), 100, 'ET 17.475 s, 2700 lb');
// Reverse: cube root of 400/3200 is 1/2, so 234/2 = 117 mph and 5.825*2 = 11.65 s.
near(t.trapFromHp(3200, 400), 117, 'reverse trap');
near(t.etFromHp(3200, 400), 11.65, 'reverse ET');
// kg: 1451.495584 kg is 3200 * 0.45359237 exactly; 1000 kg = 1000/0.45359237 = 2204.622622 lb; /8 = 275.577828.
near(t.toLb(1451.495584, 'kg'), 3200, 'kg to lb, exact');
near(t.toLb(1000, 'kg'), 2204.622622, '1000 kg');
near(t.toLb(3200, 'lb'), 3200, 'lb unchanged');
const metric = t.car({weight: '1000', unit: 'kg', loss: '15'});
near(t.estimate(metric, 'mph', '117', 'wheel').wheel, 275.577828, 'trap hp from kg');
// Loss 15%, formula read as wheel: crank = 400/0.85 = 470.588235.
const c = t.car({weight: '3200', unit: 'lb', loss: '15'});
let r = t.estimate(c, 'mph', '117', 'wheel');
near(r.wheel, 400, 'wheel basis, wheel'); near(r.crank, 470.588235, 'wheel basis, crank');
// Formula read as crank: wheel = 400*0.85 = 340.
r = t.estimate(c, 'et', '11.65', 'crank');
near(r.crank, 400, 'crank basis, crank'); near(r.wheel, 340, 'crank basis, wheel');
// Reverse with conversions in all four type/basis pairs; each pair describes 400 formula hp.
for (const [hp, type, basis] of [['400', 'wheel', 'wheel'], ['470.5882352941', 'crank', 'wheel'],
  ['400', 'crank', 'crank'], ['340', 'wheel', 'crank']]) {
  const p = t.predict(c, hp, type, basis);
  near(p.mph, 117, type + '/' + basis + ' mph'); near(p.et, 11.65, type + '/' + basis + ' ET');
}
// Zero loss: wheel equals crank.
r = t.split(400, 'wheel', 0);
near(r.crank, 400, 'zero loss');
// Reverse kg: 1451.495584 kg and 400 hp is the 3200 lb case.
near(t.predict(t.car({weight: '1451.495584', unit: 'kg', loss: '15'}), '400', 'wheel', 'wheel').mph, 117, 'reverse kg');

let rejected = 0;
const bad = [['', 'mph'], ['abc', 'mph'], ['-5', 'et'], ['0', 'et'], ['3,200', 'weight'], ['1e3', 'weight'], ['0x80', 'mph'],
  ['Infinity', 'hp'], ['NaN', 'hp'], ['19.9', 'mph'], ['401', 'mph'], ['3.9', 'et'], ['41', 'et'], ['99', 'weight'],
  ['20001', 'weight'], ['0.5', 'hp'], ['51', 'loss'], ['9'.repeat(400), 'hp'], ['<img>', 'loss']];
for (const [text, key] of bad) { assert.ok(t.number(text, key).error, 'rejects ' + key + ' ' + text); rejected++; }
assert.equal(t.number('0', 'loss').value, 0);
assert.equal(t.number('50', 'loss').value, 50);
// The weight range applies after conversion to lb: 50 kg is 110 lb (accepted), 9100 kg is over 20000 lb.
assert.ok(t.car({weight: '50', unit: 'kg', loss: '15'}).lb > 110);
assert.ok(t.car({weight: '9100', unit: 'kg', loss: '15'}).error);
assert.ok(t.car({weight: '3200', unit: 'lb', loss: ''}).error);
// Weight errors name the selected unit and its range: 100/20000 lb are 45.359237/9071.847400 kg, rounded inward.
const weightError = (weight, unit) => t.car({weight, unit, loss: '15'}).error;
for (const text of ['45', '9072']) {
  assert.equal(weightError(text, 'kg'), 'Weight in kg must be from 45.36 to 9071.84.'); rejected++;
}
assert.equal(weightError('1,450', 'kg'), 'Weight in kg: enter a plain number with no commas or units.'); rejected++;
assert.equal(weightError('99', 'lb'), 'Weight in lb must be from 100 to 20000.');
for (const [text, unit] of [['45.36', 'kg'], ['9071.84', 'kg'], ['100', 'lb'], ['20000', 'lb']]) {
  assert.equal(weightError(text, unit), undefined, 'accepts shown limit ' + text + ' ' + unit);
}

assert.match(html, /rough estimates/);
assert.match(html, /Drivetrain loss is an assumption that you set/);
assert.match(html, /id="loss"[^>]*value="15"/);
assert.doesNotMatch(html, /USDC|0x[0-9a-f]{40}|localStorage|innerHTML/i);
console.log('PASS trap-speed known answers: ' + known + ' hand-computed values, forward, reverse, kg/lb; ' +
  rejected + ' rejected inputs');
