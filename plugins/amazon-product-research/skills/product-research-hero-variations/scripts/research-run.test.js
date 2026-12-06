// Tests for research-run.js. Run: node --test scripts/research-run.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const R = require('./research-run.js');

// A small made-up niche, so the tests do not depend on a saved run.
const weeks = (peakAt, peak, base = 1000, n = 56, last = '2026-11-07') => {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(new Date(last + 'T00:00:00Z').getTime() - i * 7 * 86400000).toISOString().slice(0, 10);
    out.push([d, peakAt.includes(d) ? peak : base]);
  }
  return out;
};
const comp = (brand, soldN, ratings, extra = {}) => ({brand, asin: 'B0' + brand.toUpperCase().padEnd(8, 'X').slice(0, 8), price: 9.99, avg90: 9.99, pack: 100, sold: soldN, ratings, options: 1, likeForLike: true, ...extra});
// A competitor family whose options were read: n colors that each show a badge of 100 a month.
const fam = (brand, n, extra = {}) => ({brand, name: brand + ' colors', variesBy: 'color', options: Array.from({length: n}, (_, i) => ({name: 'Color ' + (i + 1), sold: 100})), ...extra});
// The head term has 12,000 searches in 30 days (guide: up to 8), Alpha sells 4 colors on it, and every direction shows for it.
const newFamily = (over = {}) => ({
  run: {date: '2026-11-14', slug: 'test', product: 'Test stickers', start: {type: 'keyword', value: 'test stickers'}, kind: 'new family'},
  niche: {mainKeyword: 'test stickers', searches30d: 12000, weeklySearches: weeks([], 0)},
  families: [fam('Alpha', 4)],
  ours: {fbaFee: 3.0},
  competitors: [comp('Alpha', 2000, 5000, {options: 4, variesBy: 'color'}), comp('Beta', 400, 300, {options: 2, variesBy: 'color'}), comp('Gamma', 300, 120, {options: 3, variesBy: 'design'}), comp('Delta', 100, 80, {options: 4, variesBy: 'color'})],
  directions: [
    {id: 'a', name: 'Black', headTermFit: 'yes', references: [{asin: 'A1', brand: 'Alpha', sold: 2000, likeForLike: true, leadsFamily: true}, {asin: 'B1', brand: 'Beta', sold: 400, likeForLike: true}]},
    {id: 'b', name: 'White', headTermFit: 'yes', references: [{asin: 'A2', brand: 'Alpha', sold: 500, likeForLike: true}, {asin: 'G1', brand: 'Gamma', sold: 300, likeForLike: true}]},
    {id: 'c', name: 'Gold', headTermFit: 'yes', references: [{asin: 'D1', brand: 'Delta', sold: 100, likeForLike: true}]},
    {id: 'd', name: 'Purple', headTermFit: 'yes', references: [{asin: 'D2', brand: 'Delta', sold: null, likeForLike: true}]},
  ],
  order: {date: '2026-11-14'},
  ...over,
});

test('money: target landed cost and the clears / thin / fails words', () => {
  const S = R.DEFAULTS;
  // price 9.99: referral 1.4985, FBA 3.06 x 1.035 = 3.1671. Target = 9.99 x 0.70 - 1.4985 - 3.1671 = 2.3274
  const s = R.moneySums({ours: {price: 9.99, fbaFee: 3.06, landedCost: 1.5}, competitors: []}, S);
  assert.strictEqual(s.target, 2.33);
  assert.strictEqual(s.fba, 3.17);
  // margin = (9.99 - 1.4985 - 3.1671 - 1.5 - 0.999) / 9.99 = 28.28%
  assert.strictEqual(s.margin, 0.2828);
  assert.strictEqual(s.word, 'Clears');
  assert.strictEqual(R.moneySums({ours: {price: 9.99, fbaFee: 3.06, landedCost: 2.2}, competitors: []}, S).word, 'Thin');
  assert.strictEqual(R.moneySums({ours: {price: 9.99, fbaFee: 3.06, landedCost: 2.6}, competitors: []}, S).word, 'Fails');
  assert.strictEqual(R.moneySums({ours: {price: 9.99, fbaFee: 3.0}, competitors: []}, S).word, 'Unknown');
});

test('money: market price is the median like-for-like 90-day average, and the floor is $7.99 with $6.99 the lowest', () => {
  const S = R.DEFAULTS;
  const cs = [{avg90: 8, price: 20}, {avg90: 10}, {price: 12}, {avg90: 30, likeForLike: false}];
  assert.strictEqual(R.moneySums({ours: {fbaFee: 3}, competitors: cs}, S).marketPrice, 10);
  assert.strictEqual(R.moneySums({ours: {price: 7.99, fbaFee: 3}}, S).floor, 'ok');
  assert.strictEqual(R.moneySums({ours: {price: 7.49, fbaFee: 3}}, S).floor, 'low');
  assert.strictEqual(R.moneySums({ours: {price: 6.49, fbaFee: 3}}, S).floor, 'under');
});

test('money: a product with six months of sales is judged on its own ad share', () => {
  const S = R.DEFAULTS, ours = {price: 9.99, fbaFee: 3, landedCost: 1.5, adShare: 0.16};
  const young = R.moneySums({run: {date: '2026-11-14'}, ours: {...ours, firstSale: '2026-08-01'}}, S);
  const old = R.moneySums({run: {date: '2026-11-14'}, ours: {...ours, firstSale: '2026-01-01'}}, S);
  assert.strictEqual(young.judgedOn, 'placeholder');
  assert.strictEqual(old.judgedOn, 'own ad share');
  assert.ok(old.target < young.target);
});

test('competition level counts brands, not listings, and uses a brand\'s highest ratings count', () => {
  const S = R.DEFAULTS, lvl = cs => R.competitionLevel({competitors: cs}, S).level;
  assert.strictEqual(lvl([comp('A', 400, 100), comp('B', 300, 499), comp('C', 2000, 9000)]), 'Low');
  assert.strictEqual(lvl([comp('A', 400, 100), comp('C', 2000, 9000)]), 'Medium');
  assert.strictEqual(lvl([comp('A', 400, 800), comp('C', 2000, 9000)]), 'High');
  assert.strictEqual(lvl([comp('A', 200, 10)]), 'Small niche');
  // an established brand's newer listing does not make it a new brand
  assert.strictEqual(lvl([comp('C', 1000, 300), comp('C', 2000, 9000), comp('A', 400, 100)]), 'Medium');
});

test('timing: evergreen, on time, late and misses the peak', () => {
  const S = R.DEFAULTS, run = (w, date) => ({niche: {weeklySearches: w}, order: {date}});
  assert.strictEqual(R.timing(run(weeks([], 0), '2026-11-14'), S).status, 'Evergreen');
  const xmas = weeks(['2025-12-06', '2025-12-13', '2025-12-20'], 4000);
  const miss = R.timing(run(xmas, '2026-11-14'), S);
  assert.strictEqual(miss.status, 'Misses the peak');
  assert.strictEqual(miss.landing, '2027-02-12');           // 90 days
  assert.strictEqual(miss.ramp, '2026-12-05');              // last year's first peak week plus 364 days
  assert.strictEqual(miss.orderBy, '2026-08-06');           // ramp - 21 days - (90 + 10 for a Q4 landing)
  assert.strictEqual(R.timing(run(xmas, '2026-07-01'), S).status, 'On time');
  assert.strictEqual(R.timing(run(xmas, '2026-09-01'), S).status, 'Late');
  assert.strictEqual(R.timing(run(xmas, '2026-09-01'), S).landing, '2026-12-10');   // lands in Q4: 100 days
  assert.strictEqual(R.timing({order: {date: '2026-11-14'}, niche: {}}, S).status, 'Unknown');
});

test('verdicts: Go, Go on condition, Pilot, Hold, and an override keeps what the rules suggested', () => {
  const v = run => Object.fromEntries(R.compute(run).directions.map(d => [d.name, d.verdict]));
  // no cost yet: strong directions wait on the quote
  assert.deepStrictEqual(v(newFamily()), {Black: 'Go, on condition', White: 'Go, on condition', Gold: 'Pilot', Purple: 'Hold'});
  const withCost = newFamily({ours: {fbaFee: 3, landedCost: 1.5}});
  assert.deepStrictEqual(v(withCost), {Black: 'Go', White: 'Go', Gold: 'Pilot', Purple: 'Hold'});
  assert.strictEqual(v(newFamily({ours: {fbaFee: 3, landedCost: 4}})).Black, 'Hold');
  // an open blocking check turns a Go into Go on condition
  assert.strictEqual(v({...withCost, compliance: [{area: 'Skin contact', blocks: true, status: 'open'}]}).Black, 'Go, on condition');
  assert.strictEqual(v({...withCost, compliance: [{area: 'Skin contact', blocks: true, status: 'cleared'}]}).Black, 'Go');
  // a season-only direction that misses its peak is a Hold
  const seasonal = newFamily({ours: {fbaFee: 3, landedCost: 1.5}, niche: {weeklySearches: weeks(['2025-12-06', '2025-12-13'], 4000)}});
  seasonal.directions[0].sellsOnlyInSeason = true;
  assert.strictEqual(v(seasonal).Black, 'Hold');
  const over = newFamily(); over.directions[2].verdictOverride = 'Hold'; over.directions[2].overrideReason = 'Procurement dropped it.';
  const d = R.compute(over).directions[2];
  assert.strictEqual(d.verdict, 'Hold'); assert.strictEqual(d.suggested, 'Pilot'); assert.match(d.why, /rules suggested Pilot/);
});

