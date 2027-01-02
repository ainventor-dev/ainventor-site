'use strict';
// Known-answer tests for the lap table viewer. Usage: node tools/lap-table/test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const core = vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1] +
  '\n({parseLaps, parseTime, lapStats, formatTime, formatDelta})');
const {parseLaps, parseTime, lapStats, formatTime, formatDelta} = core;
const plain = value => JSON.parse(JSON.stringify(value));
const near = (got, want, label) => assert.ok(Math.abs(got - want) < 1e-9, label + ': ' + got + ' != ' + want);

// Five laps, worked by hand. Times: 90.000, 90.900, 91.800, 90.450, 93.000.
// Best 90.000. Mean 456.150 / 5 = 91.230. Sorted 90.000, 90.450, 90.900, 91.800, 93.000, so median 90.900.
// 1% of best ends at 90.900 (inclusive): 90.000, 90.450 and 90.900 are inside, so 3 of 5 = 60%.
// Deviations -1.23, -0.33, 0.57, -0.78, 1.77; squares sum to 5.688; sample SD = sqrt(5.688 / 4) = sqrt(1.422).
const fixture = 'lap,time\n1,1:30.000\n2,1:30.900\n3,91.800\n4,90.450\n5,1:33.000\n';
const parsed = parseLaps(fixture);
assert.deepEqual(plain(parsed.laps.map(l => l.ms)), [90000, 90900, 91800, 90450, 93000]);
const s = lapStats(parsed.laps);
near(s.best, 90, 'best'); assert.equal(s.bestAt, 0);
near(s.mean, 91.23, 'mean'); near(s.median, 90.9, 'median'); near(s.sd, Math.sqrt(1.422), 'sd');
assert.deepEqual([s.within, s.percent], [3, 60]);
assert.deepEqual(plain(s.deltas), [0, 0.9, 1.8, 0.45, 3]);
assert.deepEqual([formatTime(s.best), formatTime(s.mean), formatDelta(s.deltas[1])], ['1:30.000', '1:31.230', '+0.900 s']);

// 1 ms past the 1% line is outside. Even count: median is the mean of the middle two.
const even = lapStats(parseLaps('lap,time\n1,90\n2,90.901\n3,92\n4,95').laps);
assert.equal(even.within, 1);
near(even.median, (90.901 + 92) / 2, 'even median');
// One lap: no SD, 100%.
const one = lapStats(parseLaps('lap,time\n1,59.9999').laps);
assert.deepEqual([one.sd, one.percent, formatTime(one.best)], [null, 100, '1:00.000']);

// Header order, case, extra columns, session, BOM, CRLF, tabs, semicolons and quotes.
for (const text of ['﻿Session,Time,Lap,Note\r\nAM,1:00.5,1,"a, b"\r\n\r\n', 'session\ttime\tlap\nAM\t60.500\t1',
  'lap;time;session\n1;1:00.500;AM', '"lap","time","session"\n"1","60.5","AM"']) {
  const r = parseLaps(text);
  assert.deepEqual(plain([r.hasSession, r.laps]), [true, [{lap: '1', time: 60.5, ms: 60500, session: 'AM'}]], JSON.stringify(text));
}

assert.deepEqual(['1:32.450', '92.450', '92', '.5', '12:00', '1:05'].map(parseTime), [92450, 92450, 92000, 500, 720000, 65000]);
for (const bad of ['', '0', '0:00.000', '-5', '1:60.000', '1:5.000', '1:02:03', '1:32,450', '92s', '1e2', '0x10', 'Infinity', 'NaN', '86401'])
  assert.equal(parseTime(bad), null, 'rejects time ' + JSON.stringify(bad));

const bad = ['', ' \n ', 'lap,time', 'lap,seconds\n1,90', '1,90\n2,91', 'lap,time,time\n1,90,91', 'lap,time\n1,', 'lap,time\n,90',
  'lap,time\n1,90\n2,abc', 'lap,time\n1,1,5', 'lap;time\n1;92,45', 'lap,time\n"1,90', 'lap,time\n' + 'x'.repeat(41) + ',90',
  'lap,time\n' + '1,90\n'.repeat(5001), 'lap,time\n' + ' '.repeat(2000001), 'lap,time' + ',x'.repeat(60) + '\n1,90'];
for (const text of bad) assert.ok(parseLaps(text).error, 'rejects ' + JSON.stringify(text.slice(0, 30)));
assert.match(parseLaps('lap,time\n1,90\n2,abc').error, /^Data row 2:/);
assert.equal(parseLaps('lap,time\n' + '1,90\n'.repeat(5000)).laps.length, 5000);

const usdc = 'Custom work: payment accepted in USDC on the Base network only, to 0xfe39A3B5a5C001febAffE420151307302D94DCa4.';
assert.equal(html.split(usdc).length, 2, 'USDC line once');
assert.equal((html.match(/USDC|0x[0-9a-f]{40}/gi) || []).length, 2, 'no other payment copy');
assert.equal((html.match(/ainventor\.gumroad\.com\/l\/track-day-debrief/g) || []).length, 1, 'one listing link');
assert.equal((html.match(/href="https:\/\/github\.com\/ainventor-dev\/ainventor-site"/g) || []).length, 1, 'one repo link');
const offline = html.replace('<script src="/universe.js"></script>', '')
  .replace(/url\('\/fonts\/(?:cormorant-300i?|cormorant-400|cormorant-500|inter-[45]00|spacemono-400)\.woff2'\)/g, '');
assert.doesNotMatch(offline, /\ssrc=|@import|url\(|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|innerHTML/i);

console.log('PASS lap-table known answers: 5-lap fixture, 1% edge, formats, ' + bad.length + ' input rejections, one payment line');
