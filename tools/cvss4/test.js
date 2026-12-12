'use strict';
// Known answers for the CVSS v4.0 calculator. Usage: node tools/cvss4/test.js (about a minute on a Raspberry Pi)
//
// Every score in PUBLISHED is copied from FIRST's "CVSS v4.0 Examples" document,
// https://www.first.org/cvss/v4.0/examples (read 2026-11-29). Each row names the example's CVE.
// Left out: four examples whose summary score line disagrees with the score in the same example's table
// (CVE-2023-48228, CVE-2016-5729, CVE-2015-2890, CVE-2018-3652). On 2026-11-29 FIRST's reference code
// gave the table value for all four (9.3, 8.4, 7.1, 7.0). They are not used as known answers.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const t = {};
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1] +
  '\nObject.assign(t, {METRICS, LOOKUP, defaults, parseVector, buildVector, score, severity, nomenclature, findingLine});', {t});

const PUBLISHED = [  // [example CVE, published score, vector without the CVSS:4.0/ prefix, optional 'any-order']
  ['CVE-2022-41741', 7.3, 'AV:L/AC:L/AT:P/PR:L/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N'],
  ['CVE-2020-3549', 7.7, 'AV:N/AC:L/AT:P/PR:N/UI:P/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N'],
  ['CVE-2020-3549', 5.2, 'AV:N/AC:L/AT:P/PR:N/UI:P/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:U'],
  ['CVE-2023-3089', 8.3, 'AV:N/AC:L/AT:P/PR:N/UI:N/VC:H/VI:L/VA:L/SC:N/SI:N/SA:N'],
  ['CVE-2023-3089', 8.1, 'AV:N/AC:L/AT:P/PR:N/UI:N/VC:H/VI:L/VA:L/SC:N/SI:N/SA:N/CR:H/IR:L/AR:L/MAV:N/MAC:H/MVC:H/MVI:L/MVA:L'],
  ['CVE-2021-44714', 4.6, 'AV:L/AC:L/AT:N/PR:N/UI:A/VC:L/VI:N/VA:N/SC:N/SI:N/SA:N'],
  ['CVE-2022-21830', 5.1, 'AV:N/AC:L/AT:N/PR:N/UI:A/VC:N/VI:N/VA:N/SC:L/SI:L/SA:N'],
  ['CVE-2022-22186', 6.9, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:N/SC:L/SI:L/SA:N'],
  ['CVE-2023-21989', 5.9, 'AV:L/AC:L/AT:N/PR:H/UI:N/VC:N/VI:N/VA:N/SC:H/SI:N/SA:N'],
  ['CVE-2020-3947', 9.4, 'AV:L/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H'],
  ['CVE-2023-30560', 8.3, 'AV:P/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:H/SA:N/S:P/V:D'],
  ['CVE-2014-0160', 8.7, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:N/VA:N/SC:N/SI:N/SA:N/E:A'],
  ['CVE-2021-44228', 9.3, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:A'],
  ['CVE-2021-44228 variation', 5.5, 'AV:N/AC:H/AT:P/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:P/MAC:L/MAT:N/MVC:N/MVI:N/MVA:L'],
  ['CVE-2013-6014', 6.4, 'AV:A/AC:L/AT:N/PR:N/UI:N/VC:N/VI:L/VA:N/SC:H/SI:N/SA:H'],
  ['CVE-2024-6387', 8.2, 'AV:N/AC:H/AT:P/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:P'],
  ['CVE-2023-22394', 8.7, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:H/SC:N/SI:N/SA:L'],
  ['CVE-2023-22394', 6.6, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:H/SC:N/SI:N/SA:L/E:U'],
  ['CVE-2021-34724', 8.3, 'AV:L/AC:L/AT:N/PR:H/UI:N/VC:H/VI:H/VA:N/SC:N/SI:N/SA:N'],
  ['CVE-2021-34724', 5.6, 'AV:L/AC:L/AT:N/PR:H/UI:N/VC:H/VI:H/VA:N/SC:N/SI:N/SA:N/E:U'],
  ['CVE-2023-28311 variation', 5.7, 'AV:L/AC:L/AT:N/PR:N/UI:P/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:U/MUI:A'],
  ['CVE-2022-22965', 9.2, 'AV:N/AC:L/AT:P/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:A'],
  ['CVE-2022-20826', 5.4, 'AV:P/AC:L/AT:P/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N'],
  ['CVE-2023-20245', 2.7, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:N/SC:N/SI:L/SA:N/E:U/CR:L/IR:L/AR:L'],
  ['CVE-2023-20245 variation', 7.8, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:L/VA:N/SC:L/SI:N/SA:H'],
  ['CVE-2022-47379', 9.4, 'AV:N/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H/S:P/AU:Y/V:C/RE:L'],
  ['CVE-2022-47379 elevator', 7.0, 'AV:N/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H/E:P/CR:L/IR:H/AR:L/MAV:L/MAC:H/MAT:N/MPR:N/MUI:N/MVC:N/MVI:H/MVA:L/MSC:N/MSI:S/MSA:L'],
  // The next vector is printed on the page out of the specification's metric order.
  ['CVE-2022-47379 oil field', 7.4, 'AV:N/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H/MAV:A/MAC:H/MAT:N/MPR:L/MUI:N/MVC:L/MVI:H/MVA:H/MSC:L/MSI:S/MSA:S/CR:L/IR:H/AR:H/E:P', 'any-order'],
  ['CVE-2020-10627', 8.6, 'AV:A/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:N/SC:N/SI:N/SA:N/S:P'],
  ['CVE-2020-10627 environmental', 9.7, 'AV:A/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:N/SC:N/SI:N/SA:N/MSI:S/S:P'],
  ['CVE-2023-20048', 6.4, 'AV:N/AC:L/AT:N/PR:L/UI:N/VC:N/VI:N/VA:N/SC:H/SI:L/SA:H'],
  ['CVE-2023-20048', 2.4, 'AV:N/AC:L/AT:N/PR:L/UI:N/VC:N/VI:N/VA:N/SC:H/SI:L/SA:H/E:U/MAV:A/R:U/V:C'],
  ['CVE-2024-23897', 10.0, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H'],
  ['CVE-2024-23897', 8.9, 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H/E:A/CR:H/IR:H/AR:H/MAV:L/MAT:P'],
  ['CVE-2026-31431 mitigated', 0.0, 'AV:L/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:A/MVC:N/MVI:N/MVA:N']
];
for (const [cve, want, vector, order] of PUBLISHED) {
  let metrics;
  if (order) {  // set the values directly: the parser rejects this order
    assert.match(t.parseVector(vector).error, /out of order/, cve);
    metrics = t.defaults();
    for (const part of vector.split('/')) metrics[part.split(':')[0]] = part.split(':')[1];
  } else {
    const r = t.parseVector('CVSS:4.0/' + vector);
    assert.equal(r.error, undefined, cve + ' ' + r.error);
    assert.equal(t.buildVector(r.metrics), 'CVSS:4.0/' + vector, cve + ' round trip');
    metrics = r.metrics;
  }
  assert.equal(t.score(metrics), want, cve + ' ' + vector);
}

// Regression against FIRST's reference code (not a published example). The hash covers every base score (one
// decimal, comma-terminated, in METRICS value order). It was computed on 2026-11-29 by running cvss_score.js
// from github.com/FIRSTdotorg/cvss-v4-calculator at c5b0d40; first.org/cvss/calculator/ served the same file.
const hash = crypto.createHash('sha256');
let count = 0;
(function walk(i, metrics) {
  if (i === 11) { hash.update(t.score(metrics).toFixed(1) + ','); count += 1; return; }
  for (const [value] of t.METRICS[i].values) { metrics[t.METRICS[i].key] = value; walk(i + 1, metrics); }
})(0, t.defaults());
assert.equal(count, 104976);
assert.equal(hash.digest('hex'), '38222c0c6546c6a3308926efeec53b31e637e6e669aefc238be0a44516727aa0');
assert.equal(Object.keys(t.LOOKUP).length, 270);
assert.equal(t.METRICS.length, 32);

const base = 'AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N';
assert.equal(t.buildVector(t.parseVector('  ' + base + '/E:X/CR:X \n').metrics), 'CVSS:4.0/' + base);
const bad = ['', 'CVSS:4.0', 'CVSS:3.1/' + base, 'cvss:4.0/' + base, base.replace('/SA:N', ''), base + '/AV:N',
  base + '/ZZ:N', base + '/constructor:N', base + '/__proto__:N', base.replace('AV:N', 'AV:X'),
  base.replace('AV:N', 'AV:n'), base.replace('AV:N/AC:L', 'AC:L/AV:N'), base + '/', base + '/E', base + '/E:A:A',
  base + '/MSC:S', 'A'.repeat(100000)];
for (const text of bad) assert.ok(t.parseVector(text).error, 'rejects ' + text.slice(0, 80));

for (const [n, label] of [[0, 'None'], [0.1, 'Low'], [3.9, 'Low'], [4, 'Medium'], [6.9, 'Medium'], [7, 'High'],
  [8.9, 'High'], [9, 'Critical'], [10, 'Critical']]) assert.equal(t.severity(n), label, String(n));
for (const [extra, label] of [['', 'CVSS-B'], ['/E:A', 'CVSS-BT'], ['/CR:H', 'CVSS-BE'], ['/MSI:S', 'CVSS-BE'],
  ['/E:P/MAV:L', 'CVSS-BTE'], ['/S:P/U:Red', 'CVSS-B']])
  assert.equal(t.nomenclature(t.parseVector(base + extra).metrics), label, extra);
// Supplemental metrics never change the score.
assert.equal(t.score(t.parseVector(base + '/S:P/AU:Y/R:I/V:C/RE:H/U:Red').metrics), t.score(t.parseVector(base).metrics));
assert.equal(t.findingLine(t.parseVector(base).metrics), 'CVSS-B 9.3 (Critical) CVSS:4.0/' + base);

assert.match(html, /Copyright \(c\) 2023 FIRST\.ORG, Inc\., Red Hat, and contributors/);
assert.match(html, /THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"/);
assert.doesNotMatch(html, /innerHTML|localStorage|USDC|0x[0-9a-f]{40}/i);
console.log('PASS cvss4: ' + PUBLISHED.length + ' published FIRST scores, ' + count + ' base vectors match the reference hash, ' +
  bad.length + ' rejections');