test('head term fit: not checked is an open condition, and a direction that sells to another term leaves the family', () => {
  const withCost = newFamily({ours: {fbaFee: 3, landedCost: 1.5}});
  delete withCost.directions[0].headTermFit;                   // Black was never checked against the head term
  withCost.directions[1].headTermFit = 'no'; withCost.directions[1].sellsTo = 'white stickers'; withCost.directions[1].fitEvidence = 'Its references rank 1 and 3 for "white stickers" and are not on page one here';
  const r = R.compute(withCost), [black, white] = r.directions;
  assert.strictEqual(black.verdict, 'Go, on condition');
  assert.match(black.why, /Open check first: show that a listing of this design is on page one for the head term "test stickers"\./);
  assert.strictEqual(white.verdict, 'Outside this family');
  assert.match(white.why, /it sells to "white stickers"\. Its references rank 1 and 3 .* here\. It is not a variation of this family\. Research it as its own listing \(on its own evidence the rules gave Go\)\./);
  // White takes no place in the plan. Gold is shown to fit and Black is not checked, but since 3 Dec 2026 a design that sells
  // now comes first and the hero comes only from one: Black (two brands) sells now, Gold (one brand at 100) is not proven yet.
  const e = r.plan.endState;
  assert.deepStrictEqual(r.plan.variations.map(v => v.name), ['Black', 'Gold']);
  assert.deepStrictEqual(r.directions.map(d => d.stage), ['Selling now', 'Selling now', 'Not proven yet', 'Not proven yet']);
  assert.ok(!e.slots.some(x => x.name === 'White'));
  assert.deepStrictEqual(e.outside, [{name: 'White', sellsTo: 'white stickers', evidence: 'Its references rank 1 and 3 for "white stickers" and are not on page one here'}]);
  assert.strictEqual(e.unchecked, 1);
  const md = R.render(withCost, r);
  assert.match(md, /\*\*Not yet shown to sell to the head term: Black\.\*\*/);
  assert.match(md, /\*\*Outside this family\.\*\* White sells to "white stickers", not to the head term\. Its references .* here\. It takes no place here: research it as its own listing\./);
  // candidates: one that sells to another term is outside, one shown to fit comes before one not checked
  const c = newFamily({endState: {target: 6, targetWhy: 'test', candidates: [{name: 'Rose'}, {name: 'Teal', headTermFit: 'yes', fitEvidence: 'Alpha Teal is #4'}, {name: 'Mint', headTermFit: 'no', sellsTo: 'mint stickers'}]}});
  const ce = R.compute(c).plan.endState;
  assert.deepStrictEqual(ce.slots.map(x => x.name), ['Black', 'White', 'Gold', 'Teal', 'Rose', 'Open place']);
  assert.strictEqual(ce.slots[3].headTerm, 'Yes: Alpha Teal is #4');
  assert.strictEqual(ce.slots[4].headTerm, 'Not checked yet');
  assert.deepStrictEqual(ce.outside.map(x => x.name), ['Mint']);
});

