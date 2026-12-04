#!/usr/bin/env node
// Turns every ASIN written on a research Sheet into a link to its Amazon listing.
//
// So a reader can click straight through to each listing to check it.
//
// Plain Node, no connector and no packages, so any agent with Node runs the same
// thing. It reads the same 2D grid of cell text that was written to the tab (what
// update_values / values.update was sent) and prints Google Sheets batchUpdate requests:
// one updateCells for each cell that names an ASIN, with a textFormatRuns entry linking
// each ASIN to https://www.amazon.com/dp/<ASIN>. Send the printed array as the `requests`
// of one spreadsheets.batchUpdate call (Claude Code: update_spreadsheet).
//
// Usage:
//   node scripts/asin-links.js <grid.json> --sheet-id <id> [--start-row 1] [--start-col A]
//        [--link "Evidence & screenshots=#gid=123"] [--out requests.json]
//
//   grid.json     a JSON array of rows, each an array of cell strings (empty strings for
//                 merged or blank cells). Cells starting with "=" are formulas and skipped.
//   --start-row   the sheet row of the grid's first row, counted from 1 (default 1)
//   --start-col   the column letter of the grid's first column (default A)
//   --link        also link this exact label to this address, in any cell that has it
//                 (repeatable). Used for the Ideas row's "Evidence & screenshots".
//
// Chat clients without Node: in the Sheet, select the ASIN in
// the cell, press Ctrl+K (Cmd+K on a Mac) and paste https://www.amazon.com/dp/<ASIN>.
'use strict';

const ASIN_RE = /\bB0[A-Z0-9]{8}\b/g;
const BLUE = {red: 0.067, green: 0.333, blue: 0.8}; // #1155CC, Sheets' own link colour

function colIndex(letters) {
  let n = 0;
  for (const ch of String(letters).toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function amazonUrl(asin) {
  return `https://www.amazon.com/dp/${asin}`;
}

// The links in one cell's text, in order, without overlaps: [{start, end, uri}].
function findLinks(text, extra = []) {
  const found = [];
  for (const m of String(text).matchAll(ASIN_RE)) found.push({start: m.index, end: m.index + m[0].length, uri: amazonUrl(m[0])});
  for (const {label, uri} of extra) {
    let at = text.indexOf(label);
    while (at !== -1) {
      found.push({start: at, end: at + label.length, uri});
      at = text.indexOf(label, at + label.length);
    }
  }
  found.sort((a, b) => a.start - b.start);
  const out = [];
  for (const l of found) if (!out.length || l.start >= out[out.length - 1].end) out.push(l);
  return out;
}

// Sheets textFormatRuns for one cell: plain from 0, a link run per link, plain again after it.
function formatRuns(text, links) {
  const runs = [];
  let at = 0;
  for (const l of links) {
    if (l.start > at || runs.length === 0) runs.push({startIndex: at, format: {}});
    runs.push({startIndex: l.start, format: {link: {uri: l.uri}, underline: true, foregroundColorStyle: {rgbColor: BLUE}}});
    at = l.end;
  }
  if (at < text.length) runs.push({startIndex: at, format: {}});
  // Sheets rejects two runs at the same index: keep the later one.
  return runs.filter((r, i) => i === runs.length - 1 || runs[i + 1].startIndex !== r.startIndex);
}

function buildRequests(grid, {sheetId, startRow = 1, startCol = 'A', extra = []} = {}) {
  if (sheetId === undefined || sheetId === null || sheetId === '') throw new Error('sheetId is required');
  const c0 = colIndex(startCol);
  const requests = [];
  let cells = 0;
  let asins = 0;
  grid.forEach((row, r) => {
    (row || []).forEach((cell, c) => {
      if (typeof cell !== 'string' || !cell || cell.startsWith('=')) return;
      const links = findLinks(cell, extra);
      if (!links.length) return;
      cells += 1;
      asins += links.filter((l) => l.uri.includes('amazon.com/dp/')).length;
      const rowIndex = startRow - 1 + r;
      const columnIndex = c0 + c;
      requests.push({
        updateCells: {
          range: {sheetId: Number(sheetId), startRowIndex: rowIndex, endRowIndex: rowIndex + 1, startColumnIndex: columnIndex, endColumnIndex: columnIndex + 1},
          rows: [{values: [{userEnteredValue: {stringValue: cell}, textFormatRuns: formatRuns(cell, links)}]}],
          fields: 'userEnteredValue,textFormatRuns',
        },
      });
    });
  });
  return {requests, cells, asins};
}

function parseArgs(argv) {
  const a = {extra: []};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--sheet-id') a.sheetId = argv[++i];
    else if (k === '--start-row') a.startRow = Number(argv[++i]);
    else if (k === '--start-col') a.startCol = argv[++i];
    else if (k === '--out') a.out = argv[++i];
    else if (k === '--link') {
      const v = argv[++i];
      const eq = v.lastIndexOf('=#') !== -1 ? v.lastIndexOf('=#') : v.indexOf('=http');
      if (eq < 1) throw new Error(`--link needs "label=address", got ${v}`);
      a.extra.push({label: v.slice(0, eq), uri: v.slice(eq + 1)});
    } else if (!a.file) a.file = k;
  }
  return a;
}

if (require.main === module) {
  const fs = require('fs');
  const a = parseArgs(process.argv.slice(2));
  if (!a.file || a.sheetId === undefined) {
    console.error('Usage: node scripts/asin-links.js <grid.json> --sheet-id <id> [--start-row 1] [--start-col A] [--link "label=address"] [--out requests.json]');
    process.exit(1);
  }
  const grid = JSON.parse(fs.readFileSync(a.file, 'utf8'));
  const {requests, cells, asins} = buildRequests(grid, a);
  const json = JSON.stringify(requests);
  if (a.out) fs.writeFileSync(a.out, json);
  else process.stdout.write(json + '\n');
  console.error(`${asins} ASIN link(s) in ${cells} cell(s), ${requests.length} request(s)${a.out ? ' written to ' + a.out : ''}.`);
}

module.exports = {ASIN_RE, amazonUrl, findLinks, formatRuns, buildRequests, colIndex, parseArgs};
