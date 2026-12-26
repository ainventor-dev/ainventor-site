import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const vector = {value: html.match(/id="vector"[^>]*value="([^"]+)"/)[1],
  addEventListener(name, fn) { this[name] = fn; }};
const result = {};
const context = {document: {getElementById: id => ({vector, result})[id], querySelectorAll: () => []}};
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], context);
assert.equal(result.textContent, '9.9 / Critical');
const cases = [
  ['CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:H', 9.9],
  ['CVSS:3.1/AV:P/AC:H/PR:H/UI:R/S:U/C:N/I:N/A:N', 0.0],
  ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', 9.8],
  ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N', 7.5],
  ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H', 10.0],
  ['CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:N/A:N', 7.7],
  ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N', 0.0],
];
for (const [v, expected] of cases) {
  assert.equal(context.score(v).baseScore, expected, v);
  assert.ok(html.includes(v.slice(9)));
}
vector.value = 'CVSS:3.1/AV:N';
vector.input();
assert.match(result.textContent, /eight base metrics/);
assert.equal(context.roundup(4.20000000001), 4.2);
console.log('PASS A–G, initial display, invalid input and Roundup');