test('end state number: the head term\'s search volume sets the most, and what sells on it sets the number', () => {
  const up = n => R.headTerm({niche: {mainKeyword: 'x', searches30d: n}}, R.DEFAULTS).upTo;
  assert.deepStrictEqual([900, 3000, 8291, 27334, 61569, 200000, 471795].map(up), [2, 4, 8, 12, 12, 16, 20]);
  assert.strictEqual(up(null), 8);                             // no volume recorded: the fallback ceiling
  assert.strictEqual(R.headTerm({niche: {searches30d: 8291}}, R.DEFAULTS).band, '5,000 to 20,000 searches');
  assert.strictEqual(R.headTerm({niche: {searches30d: 500000}}, R.DEFAULTS).band, '250,000 searches or more');
  // options that sell: a family that varies by count is one design, an option under 50 a month does not count, a family off the head term is left out
  const fams = [fam('Alpha', 3), {brand: 'Alpha', variesBy: 'count', options: [{sold: 900}, {sold: 300}]}, {brand: 'Alpha', variesBy: 'theme', options: [{sold: 400}, {sold: null}]}, fam('Alpha', 5, {headTermFit: 'no'}), fam('Beta', 4)];
  assert.deepStrictEqual(R.provenOnHeadTerm({families: fams}, R.DEFAULTS), {brand: 'Alpha', selling: 5, families: 3, read: 7});
  assert.strictEqual(R.provenOnHeadTerm({}, R.DEFAULTS), null);
  // a brand sells 12 colors, but a head term of 3,000 searches is planned for 4 at most
  const small = newFamily({niche: {mainKeyword: 'test stickers', searches30d: 3000, weeklySearches: weeks([], 0)}, families: [fam('Alpha', 12)]});
  assert.strictEqual(R.compute(small).plan.endState.target, 4);
  // the same family on a head term of 300,000 searches: 12, because that is what is shown to sell
  const big = newFamily({niche: {mainKeyword: 'test stickers', searches30d: 300000, weeklySearches: weeks([], 0)}, families: [fam('Alpha', 12)]});
  assert.strictEqual(R.compute(big).plan.endState.target, 12);
  // no family's option sales were read: the number rests on the directions that passed, and the record says so
  const unread = R.compute(newFamily({families: []})).plan.endState;
  assert.strictEqual(unread.target, 3);
  assert.match(unread.why, /No competitor family's option sales were read \(Alpha lists 4 design or color options, but which of them sell is not known\)\./);
  // no search volume recorded
  const blind = R.compute(newFamily({niche: {mainKeyword: 'test stickers', weeklySearches: weeks([], 0)}, families: [fam('Alpha', 12)]})).plan.endState;
  assert.strictEqual(blind.target, 8);
  assert.match(blind.why, /has no search volume recorded/);
  // the researcher's own number is kept, and the record says when it is above the guide
  const over = R.compute(newFamily({endState: {target: 10, targetWhy: 'the team read ten selling designs'}})).plan.endState;
  assert.strictEqual(over.target, 10); assert.strictEqual(over.suggested, 4);
  assert.match(over.why, /The researcher set 10 for this run: the team read ten selling designs\. That is above the guide of 8\./);
});

test('entry plan, new family: count, hero by evidence, hero 500 and 200 for each other variation', () => {
  const run = newFamily(); run.competitors[2].sold = 200;
  const r = R.compute(run);
  // families carry a median of 3.5 options, recent entrants (Beta, Gamma, Delta) a median of 3: halfway 3.25, so 3
  assert.strictEqual(r.plan.count, 3);
  assert.strictEqual(r.plan.hero.name, 'Black');             // two brands and the best seller inside a family
  assert.deepStrictEqual(r.plan.variations.map(x => [x.name, x.role, x.units]), [['Black', 'hero', 500], ['White', 'option', 200], ['Gold', 'option', 200]]);
  assert.strictEqual(r.plan.totalUnits, 900);
  // hero base = median recent entrant (400, 200, 100) = 200, low = 100, four months at the low rate = 400, so 500
  assert.strictEqual(r.plan.variations[0].base, 200);
  assert.strictEqual(r.plan.variations[0].low, 100);
  assert.strictEqual(r.plan.variations[1].base, 68);         // 200 x 0.34
  assert.strictEqual(r.plan.variations[1].low, 23);          // 100 x 0.23
  // with entrants at 400, 300, 100 the low rate is 150 a month and four months is 600
  assert.strictEqual(R.compute(newFamily()).plan.variations[0].units, 600);
  assert.deepStrictEqual(r.plan.notOrdered, []);
  // a direction that sells only in season is never the hero while an all-year one passed
  const seasonal = newFamily(); seasonal.directions[0].sellsOnlyInSeason = true;
  assert.strictEqual(R.compute(seasonal).plan.hero.name, 'White');
  assert.strictEqual(r.plan.cash, Math.round(900 * r.sums.target));
});

test('entry plan, new family: the hero order grows to four months of the low rate, is capped at 1,000, and drops to 300 when slow', () => {
  const big = newFamily(); big.competitors[1].sold = 600; big.competitors[2].sold = 500; big.competitors[3].sold = 400;   // median 500, low 250, four months 1,000
  assert.strictEqual(R.compute(big).plan.variations[0].units, 1000);
  big.competitors[3].sold = 300;                                                                                          // median 500 still
  big.competitors[2].sold = 450;                                                                                          // median 450, low 225, four months 900
  assert.strictEqual(R.compute(big).plan.variations[0].units, 900);
  const huge = newFamily(); huge.competitors.forEach(c => { if (c.ratings < 500) c.sold = 900; });                         // low 450, four months 1,800
  const h = R.compute(huge).plan.variations[0];
  assert.strictEqual(h.units, 1000); assert.match(h.note, /the owner's OK/);
  const slow = newFamily(); slow.competitors.forEach(c => { if (c.ratings < 500) c.sold = 100; });                         // low 50: 500 is 10 months
  const s = R.compute(slow);
  assert.strictEqual(s.plan.variations[0].units, 300);
  // an option would sell 100 x 0.34 x 6 = 204 in 180 days: still worth 200
  assert.strictEqual(s.plan.count, 3);
  const tiny = newFamily(); tiny.competitors.forEach(c => { if (c.ratings < 500) c.sold = 50; });                          // option 50 x 0.34 x 6 = 102
  assert.strictEqual(R.compute(tiny).plan.count, 1);
});

test('entry plan, new options for an existing product: the existing pack stays the hero and each new option takes 200', () => {
  const run = newFamily({run: {date: '2026-11-14', slug: 't', product: 'T', kind: 'new options for an existing product'}, ours: {name: 'Our pack', fbaFee: 3, landedCost: 1.5, options: 1, unitsPerMonth: 247, sold: 300}});
  const p = R.compute(run).plan;
  assert.strictEqual(p.existing, true);
  assert.strictEqual(p.hero.existing, true);
  assert.strictEqual(p.count, 3);                              // up to three in one launch, and three passed
  assert.ok(p.variations.every(x => x.role === 'option' && x.units === 200));
  assert.strictEqual(p.variations[0].base, 84);                // 247 x 0.34
  assert.strictEqual(p.variations[0].low, 57);                 // 247 x 0.23
  assert.strictEqual(p.variations[0].netNew, 63);              // reference sells more than we do: 25% assumed moved
  const gold = p.variations.find(x => x.name === 'Gold');
  assert.strictEqual(gold.netNew, 42);                         // reference sells no more than we do: 50% assumed moved
  // the end state here is 4 (Alpha sells four colors on the head term; one live and three passed), so the three new options complete it in one launch
  assert.strictEqual(p.endState.target, 4);
  assert.deepStrictEqual(p.endState.slots.map(x => x.stage), ['Live', 'Next launch', 'Next launch', 'Next launch']);
  // a family already at its end state orders nothing, and the directions that passed are listed as beyond it
  const full = newFamily({settings: {endState: {max: 4}}, run: {date: '2026-11-14', slug: 't', product: 'T', kind: 'new options for an existing product'}, ours: {fbaFee: 3, options: 4, unitsPerMonth: 100}});
  const f = R.compute(full).plan;
  assert.strictEqual(f.count, 0);
  assert.deepStrictEqual(f.endState.beyond, ['Black', 'White', 'Gold']);
  assert.strictEqual(f.recommendation.verdict, 'Hold');
  // a family below its end state adds at most three options in one launch
  const wide = newFamily({run: {date: '2026-11-14', slug: 't', product: 'T', kind: 'new options for an existing product'}, ours: {fbaFee: 3, options: 2, unitsPerMonth: 100}});
  wide.families = [fam('Alpha', 12)];
  wide.directions.push({id: 'e', name: 'Silver', headTermFit: 'yes', references: [{asin: 'A3', brand: 'Alpha', sold: 400, likeForLike: true}, {asin: 'B2', brand: 'Beta', sold: 300, likeForLike: true}]});
  const w = R.compute(wide).plan;
  assert.strictEqual(w.count, 3);
  assert.strictEqual(w.endState.target, 8);
  assert.strictEqual(w.endState.slots.find(x => x.name === 'Gold').stage, 'Second launch from now');
});

test('first launch: one to three variations, two when the rule would give one and two directions passed', () => {
  assert.deepStrictEqual(R.DEFAULTS.variations, {min: 2, max: 3, fallback: 2});
  const wide = newFamily(); wide.competitors.forEach(c => { c.options = 9; });                // every family carries nine options
  assert.strictEqual(R.compute(wide).plan.count, 3);                                         // still three at most in a first launch
  const single = newFamily(); single.competitors.forEach(c => { c.options = 1; });           // rivals are single listings: halfway is 1
  assert.strictEqual(R.compute(single).plan.count, 2);                                       // a hero plus one variation
  const one = newFamily(); one.directions = one.directions.slice(0, 1);
  assert.strictEqual(R.compute(one).plan.count, 1);                                          // never more than the directions that passed
});

test('end state: the target, the places and the launches that reach it', () => {
  // Alpha sells 4 colors on the head term and 3 directions passed: the end state is 4 (the guide allows up to 8)
  const base = R.compute(newFamily()).plan.endState;
  assert.strictEqual(base.target, 4);
  assert.strictEqual(base.benchmark.brand, 'Alpha');
  assert.deepStrictEqual(base.slots.map(x => [x.name, x.stage]), [['Black', 'Launch 1'], ['White', 'Launch 1'], ['Gold', 'Launch 1'], ['Open place', 'Launch 2']]);
  // a brand with 12 selling colors on a head term of 12,000 searches: 8 at most. A named candidate takes the first later place, the rest stay open
  const run = newFamily(); run.families = [fam('Alpha', 12)];
  run.endState = {candidates: [{name: 'Rose', evidence: 'Alpha sells it'}, {name: '', evidence: ''}]};
  const r = R.compute(run), e = r.plan.endState;
  assert.strictEqual(e.target, 8);
  assert.strictEqual(e.slots.length, 8);
  assert.deepStrictEqual(e.launches.map(l => [l.label, l.names.length, l.units]), [['Launch 1', 3, 1000], ['Launch 2', 3, 600], ['Launch 3', 2, 400]]);
  assert.match(e.slots[3].status, /^Candidate, not researched yet/);
  assert.strictEqual(e.slots[4].open, true);
  // each later launch is ordered after 40 days of sales from the one before, and lands 90 days later (10 more in October to December)
  assert.strictEqual(R.DEFAULTS.endState.readDays, 40);
  assert.deepStrictEqual(e.launches.map(l => [l.order, l.landing]), [['2026-11-14', '2027-02-12'], ['2027-03-24', '2027-06-22'], ['2027-08-01', '2027-11-09']]);
  assert.strictEqual(e.reached, '2027-11-09');
  // options that differ only by pack size are one design, and two listings of one family are counted once
  const packs = newFamily(); packs.competitors[0] = comp('Alpha', 2000, 5000, {options: 6, variesBy: 'pack size'});
  assert.strictEqual(R.matureBenchmark(packs, R.DEFAULTS).top.designs, 1);
  const listed = newFamily(); listed.competitors[0].family = 'P1'; listed.competitors.push(comp('Alpha', 900, 800, {asin: 'B0ALPHA2', options: 4, variesBy: 'color', family: 'P1'}));
  assert.strictEqual(R.matureBenchmark(listed, R.DEFAULTS).top.designs, 4);
  listed.competitors[4].family = 'P2';
  assert.strictEqual(R.matureBenchmark(listed, R.DEFAULTS).top.designs, 8);
  // the run can set its own end state, with the reason
  const set = R.compute(newFamily({endState: {target: 5, targetWhy: 'the owner asked for five'}})).plan.endState;
  assert.strictEqual(set.target, 5); assert.strictEqual(set.fromRule, 4); assert.match(set.why, /The researcher set 5 for this run: the owner asked for five\./);
  // a Pilot left for a later launch says it is ordered only when the evidence firms up
  const two = newFamily(); two.competitors.forEach(c => { c.options = 1; }); two.competitors[0].options = 6; two.competitors[0].variesBy = 'color';
  const t = R.compute(two).plan;
  assert.strictEqual(t.count, 2);
  assert.match(t.endState.slots.find(x => x.name === 'Gold').status, /^Pilot: order it only when/);
  assert.strictEqual(t.endState.slots.find(x => x.name === 'Gold').stage, 'Launch 2');
});

test('the record opens with the launch plan at a glance, before the entry plan', () => {
  const run = newFamily(); run.families = [fam('Alpha', 12)];
  const md = R.render(run, R.compute(run));
  // the head term opens the plan, before the recommendation
  assert.ok(md.includes('**Head term: "test stickers", 12,000 searches in 30 days** (SoldScope, to 7 Nov 2026). It is the search term the family is built to rank for.'));
  assert.ok(md.indexOf('**Head term:') > md.indexOf('## Launch plan at a glance') && md.indexOf('**Head term:') < md.indexOf('**Recommendation:'));
  assert.ok(md.indexOf('## Launch plan at a glance') > 0 && md.indexOf('## Launch plan at a glance') < md.indexOf('## Entry plan'));
  assert.match(md, /\*\*Recommendation: Go, on condition\.\*\*/);
  assert.match(md, /\*\*End state: 8 variations in one family, all selling to the head term\.\*\* The head term "test stickers" has 12,000 searches in 30 days\. The starting guide for 5,000 to 20,000 searches is up to 8 variations\. Alpha has the most options selling on it: 12 design or color options with a badge of 50\+ a month \(12 options read in 1 family\)\. 3 directions passed here, each shown to sell to the head term\. The suggested number is the larger of those two, no more than the guide: 8\./);
  assert.match(md, /\*\*First launch: 3 variations, 1,000 packs\.\*\* Black \(the hero variation, the only one advertised, 600 packs\); White \(variation, 200 packs\); Gold \(variation, 200 packs\)\./);
  assert.ok(md.includes('| 1 | Black | Launch 1 | Hero, advertised | Selling now | Go, on condition | Yes | 600 | 14 Nov 2026 | 12 Feb 2027 | Sold by 2 brands, best 2,000+ a month |'));
  assert.ok(md.includes('| 8 | Open place | Launch 3 | Variation |  | Open: choose it from what sells to the head term once the family is live | To be shown when it is chosen | 200 | 1 Aug 2027 | 9 Nov 2027 |  |'));
  assert.match(md, /\*\*What opens each later launch \(starting rules\)\.\*\* The launch before it has at least 40 days of sales\. Every variation in it has been shown to sell to the head term\./);
  assert.ok(md.includes('`profit-check` passes on the real landed cost'));
  assert.ok(!/undefined|NaN|null/.test(md));
});

test('compliance words raise a check, and a recorded area is marked as recorded', () => {
  const run = {ours: {name: 'Temporary tattoos for kids', claims: ['waterproof']}, directions: [{name: 'Bible verse cards', what: 'NIV verses'}], niche: {mainKeyword: 'kids tattoos'}, compliance: [{area: 'Skin contact'}]};
  const t = Object.fromEntries(R.complianceTriggers(run).map(x => [x.area, x]));
  assert.deepStrictEqual(Object.keys(t).sort(), ['Bible text', "Children's product", 'Claims that need evidence', 'Skin contact']);
  assert.strictEqual(t['Skin contact'].recorded, true);
  assert.strictEqual(t['Skin contact'].blocks, true);
  assert.strictEqual(t['Bible text'].recorded, false);
  assert.deepStrictEqual(R.complianceTriggers({ours: {name: 'Kraft gift tags'}}), []);
});

test('keywords are sorted by searches and a competitor brand term is marked', () => {
  const k = R.markKeywords({niche: {mainKeyword: 'Planner Stickers'}, competitors: [{brand: 'ZICOTO'}, {brand: 'Mr'}], keywords: [{keyword: 'planner stickers', searches: 100}, {keyword: 'zicoto planner stickers', searches: 900}, {keyword: 'mr pen stickers', searches: 50}]});
  assert.deepStrictEqual(k.map(x => x.keyword), ['zicoto planner stickers', 'planner stickers', 'mr pen stickers']);
  assert.match(k[0].mark, /brand term \(zicoto\)/);
  assert.match(k[1].mark, /^the head term/);
  assert.strictEqual(k[2].mark, '');                           // brand names under four letters are not matched
});

test('how rivals enter and how sales split inside a family', () => {
  const p = R.entryPattern({competitors: newFamily().competitors, families: [{options: [{sold: 300}, {sold: 100}, {sold: null}]}, {options: [{sold: 400}, {sold: 200}]}]}, R.DEFAULTS);
  assert.strictEqual(p.medianOptions, 3.5);
  assert.strictEqual(p.entrantMedianOptions, 3);
  assert.strictEqual(p.splitOptions, 3);
  assert.strictEqual(p.splitNoBadge, 1);
  assert.strictEqual(p.splitMedianShare, 0.33);
  assert.deepStrictEqual(p.variesBy, {color: 3, design: 1});
});

test('the record renders every section and the index is rewritten between its markers', () => {
  const run = newFamily({keywords: [{keyword: 'test stickers', searches: 12000, source: 'SoldScope', asOf: '14 Nov 2026'}], compliance: [{area: 'Claims that need evidence', flag: 'Waterproof', owner: 'Procurement'}]});
  const md = R.render(run, R.compute(run));
  for (const h of ['## Launch plan at a glance', '## Entry plan', '## Verdict for each direction', '## Launch timing (estimate)', '## Price and target landed cost', '## Competitors', '## Compliance and rights', '## Hand-off for Growth and PPC', '## Outcome (fill in after launch)']) assert.ok(md.includes(h), h);
  assert.match(md, /\*\*How many variations: 3\.\*\*/);
  assert.match(md, /\*\*Hero: Black\.\*\*/);
  assert.match(md, /```text\nB0ALPHAXXX,B0BETAXXXX,B0GAMMAXXX,B0DELTAXXX\n```/);
  assert.ok(!/undefined|NaN|null/.test(md), 'no undefined, NaN or null in the record');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runs-'));
  fs.writeFileSync(path.join(dir, '2026-11-14-test.json'), JSON.stringify(run));
  fs.writeFileSync(path.join(dir, 'README.md'), 'Before\n<!-- runs:start -->\nSTALE ROW\n<!-- runs:end -->\nAfter\n');
  assert.strictEqual(R.refreshIndex(dir), true);
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8');
  assert.match(readme, /^Before\n<!-- runs:start -->\n\| Date \|/);
  assert.match(readme, /\| 2026-11-14 \| \[Test stickers\]\(2026-11-14-test\.md\) \| not written \| "test stickers" \| 3 \| Black \| 600 \+ 200 \+ 200 \| 4 in 2 launches \|/);
  assert.ok(readme.endsWith('<!-- runs:end -->\nAfter\n') && !readme.includes('STALE ROW'));
  fs.rmSync(dir, {recursive: true});
});

test('the record leads with the Google Sheet link, or says why the run is not in the Sheet', () => {
  const url = 'https://docs.google.com/spreadsheets/d/TEST/edit#gid=5';
  const withSheet = newFamily();
  withSheet.run.sheet = {url, tab: 'Test Stickers Evidence', range: 'A1:F60'};
  const md = R.render(withSheet, R.compute(withSheet));
  assert.ok(md.includes(`**Google Sheet (read this first): [Test Stickers Evidence](${url}), A1:F60.**`));
  assert.ok(md.indexOf('Google Sheet (read this first)') < md.indexOf('## Entry plan'), 'the Sheet link comes before the plan');
  const noSheet = newFamily();
  assert.match(R.render(noSheet, R.compute(noSheet)), /\*\*Not in the Google Sheet\.\*\* No reason was recorded\./);
  noSheet.run.sheet = {note: 'Read-only draft, asked for by the researcher.'};
  assert.match(R.render(noSheet, R.compute(noSheet)), /\*\*Not in the Google Sheet\.\*\* Read-only draft, asked for by the researcher\./);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runs-'));
  fs.writeFileSync(path.join(dir, '2026-11-14-test.json'), JSON.stringify(withSheet));
  fs.writeFileSync(path.join(dir, 'README.md'), '<!-- runs:start -->\n<!-- runs:end -->\n');
  R.refreshIndex(dir);
  assert.ok(fs.readFileSync(path.join(dir, 'README.md'), 'utf8').includes(`| [Test Stickers Evidence](${url}) | "test stickers" |`));
  fs.rmSync(dir, {recursive: true});
});

test('a blank or half-filled run file computes without throwing', () => {
  assert.doesNotThrow(() => R.render(R.TEMPLATE, R.compute(R.TEMPLATE)));
  assert.strictEqual(R.compute(R.TEMPLATE).time.status, 'Unknown');
  assert.doesNotThrow(() => R.render({run: {}}, R.compute({run: {}})));
});

test('what the leaders make a year: each brand\'s listings added together, badge times price times 12', () => {
  // without run.leaders the listings in the comparison are grouped by brand
  const base = R.compute(newFamily()).leaders;
  assert.strictEqual(base.complete, false);
  assert.deepStrictEqual(base.brands.map(b => [b.brand, b.count, b.units, b.year]), [['Alpha', 1, 2000, 239760], ['Beta', 1, 400, 47952], ['Gamma', 1, 300, 35964], ['Delta', 1, 100, 11988]]);
  assert.strictEqual(base.total, 335664);
  // the top three, the average a brand and, beside it, the median
  assert.deepStrictEqual([base.top.map(b => b.brand), base.average, base.median, base.topShare], [['Alpha', 'Beta', 'Gamma'], 83916, 41958, 0.96]);
  // run.leaders lists every listing a brand has on the head term; a listing with no badge or no price is left out, a repeated ASIN counts once
  const run = newFamily({leaders: {asOf: '2026-11-15', source: 'Keepa, 15 Nov 2026', middle: 'A middle place is worth about $60k a year', notCounted: 'Not counted: Delta', brands: [
    {brand: 'Beta', listings: [{asin: 'B1', name: 'black', price: 10, sold: 400}]},
    {brand: 'Alpha', note: 'Two colors', listings: [{asin: 'A1', name: 'black', price: 9.99, sold: 2000}, {asin: 'A2', name: 'white', price: 12, sold: 500}, {asin: 'A2', name: 'white again', price: 12, sold: 500}, {asin: 'A3', name: 'gold', price: 12, sold: null}, {asin: 'A4', name: 'no price', sold: 300}]},
  ]}});
  const r = R.compute(run), ld = r.leaders;
  assert.strictEqual(ld.complete, true);
  assert.deepStrictEqual(ld.brands.map(b => [b.brand, b.count, b.units, b.year, b.share]), [['Alpha', 2, 2500, 311760, 0.87], ['Beta', 1, 400, 48000, 0.13]]);
  assert.deepStrictEqual([ld.brands[0].best.asin, ld.brands[0].priceLow, ld.brands[0].priceHigh], ['A1', 9.99, 12]);
  assert.deepStrictEqual([ld.total, ld.units, ld.count], [359760, 2900, 3]);
  const md = R.render(run, r);
  // it sits in the launch plan at a glance, straight after the head term, and has its own section
  assert.ok(md.indexOf('**Head term:') < md.indexOf('**What the leaders make: about $360k a year across the 2 brands read') && md.indexOf('**What the leaders make:') < md.indexOf('**Recommendation:'));
  assert.match(md, /across the 2 brands read, at today's rate, an average of about \$180k a brand\.\*\* The top two: Alpha about \$312k from 2 listings \(its best listing, black \[A1\]\(https:\/\/www\.amazon\.com\/dp\/A1\), about \$240k\) and Beta about \$48k from 1 listing\. A middle place is worth about \$60k a year\. This is revenue before Amazon's fees, product cost and ads, not profit/);
  assert.match(md, /\| \*\*Average a brand\*\* \| \| 1,450\+ \| \*\*\$180k\*\* \| \| The total divided by the 2 brands\. \|/);
  assert.match(md, /## What the leaders make a year/);
  assert.match(md, /\| Alpha \| 2, \$9\.99 to \$12\.00 \| 2,500\+ \| \*\*\$312k\*\* \| 87% \|/);
  assert.match(md, /\| \*\*All 2 brands\*\* \| 3 \| 2,900\+ \| \*\*\$360k\*\* \| \| Not counted: Delta \|/);
  // the comparison table carries each listing's own yearly revenue beside its badge
  assert.match(md, /\| 2,000\+, \$240k a year \|/);
  // a comparison-only figure says so
  assert.match(R.render(newFamily(), R.compute(newFamily())), /across the 4 brands in the comparison, at today's rate, an average of about \$84k a brand\.\*\* The top three: Alpha about \$240k from 1 listing, Beta about \$48k from 1 listing and Gamma about \$36k from 1 listing\. The leader pulls the average up: half of the 4 brands make under about \$42k\..*Only the listings in the comparison are counted/);
  // nothing to count: no line and no section
  const none = newFamily({competitors: []}), mdNone = R.render(none, R.compute(none));
  assert.ok(!mdNone.includes('What the leaders make'));
});

test('an established brand\'s new listing is not a recent entrant', () => {
  const run = newFamily(); run.competitors.push(comp('Alpha', 1000, 200, {options: 1}));   // Alpha also has a 5,000-rating listing
  const base = R.compute(newFamily()), withNew = R.compute(run);
  assert.strictEqual(withNew.pattern.entrants, base.pattern.entrants);
  assert.strictEqual(withNew.plan.variations[0].base, base.plan.variations[0].base);
});

// A few pack and price options with a higher-priced one, a variation priced close to the best seller
// of its kind, and the listing points ranked.
const lead = {brand: 'Alpha', name: 'black 200', asin: 'A1', price: 7.99, pack: 200, sold: 2000};
const holo = {brand: 'Alpha', name: 'white 300', asin: 'A2', price: 13.99, pack: 300, sold: 500};
const withOffer = (over = {}, ours = {}) => newFamily({
  ours: {fbaFee: 2.86, price: 9.99, pack: 300, piece: 'sticker', ...ours},
  offer: {why: 'The aim is a higher-priced product.', hero: 'Black, the only one advertised.', variationsLead: 'Vary by color.', variations: [{name: 'White', text: 'Close to Alpha.'}], options: [
    {id: 'A', for: 'hero', pack: 200, price: 8.99, near: lead, evidence: 'The brief.', needs: '50 designs'},
    {id: 'C', for: 'hero', pack: 300, price: 9.99, role: 'premium', recommended: true, near: lead, evidence: 'The premium one.', needs: '150 designs'},
    {id: 'W1', for: 'White', pack: 300, price: 12.99, recommended: true, near: holo},
    {id: 'W2', for: 'White', pack: 300, price: 9.99, near: holo},
  ], ...over},
});

test('pack and price: each option is costed at two ad shares and set against the best seller of its kind', () => {
  const r = R.compute(withOffer()), o = Object.fromEntries(r.offer.options.map(x => [x.id, x]));
  assert.strictEqual(r.offer.present, true);
  assert.deepStrictEqual(r.offer.hero.map(x => x.id), ['A', 'C']);
  assert.strictEqual(r.offer.recommended.id, 'C');
  // price x (1 - 20% - ads) - 15% referral - $2.86 x 1.035
  assert.deepStrictEqual([o.A.target, o.A.targetClears, o.A.targetMoreAds, o.A.kept, o.A.cents], [1.98, 1.71, 1.53, 4.68, 4.5]);
  assert.deepStrictEqual([o.C.target, o.C.targetClears, o.C.targetMoreAds, o.C.kept, o.C.cents], [2.53, 2.23, 2.03, 5.53, 3.3]);
  assert.deepStrictEqual([o.W1.target, o.W1.kept], [4.18, 8.08]);
  // more than 15% from the best seller of its kind is flagged, under or over
  assert.deepStrictEqual([o.A.far, o.C.far, o.W1.far, o.W2.far], [null, 'over', null, 'under']);
  assert.strictEqual(o.C.gap, 0.25);
  assert.ok(r.offer.notes.some(n => /Recommended option C for the hero is 25% over Alpha's \$7\.99/.test(n)));
  assert.deepStrictEqual(r.offer.variations.map(g => [g.name, g.recommended.id]), [['White', 'W1']]);
});

test('pack and price: the order cost and the quote line follow the recommended options', () => {
  const r = R.compute(withOffer());
  const expected = Math.round(r.plan.variations.reduce((a, v) => a + v.units * (v.role === 'hero' ? 2.53 : v.name === 'White' ? 4.18 : r.sums.target), 0));
  assert.strictEqual(r.plan.cash, expected);
  assert.match(r.plan.cashBasis, /the cost targets of the recommended pack and price options \(\$2\.53 for Black/);
  assert.match(r.directions.find(d => d.name === 'Black').why, /the quote must land at \$2\.53 a pack or less at \$9\.99 for 300/);
  assert.match(r.directions.find(d => d.name === 'White').why, /the quote must land at \$4\.18 a pack or less at \$12\.99 for 300/);
  const md = R.render(withOffer(), r);
  assert.match(md, /\*\*Pack and price: 2 options for the hero\. Recommended: C, 300 stickers at \$9\.99, the premium option\.\*\* The aim is a higher-priced product\./);
  assert.match(md, /\| \*\*C \(recommended\)\*\* \| 300 stickers at \$9\.99 \| 3\.3¢ \| \$2\.53, or \$2\.03 if ads take 15% of sales \| \$5\.53 \| 150 designs \| The premium one\. \|/);
  assert.match(md, /\*\*The hero\.\*\* Black, the only one advertised\./);
  assert.match(md, /\*\*The variations\.\*\* Vary by color\.\n\n- \*\*White\.\*\* Close to Alpha\./);
  // every variation gets its own recommended count and price
  assert.match(md, /\| White \| \*\*300 stickers at \$12\.99\*\* \| 4\.3¢ \| Alpha white 300 \[A2\]\(https:\/\/www\.amazon\.com\/dp\/A2\) 300 at \$13\.99, 500\+ a month \| \$4\.18 \| 300 stickers at \$9\.99 \|/);
  assert.match(md, /## Pack and price: what the market shows, and the options/);
  assert.ok(md.indexOf('**Pack and price:') > md.indexOf('**Recommendation:') && md.indexOf('**Pack and price:') < md.indexOf('**End state:'));
});

test('pack and price: a run without options, with one option, or with run.ours on another option says so', () => {
  const none = R.compute(newFamily());
  assert.strictEqual(none.offer.present, false);
  assert.match(none.offer.notes[0], /not recorded/);
  assert.ok(!R.render(newFamily(), none).includes('**Pack and price:'));
  const one = R.compute(withOffer({options: [{id: 'A', pack: 200, price: 8.99}]}));
  assert.ok(one.offer.notes.some(n => /Only 1 pack and price option for the hero/.test(n)));
  assert.ok(one.offer.notes.some(n => /No hero option is marked recommended/.test(n)));
  const other = R.compute(withOffer({}, {price: 8.99, pack: 200}));
  assert.ok(other.offer.notes.some(n => /run\.ours is \$8\.99 for 200, not the recommended option C \(\$9\.99 for 300\)/.test(n)));
});

test('pack and price: a variation that passed with no count and price of its own is named', () => {
  const full = R.compute(withOffer());
  const passed = full.directions.filter(d => /^(Go|Pilot)/.test(d.verdict) && !d.outside && d.name !== full.plan.hero.name).map(d => d.name);
  assert.ok(passed.includes('White'));
  assert.ok(!full.offer.notes.some(n => /for White/.test(n)));
  const heroOnly = R.compute(withOffer({options: [{id: 'A', pack: 200, price: 8.99}, {id: 'C', pack: 300, price: 9.99, recommended: true}]}));
  assert.ok(heroOnly.offer.notes.some(n => /No pack and price option for White: recommend how many pieces and what price for each variation/.test(n)));
  const unmarked = R.compute(withOffer({options: [{id: 'A', pack: 200, price: 8.99}, {id: 'C', pack: 300, price: 9.99, recommended: true}, {id: 'W1', for: 'White', pack: 300, price: 12.99}]}));
  assert.ok(unmarked.offer.notes.some(n => /No option is marked recommended for White/.test(n)));
});

test('pack market: the listings on the head term are grouped by pack size', () => {
  const L = (asin, pack, price, soldN) => ({asin, name: String(pack), price, pack, sold: soldN});
  const run = newFamily({leaders: {brands: [
    {brand: 'Alpha', listings: [L('A1', 200, 7.99, 4000), L('A2', 300, 13.99, 400), L('A3', 305, 14.99, 100), L('A1', 200, 7.99, 4000)]},
    {brand: 'Beta', listings: [L('B1', 200, 9.99, 900), L('B2', 310, 12.99, 400), L('B3', 400, 16.99, 300), {asin: 'B4', price: 5.99, sold: 50}]},
  ]}});
  const m = R.packMarket(run, R.DEFAULTS);
  assert.strictEqual(m.fromLeaders, true);
  assert.strictEqual(m.listings.length, 6);   // the repeated ASIN is counted once
  assert.strictEqual(m.skipped, 1);           // no pack size recorded
  assert.deepStrictEqual(m.groups.map(g => [g.label, g.count, g.medianSold]), [['200', 2, 2450], ['300 to 310', 3, 400], ['400', 1, 300]]);
  assert.strictEqual(m.groups[0].best.asin, 'A1');
  assert.deepStrictEqual([m.medianSold, m.wellLine, m.well.length], [400, 800, 2]);
  assert.deepStrictEqual(m.wellCents, {low: 4, high: 5, median: 4.5});
  // without pack sizes on the leaders' listings, the comparison is grouped instead
  const c = R.packMarket(newFamily(), R.DEFAULTS);
  assert.strictEqual(c.fromLeaders, false);
  assert.deepStrictEqual(c.groups.map(g => [g.label, g.count]), [['100', 4]]);
  // an option's own count is matched to its group, and the listings selling well at its price or more are counted
  const o = R.offer({...run, ours: {fbaFee: 2.86}, offer: {options: [{id: 'X', pack: 300, price: 9.99}, {id: 'Y', pack: 240, price: 6.49}]}}, R.DEFAULTS, m).options;
  assert.deepStrictEqual([o[0].group.label, o[0].support, o[1].group, o[1].support, o[1].floor], ['300 to 310', 1, null, 2, 'under']);
});

test('listing points: ranked by priority with how sure the evidence is, never by placement, ahead of the evidence tables', () => {
  const li = {ranked: [{point: 'The count, no repeats', priority: 'Lead with it', sure: 'strong', where: 'Title, main image', why: '7 of 9 lead with it', action: 'Say it first', ours: 'planned'}, {point: 'Real size', priority: 'Core', sure: 'weak', why: 'A complaint', action: 'Show it in a hand', ours: 'yes'}], tableStakes: [{claim: 'Waterproof', count: 8, of: 9, ours: 'planned', action: 'Only with a test'}]};
  const run = newFamily({listing: li}), md = R.render(run, R.compute(run));
  assert.ok(md.includes(`**Ranked by priority, not by placement.** ${R.RANK_RULE}`));
  assert.match(R.RANK_RULE, /Growth and Brand Visuals decide it at the listing build/);
  assert.ok(md.includes('| Rank | Point | Priority | How sure | Why it ranks here | What to say or do | In our spec |'));
  assert.ok(md.includes('| 1 | **The count, no repeats** | Lead with it | strong | 7 of 9 lead with it | Say it first | planned |'));
  assert.ok(md.includes('| 2 | **Real size** | Core | weak | A complaint | Show it in a hand | yes |'));
  assert.ok(!md.includes('Title, main image'));   // a placement in an older run file is not printed
  assert.ok(md.indexOf('| 1 | **The count') < md.indexOf('| Waterproof | 8 of 9 |'));
  const own = newFamily({listing: {...li, rankRule: 'Our own order.'}});
  assert.ok(R.render(own, R.compute(own)).includes('**Ranked by priority, not by placement.** Our own order.'));
  const plain = newFamily({listing: {tableStakes: li.tableStakes}});
  assert.ok(!R.render(plain, R.compute(plain)).includes('Ranked by priority'));
});

test('browse node for Catalog: the node holding the most sales is suggested, the next with two listings is the alternative', () => {
  const run = {
    run: {date: '2026-11-16'},
    competitors: [{asin: 'B0AAAAAAAA', sold: 1000}, {asin: 'B0BBBBBBBB', sold: 300}],
    leaders: {brands: [{brand: 'Z', listings: [{asin: 'B0CCCCCCCC', sold: 700}, {asin: 'B0AAAAAAAA', sold: 5}]}]},
    catalog: {asOf: '2026-11-16', listings: [
      {asin: 'B0AAAAAAAA', brand: 'X', node: 'Seals', nodeId: '1', path: 'Office › Seals', productType: 'STICKER_DECAL', rank: 1},
      {asin: 'B0BBBBBBBB', brand: 'Y', node: 'Seals', nodeId: '1', productType: 'LABEL', rank: 20},
      {asin: 'B0CCCCCCCC', brand: 'Z', node: 'All-Purpose Labels', nodeId: '2', productType: 'LABEL', rank: 21},
      {asin: 'B0DDDDDDDD', brand: 'Z', node: 'All-Purpose Labels', nodeId: '2', productType: 'LABEL', rank: 300, sold: 100},
      {asin: 'B0EEEEEEEE', brand: 'W', node: 'Shipping Labels', nodeId: '3', rank: 60, sold: 2000},
    ]},
  };
  const c = R.browseNodes(run);
  assert.strictEqual(c.total, 5);
  assert.deepStrictEqual(c.nodes.map(n => [n.nodeId, n.sold, n.count, n.brands]), [['3', 2000, 1, 1], ['1', 1300, 2, 2], ['2', 800, 2, 1]]);
  assert.strictEqual(c.suggested.nodeId, '3', 'with no choice given, the node with the most sales');
  assert.strictEqual(c.alternative.nodeId, '1', 'the next node with at least two listings');
  assert.strictEqual(c.nodes[1].best.rank, 1);
  assert.strictEqual(c.nodes[1].productTypes[0], 'STICKER_DECAL', 'the product type on most listings comes first, sales break a tie');
  run.catalog.suggested = {nodeId: '1', why: 'Most listings and brands; the shipping label node is a different product.'};
  run.catalog.alternative = {nodeId: '2'};
  const d = R.browseNodes(run);
  assert.strictEqual(d.suggested.nodeId, '1');
  assert.strictEqual(d.suggested.productType, 'STICKER_DECAL');
  assert.strictEqual(d.alternative.nodeId, '2');
  run.catalog.alternative = {nodeId: '1'};
  assert.strictEqual(R.browseNodes(run).alternative, null, 'the alternative is never the suggestion');
});

test('browse node for Catalog: printed in the hand-off, and a run from 16 Nov 2026 without one is reminded', () => {
  const run = newFamily();
  run.run = {...run.run, date: '2026-11-16'};
  let md = R.render(run, R.compute(run));
  assert.match(md, /\*\*Browse node for Catalog\.\*\* Not read yet/);
  run.catalog = {source: 'Seller Central catalog, 16 Nov 2026', ours: 'None of our listings sits in this node yet.', listings: [
    {asin: 'B0ALPHAXXX', brand: 'Alpha', node: 'Seals', nodeId: '490704011', path: 'Office Products › Seals', productType: 'STICKER_DECAL', rank: 3, sold: 500},
    {asin: 'B0BETAXXXX', brand: 'Beta', node: 'Seals', nodeId: '490704011', path: 'Office Products › Seals', productType: 'STICKER_DECAL', rank: 9, sold: 200},
  ]};
  md = R.render(run, R.compute(run));
  assert.match(md, /\*\*Browse node for Catalog\.\*\* Suggest Office Products › Seals \(490704011\), product type STICKER_DECAL: 2 of the 2 listings read sit in it, from 2 brands, selling about 700 a month/);
  assert.match(md, /None of our listings sits in this node yet\. A proposal: the node is Catalog's decision \(Seller Central catalog, 16 Nov 2026\)\./);
  assert.match(md, /\| Browse node \| Listings and brands \| Sold a month \(badges\) \| Best rank there \|/);
  assert.ok(md.indexOf('**Browse node for Catalog.**') > md.indexOf('## Launch plan at a glance') && md.indexOf('**Browse node for Catalog.**') < md.indexOf('## Entry plan'), 'in the launch plan, not in the hand-off');
  assert.ok(!/undefined|NaN|null/.test(md));
  const old = newFamily();
  assert.ok(!R.render(old, R.compute(old)).includes('Browse node for Catalog'), 'runs before the rule are left as they were');
});

test('listing points: image references per job, composition only, after the evidence tables (30 Nov 2026)', () => {
  const li = {ranked: [{point: 'The count', priority: 'Lead with it', sure: 'strong', why: '7 of 9', action: 'Say it first', ours: 'yes'}],
    tableStakes: [{claim: 'Laminated', count: 6, of: 9, ours: 'yes', action: 'State it'}],
    imageRefs: [{job: 'In the box', brand: 'Mr. Pen', asin: 'B0CDY24Y5X', image: 2, how: 'count as a sum, every sheet side by side'}]};
  const run = newFamily({listing: li}), md = R.render(run, R.compute(run));
  assert.ok(md.includes('**How the best listings show it (image references for Brand Visuals).** Composition only'));
  assert.ok(md.includes('| In the box | Mr. Pen [B0CDY24Y5X]('));
  assert.ok(md.includes('| 2 | count as a sum, every sheet side by side |'));
  assert.ok(md.indexOf('| Laminated | 6 of 9 |') < md.indexOf('| In the box | Mr. Pen'));
  assert.ok(R.TEMPLATE.listing.imageRefs);
});

// 1 Dec 2026, from the Bible tabs analysis: a recent entrant is new by its listing dates as well as its ratings.
test('listing dates: an older brand or a new option on an older family is not a recent entrant', () => {
  const dated = (listed, extra = {}) => ({listed, ...extra});
  // Beta, Gamma, Delta are entrants by ratings. Give Gamma a 2023 listing date and Delta a new child on a 2022 family.
  const run = newFamily();
  Object.assign(run.competitors[1], dated('2026-03-01'));
  Object.assign(run.competitors[2], dated('2023-05-01'));
  Object.assign(run.competitors[3], dated('2026-06-01', {familyListed: '2022-02-01'}));
  const r = R.compute(run);
  assert.strictEqual(r.pattern.entrants, 1);
  assert.deepStrictEqual(r.pattern.ruledOutByDate.map(x => [x.brand, x.why]), [['Gamma', 'brand'], ['Delta', 'family']]);
  assert.strictEqual(r.plan.variations[0].base, 400);   // Beta alone
  assert.match(r.plan.heroBasis, /Beta 400\+ \(listed 1 Mar 2026, 8 months before the run\)/);
  const md = R.render(run, r);
  assert.match(md, /Not counted as recent entrants although under 500 ratings.*Gamma .* \(an older brand\), Delta .* \(a new option on an older family\)/);
  // without dates the ratings rule stands, and the record says how many entrants have no date
  const plain = R.compute(newFamily());
  assert.strictEqual(plain.pattern.entrants, 3);
  assert.strictEqual(plain.pattern.entrantsUndated, 3);
  assert.match(R.render(newFamily(), plain), /3 of the recent entrants have no listing date/);
  // the window is a setting
  run.settings = {entrantListedWithinMonths: 48};   // Gamma (42 months) is in again, Delta's family (57) is not
  assert.strictEqual(R.compute(run).pattern.entrants, 2);
});

test('for the launch: advertise the hero only, the lowest price for each variation, and the day-14 check', () => {
  const run = withOffer(), r = R.compute(run), ln = r.launch;
  assert.strictEqual(ln.advertise, 'Black');
  assert.deepStrictEqual(ln.doNotAdvertise, ['White', 'Gold']);
  const by = Object.fromEntries(ln.prices.map(x => [x.name, x]));
  assert.strictEqual(by.Black.price, 9.99);            // recommended hero option C
  assert.strictEqual(by.Black.lowest, 8.49);           // 15% under
  assert.strictEqual(by.White.price, 12.99);           // recommended W1
  assert.strictEqual(by.White.lowest, 11.04);
  assert.strictEqual(by.Gold.price, 9.99);             // no option of its own: our planned price
  const md = R.render(run, r);
  assert.match(md, /### For the launch/);
  assert.match(md, /- \*\*Advertise:\*\* Black only\./);
  assert.match(md, /- \*\*Do not advertise:\*\* White, Gold\./);
  assert.match(md, /- \*\*Lowest price, Black:\*\* \$8\.49\. Go live at \$9\.99 \(recommended option C, 300 for \$9\.99\)/);
  assert.match(md, /- \*\*Check at day 14:\*\* compare the hero's first 14 days/);
  const own = {...run, settings: {firstFortnight: {units: {low: 50, median: 90, high: 140}, conversion: {low: 0.12, median: 0.15, high: 0.2}, launches: 40, window: 'Jan to Nov 2026', asOf: '1 Dec 2026'}}};
  assert.match(R.render(own, R.compute(own)), /- \*\*Check at day 14:\*\* your 40 launches .* median of 90 units .*quartiles 50 and 140\) at a median session conversion of 15\.0%/);
  // a cheap pack never goes under the lowest acceptable price of $6.99
  const cheap = R.compute(newFamily({ours: {fbaFee: 3.0, price: 7.49}}));
  assert.ok(cheap.launch.prices.every(x => x.lowest === 6.99));
});

test('idea tracker: niche bands and PR1 to PR4', () => {
  const B = R.DEFAULTS.rdBoard;
  assert.strictEqual(R.nicheBand(150000, B), 'Huge Niche (100k+)');
  assert.strictEqual(R.nicheBand(59960, B), 'Very Big Niche (50k-100k)');
  assert.strictEqual(R.nicheBand(10000, B), 'Big Niche (10k-50k)');
  assert.strictEqual(R.nicheBand(9185, B), 'Medium Niche (2k-10k)');
  assert.strictEqual(R.nicheBand(1999, B), 'Small Niche (<2k)');
  assert.strictEqual(R.nicheBand(null, B), null);
  assert.strictEqual(R.rdPriority(20000, 'yes', true, B).priority, 'PR1');
  assert.strictEqual(R.rdPriority(20000, 'yes', false, B).priority, 'PR2');
  assert.strictEqual(R.rdPriority(20000, 'maybe', false, B).priority, 'PR3');
  assert.strictEqual(R.rdPriority(5000, 'yes', false, B).priority, 'PR3');
  assert.strictEqual(R.rdPriority(1500, 'yes', false, B).priority, 'PR4');
  assert.strictEqual(R.rdPriority(80000, 'no', false, B).priority, 'PR4');
  assert.strictEqual(R.rdPriority(null, 'yes', false, B).priority, null);
});

test('idea tracker: a new big family is one [Main] in Ideas with its variations as subitems', () => {
  const run = newFamily({rdBoard: {fit: 'yes'}});
  run.run.sheet = {url: 'https://docs.google.com/spreadsheets/d/x/edit#gid=1', tab: 'Test stickers'};
  const r = R.compute(run), bd = r.board;
  assert.strictEqual(bd.files, true);
  assert.strictEqual(bd.group, 'ideas');
  assert.strictEqual(bd.main, '[Main] Test stickers');
  assert.strictEqual(bd.niche, 'Big Niche (10k-50k)');
  assert.strictEqual(bd.searches, 12000);
  assert.strictEqual(bd.priority, 'PR2');
  assert.match(bd.where, /^Ideas group/);
  // open places are left out; the hero is marked; each subitem links the evidence tab and its reference listing
  assert.ok(bd.subitems.length >= 3 && bd.subitems.every(x => x.name !== 'Open place'));
  assert.strictEqual(bd.subitems[0].name, 'Black (hero)');
  assert.strictEqual(bd.subitems[0].reference, 'A1');
  assert.deepStrictEqual(bd.columns.Priority, {label: 'PR2'});
  assert.strictEqual(bd.columns['Searches / Month'], '12000');
  assert.strictEqual(bd.columns['Head Term'], 'test stickers');
  assert.ok(!('status' in bd.columns));
  assert.deepStrictEqual(bd.subColumns[0].columns['Link to Research'], {url: run.run.sheet.url, text: 'Research'});
  const md = R.render(run, r);
  assert.match(md, /### Idea tracker \(optional\)/);
  assert.match(md, /\| Priority \| PR2: /);
  assert.match(md, /Leave status columns to a person/);
});

test('idea tracker: 5,000 to 9,999 files as PR3, under 5,000 is not a Main in Ideas; an existing product adds subitems to its own Main', () => {
  const mid = R.compute(newFamily({niche: {mainKeyword: 'test stickers', searches30d: 6000, weeklySearches: weeks([], 0)}})).board;
  assert.strictEqual(mid.files, true);
  assert.strictEqual(mid.priority, 'PR3');
  assert.strictEqual(mid.niche, 'Medium Niche (2k-10k)');
  assert.match(mid.where, /^Ideas group/);
  const small = R.compute(newFamily({niche: {mainKeyword: 'test stickers', searches30d: 4000, weeklySearches: weeks([], 0)}})).board;
  assert.strictEqual(small.files, false);
  assert.strictEqual(small.priority, 'PR3');
  assert.match(small.where, /under 5,000 searches/);
  assert.match(small.notes.join(' '), /Fit \(rdBoard.fit\) not set, taken as Yes/);
  const ex = newFamily({rdBoard: {fit: 'yes'}, ours: {fbaFee: 3.0, name: 'Our stickers', options: 2}});
  ex.run.kind = 'new options for an existing product';
  const bd = R.compute(ex).board;
  assert.strictEqual(bd.priority, 'PR1');
  assert.match(bd.where, /existing Main/);
  assert.ok(bd.subitems.every(x => !/Our stickers/.test(x.name)));   // live options are already on the board
  const upd = R.compute(newFamily({rdBoard: {fit: 'maybe', itemId: '123'}})).board;
  assert.match(upd.where, /^Update item 123/);
  assert.strictEqual(upd.priority, 'PR3');
});

// ---------- Selling now or possible contender ----------
// Teal: a new listing climbing fast and a style term up on last year, but no brand sells it at 50+ yet.
const rising = (over = {}) => ({
  listings: [{asin: 'T1', brand: 'Newco', listed: '2026-08-01', rankThen: 60000, rankNow: 20000, sold: 30, source: 'Keepa', asOf: '2026-11-14'}],
  terms: [{keyword: 'teal test stickers', searches30d: 1800, searchesNow: 1800, searchesYearAgo: 1000, source: 'SoldScope', asOf: '2026-11-14'}],
  ...over,
});
const teal = (over = {}) => ({id: 't', name: 'Teal', headTermFit: 'yes', references: [{asin: 'T1', brand: 'Newco', sold: 30, likeForLike: true}], rising: rising(), ...over});

test('selling now: two brands at 50+ a month, or one listing at 300+; otherwise not proven yet', () => {
  const S = R.DEFAULTS;
  assert.strictEqual(R.sellsNow([{brand: 'A', sold: 50}, {brand: 'B', sold: 60}], S), true);
  assert.strictEqual(R.sellsNow([{brand: 'A', sold: 300}], S), true);
  assert.strictEqual(R.sellsNow([{brand: 'A', sold: 200}, {brand: 'A', sold: 100}], S), false);   // one brand under 300
  assert.strictEqual(R.sellsNow([{brand: 'A', sold: 40}, {brand: 'B', sold: 40}], S), false);
  assert.strictEqual(R.stageOf({references: [{brand: 'A', sold: 100}]}, {run: {date: '2026-12-03'}}, S).stage, 'Not proven yet');
});

test('rising signals: each one is met, not met or not read, by the written lines', () => {
  const S = R.DEFAULTS, run = {run: {date: '2026-11-14'}, niche: {mainKeyword: 'test stickers'}};
  const sig = x => Object.fromEntries(R.risingSignals({rising: x}, run, S).signals.map(s => [s.key, s.met]));
  assert.deepStrictEqual(sig({}), {climbing: null, search: null, conversion: null, offAmazon: null});
  // 1. listed 105 days before the run and its rank went from 60,000 to 20,000 (3 times better): met
  assert.strictEqual(sig(rising()).climbing, true);
  // a listing two years old climbing the same way is not new; one whose rank only improved 1.5 times is not climbing fast
  assert.strictEqual(sig({listings: [{asin: 'X', listed: '2024-10-01', rankThen: 60000, rankNow: 20000}]}).climbing, false);
  assert.strictEqual(sig({listings: [{asin: 'X', listed: '2026-09-01', rankThen: 30000, rankNow: 20000}]}).climbing, false);
  // 2. up 80% on a year ago with 1,800 searches: met. Up 80% on 300 searches is too small. Up 20% is not growth enough.
  assert.strictEqual(sig(rising()).search, true);
  assert.strictEqual(sig({terms: [{keyword: 'tiny', searches30d: 300, searchesNow: 300, searchesYearAgo: 100}]}).search, false);
  assert.strictEqual(sig({terms: [{keyword: 'flat', searches30d: 1200, searchesNow: 1200, searchesYearAgo: 1000}]}).search, false);
  // from the weekly curve: the last 4 weeks against the same 4 weeks a year earlier (1,000 then 1,400 a week = up 40%)
  const curve = weeks([], 0, 1000).map(([d, n], i, a) => [d, i >= a.length - 4 ? 1400 : n]);
  const g = R.termGrowth({weekly: curve});
  assert.strictEqual(Math.round(g.growth * 100), 40);
  assert.strictEqual(sig({terms: [{keyword: 'curve', searches30d: 6000, weekly: curve}]}).search, true);
  // 3. converts at 1.5 times the head term with 6 listings showing the design: met; with 25 listings: not met
  assert.strictEqual(sig({conversion: [{keyword: 'teal', rate: 0.06, headRate: 0.04, competing: 6}]}).conversion, true);
  assert.strictEqual(sig({conversion: [{keyword: 'teal', rate: 0.06, headRate: 0.04, competing: 25}]}).conversion, false);
  // 4. two sources off Amazon: met; one source: not met
  assert.strictEqual(sig({offAmazon: [{source: 'TikTok', evidence: '#tealaesthetic 40M views, up from 9M'}, {source: 'Etsy', evidence: 'Bestseller badge on 4 of the top 10'}]}).offAmazon, true);
  assert.strictEqual(sig({offAmazon: [{source: 'TikTok', evidence: 'x'}, {source: 'tiktok', evidence: 'y'}]}).offAmazon, false);
});

test('a possible contender needs two signals, one of them on Amazon, and is a Pilot that is never the hero', () => {
  const S = R.DEFAULTS, run = {run: {date: '2026-11-14'}};
  const off = [{source: 'TikTok', evidence: 'x'}, {source: 'Pinterest', evidence: 'y'}];
  assert.strictEqual(R.stageOf({references: [], rising: {offAmazon: off}}, run, S).stage, 'Not proven yet');   // one signal, off Amazon
  assert.strictEqual(R.stageOf({references: [], rising: {offAmazon: off, terms: rising().terms}}, run, S).stage, 'Possible contender');
  assert.strictEqual(R.stageOf(teal(), run, S).stage, 'Possible contender');
  // a design that sells now stays "Selling now" however many signals it shows
  assert.strictEqual(R.stageOf(teal({references: [{brand: 'A', sold: 400}]}), run, S).stage, 'Selling now');
  const r = R.compute(newFamily({directions: [...newFamily().directions, teal()]}));
  const t = r.directions.find(d => d.name === 'Teal');
  assert.strictEqual(t.verdict, 'Pilot');
  assert.match(t.why, /^Possible contender: it does not sell now, but 2 rising signals are met \(new listing climbing, search term growing\)\. A 200-pack test, never the hero, not advertised at first\./);
  // only contenders pass: nothing is ordered, because the hero comes only from a design that sells now
  const only = R.compute(newFamily({directions: [teal(), teal({id: 'u', name: 'Coral'})]}));
  assert.strictEqual(only.plan.count, 0);
  assert.strictEqual(only.plan.noHero, true);
  assert.strictEqual(only.plan.recommendation.verdict, 'Hold');
  assert.match(only.plan.recommendation.why, /The hero comes only from a design that sells now, so the family is not started on possible contenders alone: Teal, Coral wait/);
  assert.ok(only.plan.endState.slots.every(x => x.stage === 'Not planned yet' && x.order == null));
});

test('launches: a launch of three keeps its last place for one contender, a launch of two only when nothing else fills it', () => {
  // the sample's families give a first launch of 3: Black (hero), White, then Teal takes the last place and Gold waits
  const r = R.compute(newFamily({directions: [...newFamily().directions, teal(), teal({id: 'u', name: 'Coral'})]}));
  assert.deepStrictEqual(r.plan.variations.map(v => `${v.name} ${v.role} ${v.units}`), ['Black hero 600', 'White option 200', 'Teal option 200']);
  assert.strictEqual(r.plan.variations[2].stage, 'Possible contender');
  // a contender is planned at the low share of the hero (a test), a design that sells now at the base share
  assert.ok(r.plan.variations[2].base < r.plan.variations[1].base);
  // at most one contender a launch: Coral goes to launch 2 with Gold
  const slot = n => r.plan.endState.slots.find(x => x.name === n);
  assert.strictEqual(slot('Gold').stage, 'Launch 2');
  assert.strictEqual(slot('Coral').stage, 'Launch 2');
  assert.strictEqual(slot('Coral').tag, 'Possible contender');
  assert.match(slot('Coral').status, /^Pilot, possible contender: a 200-pack test/);
  // with a first launch of two, the second place goes to the design that sells now, and Teal waits
  const two = R.compute(newFamily({settings: {variations: {max: 2}}, directions: [...newFamily().directions, teal()]}));
  assert.deepStrictEqual(two.plan.variations.map(v => v.name), ['Black', 'White']);
  // with one design that sells now and a first launch of two, the contender fills the second place
  const thin = newFamily({settings: {variations: {max: 2}}});
  thin.directions = [thin.directions[0], teal()];
  assert.deepStrictEqual(R.compute(thin).plan.variations.map(v => v.name), ['Black', 'Teal']);
});

test('the record shows the labels, the rising signals, the launch line and the idea tracker subitem', () => {
  const run = newFamily({directions: [...newFamily().directions, teal()]});
  run.run.date = '2026-12-03'; run.order.date = '2026-12-03';
  const r = R.compute(run), md = R.render(run, r);
  assert.match(md, /\*\*Selling now: Black, White\. Possible contenders: Teal \(new listing climbing, search term growing\)\.\*\* Not proven yet \(sells a little, no rising signals\): Gold\. The hero comes only from a design that sells now\./);
  assert.ok(md.indexOf('**Selling now:') < md.indexOf('## Entry plan'));
  assert.match(md, /## Rising designs: possible contenders/);
  assert.match(md, /\| Teal \| Possible contender \(2 of 4\) \| \*\*Yes\.\*\* Newco T1, listed 1 Aug 2026 \(4 months before the run\), rank 60,000 to 20,000 \(3 times better\), 30\+ a month \| \*\*Yes\.\*\* "teal test stickers" 1,800 searches in 30 days, up 80% \(now against a year ago\), SoldScope to 14 Nov 2026 \| Not read \| Not read \|/);
  assert.match(md, /\| 3 \| Teal \| Launch 1 \| Variation, a test, not advertised \| Possible contender \| Pilot \|/);
  assert.match(md, /\| Teal \| \*\*Pilot\*\* \| Possible contender \(2 of 4 rising signals\) \|/);
  assert.match(md, /- \*\*Do not advertise:\*\* White, Teal\./);
  assert.match(md, /- \*\*Possible contender, a test:\*\* Teal\. 200 packs, not advertised at launch\./);
  assert.ok(r.board.subitems.some(x => x.name === 'Teal (possible contender)'));
  assert.ok(!/undefined|NaN/.test(md));
  // a run from 3 Dec 2026 that read no signal says so
  const bare = newFamily(); bare.run.date = '2026-12-03';
  assert.match(R.render(bare, R.compute(bare)), /\*\*Not looked for in this run\.\*\*/);
  // an older run with no signals shows neither block
  const old = newFamily(), om = R.render(old, R.compute(old));
  assert.ok(!om.includes('## Rising designs') && !om.includes('**Selling now:'));
});

test('new options on an existing product: a contender is a 200-pack option at the low share', () => {
  const run = newFamily({run: {date: '2026-12-03', slug: 'x', product: 'Ours', kind: 'new options for an existing product'}, ours: {name: 'Our stickers', fbaFee: 3, unitsPerMonth: 300, sold: 300, options: 1}});
  run.directions = [run.directions[0], teal()];
  const r = R.compute(run);
  const v = r.plan.variations.map(x => `${x.name} ${x.units} ${x.base}`);
  assert.deepStrictEqual(v, ['Black 200 102', 'Teal 200 69']);   // 300 x 0.34 and 300 x 0.23
});

test('a true variation: only color, pattern, texture, design or size may differ from the hero, and another pack count is its own listing; anything else is its own listing', () => {
  const S = R.DEFAULTS;
  assert.strictEqual(R.variationOf({variation: {ofHero: 'yes', differsBy: ['color']}}, S).status, 'yes');
  assert.strictEqual(R.variationOf({variation: {ofHero: 'yes', differsBy: 'Color, Pattern'}}, S).status, 'yes');
  // By default a 4-pack or 6-pack of the same product is its own listing.
  assert.deepStrictEqual(R.variationOf({variation: {ofHero: 'yes', differsBy: ['color', 'count']}}, S).other, ['count']);
  assert.strictEqual(R.variationOf({variation: {ofHero: 'yes', differsBy: ['color', 'sheets per pad']}}, S).status, 'separate');
  assert.strictEqual(R.variationOf({variation: {ofHero: 'no'}}, S).status, 'separate');
  assert.strictEqual(R.variationOf({}, S).status, 'unknown');
  // A grain is a pattern: filed under Color or Size it is the wrong theme.
  const grain = R.variationOf({variation: {ofHero: 'yes', differsBy: ['texture'], theme: 'Size x Color'}}, S);
  assert.match(grain.mismatch, /belongs under the Pattern theme, not "Size x Color"/);
  assert.strictEqual(R.variationOf({variation: {ofHero: 'yes', differsBy: ['texture', 'color'], theme: 'Pattern × Color'}}, S).mismatch, '');

  const run = newFamily({run: {date: '2026-12-04', slug: 'test', product: 'Test stickers', kind: 'new family'}, ours: {fbaFee: 3, landedCost: 1.5}});
  run.directions[0].variation = {ofHero: 'yes', differsBy: ['color'], theme: 'Color'};
  run.directions[1].variation = {ofHero: 'no', differsBy: ['color', 'material'], evidence: 'Vinyl, not paper'};
  // Gold and Purple not checked
  const r = R.compute(run), [black, white, gold] = r.directions;
  assert.strictEqual(black.verdict, 'Go');
  assert.strictEqual(white.verdict, 'Separate listing');
  assert.strictEqual(white.own, 'Go');
  assert.match(white.why, /differs in material\. Vinyl, not paper\. A family holds only .* its own listing with its own reviews \(on its own evidence the rules gave Go\)\./);
  assert.match(gold.why, /Open check first: show it is the same product as the hero/);
  const e = r.plan.endState;
  assert.ok(!e.slots.some(x => x.name === 'White'));
  assert.deepStrictEqual(e.separate, [{name: 'White', other: ['material'], evidence: 'Vinyl, not paper', own: 'Go'}]);
  assert.deepStrictEqual(e.outside, []);
  const md = R.render(run, r);
  assert.match(md, /\*\*Separate listings: their own offering\.\*\* White differs from the hero in material\. Vinyl, not paper\. On its own evidence the rules gave Go\./);
  assert.match(md, /\| Yes: differs by color \(Color theme\) \|/);
  assert.match(md, /\| No: differs in material \|/);
  // A candidate that is a different product stays out of the family too.
  const c = newFamily({endState: {target: 6, targetWhy: 'test', candidates: [{name: 'Set of 6', headTermFit: 'yes', variation: {ofHero: 'no', differsBy: ['format']}}]}});
  const ce = R.compute(c).plan.endState;
  assert.ok(!ce.slots.some(x => x.name === 'Set of 6'));
  assert.deepStrictEqual(ce.separate.map(x => x.name), ['Set of 6']);
  // A run before the check began keeps its verdicts.
  assert.strictEqual(R.compute(newFamily({ours: {fbaFee: 3, landedCost: 1.5}})).directions[0].verdict, 'Go');
});
