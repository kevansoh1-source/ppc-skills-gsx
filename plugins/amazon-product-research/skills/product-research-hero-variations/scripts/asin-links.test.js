// Tests for asin-links.js. Run: node --test scripts/asin-links.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('./asin-links.js');

test('every ASIN in a cell becomes a link to its Amazon listing', () => {
  const text = 'Ours B0TEST0006 #19 at 300+. Joyberg #1 (B0TEST0001, 2,000+).';
  const links = L.findLinks(text);
  assert.deepStrictEqual(links.map((l) => l.uri), ['https://www.amazon.com/dp/B0TEST0006', 'https://www.amazon.com/dp/B0TEST0001']);
  assert.strictEqual(text.slice(links[0].start, links[0].end), 'B0TEST0006');
});

test('runs reset to plain text after each link and start at 0', () => {
  const text = 'Ref B0TEST0005 and B0TEST0004.';
  const runs = L.formatRuns(text, L.findLinks(text));
  assert.deepStrictEqual(runs.map((r) => r.startIndex), [0, 4, 14, 19, 29]);
  assert.strictEqual(runs[1].format.link.uri, 'https://www.amazon.com/dp/B0TEST0005');
  assert.deepStrictEqual(runs[2].format, {});
});

test('a cell that starts with an ASIN has no empty run before it, and none after it at the end', () => {
  const runs = L.formatRuns('B0TEST0002', L.findLinks('B0TEST0002'));
  assert.deepStrictEqual(runs.map((r) => r.startIndex), [0]);
  assert.ok(runs[0].format.link);
});

test('not an ASIN: lowercase, wrong length, or glued to other letters', () => {
  assert.strictEqual(L.findLinks('b0g1sspkn2 B0G1SSPKN B0TEST0006X XB0TEST0006').length, 0);
});

test('the grid becomes one updateCells per cell with an ASIN; formulas and blanks are skipped', () => {
  const grid = [
    ['Title', '=HYPERLINK("#gid=1","Plan")', ''],
    ['Hebayy B0TEST0004', 'no asin here', 'ZICOTO B0TEST0005 and BIPEND B0TEST0003'],
  ];
  const {requests, cells, asins} = L.buildRequests(grid, {sheetId: 42, startRow: 61, startCol: 'A'});
  assert.strictEqual(requests.length, 2);
  assert.strictEqual(cells, 2);
  assert.strictEqual(asins, 3);
  const r = requests[1].updateCells;
  assert.deepStrictEqual(r.range, {sheetId: 42, startRowIndex: 61, endRowIndex: 62, startColumnIndex: 2, endColumnIndex: 3});
  assert.strictEqual(r.fields, 'userEnteredValue,textFormatRuns');
  assert.strictEqual(r.rows[0].values[0].userEnteredValue.stringValue, grid[1][2]);
});

test('an extra label is linked too, for the Ideas row', () => {
  const text = 'Hero B0TEST0006\nEvidence & screenshots';
  const links = L.findLinks(text, [{label: 'Evidence & screenshots', uri: '#gid=123'}]);
  assert.deepStrictEqual(links.map((l) => l.uri), ['https://www.amazon.com/dp/B0TEST0006', '#gid=123']);
  const a = L.parseArgs(['g.json', '--sheet-id', '0', '--link', 'Evidence & screenshots=#gid=123']);
  assert.deepStrictEqual(a.extra, [{label: 'Evidence & screenshots', uri: '#gid=123'}]);
});

test('column letters count from A = 0', () => {
  assert.strictEqual(L.colIndex('A'), 0);
  assert.strictEqual(L.colIndex('H'), 7);
  assert.strictEqual(L.colIndex('AB'), 27);
});

test('a sheet id is required', () => {
  assert.throws(() => L.buildRequests([['B0TEST0006']], {}), /sheetId/);
});
