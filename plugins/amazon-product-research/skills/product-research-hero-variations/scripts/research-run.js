#!/usr/bin/env node
// Amazon product research: the sums and the saved record of one research run.
//
//   node scripts/research-run.js research-runs/2026-12-04-my-product.json
//       reads the run's facts, works out the sums, writes the .md beside it and refreshes README.md in that folder
//   node scripts/research-run.js <run.json> --check     same, prints the result and writes nothing
//   node scripts/research-run.js --template             prints a blank run file
//
// The JSON holds what the research found (prices, badges, costs, dates, sources). This script only
// does arithmetic and applies the written rules in the skill's references/
// (competitor-comparison.md, which also holds the pack and price options, and entry-plan.md, which holds the end state and the launches). It never calls a connector and never writes to Amazon,
// a Sheet or a project board. The Google Sheet is a run's default output: it is copied from the record this script
// writes, and its link goes back into the run file as run.sheet. Every threshold is in DEFAULTS and can be overridden in the run's "settings".
// No dependencies. Tests: node --test scripts/research-run.test.js
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  minimumMargin: 0.20,          // the minimum gross margin after fees and ads: set your own
  clearsBy: 0.03,               // "Clears" is the minimum plus 3 points
  adSharePlaceholder: 0.10,     // profit-check's placeholder for a product under six months old
  ownAdShareAfterDays: 183,     // six months of sales before the product's own ad share judges it
  fuelSurcharge: 1.035,         // FBA fee x 1.035
  priceFloor: 7.99,             // the normal lowest price for a new product: set your own
  priceFloorLowest: 6.99,
  competition: {soldLine: 300, ratingsLine: 500},
  entrantRatingsUnder: 500,     // a listing with fewer ratings counts as a recent entrant
  // ...and, when listing dates were read, a brand (and a family) first listed within this many months of the run.
  // A new color on an old family sells from day one on the family's rank and reviews, so it is not what a new seller
  // should expect.
  entrantListedWithinMonths: 18,
  // The first launch: one to three variations first, to try the market, build history and build rank before
  // scaling; a hero plus one variation is fine. One only when an option would not sell (below).
  variations: {min: 2, max: 3, fallback: 2},
  // The end state: the family as it is meant to look when it is mature, reached over several launches.
  // The number depends on the search volume of the head term the family targets, and every variation must still sell
  // to that head term.
  // guide: the most variations a head term of that size is planned to carry (30-day searches under the first number).
  // A starting guide read from four niches in Nov 2026 (SoldScope searches, Keepa option badges): "gel pens" 471,795
  // with Mr. Pen's 22 options (18 with a badge), "planner stickers" 61,569 with bloom daily planners' 15, "bookmarks for
  // kids" 27,334 with Gethelud's 18 listed, "positive affirmation stickers" 8,291 with a planned 8. Not calibrated.
  // noVolume: the ceiling when the head term's searches were not recorded. max: an optional hard cap for one run.
  // provenLine: an option counts as selling at this monthly badge. wave: variations added by each later launch.
  // readDays: at least 40 days of sales before the next launch.
  endState: {
    guide: [{under: 2000, upTo: 2}, {under: 5000, upTo: 4}, {under: 20000, upTo: 8}, {under: 75000, upTo: 12}, {under: 250000, upTo: 16}, {under: null, upTo: 20}],
    noVolume: 8, max: null, provenLine: 50, wave: 3, readDays: 40,
  },
  order: {hero: 500, heroSlow: 300, heroMax: 1000, option: 200},  // packs: set your own minimums
  leadTimeDays: 90, q4ExtraDays: 10, readSalesDays: 30, capDays: 180, landBeforeRampDays: 21,
  // An option's units as a share of its family's best seller. Read from one seller's own catalogue in 2026 (59 families,
  // 145 options, quartiles 0.23 / 0.34 / 0.53). Replace with your own when you have it.
  optionShare: {low: 0.23, base: 0.34, high: 0.53},
  entrantLowShare: 0.5,         // low case for a new hero = half the median recent entrant
  // Your own new listings, units a month in days 31 to 90: {low, median, high, asOf}. Optional; the record prints it
  // beside the expected sales when set. Example: {low: 150, median: 250, high: 600, asOf: '1 Jan 2027'}.
  ownLaunch: null,
  // Your own launches in their first 14 days of sales: {units: {low, median, high}, conversion: {low, median, high},
  // launches, window, asOf}. Optional; the day-14 check in "For the launch" reads a new listing against it when set.
  firstFortnight: null,
  cannibalisation: {referenceNoHigherThanOurs: 0.5, referenceHigher: 0.25},
  seasonRatio: 2,               // a search term "peaks" when its best week is twice the year's median week
  // Pack and price options: a few options (for example 200 stickers at $8.99 and 300 at $9.99), one of them higher-priced,
  // because a product that commands a premium price can afford a little more marketing; and a variation priced not too far
  // from the best seller of its kind.
  // premiumAdShare: the ad share a higher-priced option is also costed at. nearBestSeller: an option priced more than this
  // share under or over the best seller of its kind is flagged. sellsWellTimesMedian: a listing "sells well" at this many
  // times the median listing read. packBand: pack sizes within this share of each other are one group (300, 305, 310).
  // Starting rules, not calibrated on a launch.
  offer: {premiumAdShare: 0.15, nearBestSeller: 0.15, sellsWellTimesMedian: 2, packBand: 0.05},
  likeForLikeBand: 0.25,
  // A true variation: a family holds only the same product in another color, pattern, texture, design or size, so that a
  // different product is offered as its own listing with its own reviews. Amazon's review-sharing change (announced 7 Jan 2026,
  // rolled out 12 Feb to 31 May 2026) keeps reviews shared across color, pattern, pack count and a size with the same function,
  // and splits them across material, flavor, a size that changes what the product does, primary scent, fit and other
  // significant differences; a family that mixes such products can lose review sharing for every child. allowed: the only ways
  // a variation may differ from the family's hero (the fixed specification). Anything else (material, format, function, sheets
  // per pad, dimensions that change the use, adhesive) makes it its own listing. themeFor: the variation theme each difference
  // is filed under, so a grain is not filed as a color. checkFrom: a run from this date puts a direction that was not checked
  // on condition. Starting rules, not calibrated.
  // Pack count is not allowed by default, although Amazon would share reviews across it: the count is chosen once, in the
  // hero's pack and price options, and a 4-pack or 6-pack of the same product is its own listing. Add 'count' to allowed
  // (with themeFor count: 'Number of Items') if you would rather keep pack counts in one family.
  trueVariation: {
    allowed: ['color', 'pattern', 'texture', 'design', 'size'],
    themeFor: {color: 'Color', pattern: 'Pattern', texture: 'Pattern', design: 'Style', size: 'Size'},
    checkFrom: '2026-12-04',
  },
  // Selling now or possible contender: picking only what sells best today means selling what every brand already sells,
  // so a run also looks for designs that are rising. Starting rules, not calibrated.
  // sellingNow: a design sells now when this many independent brands sell it at `line`+ a month, or one listing at `oneListing`+.
  // A possible contender does not sell now yet and shows at least `signalsNeeded` of the four rising signals, one of them on
  // Amazon. It is a Pilot: a 200-pack test, never the hero, not advertised at first, at most `perLaunch` in a launch, and a
  // launch of `placeFrom` places or more keeps its last place for the strongest contender waiting.
  contenders: {
    sellingNow: {brands: 2, line: 50, oneListing: 300},
    newListingDays: 183,          // 1. a new listing (first listed within about six months)...
    rankClimb: 2,                 //    ...whose sales rank at least halved: rank then ÷ rank now of 2 or more
    searchGrowth: 0.30,           // 2. a style term's searches up 30% or more on the same weeks a year ago...
    termMinSearches: 500,         //    ...with at least 500 searches in 30 days, so a tiny term does not count
    convertsAbove: 1.2,           // 3. the term converts at 1.2 times the head term or better...
    fewCompeting: 10,             //    ...with 10 or fewer listings showing the design on its page one
    offAmazonSources: 2,          // 4. two independent sources off Amazon (TikTok, Etsy, Pinterest, Google Trends)
    signalsNeeded: 2, perLaunch: 1, placeFrom: 3,
    lookedForFrom: '2026-12-03',  // runs from this date are reminded when no signal was read
  },
  // An optional idea tracker (a project board such as Monday, Trello or Airtable). A family is one [Main] item and each
  // variation of its end state a subitem, with a niche size and a priority PR1 to PR4. bigLine is where PR1/PR2 start.
  // fileLine is the filing line: a new family at or over it becomes a Main in the Ideas group; 5,000 to 9,999 files as PR3.
  // columns name the tracker's columns; set them to your board's column titles or ids.
  rdBoard: {
    board: null, group: 'ideas', groupTitle: 'Ideas', subitemBoard: null, bigLine: 10000, fileLine: 5000, mediumLine: 2000,
    bands: [{from: 100000, label: 'Huge Niche (100k+)'}, {from: 50000, label: 'Very Big Niche (50k-100k)'}, {from: 10000, label: 'Big Niche (10k-50k)'}, {from: 2000, label: 'Medium Niche (2k-10k)'}, {from: 0, label: 'Small Niche (<2k)'}],
    columns: {niche: 'Niche Size', searches: 'Searches / Month', headTerm: 'Head Term', priority: 'Priority', listingType: 'Listing Type', notes: 'Notes'},
    subColumns: {listingType: 'Listing Type', research: 'Link to Research', heroReference: 'Hero Reference'},
  },
};

// ---------- small helpers ----------
const round = (n, d = 2) => (n == null || !isFinite(n) ? null : Math.round(n * 10 ** d) / 10 ** d);
const money = n => (n == null ? 'unknown' : '$' + n.toFixed(2));
const pct = n => (n == null ? 'unknown' : (n * 100).toFixed(1) + '%');
const median = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const up50 = n => Math.ceil(n / 50) * 50;
const num = n => (n == null ? 'unknown' : Number(n).toLocaleString('en-US'));
const DAY = 86400000;
const toDate = s => new Date(s + 'T00:00:00Z');
const iso = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => iso(new Date(toDate(s).getTime() + n * DAY));
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(toDate(s));
const nice = s => { if (!s) return 'unknown'; if (!validDate(s)) return String(s); const d = toDate(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const months = (units, perMonth) => (perMonth > 0 ? round(units / perMonth, 1) : null);
const merge = (a, b) => { const o = {...a}; for (const k of Object.keys(b || {})) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) ? merge(a[k] || {}, b[k]) : b[k]; return o; };
const sold = x => (x && x.sold != null ? x.sold : 0);

// ---------- price, fees, margin, target landed cost ----------
function moneySums(run, S) {
  const ours = run.ours || {};
  const like = (run.competitors || []).filter(c => c.likeForLike !== false);
  const prices = like.map(c => (c.avg90 != null ? c.avg90 : c.price)).filter(p => p != null);
  const marketPrice = median(prices);
  const price = ours.price != null ? ours.price : marketPrice;
  if (price == null) return {marketPrice, word: 'Unknown', notes: ['No price: no like-for-like competitor price and no price of our own.']};
  const referralRate = ours.referralRate != null ? ours.referralRate : 0.15;
  const referral = price * referralRate;
  const fba = ours.fbaFee != null ? ours.fbaFee * S.fuelSurcharge : null;
  const ownAge = validDate(ours.firstSale) && run.run && validDate(run.run.date) ? daysBetween(ours.firstSale, run.run.date) : null;
  const useOwn = ours.adShare != null && ownAge != null && ownAge >= S.ownAdShareAfterDays;
  const judgeShare = useOwn ? ours.adShare : S.adSharePlaceholder;
  const target = share => (fba == null ? null : price * (1 - S.minimumMargin - share) - referral - fba);
  const margin = share => (fba == null || ours.landedCost == null ? null : (price - referral - fba - ours.landedCost - price * share) / price);
  const m = margin(judgeShare);
  const word = m == null ? 'Unknown' : m >= S.minimumMargin + S.clearsBy ? 'Clears' : m >= S.minimumMargin ? 'Thin' : 'Fails';
  const floor = price >= S.priceFloor ? 'ok' : price >= S.priceFloorLowest ? 'low' : 'under';
  return {
    marketPrice: round(marketPrice), pricesUsed: prices.slice().sort((a, b) => a - b), price, floor,
    referral: round(referral), fba: round(fba), judgeShare, judgedOn: useOwn ? 'own ad share' : 'placeholder',
    marginBeforeAds: round(margin(0), 4), margin: round(m, 4),
    marginOwn: ours.adShare != null ? round(margin(ours.adShare), 4) : null,
    target: round(target(judgeShare)), targetOwn: ours.adShare != null ? round(target(ours.adShare)) : null,
    targetClears: fba == null ? null : round(price * (1 - S.minimumMargin - S.clearsBy - judgeShare) - referral - fba),
    word,
  };
}

// ---------- competition level ----------
function competitionLevel(run, S) {
  const byBrand = new Map();
  for (const c of run.competitors || []) {
    const b = byBrand.get(c.brand) || {brand: c.brand, sold: 0, ratings: null};
    b.sold = Math.max(b.sold, sold(c));
    if (c.ratings != null) b.ratings = b.ratings == null ? c.ratings : Math.max(b.ratings, c.ratings);  // a brand is new only if none of its listings has the ratings
    byBrand.set(c.brand, b);
  }
  const selling = [...byBrand.values()].filter(b => b.sold >= S.competition.soldLine);
  const newer = selling.filter(b => b.ratings != null && b.ratings < S.competition.ratingsLine);
  const level = !selling.length ? 'Small niche' : newer.length >= 2 ? 'Low' : newer.length === 1 ? 'Medium' : 'High';
  return {level, deciding: (newer.length ? newer : selling).map(b => `${b.brand} (${b.ratings == null ? 'unknown' : b.ratings} ratings, ${b.sold}+)`)};
}

// A recent entrant is a listing under the ratings line, selling, from a brand with no established listing in the sample.
// An established brand's new listing starts with that brand's buyers, so it is not what a new seller should expect.
// Since 1 Dec 2026 the listing dates count too, when they were read (Keepa listedSince; competitors[].listed, and
// competitors[].familyListed for the family's oldest child): a brand whose oldest listing in the sample, or a family whose
// oldest child, is older than entrantListedWithinMonths is not new, whatever the ratings say. Without dates, the ratings rule.
function brandSince(run) {
  const since = new Map();
  for (const c of run.competitors || []) for (const d of [c.listed, c.familyListed]) if (validDate(d) && (!since.has(c.brand) || d < since.get(c.brand))) since.set(c.brand, d);
  return since;
}
function oldListing(run, S, c, since) {
  const runDate = (run.run || {}).date;
  if (!validDate(runDate)) return null;
  const line = addDays(runDate, -Math.round(S.entrantListedWithinMonths * 30.44));
  if (validDate(c.familyListed) && c.familyListed < line) return 'family';
  const b = since.get(c.brand);
  if (b && b < line) return 'brand';
  return null;
}
function recentEntrants(run, S, likeOnly) {
  const top = new Map(), since = brandSince(run);
  for (const c of run.competitors || []) if (c.ratings != null) top.set(c.brand, Math.max(top.get(c.brand) || 0, c.ratings));
  return (run.competitors || []).filter(c => (!likeOnly || c.likeForLike !== false) && c.ratings != null && sold(c) >= 50 && (top.get(c.brand) || 0) < S.entrantRatingsUnder && !oldListing(run, S, c, since));
}
// The listings the ratings rule alone would call recent entrants and the listing dates rule out, with the reason.
function entrantsRuledOutByDate(run, S) {
  const top = new Map(), since = brandSince(run);
  for (const c of run.competitors || []) if (c.ratings != null) top.set(c.brand, Math.max(top.get(c.brand) || 0, c.ratings));
  return (run.competitors || []).filter(c => c.ratings != null && sold(c) >= 50 && (top.get(c.brand) || 0) < S.entrantRatingsUnder).map(c => ({c, why: oldListing(run, S, c, since)})).filter(x => x.why);
}
const monthsSince = (from, to) => (validDate(from) && validDate(to) ? Math.max(0, Math.round(daysBetween(from, to) / 30.44)) : null);

// ---------- how rivals enter, and how sales split inside their families ----------
function entryPattern(run, S) {
  const comps = (run.competitors || []).filter(c => c.options != null);
  const entrants = recentEntrants(run, S, false).filter(c => c.options != null);
  const variesBy = {};
  for (const c of comps) if (c.options > 1 && c.variesBy) variesBy[c.variesBy] = (variesBy[c.variesBy] || 0) + 1;
  const shares = []; let noBadge = 0, opts = 0;
  for (const f of run.families || []) {
    const lead = Math.max(...f.options.map(sold));
    if (!lead) continue;
    const sorted = f.options.slice().sort((a, b) => sold(b) - sold(a));
    sorted.slice(1).forEach(o => { opts++; if (!sold(o)) noBadge++; shares.push(sold(o) / lead); });
  }
  return {
    families: comps.length, medianOptions: median(comps.map(c => c.options)),
    entrants: entrants.length, entrantMedianOptions: median(entrants.map(c => c.options)),
    entrantsUndated: recentEntrants(run, S, false).filter(c => !validDate(c.listed)).length,
    ruledOutByDate: entrantsRuledOutByDate(run, S).map(x => ({brand: x.c.brand, asin: x.c.asin, sold: sold(x.c), why: x.why})),
    singles: comps.filter(c => c.options === 1).length, variesBy,
    splitFamilies: (run.families || []).filter(f => (f.options || []).length > 1).length, splitOptions: opts, splitNoBadge: noBadge, splitMedianShare: round(median(shares), 2),
  };
}

// ---------- the end state: how many design or color options the most developed brand in the sample sells ----------
// Options that differ only by count or size are one design. Listings that share a "family" are counted once.
function matureBenchmark(run, S) {
  const brands = new Map(), seen = new Set();
  for (const c of run.competitors || []) {
    if (!c.brand) continue;
    const b = brands.get(c.brand) || {brand: c.brand, designs: 0, listings: 0, ratings: 0, unknownTheme: false};
    if (c.ratings != null) b.ratings = Math.max(b.ratings, c.ratings);
    const key = c.brand + '|' + (c.family || c.asin);
    if (!seen.has(key)) {
      seen.add(key); b.listings += 1;
      const byCount = /count|pack|size|quantit/i.test(c.variesBy || '');
      b.designs += c.options > 1 && !byCount ? c.options : 1;
      if (c.options > 1 && !c.variesBy) b.unknownTheme = true;
    }
    brands.set(c.brand, b);
  }
  const all = [...brands.values()].sort((a, b) => b.designs - a.designs);
  const established = all.filter(b => b.ratings >= S.competition.ratingsLine);
  return {top: (established.length ? established : all)[0] || null, established: established.length > 0, brands: all};
}

// ---------- the head term: the one search term every variation of the family has to sell to ----------
// Its 30-day searches set the most variations the family is planned to carry (the guide in DEFAULTS.endState).
function headTerm(run, S) {
  const n = run.niche || {}, searches = n.searches30d != null && isFinite(n.searches30d) ? n.searches30d : null;
  const g = S.endState.guide || [];
  const i = searches == null ? -1 : g.findIndex(b => b.under == null || searches < b.under);
  const row = i < 0 ? null : g[i], from = i > 0 ? g[i - 1].under : 0;
  let upTo = row ? row.upTo : S.endState.noVolume;
  if (S.endState.max != null) upTo = Math.min(upTo, S.endState.max);
  const band = !row ? null : row.under == null ? `${num(from)} searches or more` : from ? `${num(from)} to ${num(row.under)} searches` : `under ${num(row.under)} searches`;
  return {keyword: n.mainKeyword || null, searches, upTo, band, source: n.source || 'SoldScope', asOf: n.searchesAsOf || null};
}
// "yes" when a listing of that design shows on page one for the head term, "no" when it sells to another term.
const fitOf = x => { const f = String((x && x.headTermFit) || '').trim().toLowerCase(); return f === 'yes' || f === 'no' ? f : 'unknown'; };
// A true variation of the family's hero (4 Dec 2026): it may differ only in the allowed ways. "separate" when it differs in
// anything else or the researcher marked it no, "yes" when marked yes, "unknown" when not checked. mismatch: the theme it is
// filed under is not the one its difference belongs to (a grain under Color or Size).
const normWord = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
function variationOf(x, S) {
  const T = S.trueVariation, v = (x && x.variation) || {};
  const differs = (Array.isArray(v.differsBy) ? v.differsBy : v.differsBy ? String(v.differsBy).split(/[,;]/) : []).map(normWord).filter(Boolean);
  const other = differs.filter(w => !T.allowed.includes(w));
  const said = normWord(v.ofHero);
  const status = said === 'no' || other.length ? 'separate' : said === 'yes' ? 'yes' : 'unknown';
  const themes = [...new Set(differs.filter(w => T.themeFor[w]).map(w => T.themeFor[w]))];
  const theme = String(v.theme || '').trim();
  const filed = theme ? theme.split(/\s+x\s+|\s*[×,\/&+]\s*|\s+and\s+/i).map(normWord).filter(Boolean) : [];
  const wrong = status === 'yes' && filed.length ? themes.filter(t => !filed.includes(t.toLowerCase())) : [];
  const mismatch = wrong.length ? `It differs by ${differs.filter(w => wrong.includes(T.themeFor[w])).join(' and ')}, so it belongs under the ${wrong.join(' and ')} theme, not "${theme}". Filed under the wrong theme, Amazon may stop sharing reviews across the family.` : '';
  return {status, differs, other, themes, theme, mismatch, evidence: v.evidence || ''};
}
// The brand with the most design or color options that show a sales badge, from the families whose options were read.
// A family that varies only by count or size is one design. A family marked headTermFit "no" is left out.
function provenOnHeadTerm(run, S) {
  const by = new Map();
  for (const f of run.families || []) {
    if (!f.brand || fitOf(f) === 'no') continue;
    const opts = f.options || [], selling = opts.filter(o => sold(o) >= S.endState.provenLine).length;
    const byCount = /count|pack|size|quantit/i.test(f.variesBy || '');
    const b = by.get(f.brand) || {brand: f.brand, selling: 0, families: 0, read: 0};
    b.selling += byCount ? Math.min(1, selling) : selling; b.families += 1; b.read += opts.length;
    by.set(f.brand, b);
  }
  return [...by.values()].sort((a, b) => b.selling - a.selling)[0] || null;
}

// ---------- launch timing from the head term's weekly curve ----------
function timing(run, S) {
  const w = ((run.niche || {}).weeklySearches || []).map(([week, n]) => ({week, n})).filter(x => validDate(x.week)).sort((a, b) => (a.week < b.week ? -1 : 1));
  const orderDate = (run.order || {}).date || (run.run || {}).date;
  const design = (run.order || {}).designDays || 0;
  const lead = d => S.leadTimeDays + ([9, 10, 11].includes(toDate(d).getUTCMonth()) ? S.q4ExtraDays : 0);
  if (!validDate(orderDate)) return {status: 'Unknown', line: 'No order date, so no landing date.'};
  let landing = addDays(orderDate, design + S.leadTimeDays);
  if ([9, 10, 11].includes(toDate(landing).getUTCMonth())) landing = addDays(landing, S.q4ExtraDays);
  const out = {orderDate, landing, designDaysKnown: (run.order || {}).designDays != null};
  if (w.length < 40) return {...out, status: 'Unknown', line: `An order on ${nice(orderDate)} lands about ${nice(landing)}. No weekly search curve, so the season is unknown.`};
  const year = w.slice(-52), med = median(year.map(x => x.n));
  const peak = year.reduce((a, b) => (b.n > a.n ? b : a));
  Object.assign(out, {medianWeek: med, peakWeek: peak.week, peakSearches: peak.n, peakRatio: round(peak.n / med, 1), curveTo: year[year.length - 1].week});
  const near = year.filter(x => Math.abs(daysBetween(x.week, addDays(landing, -364))) <= 14);
  out.landingIndex = near.length ? round(median(near.map(x => x.n)) / med, 1) : null;
  if (peak.n < S.seasonRatio * med) return {...out, status: 'Evergreen', line: `Evergreen: the best week (${nice(peak.week)}, ${peak.n.toLocaleString('en-US')} searches) is ${out.peakRatio} times the median week, under ${S.seasonRatio} times. An order on ${nice(orderDate)} lands about ${nice(landing)}.`};
  const i = year.indexOf(peak); let a = i, b = i;
  while (a > 0 && year[a - 1].n >= S.seasonRatio * med) a--;
  while (b < year.length - 1 && year[b + 1].n >= S.seasonRatio * med) b++;
  let ramp = year[a].week, end = year[b].week;
  while (end < orderDate) { ramp = addDays(ramp, 364); end = addDays(end, 364); }
  const orderBy = r => { const landBy = addDays(r, -S.landBeforeRampDays); return addDays(landBy, -(design + lead(landBy))); };
  Object.assign(out, {ramp, peakEnds: end, orderBy: orderBy(ramp), nextRamp: addDays(ramp, 364), nextOrderBy: orderBy(addDays(ramp, 364))});
  const season = `peak weeks ${nice(ramp)} to ${nice(end)}`;
  if (landing <= addDays(ramp, -S.landBeforeRampDays)) out.status = 'On time';
  else if (landing <= end) out.status = 'Late';
  else out.status = 'Misses the peak';
  const idx = out.landingIndex == null ? '' : ` Searches in the landing weeks ran at ${out.landingIndex} times the median week last year.`;
  out.line = out.status === 'On time'
    ? `On time: an order on ${nice(orderDate)} lands about ${nice(landing)}, at least ${S.landBeforeRampDays} days before the ramp (${season}).`
    : out.status === 'Late'
      ? `Late: an order on ${nice(orderDate)} lands about ${nice(landing)}, ${daysBetween(ramp, landing)} days after the ramp (${season}). The order-by date was ${nice(out.orderBy)}.`
      : `Misses the peak: an order on ${nice(orderDate)} lands about ${nice(landing)}, after the ${season}. The order-by date was ${nice(out.orderBy)}.${idx} For the next peak (ramp about ${nice(out.nextRamp)}), order by ${nice(out.nextOrderBy)}.`;
  return out;
}

// ---------- selling now, or a possible contender ----------
// A design "sells now" on its reference listings' badges. A possible contender is read from four rising signals, recorded
// in the direction's `rising` block (references/rising-designs.md):
//   listings:   [{asin, brand, listed, rankThen, rankNow, sold, source, asOf}]   Keepa: listedSince, 30-day average ranks
//   terms:      [{keyword, searches30d, searchesNow, searchesYearAgo, weekly: [[date, n]], source, asOf}]   SoldScope, SQP, Brand Analytics
//   conversion: [{keyword, rate, headRate, measure, competing, source, asOf}]   the same measure for the term and the head term
//   offAmazon:  [{source: 'TikTok | Etsy | Pinterest | Google Trends', evidence, url, asOf}]
// Each signal is met (true), not met (false) or not read (null). Nothing here calls a connector.
const STAGES = {now: 'Selling now', contender: 'Possible contender', unproven: 'Not proven yet'};
function sellsNow(refs, S) {
  const C = S.contenders.sellingNow, selling = (refs || []).filter(r => sold(r) >= C.line);
  return new Set(selling.map(r => r.brand)).size >= C.brands || selling.some(r => sold(r) >= C.oneListing);
}
// The growth of a style term: the last four weeks against the same four weeks a year earlier when the weekly curve is there,
// else searchesNow against searchesYearAgo.
function termGrowth(t) {
  const w = (t.weekly || []).filter(x => Array.isArray(x) && validDate(x[0]) && x[1] != null).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (w.length >= 56) {
    const last = w.slice(-4), now = last.reduce((a, x) => a + x[1], 0);
    const then = last.map(x => w.find(y => Math.abs(daysBetween(y[0], addDays(x[0], -364))) <= 3)).filter(Boolean);
    if (then.length === 4) { const was = then.reduce((a, x) => a + x[1], 0); return {now, was, growth: was ? now / was - 1 : (now ? Infinity : null), how: 'the last 4 weeks against the same weeks a year earlier'}; }
  }
  if (t.searchesNow != null && t.searchesYearAgo != null) return {now: t.searchesNow, was: t.searchesYearAgo, growth: t.searchesYearAgo ? t.searchesNow / t.searchesYearAgo - 1 : (t.searchesNow ? Infinity : null), how: 'now against a year ago'};
  return {now: null, was: null, growth: null, how: ''};
}
function risingSignals(x, run, S) {
  const C = S.contenders, R = x.rising || {}, runDate = (run.run || {}).date, head = (run.niche || {}).mainKeyword;
  const out = [];
  // 1. A new listing climbing fast.
  const ls = (R.listings || []).filter(l => l && (l.asin || l.brand));
  if (!ls.length) out.push({key: 'climbing', label: 'New listing climbing', amazon: true, met: null, detail: 'Not read'});
  else {
    const read = ls.map(l => ({...l, age: validDate(l.listed) && validDate(runDate) ? daysBetween(l.listed, runDate) : null, climb: l.rankThen > 0 && l.rankNow > 0 ? round(l.rankThen / l.rankNow, 1) : null}));
    const hit = read.filter(l => l.age != null && l.age <= C.newListingDays && l.climb != null && l.climb >= C.rankClimb).sort((a, b) => b.climb - a.climb)[0];
    const show = l => `${[l.brand, l.asin].filter(Boolean).join(' ')}${l.age != null ? `, listed ${nice(l.listed)} (${Math.round(l.age / 30.44)} months before the run)` : ', listing date not read'}${l.climb != null ? `, rank ${num(l.rankThen)} to ${num(l.rankNow)} (${l.climb} times better)` : ', ranks not read'}${sold(l) ? `, ${num(sold(l))}+ a month` : ''}`;
    out.push(hit ? {key: 'climbing', label: 'New listing climbing', amazon: true, met: true, detail: show(hit)}
      : {key: 'climbing', label: 'New listing climbing', amazon: true, met: false, detail: `No listing under ${Math.round(C.newListingDays / 30.44)} months old whose rank at least ${C.rankClimb === 2 ? 'halved' : `improved ${C.rankClimb} times`}: ${read.map(show).join('; ')}`});
  }
  // 2. A style term growing.
  const ts = (R.terms || []).filter(t => t && t.keyword);
  if (!ts.length) out.push({key: 'search', label: 'Search term growing', amazon: true, met: null, detail: 'Not read'});
  else {
    const read = ts.map(t => { const g = termGrowth(t); const size = t.searches30d != null ? t.searches30d : null; return {...t, ...g, size, big: size == null ? null : size >= C.termMinSearches}; });
    const hit = read.filter(t => t.growth != null && t.growth >= C.searchGrowth && t.big !== false && t.size != null).sort((a, b) => b.growth - a.growth)[0];
    const show = t => `"${t.keyword}"${t.size != null ? ` ${num(t.size)} searches in 30 days` : ' (30-day searches not recorded)'}${t.growth == null ? ', growth not read' : t.growth === Infinity ? ', new this year' : `, ${t.growth >= 0 ? 'up' : 'down'} ${Math.round(Math.abs(t.growth) * 100)}% (${t.how})`}${t.source ? `, ${t.source}` : ''}${t.asOf ? ` to ${nice(t.asOf)}` : ''}`;
    out.push(hit ? {key: 'search', label: 'Search term growing', amazon: true, met: true, detail: show(hit)}
      : {key: 'search', label: 'Search term growing', amazon: true, met: false, detail: `No term with ${num(C.termMinSearches)}+ searches in 30 days up ${Math.round(C.searchGrowth * 100)}% or more on a year ago: ${read.map(show).join('; ')}`});
  }
  // 3. Converts well with few listings competing.
  const cs = (R.conversion || []).filter(c => c && c.keyword);
  if (!cs.length) out.push({key: 'conversion', label: 'Converts well, few rivals', amazon: true, met: null, detail: 'Not read'});
  else {
    const read = cs.map(c => ({...c, ratio: c.rate != null && c.headRate > 0 ? round(c.rate / c.headRate, 2) : null}));
    const hit = read.filter(c => c.ratio != null && c.ratio >= C.convertsAbove && c.competing != null && c.competing <= C.fewCompeting).sort((a, b) => b.ratio - a.ratio)[0];
    const show = c => `"${c.keyword}"${c.ratio == null ? ', conversion not read against the head term' : ` converts at ${c.ratio} times ${head ? `"${head}"` : 'the head term'}${c.measure ? ` (${c.measure})` : ''}`}${c.competing == null ? ', competing listings not counted' : `, ${c.competing} listing${c.competing === 1 ? '' : 's'} showing the design on its page one`}${c.source ? `, ${c.source}` : ''}${c.asOf ? ` to ${nice(c.asOf)}` : ''}`;
    out.push(hit ? {key: 'conversion', label: 'Converts well, few rivals', amazon: true, met: true, detail: show(hit)}
      : {key: 'conversion', label: 'Converts well, few rivals', amazon: true, met: false, detail: `Not ${C.convertsAbove} times the head term's conversion with ${C.fewCompeting} or fewer listings: ${read.map(show).join('; ')}`});
  }
  // 4. Off Amazon: two independent sources.
  const os = (R.offAmazon || []).filter(o => o && o.source && (o.evidence || o.url));
  if (!os.length) out.push({key: 'offAmazon', label: 'Rising off Amazon', amazon: false, met: null, detail: 'Not read'});
  else {
    const sources = [...new Set(os.map(o => String(o.source).trim().toLowerCase()))];
    const show = o => `${o.source}: ${o.evidence || o.url}${o.asOf ? ` (${nice(o.asOf)})` : ''}`;
    out.push({key: 'offAmazon', label: 'Rising off Amazon', amazon: false, met: sources.length >= C.offAmazonSources, detail: `${sources.length} source${sources.length === 1 ? '' : 's'}${sources.length < C.offAmazonSources ? ` (${C.offAmazonSources} needed)` : ''}: ${os.map(show).join('; ')}`});
  }
  const met = out.filter(s => s.met === true), read = out.filter(s => s.met !== null);
  return {signals: out, met: met.length, read: read.length, amazonMet: met.some(s => s.amazon), looked: read.length > 0, note: R.note || ''};
}
function stageOf(x, run, S) {
  const rise = risingSignals(x, run, S);
  const now = sellsNow(x.references, S);
  const contender = !now && rise.met >= S.contenders.signalsNeeded && rise.amazonMet;
  return {stage: now ? STAGES.now : contender ? STAGES.contender : STAGES.unproven, rise};
}
const metList = rise => rise.signals.filter(s => s.met === true).map(s => s.label.toLowerCase()).join(', ');

// ---------- demand and verdict for each direction ----------
function judgeDirections(run, S, sums, time) {
  const ours = run.ours || {};
  const existing = /existing/i.test((run.run || {}).kind || '');
  const blocking = (run.compliance || []).filter(f => f.blocks && f.status !== 'cleared');
  return (run.directions || []).map(d => {
    const refs = (d.references || []).filter(r => sold(r) >= 50);
    const brands = new Set(refs.map(r => r.brand));
    const like = refs.filter(r => r.likeForLike !== false);
    const bestLike = Math.max(0, ...like.map(sold)), best = Math.max(0, ...refs.map(sold));
    const strong = brands.size >= 2 && like.length >= 1;
    const leads = (d.references || []).filter(r => r.leadsFamily).length;
    const {stage, rise} = stageOf(d, run, S);
    let verdict, why;
    // A possible contender is a 200-pack test whatever its few sales say. Money and season still hold it.
    if (stage === STAGES.contender) {
      if (sums.word === 'Fails') { verdict = 'Hold'; why = 'The money fails at this price.'; }
      else if (d.sellsOnlyInSeason && time.status === 'Misses the peak') { verdict = 'Hold'; why = 'It only sells in season and the order-by date has passed.'; }
      else { verdict = 'Pilot'; why = `Possible contender: it does not sell now${best ? ` (best ${num(best)}+ a month${brands.size ? `, ${brands.size === 1 ? 'one brand' : brands.size + ' brands'}` : ''})` : ''}, but ${rise.met} rising signals are met (${metList(rise)}). A ${S.order.option}-pack test, never the hero, not advertised at first.`; }
    }
    else if (!refs.length) { verdict = 'Hold'; why = 'No verified reference listing with sales.'; }
    else if (sums.word === 'Fails') { verdict = 'Hold'; why = 'The money fails at this price.'; }
    else if (d.sellsOnlyInSeason && time.status === 'Misses the peak') { verdict = 'Hold'; why = 'It only sells in season and the order-by date has passed.'; }
    else if (existing && bestLike <= sold(ours)) { verdict = 'Pilot'; why = `Its best like-for-like reference (${bestLike ? bestLike + '+' : 'none'}) sells no more than our current pack (${sold(ours)}+), so it may only move buyers between our own designs.`; }
    else if (!strong) { verdict = 'Pilot'; why = brands.size < 2 ? 'Only one brand sells it.' : 'No like-for-like pack sells it.'; }
    else if (sums.word === 'Clears') { verdict = 'Go'; why = `${brands.size} independent brands sell it (best ${best}+), at least one on a like-for-like pack, and the money clears.`; }
    else { verdict = 'Go, on condition'; why = `${brands.size} independent brands sell it (best ${best}+). The money is ${sums.word.toLowerCase()}: ${sums.word === 'Unknown' ? `the quote must land at ${money(sums.target)} a pack or less` : 'test the price before a full order'}.`; }
    if (verdict === 'Go' && blocking.length) { verdict = 'Go, on condition'; why += ` Open check first: ${blocking.map(f => f.area).join(', ')}.`; }
    // Every variation has to sell to the head term. Not checked is an open condition, not a pass.
    const fit = fitOf(d), head = (run.niche || {}).mainKeyword;
    if (fit === 'unknown' && verdict === 'Go') { verdict = 'Go, on condition'; why += ` Open check first: show that a listing of this design is on page one for the head term${head ? ` "${head}"` : ''}.`; }
    // A true variation of the hero. Not checked is an open condition from the check's start date.
    const variation = variationOf(d, S), checked = ((run.run || {}).date || '') >= S.trueVariation.checkFrom;
    if (variation.status === 'unknown' && checked && /^(Go|Pilot)/.test(verdict)) { if (verdict === 'Go') verdict = 'Go, on condition'; why += ' Open check first: show it is the same product as the hero in another color, pattern, texture, design or size, in the same pack count, and nothing else (variation.differsBy).'; }
    if (variation.mismatch) why += ` ${variation.mismatch}`;
    const suggested = verdict;
    if (d.verdictOverride) { verdict = d.verdictOverride; why = `${d.overrideReason || 'No reason given.'} (The rules suggested ${suggested}.)`; }
    const outside = fit === 'no', own = verdict;
    const separate = !outside && variation.status === 'separate';
    if (separate) { why = `A different product from the family's hero${variation.other.length ? `: it differs in ${variation.other.join(', ')}` : ''}. ${variation.evidence ? variation.evidence.replace(/[.\s]*$/, '.') + ' ' : ''}A family holds only the same product in another color, pattern, texture, design or size, in the same pack count (Amazon shares reviews only across true variations; another pack count is its own listing), so it is offered as its own listing with its own reviews${own === 'Hold' ? '' : ` (on its own evidence the rules gave ${own})`}.`; verdict = 'Separate listing'; }
    if (outside) { why = `It does not sell to the head term${head ? ` "${head}"` : ''}${d.sellsTo ? `: it sells to "${d.sellsTo}"` : ''}. ${d.fitEvidence ? d.fitEvidence.replace(/[.\s]*$/, '.') : 'No evidence was recorded.'} It is not a variation of this family. Research it as its own listing${verdict === 'Hold' ? '' : ` (on its own evidence the rules gave ${verdict})`}.`; verdict = 'Outside this family'; }
    return {id: d.id, name: d.name, what: d.what, verdict, suggested, why, brands: brands.size, best, bestLike, leads, seasonOnly: d.sellsOnlyInSeason ? 1 : 0, refs: d.references || [], fit, fitEvidence: d.fitEvidence || '', sellsTo: d.sellsTo || '', outside: outside || separate, separate, own, variation, stage, rise};
  });
}

// ---------- the entry plan: how many variations, which is the hero, how many to order ----------
function entryPlan(run, S, sums, judged, pattern, bench, time) {
  const ours = run.ours || {};
  const existing = /existing/i.test((run.run || {}).kind || '');
  // Designs that sell now come first; possible contenders queue apart and take at most one place a launch (3 Dec 2026).
  const stageRank = d => (d.stage === STAGES.now ? 0 : d.stage === STAGES.unproven ? 1 : 2);
  const rank = judged.filter(d => d.verdict !== 'Hold' && !d.outside).sort((a, b) => (stageRank(a) - stageRank(b)) || (a.seasonOnly - b.seasonOnly) || ((a.fit !== 'yes') - (b.fit !== 'yes')) || (b.rise.met - a.rise.met) || (b.brands - a.brands) || (b.leads - a.leads) || (b.bestLike - a.bestLike) || (b.best - a.best));
  const mainQ = rank.filter(d => d.stage !== STAGES.contender), contQ = rank.filter(d => d.stage === STAGES.contender);
  const C = S.contenders;
  // One launch's picks: the designs that sell now first, then one possible contender, last, when the launch has `placeFrom`
  // places or more, or when nothing else is left to fill it. A contender is never the hero.
  const pickLaunch = (cap, heroFirst) => {
    if (cap <= 0) return [];
    const take = contQ.length > 0 && C.perLaunch > 0 && (cap >= C.placeFrom || mainQ.length < cap) && !(heroFirst && !mainQ.length);
    const picks = mainQ.splice(0, Math.max(0, cap - (take ? Math.min(C.perLaunch, contQ.length) : 0)));
    if (take) picks.push(...contQ.splice(0, Math.min(C.perLaunch, cap - picks.length)));
    return picks;
  };
  const plan = {existing, lines: [], notes: [], variations: [], contenders: contQ.map(d => d.name)};
  // The end state first: the first launch is a step toward it.
  // The suggested number: what is shown to sell on the head term, no more than the head term's size can carry.
  const E = run.endState || {}, live = existing ? Math.max(1, ours.options || 1) : 0, evidenced = live + rank.length;
  const head = headTerm(run, S), proven = provenOnHeadTerm(run, S);
  const fromRule = Math.max(1, Math.min(head.upTo, Math.max(proven ? proven.selling : 0, evidenced)));
  let target = Math.max(E.target != null ? E.target : fromRule, live);
  const cover = (units, low, base) => ({atBase: months(units, base), atLow: months(units, low)});
  const flag = (c, isHero) => {
    const need = (S.readSalesDays + S.leadTimeDays) / 30, cap = S.capDays / 30, f = [];
    if (c.atBase != null && c.atBase < need) f.push(`Sells out in about ${c.atBase} months at the expected rate, before a reorder placed after ${S.readSalesDays} days of sales can land (${need.toFixed(0)} months)${isHero ? '. Decide the reorder at day ' + S.readSalesDays : ': reorder as soon as it sells'}.`);
    if (c.atLow != null && c.atLow > cap) f.push(`Holds ${c.atLow} months at the low rate, over the ${S.capDays}-day cap.`);
    return f;
  };
  if (existing) {
    const room = Math.max(0, target - live);
    const first = pickLaunch(Math.min(rank.length, S.endState.wave, room), false);
    plan.count = first.length; plan.first = first;
    plan.hero = {name: `${ours.name || 'the existing product'} (already selling)`, existing: true, why: 'The existing best seller stays the hero and the only one advertised. The new options sell from its traffic.'};
    plan.countWhy = `The family has ${live} option${live === 1 ? '' : 's'} today and the end state is ${target}. Each launch adds up to ${S.endState.wave}, and ${rank.length} direction${rank.length === 1 ? '' : 's'} passed${contQ.length || first.some(d => d.stage === STAGES.contender) ? `, possible contenders taking at most ${C.perLaunch} place a launch` : ''}.`;
    first.forEach(d => {
      const capBy = d.bestLike || d.best || Infinity;
      const share = d.stage === STAGES.contender ? S.optionShare.low : S.optionShare.base;   // a contender is a test: planned at the low share
      const base = ours.unitsPerMonth != null ? Math.min(ours.unitsPerMonth * share, capBy) : null;
      const low = ours.unitsPerMonth != null ? Math.min(ours.unitsPerMonth * S.optionShare.low, capBy) : null;
      const high = ours.unitsPerMonth != null ? Math.min(ours.unitsPerMonth * S.optionShare.high, capBy) : null;
      const cann = d.bestLike <= sold(ours) ? S.cannibalisation.referenceNoHigherThanOurs : S.cannibalisation.referenceHigher;
      const units = S.order.option, c = cover(units, low, base);
      plan.variations.push({role: 'option', id: d.id, name: d.name, verdict: d.verdict, stage: d.stage, low: round(low, 0), base: round(base, 0), high: round(high, 0), netNew: base == null ? null : round(base * (1 - cann), 0), cannibalisation: cann, units, cover: c, flags: flag(c, false), fourMonths: base == null ? null : up50(base * (S.readSalesDays + S.leadTimeDays) / 30)});
    });
  } else {
    const comps = (run.competitors || []).filter(c => c.likeForLike !== false);
    const entrants = recentEntrants(run, S, true);
    const heroBase = entrants.length ? median(entrants.map(sold)) : (median(comps.map(sold)) || 0) * 0.25;
    const heroLow = heroBase * S.entrantLowShare;
    plan.heroBasis = entrants.length ? `the median of ${entrants.length} recent entrants (like-for-like listings under ${S.entrantRatingsUnder} ratings from brands with no established listing in the sample: ${entrants.map(c => `${c.brand} ${sold(c)}+${validDate(c.listed) ? ` (listed ${nice(c.listed)}, ${monthsSince(c.listed, (run.run || {}).date)} months before the run)` : ''}`).join(', ')})` : 'a quarter of the median like-for-like listing, because no recent entrant was sampled';
    const optionOk = heroBase * S.optionShare.base * (S.capDays / 30) >= S.order.option;
    const both = [pattern.medianOptions, pattern.entrantMedianOptions].filter(x => x != null);
    const wanted = both.length ? both.reduce((a, b) => a + b, 0) / both.length : S.variations.fallback;   // halfway between all families and recent entrants
    let count = Math.max(S.variations.min, Math.min(S.variations.max, Math.ceil(wanted - 0.5)));           // a half rounds down
    if (!optionOk) count = 1;
    // The hero comes only from a design that sells now: no family is started on possible contenders alone.
    const heroReady = mainQ.length > 0 && mainQ[0].stage === STAGES.now;
    const first = heroReady ? pickLaunch(Math.min(count, rank.length), true) : [];
    plan.count = first.length; plan.first = first;
    plan.noHero = !heroReady && rank.length > 0;
    plan.countWhy = `The ${pattern.families} sampled families carry a median of ${pattern.medianOptions} option${pattern.medianOptions === 1 ? '' : 's'}${pattern.entrants ? `, and the ${pattern.entrants} recent entrants a median of ${pattern.entrantMedianOptions}` : ' (no recent entrant was sampled)'}. Halfway between the two, kept between ${S.variations.min} and ${S.variations.max} for a first launch, is ${count}. ${rank.length} direction${rank.length === 1 ? '' : 's'} passed.${optionOk ? '' : ` An option here would sell under ${S.order.option} packs in ${S.capDays} days, so start with the hero alone.`}${first.some(d => d.stage === STAGES.contender) ? ` The last place goes to a possible contender: a launch of ${C.placeFrom} places keeps one for it, or it fills a place no design that sells now is left for.` : ''}${plan.noHero ? ' No design that passed sells now, and the hero comes only from one that does, so nothing is ordered.' : ''}`;
    first.forEach((d, i) => {
      if (i === 0) {
        let units = Math.max(S.order.hero, up50(heroLow * (S.readSalesDays + S.leadTimeDays) / 30)), note = null;
        if (units > S.order.heroMax) { note = `Four months at the low rate would be ${num(units)}. Over ${num(S.order.heroMax)} for a main variation needs the owner's OK, so ${num(S.order.heroMax)}.`; units = S.order.heroMax; }
        if (heroLow > 0 && S.order.hero / heroLow > S.capDays / 30) { units = S.order.heroSlow; note = `${S.order.hero} would be over ${S.capDays} days at the low rate, so ${S.order.heroSlow} (confirm the factory accepts it).`; }
        const c = cover(units, heroLow, heroBase);
        plan.hero = {id: d.id, name: d.name, why: `${d.brands} independent brand${d.brands === 1 ? '' : 's'} sell it${d.leads ? `, it is the best seller inside ${d.leads} competitor famil${d.leads === 1 ? 'y' : 'ies'}` : ''}, and its best like-for-like reference shows ${d.bestLike || d.best}+ a month.`};
        plan.variations.push({role: 'hero', id: d.id, name: d.name, verdict: d.verdict, stage: d.stage, low: round(heroLow, 0), base: round(heroBase, 0), units, cover: c, flags: flag(c, true), note});
      } else {
        const contender = d.stage === STAGES.contender;   // a contender is a test: planned at the low share
        const low = heroLow * S.optionShare.low, base = heroBase * (contender ? S.optionShare.low : S.optionShare.base), units = S.order.option, c = cover(units, low, base);
        plan.variations.push({role: 'option', id: d.id, name: d.name, verdict: d.verdict, stage: d.stage, low: round(low, 0), base: round(base, 0), units, cover: c, flags: flag(c, false)});
      }
    });
  }
  plan.totalUnits = plan.variations.reduce((s, v) => s + v.units, 0);
  const cost = ours.landedCost != null ? ours.landedCost : sums.target;
  plan.cash = cost == null ? null : round(plan.totalUnits * cost, 0);
  plan.cashAtMost = ours.landedCost == null;
  plan.cashBasis = ours.landedCost != null ? `our landed cost of ${money(ours.landedCost)}` : sums.target != null ? `the target landed cost of ${money(sums.target)}` : null;
  plan.notOrdered = [...mainQ, ...contQ].map(d => d.name);

  // ---------- the end state and the launches that reach it ----------
  target = Math.max(target, live + plan.count);
  const top = bench.top, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const label = w => (existing ? (['Next launch', 'Second launch from now', 'Third launch from now'][w] || `Launch ${w + 1} from now`) : `Launch ${w + 1}`);
  const slots = [];
  if (existing) for (let i = 0; i < live; i++) slots.push({name: i === 0 ? (ours.name || 'The existing product') : ((ours.optionNames || [])[i] || `Existing option ${i + 1}`), wave: -1, stage: 'Live', fit: 'live', headTerm: 'Live: read its own rank for the head term', role: i === 0 ? 'hero' : 'option', status: i === 0 ? 'Already selling. Stays the hero and the only one advertised.' : 'Already selling.', units: null});
  const fitText = q => (q.fit === 'yes' ? `Yes${q.fitEvidence ? `: ${q.fitEvidence}` : ''}` : `Not checked yet${q.fitEvidence ? `: ${q.fitEvidence}` : ''}`);
  const cands = (E.candidates || []).filter(c => c && c.name).map(c => ({name: c.name, candidate: true, evidence: c.evidence || '', fit: fitOf(c), fitEvidence: c.fitEvidence || '', sellsTo: c.sellsTo || '', variation: variationOf(c, S)}));
  const item = d => ({name: d.name, id: d.id, verdict: d.verdict, fit: d.fit, fitEvidence: d.fitEvidence, tag: d.stage, signals: d.rise ? d.rise.met : 0, evidence: d.stage === STAGES.contender ? `Rising: ${metList(d.rise)}${d.best ? `; best ${num(d.best)}+ a month today` : ''}` : `Sold by ${plural(d.brands, 'brand')}${d.best ? `, best ${num(d.best)}+ a month` : ''}`});
  // Wave by wave: the first launch is the picks above; each later launch takes up to `wave` places, designs that sell now and
  // the candidates first, and at most one possible contender (the last place of a launch of three, or a place nothing else fills).
  const inFamily = cands.filter(c => c.variation.status !== 'separate');
  mainQ.push(...inFamily.filter(c => c.fit === 'yes'), ...inFamily.filter(c => c.fit === 'unknown'));   // a candidate shown to sell to the head term comes first
  const placed = (plan.first || []).map(d => ({q: d.candidate ? d : item(d), w: 0}));
  for (let w = 1; mainQ.length || contQ.length; w++) pickLaunch(S.endState.wave, false).forEach(d => placed.push({q: d.candidate ? d : item(d), w}));
  delete plan.first;
  const outside = [...judged.filter(d => d.outside && !d.separate), ...cands.filter(c => c.fit === 'no' && c.variation.status !== 'separate')].map(x => ({name: x.name, sellsTo: x.sellsTo, evidence: x.fitEvidence}));
  const separate = [...judged.filter(d => d.separate), ...cands.filter(c => c.variation.status === 'separate')].map(x => ({name: x.name, other: x.variation.other, evidence: x.variation.evidence, own: x.candidate ? null : x.own}));
  const counts = [];
  placed.forEach(({w}) => { counts[w] = (counts[w] || 0) + 1; });
  placed.forEach(({q, w}, i) => {
    const v = w === 0 ? plan.variations[i] : null;
    slots.push({name: q.name, id: q.id, wave: w, stage: label(w), role: v ? v.role : 'option', units: v ? v.units : S.order.option, evidence: q.evidence, fit: q.fit, headTerm: fitText(q), tag: q.candidate ? 'Not researched yet' : q.tag,
      status: q.candidate ? 'Candidate, not researched yet: it needs its own verdict before it is ordered' : w === 0 ? q.verdict : q.tag === STAGES.contender ? 'Pilot, possible contender: a 200-pack test when its launch opens, if its signals still hold' : q.verdict === 'Pilot' ? 'Pilot: order it only when the evidence firms up, otherwise the next candidate takes the place' : q.verdict});
  });
  // Open places fill the room left in the later launches, then new launches.
  const capOf = w => (w === 0 ? plan.count : S.endState.wave);
  for (let i = placed.length, w = 1; live + i < target; i++) {
    while ((counts[w] || 0) >= capOf(w)) w++;
    counts[w] = (counts[w] || 0) + 1;
    slots.push({name: 'Open place', wave: w, stage: label(w), role: 'option', units: S.order.option, evidence: '', fit: 'open', headTerm: 'To be shown when it is chosen', status: 'Open: choose it from what sells to the head term once the family is live', open: true, tag: ''});
  }
  const beyondDetail = slots.splice(target), beyond = beyondDetail.map(x => x.name);
  const land = order => { let l = addDays(order, S.leadTimeDays); if ([9, 10, 11].includes(toDate(l).getUTCMonth())) l = addDays(l, S.q4ExtraDays); return l; };
  const launches = []; let order = validDate(time.orderDate) ? time.orderDate : null, landing = validDate(time.landing) ? time.landing : null;
  const lastWave = Math.max(0, ...slots.map(x => x.wave));
  for (let w = 0; w <= lastWave; w++) {
    if (w > 0 && landing) { order = addDays(landing, S.endState.readDays); landing = land(order); }
    const mine = slots.filter(x => x.wave === w);
    mine.forEach(x => { x.order = order; x.landing = landing; });
    if (mine.length) launches.push({wave: w, label: label(w), names: mine.map(x => x.name), units: mine.reduce((a, x) => a + (x.units || 0), 0), order, landing});
  }
  if (plan.noHero) { launches.length = 0; slots.forEach(x => { if (x.wave >= 0) { x.stage = 'Not planned yet'; x.order = null; x.landing = null; } }); }
  const lead = plan.variations[0] && judged.find(d => d.id === plan.variations[0].id);
  plan.recommendation = lead ? {verdict: lead.verdict, why: lead.why} : {verdict: 'Hold', why: plan.noHero ? `No design that passed sells now (${C.sellingNow.brands} brands at ${C.sellingNow.line}+ a month, or one listing at ${num(C.sellingNow.oneListing)}+). The hero comes only from a design that sells now, so the family is not started on possible contenders alone: ${rank.map(d => d.name).join(', ')} wait for a design that sells.` : rank.length ? 'The family is already at its end state, so nothing new is ordered.' : 'No direction passed.'};
  const unchecked = slots.filter(x => x.fit === 'unknown').length;
  const headWhy = head.searches != null
    ? `The head term${head.keyword ? ` "${head.keyword}"` : ''} has ${num(head.searches)} searches in 30 days. The starting guide for ${head.band} is up to ${head.upTo} variations${S.endState.max != null && head.upTo === S.endState.max ? ' (capped for this run)' : ''}.`
    : `The head term${head.keyword ? ` "${head.keyword}"` : ''} has no search volume recorded, so the guide could not be read and ${head.upTo} is the ceiling. Record niche.searches30d.`;
  const provenWhy = proven
    ? `${proven.brand} has the most options selling on it: ${plural(proven.selling, 'design or color option')} with a badge of ${S.endState.provenLine}+ a month (${plural(proven.read, 'option')} read in ${proven.families === 1 ? '1 family' : `${proven.families} families`}).`
    : `No competitor family's option sales were read${top ? ` (${top.brand} lists ${plural(top.designs, 'design or color option')}${top.listings > 1 ? ` across ${top.listings} listings or families` : ''}, but which of them sell is not known)` : ''}.`;
  const hereWhy = `${existing ? `${plural(evidenced, 'option')} exist or passed here` : `${plural(rank.length, 'direction')} passed here`}${rank.length ? (rank.every(d => d.fit === 'yes') ? ', each shown to sell to the head term' : `, ${rank.filter(d => d.fit !== 'yes').length} of them not yet checked against the head term`) : ''}.`;
  plan.endState = {
    target, fromRule, suggested: fromRule, overridden: E.target != null, live, benchmark: top, head, proven, slots, launches, beyond, beyondDetail, outside, separate, unchecked,
    reached: launches.length ? launches[launches.length - 1].landing : null,
    why: `${headWhy} ${provenWhy} ${hereWhy} The suggested number is the larger of those two, no more than the guide: ${fromRule}.${E.target != null ? ` The researcher set ${E.target} for this run: ${E.targetWhy || 'no reason given'}.${E.target > head.upTo ? ` That is above the guide of ${head.upTo}.` : ''}` : ''}${target > (E.target != null ? E.target : fromRule) ? ` Raised to ${target} because that many are live or in this launch.` : ''}${E.note ? ` ${E.note}` : ''}`,
  };
  return plan;
}

// ---------- words that should trigger a compliance or rights check ----------
const CHECKS = [
  {area: "Children's product", re: /\b(kids?|child(ren)?|toddlers?|bab(y|ies)|classroom|students?|preschool|kindergarten|boys?|girls?)\b/i, ask: "Made for or marketed to children 12 and under? Then it needs a Children's Product Certificate and tracking information. Printed paper has exemptions; coatings, adhesives, magnets and anything worn on skin do not get them by default.", owner: 'Procurement'},
  {area: 'Skin contact', re: /\b(tattoos?|face paint|body stickers?|nail)\b/i, ask: 'Applied to skin: cosmetic ingredient and labelling rules apply, and Amazon asks for safety documents for temporary tattoos.', owner: 'Procurement', blocks: true},
  {area: 'Magnets or small parts', re: /\b(magnet(ic|s)?|button batter(y|ies)|small parts?)\b/i, ask: 'Magnets and small parts carry their own safety rules and warning labels.', owner: 'Procurement', blocks: true},
  {area: 'Bible text', re: /\b(bible|scripture|verses?|psalms?|christian|prayer|faith)\b/i, ask: 'Which translation is quoted? NIV, ESV, NLT, NKJV, NASB and CSB are copyrighted and have quotation limits. KJV and WEB are public domain in the US.', owner: 'Brand Visuals'},
  {area: 'Licensed characters, teams or brands', re: /\b(disney|marvel|pokemon|pokémon|bluey|barbie|sanrio|hello kitty|nfl|nba|mlb|harry potter|taylor swift|stanley|lego|minecraft|peanuts|snoopy)\b/i, ask: 'A licensed name or character. Do not design with it or put it in listing copy.', owner: 'Brand Visuals', blocks: true},
  {area: 'Claims that need evidence', re: /\b(water[- ]?proof|water[- ]?resistant|non[- ]?toxic|eco[- ]?friendly|recycl(ed|able)|fsc|biodegradable|bpa[- ]?free|acid[- ]?free|made in (the )?usa|tear[- ]?proof|scratch[- ]?proof)\b/i, ask: 'A claim on the product or listing needs a test report, certificate or spec that backs it. The print file check (product-vetting-print-files) asks for the same.', owner: 'Procurement'},
  {area: 'Printed facts or quotes', re: /\b(trivia|facts?|quotes?|lyrics?|affirmations?)\b/i, ask: 'Printed facts need a source list. Quotes and lyrics from living or recently dead authors can be copyrighted.', owner: 'Brand Visuals'},
];
function complianceTriggers(run) {
  const ours = run.ours || {};
  const text = [ours.name, ...(ours.claims || []), ...(run.directions || []).map(d => `${d.name} ${d.what || ''}`), (run.niche || {}).mainKeyword, ...((run.listing || {}).leadWith || [])].filter(Boolean).join(' | ');
  const recorded = new Set((run.compliance || []).map(f => f.area));
  return CHECKS.map(c => { const m = text.match(c.re); return m ? {area: c.area, word: m[0], ask: c.ask, owner: c.owner, blocks: !!c.blocks, recorded: recorded.has(c.area)} : null; }).filter(Boolean);
}
function markKeywords(run) {
  const brands = [...new Set((run.competitors || []).map(c => (c.brand || '').toLowerCase()).filter(b => b.length >= 4))];
  return (run.keywords || []).slice().sort((a, b) => (b.searches || 0) - (a.searches || 0)).map(k => {
    const hit = brands.find(b => k.keyword.toLowerCase().includes(b));
    const main = (run.niche || {}).mainKeyword && k.keyword.toLowerCase() === run.niche.mainKeyword.toLowerCase();
    return {...k, mark: [k.mark, main ? 'the head term: the family is built to rank for it, and launch timing was read from it' : null, hit ? `brand term (${hit}): keep out of listing copy` : null].filter(Boolean).join('; ')};
  });
}

// Where the listings that sell on the head term are filed, and the browse node suggested to Catalog. run.catalog.listings holds one row a listing read, with
// its leaf node from Seller Central (MarketplaceAdPros get_selling_partner_catalog_item, classifications and salesRanks).
// A listing's badge is its own "sold", else the same ASIN's in the comparison or the leaders' listings. The node holding
// the most sales is suggested unless run.catalog.suggested names another with the reason; the alternative is the next node
// with at least two listings, unless run.catalog.alternative names one. It is a proposal: the node is Catalog's decision.
function browseNodes(run) {
  const C = run.catalog || {};
  const rows = (C.listings || []).filter(x => x && x.asin && x.nodeId != null && x.nodeId !== '');
  const base = {present: rows.length > 0, nodes: [], total: rows.length, suggested: null, alternative: null, asOf: C.asOf || (run.run || {}).date || null, source: C.source || '', ours: C.ours || '', note: C.note || ''};
  if (!rows.length) return base;
  const badge = {};
  (run.competitors || []).forEach(c => { if (c && c.asin && c.sold != null) badge[c.asin] = c.sold; });
  ((run.leaders || {}).brands || []).forEach(b => (b.listings || []).forEach(l => { if (l && l.asin && l.sold != null && badge[l.asin] == null) badge[l.asin] = l.sold; }));
  const by = new Map();
  rows.forEach(x => {
    const id = String(x.nodeId);
    if (!by.has(id)) by.set(id, {nodeId: id, node: x.node || '', path: x.path || '', asins: [], brandSet: new Set(), typeCount: {}, sold: 0, best: null});
    const n = by.get(id), s = x.sold != null ? x.sold : (badge[x.asin] || 0);
    n.asins.push(x.asin);
    n.brandSet.add(x.brand || x.asin);
    if (x.productType) n.typeCount[x.productType] = (n.typeCount[x.productType] || 0) + 1 + s / 1e6;
    n.sold += s;
    if (x.rank != null && (!n.best || x.rank < n.best.rank)) n.best = {asin: x.asin, brand: x.brand || '', rank: x.rank};
  });
  const nodes = [...by.values()].map(n => ({nodeId: n.nodeId, node: n.node, path: n.path, asins: n.asins, count: n.asins.length, brands: n.brandSet.size, brandNames: [...n.brandSet], productTypes: Object.keys(n.typeCount).sort((a, b) => n.typeCount[b] - n.typeCount[a]), sold: n.sold, best: n.best}))
    .sort((a, b) => b.sold - a.sold || b.count - a.count);
  const pick = (want, fallback) => {
    const id = want && want.nodeId != null && want.nodeId !== '' ? String(want.nodeId) : null;
    const n = id ? nodes.find(x => x.nodeId === id) : fallback;
    if (!n) return null;
    return {...n, productType: (want && want.productType) || n.productTypes[0] || '', why: (want && want.why) || '', chosen: !!id};
  };
  const suggested = pick(C.suggested, nodes[0]);
  const alternative = pick(C.alternative, nodes.find(n => suggested && n.nodeId !== suggested.nodeId && n.count >= 2));
  return {...base, nodes, suggested, alternative: alternative && suggested && alternative.nodeId === suggested.nodeId ? null : alternative};
}

// What the leading brands make a year ("write the yearly revenues into the leaders so that we have an idea
// of what the potential is. You can combine all the listings, similar to what Keepa does").
// Each listing: bought-past-month badge x today's price x 12. A brand: its listings on the head term added together.
// Badges are floors and one month is not a year, so the figure is revenue at today's rate, before fees, cost and ads.
// run.leaders.brands lists every listing counted for a brand. Without it, the listings in the comparison are grouped by brand.
const big = n => (n == null || !isFinite(n) ? 'unknown' : n >= 999500 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1000 ? '$' + Math.round(n / 1000) + 'k' : '$' + Math.round(n));
const yearOf = x => (x && x.price != null && sold(x) > 0 ? Math.round(x.price * sold(x) * 12) : null);
function leaders(run) {
  const G = run.leaders || {};
  const given = (G.brands || []).filter(b => b && b.brand && (b.listings || []).some(x => yearOf(x) != null));
  const fromComparison = () => Object.values((run.competitors || []).reduce((m, c) => { if (!c || !c.brand) return m; (m[c.brand] = m[c.brand] || {brand: c.brand, note: '', listings: []}).listings.push(c); return m; }, {}));
  const brands = (given.length ? given : fromComparison()).map(b => {
    const seen = new Set();
    const ls = (b.listings || []).filter(x => yearOf(x) != null && !(x.asin && seen.has(x.asin)) && (x.asin ? seen.add(x.asin) : true)).map(x => ({asin: x.asin, name: x.name || '', price: x.price, sold: sold(x), year: yearOf(x)})).sort((x, y) => y.year - x.year);
    const prices = ls.map(x => x.price);
    return {brand: b.brand, note: b.note || '', listings: ls, count: ls.length, units: ls.reduce((a, x) => a + x.sold, 0), year: ls.reduce((a, x) => a + x.year, 0), priceLow: prices.length ? Math.min(...prices) : null, priceHigh: prices.length ? Math.max(...prices) : null, best: ls[0] || null};
  }).filter(b => b.year > 0).sort((a, b) => b.year - a.year);
  const total = brands.reduce((a, b) => a + b.year, 0);
  brands.forEach(b => { b.share = total ? round(b.year / total, 2) : null; });
  // present what the top three brands make and the average a brand. The median is beside it because one big brand pulls the average up.
  const top = brands.slice(0, 3);
  return {brands, total, average: brands.length ? Math.round(total / brands.length) : null, median: brands.length ? Math.round(median(brands.map(b => b.year))) : null, top, topShare: total ? round(top.reduce((a, b) => a + b.year, 0) / total, 2) : null, units: brands.reduce((a, b) => a + b.units, 0), count: brands.reduce((a, b) => a + b.count, 0), complete: given.length > 0, asOf: G.asOf || (run.run || {}).date || null, source: G.source || '', middle: G.middle || '', notCounted: G.notCounted || ''};
}

// ---------- pack and price: what the market shows, and the options ----------
// The listings counted are the ones on the head term: run.leaders.brands when its listings carry "pack", else the comparison.
function packMarket(run, S) {
  const seen = new Set(), listings = []; let skipped = 0;
  const add = (x, brand) => {
    if (!x || x.price == null || sold(x) <= 0) return;
    if (!x.pack) { skipped++; return; }
    const k = x.asin || `${brand}|${x.name}`; if (seen.has(k)) return; seen.add(k);
    listings.push({asin: x.asin, brand, name: x.name || '', price: x.price, pack: x.pack, sold: sold(x), cents: round(x.price / x.pack * 100, 1)});
  };
  const lb = ((run.leaders || {}).brands || []), fromLeaders = lb.some(b => (b.listings || []).some(x => x && x.pack));
  if (fromLeaders) lb.forEach(b => (b.listings || []).forEach(x => add(x, b.brand))); else (run.competitors || []).forEach(c => add(c, c && c.brand));
  const units = listings.reduce((a, x) => a + x.sold, 0), raw = [];
  for (const x of listings.slice().sort((a, b) => a.pack - b.pack)) { const g = raw[raw.length - 1]; if (g && x.pack <= g[0].pack * (1 + S.offer.packBand)) g.push(x); else raw.push([x]); }
  const groups = raw.map(it => {
    const low = it[0].pack, high = it[it.length - 1].pack, u = it.reduce((a, x) => a + x.sold, 0), ps = it.map(x => x.price), cs = it.map(x => x.cents);
    return {low, high, label: low === high ? String(low) : `${low} to ${high}`, count: it.length, medianSold: median(it.map(x => x.sold)), units: u, share: units ? round(u / units, 2) : null, priceLow: Math.min(...ps), priceHigh: Math.max(...ps), centsLow: Math.min(...cs), centsHigh: Math.max(...cs), best: it.slice().sort((a, b) => b.sold - a.sold)[0]};
  });
  const mid = median(listings.map(x => x.sold)), wellLine = mid == null ? null : mid * S.offer.sellsWellTimesMedian;
  const well = wellLine == null ? [] : listings.filter(x => x.sold >= wellLine).sort((a, b) => b.sold - a.sold);
  const byCents = listings.slice().sort((a, b) => a.cents - b.cents), half = Math.floor(byCents.length / 2);
  const cheap = byCents.slice(0, half), dear = byCents.slice(byCents.length - half);
  return {
    listings, groups, units, brands: new Set(listings.map(x => x.brand)).size, medianSold: mid, wellLine, well, fromLeaders, skipped,
    wellCents: well.length ? {low: Math.min(...well.map(x => x.cents)), high: Math.max(...well.map(x => x.cents)), median: round(median(well.map(x => x.cents)), 1)} : null,
    cheap: half ? {upTo: cheap[cheap.length - 1].cents, medianSold: median(cheap.map(x => x.sold))} : null,
    dear: half ? {from: dear[0].cents, medianSold: median(dear.map(x => x.sold))} : null,
  };
}
// Each option: price per piece, what is kept after Amazon's fees, the target landed cost at the placeholder ad share and at a
// higher one, how far it sits from the best seller of its kind, and what the listings read show for that count and price.
function offer(run, S, market) {
  const O = run.offer || {}, ours = run.ours || {};
  const options = (O.options || []).filter(o => o && o.price != null && o.pack).map(o => {
    const rate = o.referralRate != null ? o.referralRate : ours.referralRate != null ? ours.referralRate : 0.15;
    const fee = o.fbaFee != null ? o.fbaFee : ours.fbaFee, fba = fee != null ? fee * S.fuelSurcharge : null, referral = o.price * rate;
    const target = cut => (fba == null ? null : round(o.price * (1 - cut) - referral - fba));
    const near = o.near && o.near.price != null ? {...o.near, cents: o.near.pack ? round(o.near.price / o.near.pack * 100, 1) : null} : null;
    const gap = near ? round((o.price - near.price) / near.price, 3) : null;
    const group = market.groups.find(g => o.pack >= g.low && o.pack <= Math.max(g.high, g.low * (1 + S.offer.packBand))) || null;
    const hero = !o.for || /^hero$/i.test(o.for);
    return {
      id: o.id || '', for: hero ? 'hero' : o.for, hero, pack: o.pack, price: o.price, cents: round(o.price / o.pack * 100, 1), role: o.role || '', recommended: !!o.recommended,
      evidence: o.evidence || '', needs: o.needs || '', referral: round(referral), fba: round(fba), kept: fba == null ? null : round(o.price - referral - fba),
      target: target(S.minimumMargin + S.adSharePlaceholder), targetClears: target(S.minimumMargin + S.clearsBy + S.adSharePlaceholder), targetMoreAds: target(S.minimumMargin + S.offer.premiumAdShare),
      near, gap, far: gap != null && Math.abs(gap) > S.offer.nearBestSeller ? (gap < 0 ? 'under' : 'over') : null, group,
      support: market.well.filter(x => x.price >= o.price - 0.05).length,
      floor: o.price >= S.priceFloor ? 'ok' : o.price >= S.priceFloorLowest ? 'low' : 'under',
    };
  });
  const hero = options.filter(o => o.hero), recommended = hero.find(o => o.recommended) || null;
  const variations = [...new Set(options.filter(o => !o.hero).map(o => o.for))].map(name => { const os = options.filter(o => !o.hero && o.for === name); return {name, options: os, recommended: os.find(o => o.recommended) || null}; });
  const notes = [];
  if (!options.length) notes.push('Pack and price options are not recorded (run.offer.options). A run gives at least two for the hero and recommends one.');
  else {
    if (hero.length < 2) notes.push(`Only ${hero.length} pack and price option${hero.length === 1 ? '' : 's'} for the hero: give at least two, one of them a higher-priced one.`);
    if (!recommended) notes.push('No hero option is marked recommended.');
    else if (ours.price !== recommended.price || ours.pack !== recommended.pack) notes.push(`run.ours is ${money(ours.price)} for ${ours.pack == null ? 'an unknown pack' : ours.pack}, not the recommended option${recommended.id ? ' ' + recommended.id : ''} (${money(recommended.price)} for ${recommended.pack}). The price section, the verdicts and the comparison follow run.ours: make them the same.`);
    options.filter(o => o.recommended && o.far).forEach(o => notes.push(`Recommended option${o.id ? ' ' + o.id : ''} for ${o.hero ? 'the hero' : o.for} is ${Math.round(Math.abs(o.gap) * 100)}% ${o.far} ${o.near.brand}'s ${money(o.near.price)}: ${o.far === 'under' ? 'that leaves money on the table' : 'the listing has to show why'}.`));
  }
  return {present: options.length > 0, options, hero, recommended, variations, notes, piece: ours.piece || 'piece', why: O.why || '', heroText: O.hero || '', variationsLead: O.variationsLead || '', variationsText: O.variations || [], market: O.market || '', source: O.source || '', asOf: O.asOf || (run.run || {}).date || null};
}

// ---------- for the launch: what the launch builder (PPC) and the launch readiness gate read from a run ----------
// A research run is done before
// development, not at launch, so the run hands the launch steps three things in fixed words they can read later:
// which variation to advertise, the lowest price each variation should go live at, and the day-14 check.
function forTheLaunch(run, S, sums, plan, off) {
  const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
  const ours = run.ours || {};
  const hero = plan.hero ? (plan.existing ? (ours.name || 'the existing product') : plan.hero.name) : null;
  const others = plan.variations.filter(v => v.role !== 'hero').map(v => v.name);
  const priceFor = (name, isHero) => {
    const o = isHero ? off.recommended : ((off.variations.find(g => same(g.name, name)) || {}).recommended || null);
    const price = o ? o.price : ours.price != null ? ours.price : sums.price != null ? sums.price : null;
    const basis = o ? `recommended option${o.id ? ' ' + o.id : ''}, ${num(o.pack)} for ${money(o.price)}` : ours.price != null ? 'our planned price' : sums.price != null ? 'the market price' : 'no price in the run';
    const lowest = price == null ? S.priceFloorLowest : Math.max(S.priceFloorLowest, round(price * (1 - S.offer.nearBestSeller)));
    return {name, price, basis, lowest};
  };
  const prices = plan.existing
    ? plan.variations.map(v => priceFor(v.name, false))
    : plan.variations.map(v => priceFor(v.name, v.role === 'hero'));
  const contenders = plan.variations.filter(v => v.stage === 'Possible contender').map(v => v.name);
  return {advertise: hero, doNotAdvertise: others, contenders, existing: plan.existing, prices, floor: S.priceFloor, floorLowest: S.priceFloorLowest, band: S.offer.nearBestSeller, fortnight: S.firstFortnight};
}

// ---------- the idea tracker: where the family goes on a project board (optional) ----------
// Returns what to write: the [Main] item's columns, one subitem a variation of the end state (open places and live options
// left out), and where it goes. It never writes: the agent writes it through the board's connector, if any, and leaves
// status columns to a person.
const nicheBand = (n, B) => (n == null || !isFinite(n) ? null : (B.bands.find(b => n >= b.from) || B.bands[B.bands.length - 1]).label);
function rdPriority(searches, fit, live, B) {
  if (searches == null) return {priority: null, why: 'No head term searches recorded (niche.searches30d), so no niche size or priority.'};
  if (fit === 'no') return {priority: 'PR4', why: 'Fit No: not a product we should make.'};
  if (searches < B.mediumLine) return {priority: 'PR4', why: `Small niche: under ${num(B.mediumLine)} searches.`};
  if (searches < B.bigLine) return {priority: 'PR3', why: `Medium niche: ${num(B.mediumLine)} to ${num(B.bigLine)} searches.`};
  if (fit === 'maybe') return {priority: 'PR3', why: `${num(B.bigLine)}+ searches, but Fit Maybe.`};
  return live ? {priority: 'PR1', why: `${num(B.bigLine)}+ searches, Fit Yes and the hero is already live: adding variations to a family that sells.`}
    : {priority: 'PR2', why: `${num(B.bigLine)}+ searches and Fit Yes, a new family.`};
}
function rdBoard(run, S, plan) {
  const B = S.rdBoard, R = run.run || {}, X = run.rdBoard || {}, head = plan.endState.head, notes = [];
  const searches = X.searches != null && isFinite(X.searches) ? X.searches : head.searches;
  if (X.searches != null && X.searches !== head.searches) notes.push(`Searches / Month is ${num(X.searches)}, set for the board (${X.searchesWhy || 'no reason given'}), not the head term's 30-day ${head.searches == null ? 'figure' : num(head.searches)}.`);
  let fit = String(X.fit || '').trim().toLowerCase();
  if (!['yes', 'maybe', 'no'].includes(fit)) { fit = 'yes'; notes.push('Fit (rdBoard.fit) not set, taken as Yes: say whether you should make it (yes, maybe or no).'); }
  const live = plan.existing, pr = rdPriority(searches, fit, live, B), niche = nicheBand(searches, B);
  const product = R.product || R.slug || 'the product', main = X.main || `[Main] ${product}`;
  const sheet = (R.sheet || {}).url || '', record = R.date && R.slug ? `${R.date}-${R.slug}.md` : '';
  const refOf = id => { const d = (run.directions || []).find(x => x.id != null && x.id === id); const a = d && (d.references || []).find(x => x && x.asin); return a ? a.asin : null; };
  const subitems = plan.endState.slots.filter(x => !x.open && x.wave >= 0).map(x => ({
    name: x.role === 'hero' ? `${x.name} (hero)` : x.tag === 'Possible contender' ? `${x.name} (possible contender)` : x.name, stage: x.stage, role: x.role === 'hero' ? 'hero' : 'variation', fit: x.fit, tag: x.tag || '',
    reference: refOf(x.id),
  }));
  let where, files = true;
  if (X.itemId) where = `Update item ${X.itemId}, wherever it sits now. Add only the subitems it does not have.`;
  else if (live) where = 'Find the family\'s existing Main (by name or Head Term, in every group) and add the new options as subitems under it. Do not make a second Main.';
  else if (searches != null && searches >= B.fileLine && fit !== 'no') where = `Ideas group ("${B.groupTitle}"): one new [Main] with the variations as subitems, unless a Main for this head term is already on the board in any group; then update that one.`;
  else { files = false; where = searches == null ? 'Not filed: record the head term\'s searches first.' : fit === 'no' ? 'Not filed: Fit No.' : `Not filed as a Main in Ideas: under ${num(B.fileLine)} searches, below the filing line. The run stays on the Sheet; file it only when a person asks.`; }
  const notesText = [`Research ${R.date || ''}`.trim(), sheet || record].filter(Boolean).join(': ');
  const C = B.columns, SC = B.subColumns;
  const columns = {name: main, [C.listingType]: {label: 'Main'}, [C.headTerm]: head.keyword || '', [C.notes]: notesText};
  if (niche) columns[C.niche] = {label: niche};
  if (searches != null) columns[C.searches] = String(searches);
  if (pr.priority) columns[C.priority] = {label: pr.priority};
  const subColumns = subitems.map(x => {
    const c = {[SC.listingType]: {label: 'Variation'}};
    if (sheet) c[SC.research] = {url: sheet, text: 'Research'};
    if (x.reference) c[SC.heroReference] = {url: `https://www.amazon.com/dp/${x.reference}`, text: x.reference};
    return {name: x.name, columns: c};
  });
  return {board: B.board, group: B.group, groupTitle: B.groupTitle, files, where, main, niche, searches, headTerm: head.keyword || null, fit, priority: pr.priority, priorityWhy: pr.why, live, notesText, subitems, columns, subColumns, notes};
}

function compute(run) {
  const S = merge(DEFAULTS, run.settings || {});
  const sums = moneySums(run, S), level = competitionLevel(run, S), pattern = entryPattern(run, S), time = timing(run, S);
  const directions = judgeDirections(run, S, sums, time);
  const bench = matureBenchmark(run, S);
  const plan = entryPlan(run, S, sums, directions, pattern, bench, time);
  const perPiece = [run.ours, ...(run.competitors || [])].filter(x => x && x.price != null && x.pack).map(x => ({asin: x.asin, brand: x.brand || 'Ours', cents: round(x.price / x.pack * 100, 1)}));
  const market = packMarket(run, S), off = offer(run, S, market);
  // The order's cost and the "quote must land at" line follow each variation's recommended option, when there is one.
  if (off.present && (run.ours || {}).landedCost == null) {
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
    const optFor = (name, isHero) => (isHero ? off.recommended : (off.variations.find(g => same(g.name, name)) || {}).recommended) || null;
    const parts = plan.variations.map(v => { const o = optFor(v.name, v.role === 'hero'); return {v, o, t: o && o.target != null ? o.target : sums.target}; });
    if (parts.length && parts.some(x => x.o) && parts.every(x => x.t != null)) {
      plan.cash = round(parts.reduce((a, x) => a + x.v.units * x.t, 0), 0);
      plan.cashBasis = `the cost targets of the recommended pack and price options (${parts.map(x => `${money(x.t)} for ${x.v.name}`).join(', ')})`;
    }
    directions.forEach(d => {
      const o = optFor(d.name, !!(plan.hero && same(plan.hero.name, d.name)));
      if (o && o.target != null) d.why = d.why.replace(`the quote must land at ${money(sums.target)} a pack or less`, `the quote must land at ${money(o.target)} a pack or less at ${money(o.price)} for ${num(o.pack)}`);
    });
  }
  // Every variation that passed gets its own count and price, not only the hero.
  if (off.present) {
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
    directions.filter(d => /^(Go|Pilot)/.test(d.verdict || '') && !d.outside && !(plan.hero && same(plan.hero.name, d.name))).forEach(d => {
      const g = off.variations.find(x => same(x.name, d.name));
      if (!g) off.notes.push(`No pack and price option for ${d.name}: recommend how many pieces and what price for each variation, not only the hero.`);
      else if (!g.recommended) off.notes.push(`No option is marked recommended for ${d.name}.`);
    });
  }
  return {settings: S, sums, level, pattern, time, directions, plan, bench, perPiece, market, offer: off, leaders: leaders(run), catalog: browseNodes(run), triggers: complianceTriggers(run), keywords: markKeywords(run), launch: forTheLaunch(run, S, sums, plan, off), board: rdBoard(run, S, plan)};
}

// ---------- the record a person reads ----------
function render(run, r) {
  const o = run.ours || {}, R = run.run || {}, S = r.settings, L = [];
  const link = a => (a ? `[${a}](https://www.amazon.com/dp/${a})` : '');
  const p = s => L.push(s, '');
  L.push(`# ${R.product || R.slug} · product research run, ${nice(R.date)}`, '');
  p(`Amazon ${R.marketplace || 'US'}. Started from ${R.start ? `${R.start.type === 'asin' ? 'ASIN' : 'the keyword'} ${R.start.type === 'asin' ? link(R.start.value) : `"${R.start.value}"`}` : 'unknown'}. Kind: ${R.kind || 'unknown'}.${R.scope && R.scope !== 'full' ? ` Scope: ${R.scope}.` : ''} Requested by ${R.requestedBy || 'unknown'}.`);
  p(`Written by \`research-run.js\` from [${R.date}-${R.slug}.json](${R.date}-${R.slug}.json). Change the JSON and run the script again; do not edit this file. Every figure is a snapshot of ${nice(R.date)} unless it carries its own date. The verdicts and quantities are recommendations: Priority, Decision, approvals, price and purchase orders stay with their owners.`);
  const sh = R.sheet || {};
  p(sh.url ? `**Google Sheet (read this first): [${sh.tab || 'evidence tab'}](${sh.url})${sh.range ? `, ${sh.range}` : ''}.** The Sheet is the default output of a research run. This file is the record it was copied from.` : `**Not in the Google Sheet.** ${sh.note || 'No reason was recorded. A research run is written to the Ideas workbook by default: write it, then put the link in run.sheet.'}`);
  (R.notes || []).forEach(n => p(`> ${n}`));

  const pl = r.plan, es = pl.endState, hd = es.head;
  L.push('## Launch plan at a glance', '');
  p(`**Head term: ${hd.keyword ? `"${hd.keyword}"` : 'not recorded'}${hd.searches != null ? `, ${num(hd.searches)} searches in 30 days` : ', search volume not recorded'}**${hd.searches != null ? ` (${hd.source}${hd.asOf || r.time.curveTo ? `, to ${nice(hd.asOf || r.time.curveTo)}` : ''})` : ''}. It is the search term the family is built to rank for. Every variation has to sell to it; a design that sells to a different search term is a different listing.`);
  const ld = r.leaders, lst = n => `${n} listing${n === 1 ? '' : 's'}`;
  if (ld.total) {
    const n = ld.brands.length, words = ['', 'one', 'two', 'three'];
    const one = (b, i) => `${b.brand} about ${big(b.year)} from ${lst(b.count)}${i === 0 && b.count > 1 ? ` (its best listing${b.best.name ? `, ${b.best.name}` : ''} ${link(b.best.asin)}, about ${big(b.best.year)})` : ''}`;
    const and = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
    p(`**What the leaders make: about ${big(ld.total)} a year across the ${n} brand${n === 1 ? '' : 's'} ${ld.complete ? 'read' : 'in the comparison'}, at today's rate${n > 1 ? `, an average of about ${big(ld.average)} a brand` : ''}.** ${n === 1 ? 'The one brand counted' : `The top ${words[ld.top.length]}`}: ${and(ld.top.map(one))}.${n >= 4 ? ` The leader pulls the average up: half of the ${n} brands make under about ${big(ld.median)}.` : ''}${ld.middle ? ` ${ld.middle.replace(/[.\s]*$/, '.')}` : ''} This is revenue before Amazon's fees, product cost and ads, not profit: bought-past-month badges, which are floors, times today's price times 12${ld.source ? ` (${ld.source})` : ` (${nice(ld.asOf)})`}.${ld.complete ? '' : ' Only the listings in the comparison are counted, so a brand with more listings on the head term makes more than this.'} Brand by brand under "What the leaders make a year".`);
  }
  p(`**Recommendation: ${pl.recommendation.verdict}.** ${pl.recommendation.why}`);
  const of = r.offer, mk = r.market, pcs = n => `${num(n)} ${of.piece}${n === 1 ? '' : 's'}`, share = x => Math.round(x * 100) + '%';
  if (of.present) {
    const rec = of.recommended;
    p(`**Pack and price: ${of.hero.length} option${of.hero.length === 1 ? '' : 's'} for the hero.${rec ? ` Recommended: ${rec.id ? rec.id + ', ' : ''}${pcs(rec.pack)} at ${money(rec.price)}${rec.role ? `, the ${rec.role} option` : ''}.` : ''}** ${of.why} The price is the owner's call.`);
    L.push('| Option | Pack and price | Each | Cost target for the quote | Kept after Amazon\'s fees | Still needed | Why |', '| --- | --- | --- | --- | --- | --- | --- |');
    of.hero.forEach(o => L.push(`| ${o.recommended ? `**${o.id} (recommended)**` : o.id} | ${pcs(o.pack)} at ${money(o.price)} | ${o.cents}¢ | ${money(o.target)}${o.targetMoreAds != null ? `, or ${money(o.targetMoreAds)} if ads take ${share(S.offer.premiumAdShare)} of sales` : ''} | ${money(o.kept)} | ${o.needs} | ${o.evidence} |`));
    L.push('');
    if (of.heroText) p(`**The hero.** ${of.heroText}`);
    if (of.variationsLead || of.variationsText.length) {
      p(`**The variations.** ${of.variationsLead}`);
      of.variationsText.forEach(v => L.push(`- **${v.name}.** ${v.text}`));
      L.push('');
    }
    if (of.variations.length) {
      // "we need to actually recommend how many stickers and stuff for the variation also".
      L.push('| Variation | Recommended pack and price | Each | Best seller of its kind | Cost target for the quote | Other options |', '| --- | --- | --- | --- | --- | --- |');
      of.variations.forEach(g => {
        const o = g.recommended, others = g.options.filter(x => x !== o).map(x => `${pcs(x.pack)} at ${money(x.price)}`).join(' · ');
        L.push(`| ${g.name} | ${o ? `**${pcs(o.pack)} at ${money(o.price)}**` : 'none recommended'} | ${o ? o.cents + '¢' : ''} | ${o && o.near ? `${o.near.brand} ${o.near.name || ''} ${link(o.near.asin)} ${o.near.pack ? num(o.near.pack) + ' at ' : ''}${money(o.near.price)}${o.near.sold ? `, ${num(o.near.sold)}+ a month` : ''}` : 'not recorded'} | ${o ? money(o.target) : ''} | ${others || 'none'} |`);
      });
      L.push('');
    }
  }
  p(`**End state: ${es.target} variations in one family, all selling to the head term.** ${es.why} It is a picture to plan toward, not an order: only the ${pl.existing ? 'next' : 'first'} launch is ordered now.`);
  p(`**${pl.existing ? 'Next' : 'First'} launch: ${pl.count} variation${pl.count === 1 ? '' : 's'}${pl.variations.length ? `, ${num(pl.variations.reduce((a, v) => a + v.units, 0))} packs` : ''}.** ${pl.variations.map(v => `${v.name} (${v.role === 'hero' ? 'the hero variation, the only one advertised' : 'variation'}, ${num(v.units)} packs)`).join('; ') || 'Nothing is ordered.'}${pl.variations.length ? '.' : ''}`);
  // Selling now or possible contender ("Then we know what is what").
  const ds = r.directions.filter(d => !d.outside && d.verdict !== 'Hold'), cont = ds.filter(d => d.stage === STAGES.contender);
  const looked = r.directions.some(d => d.rise.looked), due = ((run.run || {}).date || '') >= S.contenders.lookedForFrom;
  if (looked || due) {
    const names = st => ds.filter(d => d.stage === st).map(d => d.name);
    const now = names(STAGES.now), unp = names(STAGES.unproven);
    p(`**Selling now: ${now.length ? now.join(', ') : 'none'}. Possible contenders: ${cont.length ? cont.map(d => `${d.name} (${metList(d.rise)})`).join('; ') : 'none'}.**${unp.length ? ` Not proven yet (sells a little, no rising signals): ${unp.join(', ')}.` : ''} The hero comes only from a design that sells now. A possible contender is a ${S.order.option}-pack test that is not advertised at first, at most ${S.contenders.perLaunch} in a launch.${looked ? '' : ' Rising signals were not looked for in this run, so no design could be a contender (rule in rising-designs.md).'}`);
  }
  // The browse node for Catalog sits in the launch plan, after the launches and before the table of places.
  const cat = r.catalog;
  if (cat.present && cat.suggested) {
    const brandsWord = n => `${n} brand${n === 1 ? '' : 's'}`;
    const one = (n, lead) => `${lead} ${n.path || n.node} (${n.nodeId})${n.productType ? `, product type ${n.productType}` : ''}: ${n.count} of the ${cat.total} listings read sit in it, from ${brandsWord(n.brands)}, selling about ${num(n.sold)} a month by their badges${n.best ? `; the best of them, ${n.best.brand} ${link(n.best.asin)}, is #${num(n.best.rank)} in it` : ''}.${n.why ? ` ${n.why.replace(/[.\s]*$/, '.')}` : ''}`;
    p(`**Browse node for Catalog.** ${one(cat.suggested, 'Suggest')}${cat.alternative ? ` ${one(cat.alternative, 'Alternative:')}` : ''}${cat.ours ? ` ${cat.ours.replace(/[.\s]*$/, '.')}` : ''} A proposal: the node is Catalog's decision${cat.source ? ` (${cat.source})` : cat.asOf ? ` (read ${nice(cat.asOf)})` : ''}.`);
    L.push('| Browse node | Listings and brands | Sold a month (badges) | Best rank there |', '| --- | --- | --- | --- |');
    cat.nodes.forEach(n => L.push(`| ${n.path || n.node} (${n.nodeId})${n.productTypes.length ? `<br>${n.productTypes.join(', ')}` : ''} | ${n.count} from ${brandsWord(n.brands)}: ${n.brandNames.join(', ')} | ${num(n.sold)} | ${n.best ? `#${num(n.best.rank)}, ${n.best.brand} ${link(n.best.asin)}` : 'unknown'} |`));
    L.push('');
    if (cat.note) p(cat.note);
  } else if (((run.run || {}).date || '') >= '2026-11-16') p('**Browse node for Catalog.** Not read yet. Read the node of every listing on page one for the head term and suggest one, with an alternative (run.catalog; the rule is in the hand-off guide, since 16 Nov 2026).');
  if (es.slots.length) {
    L.push('| # | Variation | Launch | Role | Selling now or contender | Verdict or status | Sells to the head term | First order (packs) | Earliest order | Earliest landing | Evidence today |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    es.slots.forEach((x, i) => L.push(`| ${i + 1} | ${x.name} | ${x.stage} | ${x.role === 'hero' ? 'Hero, advertised' : x.tag === STAGES.contender ? 'Variation, a test, not advertised' : 'Variation'} | ${x.wave < 0 ? 'Live' : x.tag || ''} | ${x.status} | ${x.headTerm || ''} | ${x.wave < 0 ? 'selling' : num(x.units)} | ${x.wave < 0 ? '' : nice(x.order)} | ${x.wave < 0 ? '' : nice(x.landing)} | ${x.evidence || ''} |`));
    L.push('');
  }
  if (es.launches.length > 1) p(`**What opens each later launch (starting rules).** The launch before it has at least ${S.endState.readDays} days of sales. Every variation in it has been shown to sell to the head term. The hero's last 30 days are at or above its low expected rate${pl.variations[0] && pl.variations[0].role === 'hero' && pl.variations[0].low != null ? ` (${pl.variations[0].low} a month)` : ''}, it is in stock and its reorder is placed. \`profit-check\` passes on the real landed cost. From the third launch on, at least half of the variations already live are on pace for ${S.order.option} packs in ${S.capDays} days; one that is not is not reordered and its place reopens. Each later launch adds up to ${S.endState.wave} variations at ${S.order.option} packs each, and its variations are researched again before they are ordered. The dates are the earliest possible: ${S.endState.readDays} days of sales after the launch before it lands, then the ${S.leadTimeDays}-day lead time.${es.reached ? ` On those dates the end state is reached about ${nice(es.reached)}.` : ''}`);
  if (es.unchecked) p(`**Not yet shown to sell to the head term: ${es.slots.filter(x => x.fit === 'unknown').map(x => x.name).join(', ')}.** Show that a listing of that design is on page one for the head term before it is ordered. If it is not, it leaves the family.`);
  if (es.outside.length) p(`**Outside this family.** ${es.outside.map(x => `${x.name} ${x.sellsTo ? `sells to "${x.sellsTo}", not to the head term` : 'does not sell to the head term'}.${x.evidence ? ` ${x.evidence.replace(/[.\s]*$/, '.')}` : ''}`).join(' ')} It takes no place here: research it as its own listing.`);
  if (es.separate.length) p(`**Separate listings: their own offering.** ${es.separate.map(x => `${x.name} ${x.other.length ? `differs from the hero in ${x.other.join(', ')}` : 'is a different product from the hero'}.${x.evidence ? ` ${x.evidence.replace(/[.\s]*$/, '.')}` : ''}${x.own ? ` On its own evidence the rules gave ${x.own}.` : ''}`).join(' ')} A family holds only the same product in another color, pattern, texture, design or size, in the same pack count (another pack count is its own listing), and Amazon shares reviews only across true variations: a family that mixes different products can lose review sharing for every child. These take no place in this family: offer each as its own listing with its own reviews, researched as its own family when it is wanted.`);
  if (es.beyond.length) p(`Beyond the end state for now: ${es.beyondDetail.map(x => `${x.name}${x.fit === 'unknown' ? ' (not yet shown to sell to the head term)' : ''}`).join(', ')}.`);

  L.push('## Entry plan', '');
  p(`**How many variations: ${pl.count}${pl.existing ? ' new' : ''}.** ${pl.countWhy}`);
  if (pl.hero) p(`**Hero: ${pl.hero.name}.** ${pl.hero.why}${pl.existing ? '' : ' The hero takes the larger order and is the only variation PPC advertises. The other variations are there to convert the traffic the hero pays for.'}`);
  if (pl.variations.length) {
    L.push('| Variation | Role | Verdict | Expected a month (low to base) | First order | Cover (base, low) | Watch |', '| --- | --- | --- | --- | --- | --- | --- |');
    pl.variations.forEach(v => L.push(`| ${v.name} | ${v.role} | ${v.verdict} | ${v.low == null ? 'unknown' : `${v.low} to ${v.base}`}${v.netNew != null ? ` (about ${v.netNew} of the base is new to the family)` : ''} | ${num(v.units)} | ${v.cover.atBase == null ? 'unknown' : `${v.cover.atBase} and ${v.cover.atLow} months`} | ${[v.note, ...v.flags].filter(Boolean).join(' ') || 'Nothing.'} |`));
    L.push('');
    p(`**First order: ${num(pl.totalUnits)} packs in all${pl.cash != null ? `, ${pl.cashAtMost ? 'at most ' : ''}about $${num(pl.cash)} at ${pl.cashBasis}` : ''}.** ${pl.existing ? `New options take ${S.order.option} each (the minimum order). The existing product's own reorder is separate.` : `The hero takes ${S.order.hero} or four months of the low rate, whichever is larger, up to ${num(S.order.heroMax)}. The other variations take ${S.order.option} each.`} Whole cartons and the factory's own minimum still apply.`);
  }
  if (pl.heroBasis) p(`Expected sales for the hero start from ${pl.heroBasis}. The low case is half of that.${S.ownLaunch ? ` Your own new listings sold a median of ${S.ownLaunch.median} a month in days 31 to 90 (quartiles ${S.ownLaunch.low} and ${S.ownLaunch.high}; ${S.ownLaunch.asOf}).` : ''} Other variations are taken at ${S.optionShare.base} of the hero (quartiles ${S.optionShare.low} and ${S.optionShare.high}), which is what an option sold against its family's best seller in one seller's catalogue. These are starting rules, not yet checked against a launch.`);
  if (pl.existing && pl.variations.length) p(`Expected sales for a new option are our current pack's ${o.unitsPerMonth} a month (${o.unitsWindow || 'window unknown'}) times ${S.optionShare.base} (quartiles ${S.optionShare.low} and ${S.optionShare.high}), capped at what its best reference sells. The share that only moves buyers from our existing design is an assumption: ${S.cannibalisation.referenceNoHigherThanOurs * 100}% when the reference sells no more than we do, ${S.cannibalisation.referenceHigher * 100}% otherwise.`);
  if (pl.notOrdered.length) p(`Not in the ${pl.existing ? 'next' : 'first'} order: ${pl.notOrdered.join(', ')}. They sit in the later launches of the plan above.`);

  L.push('## Verdict for each direction', '');
  const sameAs = d => (d.variation.status === 'yes' ? `Yes${d.variation.differs.length ? `: differs by ${d.variation.differs.join(', ')}${d.variation.themes.length ? ` (${d.variation.themes.join(' × ')} theme)` : ''}` : ''}` : d.variation.status === 'separate' ? `No: ${d.variation.other.length ? `differs in ${d.variation.other.join(', ')}` : 'a different product'}` : 'Not checked yet');
  L.push('| Direction | Verdict | Selling now or contender | Why | Sells to the head term | A true variation of the hero | Reference listings |', '| --- | --- | --- | --- | --- | --- | --- |');
  r.directions.forEach(d => L.push(`| ${d.name}${d.what ? `: ${d.what}` : ''} | **${d.verdict}** | ${d.stage}${d.rise.looked ? ` (${d.rise.met} of 4 rising signals)` : ''} | ${d.why} | ${d.fit === 'yes' ? 'Yes' : d.fit === 'no' ? 'No' : 'Not checked yet'}${d.fitEvidence ? `: ${d.fitEvidence}` : ''} | ${sameAs(d)} | ${d.refs.map(x => `${x.brand} ${link(x.asin)} ${sold(x) ? num(sold(x)) + '+' : 'no badge'}${x.likeForLike === false ? ' (not like for like)' : ''}${x.leadsFamily ? ' (best seller in its family)' : ''}`).join('<br>') || 'none'} |`));
  L.push('');
  if (run.biggestRisk) p(`**Biggest risk.** ${run.biggestRisk}`);
  if ((run.notKnown || []).length) p(`**Not known yet.** ${run.notKnown.join(' ')}`);

  if (looked || due) {
    const C = S.contenders;
    L.push('## Rising designs: possible contenders', '');
    p(`Picking only what sells best today means selling what every brand already sells, so a run also looks for designs that do not sell much yet but are rising. A design **sells now** when ${C.sellingNow.brands} or more brands sell it at ${C.sellingNow.line}+ a month, or one listing at ${num(C.sellingNow.oneListing)}+. One that does not is a **possible contender** when at least ${C.signalsNeeded} of these four signals are met, one of them on Amazon: (1) a listing first listed within ${Math.round(C.newListingDays / 30.44)} months whose sales rank at least ${C.rankClimb === 2 ? 'halved' : `improved ${C.rankClimb} times`}; (2) a style term with ${num(C.termMinSearches)}+ searches in 30 days, up ${Math.round(C.searchGrowth * 100)}% or more on the same weeks a year ago; (3) a term that converts at ${C.convertsAbove} times the head term or better with ${C.fewCompeting} or fewer listings showing the design on its page one; (4) ${C.offAmazonSources} or more sources off Amazon (TikTok, Etsy, Pinterest, Google Trends). A contender is a Pilot: ${S.order.option} packs, never the hero, not advertised at first, at most ${C.perLaunch} in a launch. Starting rules, not yet checked against a launch.`);
    const read = r.directions.filter(d => d.rise.looked);
    if (read.length) {
      const cell = sg => (sg.met === true ? `**Yes.** ${sg.detail}` : sg.met === false ? `No. ${sg.detail}` : 'Not read');
      L.push('| Direction | Selling now or contender | New listing climbing | Search term growing | Converts well, few rivals | Rising off Amazon |', '| --- | --- | --- | --- | --- | --- |');
      read.forEach(d => L.push(`| ${d.name} | ${d.stage} (${d.rise.met} of 4) | ${d.rise.signals.map(cell).join(' | ')} |`));
      L.push('');
      read.filter(d => d.rise.note).forEach(d => p(`${d.name}: ${d.rise.note}`));
    } else p('**Not looked for in this run.** Read the four signals for each direction (directions[].rising) and for the designs page one does not show yet: the guide says where each comes from.');
  }

  L.push('## Launch timing (estimate)', '');
  p(r.time.line);
  if (r.time.medianWeek) p(`Head term "${run.niche.mainKeyword}": ${run.niche.searches30d != null ? `${run.niche.searches30d.toLocaleString('en-US')} searches in 30 days, ` : ''}median week ${Math.round(r.time.medianWeek).toLocaleString('en-US')}, best week ${r.time.peakSearches.toLocaleString('en-US')} (week ending ${nice(r.time.peakWeek)}), ${run.niche.source || 'SoldScope'} weekly searches to ${nice(r.time.curveTo)}. Lead time ${S.leadTimeDays} days, plus ${S.q4ExtraDays} when the stock lands in October to December (docs/supply-chain/rules.md).${r.time.designDaysKnown ? '' : ' Design and proof time before the order is not counted because it is not known.'}`);

  L.push('## Price and target landed cost', '');
  const s = r.sums;
  if (s.price == null) p(s.notes.join(' '));
  else {
    p(`Market price ${money(s.marketPrice)}: the median of ${s.pricesUsed.length} like-for-like 90-day average prices (${s.pricesUsed.map(money).join(', ')}). ${o.price != null ? `Ours is ${money(o.price)}.` : 'No price of our own yet, so the sums use the market price.'} ${s.floor === 'ok' ? `At or above the ${money(S.priceFloor)} floor.` : s.floor === 'low' ? `Between ${money(S.priceFloorLowest)} and ${money(S.priceFloor)}: acceptable, at the low end.` : `Under ${money(S.priceFloorLowest)}, the lowest acceptable price.`}`);
    p(`At ${money(s.price)}: referral fee ${money(s.referral)}, FBA fee ${s.fba == null ? 'unknown' : `${money(o.fbaFee)} × ${S.fuelSurcharge} = ${money(s.fba)}`}${o.fbaFeeNote ? ` (${o.fbaFeeNote})` : ''}${o.landedCost != null ? `, landed cost ${money(o.landedCost)} (${o.landedCostSource || 'source unknown'}, ${o.landedCostAsOf || 'date unknown'})` : ', landed cost not known yet'}.`);
    if (s.margin != null) p(`Margin ${pct(s.marginBeforeAds)} before ads and **${pct(s.margin)} after ads** on the ${s.judgedOn} (${pct(s.judgeShare)}): **${s.word.toLowerCase()}** against the ${pct(S.minimumMargin)} minimum.${s.marginOwn != null && s.judgedOn === 'placeholder' ? ` At the product's own ad share of ${pct(o.adShare)} (${o.adShareWindow || 'window unknown'}) it is ${pct(s.marginOwn)}.` : ''}`);
    if (s.target != null) p(`**Target landed cost: ${money(s.target)} a pack or less** (unit cost, freight and any inbound placement fee) to keep ${pct(S.minimumMargin)} after ${pct(s.judgeShare)} ads${s.targetOwn != null && s.judgedOn === 'placeholder' ? `; ${money(s.targetOwn)} at the product's own ad share` : ''}; ${money(s.targetClears)} to clear by 3 points. \`profit-check\` is the test when the quote arrives.`);
  }

  if (of.present || mk.groups.length > 1) {
    L.push(of.present ? '## Pack and price: what the market shows, and the options' : '## Pack size and price: what the market shows', '');
    if (mk.groups.length) {
      p(`${mk.listings.length} listing${mk.listings.length === 1 ? '' : 's'} from ${mk.brands} brand${mk.brands === 1 ? '' : 's'} ${mk.fromLeaders ? 'on the head term' : 'in the comparison'}${of.source ? ` (${of.source})` : ` (${nice(of.asOf)})`}, ${num(mk.units)}+ packs a month between them, grouped by ${of.piece}s in a pack.${mk.skipped ? ` ${mk.skipped} listing${mk.skipped === 1 ? ' has' : 's have'} no pack size recorded and ${mk.skipped === 1 ? 'is' : 'are'} left out.` : ''}`);
      L.push(`| ${of.piece[0].toUpperCase() + of.piece.slice(1)}s in a pack | Listings | Median bought a month | Share of the packs sold | Price | Each | Best seller |`, '| --- | --- | --- | --- | --- | --- | --- |');
      mk.groups.forEach(g => L.push(`| ${g.label} | ${g.count} | ${num(g.medianSold)}+ | ${g.share == null ? '' : share(g.share)} | ${g.priceLow === g.priceHigh ? money(g.priceLow) : `${money(g.priceLow)} to ${money(g.priceHigh)}`} | ${g.centsLow === g.centsHigh ? g.centsLow : `${g.centsLow} to ${g.centsHigh}`}¢ | ${g.best.brand} ${g.best.name} ${link(g.best.asin)} ${num(g.best.sold)}+ at ${money(g.best.price)} |`));
      L.push('');
      p(`${mk.wellCents ? `The ${mk.well.length} listing${mk.well.length === 1 ? '' : 's'} that sell${mk.well.length === 1 ? 's' : ''} ${num(mk.wellLine)}+ a month (${S.offer.sellsWellTimesMedian} times the median listing) sit${mk.well.length === 1 ? 's' : ''} at ${mk.wellCents.low} to ${mk.wellCents.high}¢ a ${of.piece} (the middle one ${mk.wellCents.median}¢). ` : ''}${mk.cheap ? `The cheaper half of the listings (up to ${mk.cheap.upTo}¢ a ${of.piece}) sells a median of ${num(mk.cheap.medianSold)}+ a month and the dearer half (from ${mk.dear.from}¢) ${num(mk.dear.medianSold)}+. ` : ''}${of.market ? of.market.replace(/[.\s]*$/, '. ') : ''}Badges are rounded floors and the sample is small.`);
    }
    if (of.present) {
      L.push(`| Option | For | Pack and price | Each | Best seller of its kind | Against it | Listings read with this count | Listings selling ${num(mk.wellLine)}+ at this price or more | Cost target at ${share(S.adSharePlaceholder)} ads (to clear by 3 points) | Cost target at ${share(S.offer.premiumAdShare)} ads | Kept after Amazon's fees | Still needed | Why |`, '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
      of.options.forEach(o => L.push(`| ${o.recommended ? `**${o.id} (recommended)**` : o.id} | ${o.hero ? 'Hero' : o.for} | ${pcs(o.pack)} at ${money(o.price)}${o.floor === 'ok' ? '' : o.floor === 'low' ? ' (at the low end of the price floor)' : ' (under the lowest acceptable price)'} | ${o.cents}¢ | ${o.near ? `${o.near.brand} ${o.near.name || ''} ${link(o.near.asin)} ${o.near.pack ? num(o.near.pack) + ' at ' : ''}${money(o.near.price)}${o.near.sold ? `, ${num(o.near.sold)}+ a month` : ''}` : 'not recorded'} | ${o.gap == null ? '' : o.gap === 0 ? 'the same price' : `${money(Math.abs(round(o.price - o.near.price)))} (${Math.round(Math.abs(o.gap) * 100)}%) ${o.gap < 0 ? 'under' : 'over'}${o.far ? `: more than ${share(S.offer.nearBestSeller)} ${o.far}` : ''}`} | ${o.group ? `${o.group.count}, median ${num(o.group.medianSold)}+ a month` : 'none'} | ${o.support} | ${money(o.target)} (${money(o.targetClears)}) | ${money(o.targetMoreAds)} | ${money(o.kept)} | ${o.needs} | ${o.evidence} |`));
      L.push('');
      p(`How to read it. A run gives a few pack and price options for the hero instead of one answer, and one of them is a higher-priced option: the aim is a product that commands a premium price, with a little more spent to market it, which is why each option is also costed with ads at ${share(S.offer.premiumAdShare)} of sales. Every variation gets its own recommended count and price, not only the hero, and is priced close to the best seller of its kind: more than ${share(S.offer.nearBestSeller)} under it leaves money on the table, and more than ${share(S.offer.nearBestSeller)} over it means the listing has to show why. The cost target keeps ${share(S.minimumMargin)} after the ad share. Starting rules, not yet checked against a launch.`);
    }
  }

  L.push('## Competitors', '');
  L.push('| Listing | Price (90-day average) | Pack | Each | Bought a month, yearly revenue | Rating (ratings) | Listed | Options | Note |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  const each = x => (x.price != null && x.pack ? `${round(x.price / x.pack * 100, 1)}¢` : 'unknown');
  if (o.name) L.push(`| **${o.name}** ${link(o.asin)} (ours) | ${money(o.price)} | ${o.pack || 'unknown'} | ${each(o)} | ${sold(o) ? sold(o) + '+' : 'unknown'} | ${o.rating || 'unknown'} (${o.ratings == null ? 'unknown' : o.ratings}) | ${nice(o.firstSale)} first sale | ${o.options || 1} | |`);
  (run.competitors || []).forEach(c => L.push(`| ${c.brand} ${c.name || ''} ${link(c.asin)} | ${money(c.price)}${c.avg90 != null ? ` (${money(c.avg90)})` : ''} | ${c.pack ? num(c.pack) : 'unknown'} | ${each(c)} | ${sold(c) ? num(sold(c)) + '+' + (yearOf(c) != null ? `, ${big(yearOf(c))} a year` : '') : 'no badge'} | ${c.rating || 'unknown'} (${num(c.ratings)}) | ${c.listed ? nice(c.listed) : 'unknown'} | ${c.options == null ? 'unknown' : c.options}${c.variesBy && c.options > 1 ? ` by ${c.variesBy}` : ''} | ${[c.likeForLike === false ? 'not like for like' : null, c.note].filter(Boolean).join('. ')} |`));
  L.push('');
  p(`**Competition level: ${r.level.level}.** Decided by ${r.level.deciding.join(', ') || 'no brand at 300+'}. Ratings are family-wide.`);
  const pa = r.pattern;
  p(`**How rivals enter.** ${pa.families} families sampled: ${pa.singles} single listing${pa.singles === 1 ? '' : 's'}, median ${pa.medianOptions} option${pa.medianOptions === 1 ? '' : 's'}${pa.entrants ? `; the ${pa.entrants} recent entrants (under ${S.entrantRatingsUnder} ratings) carry a median of ${pa.entrantMedianOptions}` : ''}. ${Object.keys(pa.variesBy).length ? `Families with options vary by ${Object.entries(pa.variesBy).map(([k, n]) => `${k} (${n})`).join(', ')}.` : ''}${pa.ruledOutByDate.length ? ` Not counted as recent entrants although under ${S.entrantRatingsUnder} ratings, because the listing dates show an older ${pa.ruledOutByDate.some(x => x.why === 'family') ? 'family or brand' : 'brand'} (first listed more than ${S.entrantListedWithinMonths} months before the run): ${pa.ruledOutByDate.map(x => `${x.brand} ${link(x.asin)} ${x.sold}+ (${x.why === 'family' ? 'a new option on an older family' : 'an older brand'})`).join(', ')}.` : ''}${pa.entrantsUndated ? ` ${pa.entrantsUndated} of the recent entrants have no listing date (Keepa listedSince), so only their ratings say they are new.` : ''}`);
  if ((run.families || []).length) {
    p(`**How sales split inside a family.** In ${pa.splitFamilies} competitor families, an option sells a median of ${pa.splitMedianShare} of the family's best seller, and ${pa.splitNoBadge} of ${pa.splitOptions} options show no badge (under 50 a month). The figure this run uses is ${S.optionShare.base} (settings.optionShare).`);
    L.push('| Family | Varies by | Options, best seller first (bought a month) |', '| --- | --- | --- |');
    run.families.forEach(f => L.push(`| ${f.brand} ${f.name || ''} | ${f.variesBy || 'unknown'} | ${f.options.slice().sort((a, b) => sold(b) - sold(a)).map(x => `${x.name} ${link(x.asin)} ${sold(x) ? sold(x) + '+' : 'no badge'}`).join(' · ')} |`));
    L.push('');
  }

  if (ld.total) {
    L.push('## What the leaders make a year', '');
    p(`Revenue at today's rate, each brand's listings on the head term added together${ld.source ? ` (${ld.source})` : ` (${nice(ld.asOf)})`}. Each figure is the listing's bought-past-month badge times today's price times 12. It is revenue before Amazon's fees, product cost and ads, not profit. Badges are floors (4,000+ can be up to 4,999) and one month is not a year, so read it as the size of the prize, not as a forecast.${ld.complete ? '' : ' Only the listings in the comparison are counted: list every listing a brand has on the head term in `leaders.brands` to combine them.'}`);
    L.push('| Brand | Listings counted | Bought a month, all listings | Yearly revenue at today\'s rate | Share | What is counted |', '| --- | --- | --- | --- | --- | --- |');
    ld.brands.forEach(b => L.push(`| ${b.brand} | ${b.count}, ${b.priceLow === b.priceHigh ? money(b.priceLow) : `${money(b.priceLow)} to ${money(b.priceHigh)}`} | ${num(b.units)}+ | **${big(b.year)}** | ${b.share == null ? '' : Math.round(b.share * 100) + '%'} | ${b.listings.map(x => `${x.name ? x.name + ' ' : ''}${link(x.asin)} ${num(x.sold)}+ at ${money(x.price)}`).join(' · ')}${b.note ? `. ${b.note}` : ''} |`));
    L.push(`| **All ${ld.brands.length} brand${ld.brands.length === 1 ? '' : 's'}** | ${ld.count} | ${num(ld.units)}+ | **${big(ld.total)}** | | ${ld.notCounted} |`);
    if (ld.brands.length > 1) L.push(`| **Average a brand** | | ${num(Math.round(ld.units / ld.brands.length))}+ | **${big(ld.average)}** | | The total divided by the ${ld.brands.length} brands.${ld.brands.length >= 4 ? ` Half of them make under about ${big(ld.median)}.` : ''}${ld.brands.length > 3 ? ` The top three make ${Math.round(ld.topShare * 100)}% of the total.` : ''} |`);
    L.push('');
    if (ld.middle) p(ld.middle.replace(/[.\s]*$/, '.'));
  }

  const li = run.listing || {};
  if (li.tableStakes || li.complaints || li.leadWith) {
    L.push('## Listing points for Growth and Brand Visuals', '');
    p('Prepared at research time so the listing team does not start from zero after the product is developed. Claims below describe competitors. Our own copy states only what our spec and proof confirm.');
    if ((li.ranked || []).length) {
      p(`**Ranked by priority, not by placement.** ${li.rankRule || RANK_RULE}`);
      L.push('| Rank | Point | Priority | How sure | Why it ranks here | What to say or do | In our spec |', '| --- | --- | --- | --- | --- | --- | --- |');
      li.ranked.forEach((t, i) => L.push(`| ${i + 1} | **${t.point}** | ${t.priority || ''} | ${t.sure || ''} | ${t.why || ''} | ${t.action || ''} | ${t.ours || 'unknown'} |`));
      L.push('');
      p('The two tables below are the evidence the ranking was read from.');
    }
    if ((li.leadWith || []).length) p(`**What the best sellers lead with.** ${li.leadWith.join(' ')}`);
    if ((li.tableStakes || []).length) {
      L.push('| What competitors state or show | How many | In our spec | What to do |', '| --- | --- | --- | --- |');
      li.tableStakes.forEach(t => L.push(`| ${t.claim} | ${t.count} of ${t.of} | ${t.ours || 'unknown'} | ${t.action || ''} |`));
      L.push('');
    }
    if ((li.complaints || []).length) {
      L.push('| What buyers complain about | Evidence | Answer it in the product or the listing |', '| --- | --- | --- |');
      li.complaints.forEach(c => L.push(`| ${c.theme} | ${c.evidence} | ${c.action} |`));
      L.push('');
    }
    if ((li.returns || []).length) p(`**Top return reasons in the category.** ${li.returns.join(' ')}`);
    if ((li.imageRefs || []).length) {
      p('**How the best listings show it (image references for Brand Visuals).** Composition only: a reference says how a listing shows a job, never what we may claim. Which of our images borrows from which is decided at the listing build.');
      L.push('| Job | Listing | Image | How it shows it |', '| --- | --- | --- | --- |');
      li.imageRefs.forEach(x => L.push(`| ${x.job} | ${[x.brand, x.asin ? link(x.asin) : ''].filter(Boolean).join(' ')} | ${x.image == null ? '' : x.image} | ${x.how || ''} |`));
      L.push('');
    }
  }

  L.push('## Compliance and rights: things to check, not findings', '');
  p('These are flags for a person to look at. They are not legal advice and not a finding that anything is wrong.');
  if ((run.compliance || []).length) {
    L.push('| Area | What to check | Why it came up | Who | Blocks a Go |', '| --- | --- | --- | --- | --- |');
    run.compliance.forEach(f => L.push(`| ${f.area} | ${f.flag} | ${f.why || ''} | ${f.owner || ''} | ${f.blocks ? (f.status === 'cleared' ? 'cleared' : 'yes') : 'no'} |`));
    L.push('');
  }
  const missing = r.triggers.filter(t => !t.recorded);
  if (missing.length) p(`**Raised by words in this run and not yet recorded above:** ${missing.map(t => `${t.area} ("${t.word}"): ${t.ask}`).join(' ')}`);

  L.push('## Hand-off for Growth and PPC', '');
  const list = [...new Set([...(run.competitors || []).map(c => c.asin), ...((run.handoff || {}).extraAsins || [])])];
  p(`**Competitor ASINs (${list.length}), ready to paste into DataDive.** The master keyword list starts from competing ASINs, not from a keyword list.`);
  L.push('```text', list.join(','), '```', '');
  const dd = run.datadive || {};
  if (dd.niches || dd.note) p(`**DataDive.** ${(dd.niches || []).length ? `Existing niches: ${dd.niches.map(n => `${n.name} (${n.id}, dived ${n.date}${n.competitors != null ? `, ${n.competitors} competitors` : ''})`).join('; ')}.` : 'No existing niche found.'} ${(dd.missing || []).length ? `Not in any of them: ${dd.missing.join(', ')}.` : ''} ${dd.note || ''}`.trim());
  if (pl.hero && !pl.existing) p(`**For PPC.** The hero is ${pl.hero.name}: launch campaigns advertise it alone. Make it the family's default child.`);
  const ln = r.launch, ff = ln.fortnight;
  if (ln.advertise) {
    L.push('### For the launch', '');
    p('For whoever builds the launch campaigns and checks the listing before launch. A research run is done before development, so these lines carry its plan to the launch. The words before each colon are fixed so a later step can find them.');
    L.push(`- **Advertise:** ${ln.advertise} only.${ln.existing ? ' The existing best seller stays the only one advertised; the new options sell from its traffic.' : ' Launch campaigns advertise the hero alone, and it is the family\'s default child.'}`);
    L.push(`- **Do not advertise:** ${ln.doNotAdvertise.length ? ln.doNotAdvertise.join(', ') : 'no other variation in this launch'}${ln.doNotAdvertise.length ? '. They convert the traffic the hero pays for. Advertise one only after it has 40 days of sales and a person decides to' : ''}.`);
    if (ln.contenders.length) L.push(`- **Possible contender, a test:** ${ln.contenders.join(', ')}. ${S.order.option} packs, not advertised at launch. After 40 days of sales a person decides whether it is reordered, advertised or dropped.`);
    ln.prices.forEach(x => L.push(`- **Lowest price, ${x.name}:** ${money(x.lowest)}. Go live at ${x.price == null ? 'the price set by then' : money(x.price)} (${x.basis}); below ${money(x.lowest)} is more than ${Math.round(ln.band * 100)}% under it${x.lowest === ln.floorLowest ? `, or under the lowest acceptable price of ${money(ln.floorLowest)}` : ''}, and the gate asks for a look before launch.`));
    if (ff) L.push(`- **Check at day 14:** your ${ff.launches} launches (${ff.window}) sold a median of ${ff.units.median} units in their first 14 days of sales (quartiles ${ff.units.low} and ${ff.units.high}) at a median session conversion of ${pct(ff.conversion.median)} (${pct(ff.conversion.low)} to ${pct(ff.conversion.high)}), pulled ${ff.asOf}. Under ${ff.units.low} units with conversion in that range means too little traffic: check the hero's ads, rank and price before the listing. Conversion under ${pct(ff.conversion.low)} means look at the listing and the price first.`);
    else L.push('- **Check at day 14:** compare the hero\'s first 14 days of units and session conversion with your own past launches (set `firstFortnight` in the settings to print the benchmark here). Few units at normal conversion means too little traffic: check the hero\'s ads, rank and price before the listing. Low conversion means look at the listing and the price first.');
    L.push('');
  }
  if (r.keywords.length) {
    p('**Starter keyword list.** A starting point for the master keyword list, which stays Growth\'s. Volumes are estimated searches in 30 days.');
    L.push('| Keyword | Searches | Source | Note |', '| --- | --- | --- | --- |');
    r.keywords.forEach(k => L.push(`| ${k.keyword} | ${k.searches == null ? 'unknown' : k.searches.toLocaleString('en-US')} | ${k.source || ''}${k.asOf ? `, ${k.asOf}` : ''} | ${k.mark || ''} |`));
    L.push('');
  }

  const bd = r.board;
  L.push('### Idea tracker (optional)', '');
  p(`For a project board, if you keep one, written after the Sheet. **Where:** ${bd.where} Leave status columns to a person.`);
  if (bd.files) {
    L.push('| Column | Value |', '| --- | --- |');
    L.push(`| Item | ${bd.main} |`, '| Listing Type | Main |', `| Niche Size | ${bd.niche || 'unknown'} |`, `| Searches / Month | ${bd.searches == null ? 'unknown' : num(bd.searches)} |`, `| Head Term | ${bd.headTerm || 'unknown'} |`, `| Priority | ${bd.priority || 'none'}: ${bd.priorityWhy} |`, `| Notes | ${bd.notesText} |`);
    L.push('');
    if (bd.subitems.length) p(`**Subitems (Listing Type Variation${(run.run || {}).sheet && run.run.sheet.url ? ', Link to Research the evidence tab' : ''}):** ${bd.subitems.map(x => `${x.name} (${x.stage}${x.reference ? `, reference ${x.reference}` : ''})`).join('; ')}.`);
  }
  bd.notes.forEach(n => p(n));
  if (pl.endState.separate.length) p(`Separate listings (${pl.endState.separate.map(x => x.name).join(', ')}) are not subitems of this Main: each is its own offering, filed as its own Main only when a person asks.`);
  if ((run.sources || []).length) { L.push('## Sources', ''); run.sources.forEach(x => L.push(`- ${x}`)); L.push(''); }
  L.push('## Outcome (fill in after launch)', '');
  const out = run.outcome || {};
  p(out.launched ? `Launched ${nice(out.launched)}. Hero: ${out.heroUnitsDay31to90 == null ? 'unknown' : out.heroUnitsDay31to90} a month in days 31 to 90 against ${pl.variations[0] ? `${pl.variations[0].low} to ${pl.variations[0].base}` : 'no'} expected. ${out.note || ''}` : 'Not launched yet. When it is, add the launch date and each variation\'s units a month in days 31 to 90 to the JSON. That is what will let the expected-sales rules be checked against results.');
  return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// ---------- index of saved runs ----------
function indexRow(run, r) {
  const R = run.run, pl = r.plan;
  return `| ${R.date} | [${R.product}](${R.date}-${R.slug}.md) | ${R.sheet && R.sheet.url ? `[${R.sheet.tab || 'Sheet'}](${R.sheet.url})` : 'not written'} | ${R.start ? (R.start.type === 'asin' ? R.start.value : `"${R.start.value}"`) : ''} | ${pl.count}${pl.existing ? ' new' : ''} | ${pl.hero ? pl.hero.name : 'none'} | ${pl.variations.map(v => num(v.units)).join(' + ') || 'none'} | ${pl.endState.target} in ${pl.endState.launches.length || 1} launch${pl.endState.launches.length > 1 ? 'es' : ''} | ${r.directions.map(d => `${d.name}: ${d.verdict}${d.stage === 'Possible contender' ? ' (possible contender)' : ''}`).join('; ')} | ${(run.outcome || {}).launched ? 'launched ' + run.outcome.launched : 'not launched'} |`;
}
function refreshIndex(dir) {
  const readme = path.join(dir, 'README.md');
  if (!fs.existsSync(readme)) return false;
  const text = fs.readFileSync(readme, 'utf8'), a = '<!-- runs:start -->', b = '<!-- runs:end -->';
  if (!text.includes(a) || !text.includes(b)) return false;
  const rows = fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}-.*\.json$/.test(f)).sort().reverse().map(f => { const run = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return indexRow(run, compute(run)); });
  const table = ['| Date | Product (run record) | Google Sheet | Started from | First launch | Hero | First order | End state | Verdicts | Outcome |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...rows].join('\n');
  fs.writeFileSync(readme, text.slice(0, text.indexOf(a) + a.length) + '\n' + table + '\n' + text.slice(text.indexOf(b)));
  return true;
}

// "we need to rank them so that the Growth team and brand visuals know which is which in terms of the
// priority to include in the listings, the bullet points, and communication."
const RANK_RULE = 'Lead with it: what the best sellers lead with, or the top complaint our product can answer. Core: what a buyer checks before buying. Supporting: adds to the case and does not decide it. How sure is the strength of the evidence, not the importance: strong when more than half of the listings read state it or a complaint has 5 or more mentions, medium for a third to a half, weak below that. Where each point goes (title, bullet, image, A+) is not set here: Growth and Brand Visuals decide it at the listing build, with the keyword data and the house image format, which a research run does not have. A claim that needs a test keeps its rank and is said only after the test.';

const TEMPLATE = {
  schema: 1,
  run: {date: 'YYYY-MM-DD', slug: 'short-name', product: 'Product name people recognise', marketplace: 'US', start: {type: 'keyword or asin', value: ''}, kind: 'new family | new options for an existing product', scope: 'full', requestedBy: '', sheet: {url: '', tab: '', range: '', note: ''}, notes: []},
  settings: {},
  niche: {mainKeyword: '', searches30d: null, searchesAsOf: 'YYYY-MM-DD', source: 'SoldScope', weeklySearches: [['YYYY-MM-DD', 0]]},
  ours: {name: '', asin: null, price: null, pack: null, piece: 'piece', options: 1, fbaFee: null, fbaFeeNote: '', referralRate: 0.15, landedCost: null, landedCostSource: '', landedCostAsOf: '', adShare: null, adShareWindow: '', firstSale: null, unitsPerMonth: null, unitsWindow: '', sold: null, rating: null, ratings: null, claims: []},
  competitors: [{brand: '', name: '', asin: '', price: null, avg90: null, pack: null, sold: null, rating: null, ratings: null, listed: null, familyListed: null, options: null, variesBy: '', family: '', likeForLike: true, note: ''}],
  families: [{brand: '', name: '', variesBy: '', headTermFit: 'yes | no | unknown', options: [{name: '', asin: '', sold: null}]}],
  directions: [{id: 'a', name: '', what: '', references: [{asin: '', brand: '', sold: null, likeForLike: true, leadsFamily: false}], headTermFit: 'yes | no | unknown', fitEvidence: '', sellsTo: '', variation: {ofHero: 'yes | no | unknown', differsBy: ['color | pattern | texture | design | count | size, or what else differs: material, format, function, sheets, dimensions'], theme: 'Color | Pattern | Style | Number of Items | Size', evidence: ''}, sellsOnlyInSeason: false, verdictOverride: null, overrideReason: null,
    rising: {listings: [{asin: '', brand: '', listed: 'YYYY-MM-DD', rankThen: null, rankNow: null, sold: null, source: 'Keepa', asOf: 'YYYY-MM-DD'}], terms: [{keyword: '', searches30d: null, searchesNow: null, searchesYearAgo: null, weekly: [], source: 'SoldScope', asOf: 'YYYY-MM-DD'}], conversion: [{keyword: '', rate: null, headRate: null, measure: 'purchases per search, SQP market totals', competing: null, source: '', asOf: 'YYYY-MM-DD'}], offAmazon: [{source: 'TikTok | Etsy | Pinterest | Google Trends', evidence: '', url: '', asOf: 'YYYY-MM-DD'}], note: ''}}],
  endState: {target: null, targetWhy: '', note: '', candidates: [{name: '', evidence: '', headTermFit: 'yes | no | unknown', fitEvidence: '', sellsTo: '', variation: {ofHero: 'yes | no | unknown', differsBy: [], theme: '', evidence: ''}}]},
  leaders: {asOf: 'YYYY-MM-DD', source: '', brands: [{brand: '', listings: [{asin: '', name: '', price: null, pack: null, sold: null}], note: ''}], middle: '', notCounted: ''},
  offer: {asOf: 'YYYY-MM-DD', source: '', why: '', market: '', hero: '', variationsLead: '', variations: [{name: '', text: ''}], options: [{id: 'A', for: 'hero', pack: null, price: null, role: '', recommended: false, near: {brand: '', name: '', asin: '', price: null, pack: null, sold: null}, evidence: '', needs: ''}]},
  biggestRisk: '', notKnown: [],
  listing: {ranked: [{point: '', priority: 'Lead with it | Core | Supporting', sure: 'strong | medium | weak', why: '', action: '', ours: 'yes | no | planned | unknown'}], leadWith: [], tableStakes: [{claim: '', count: 0, of: 0, ours: 'yes | no | planned | unknown', action: ''}], complaints: [{theme: '', evidence: '', action: ''}], returns: [], imageRefs: [{job: 'In the box | How to apply | Size | ...', brand: '', asin: '', image: null, how: ''}]},
  compliance: [{area: '', flag: '', why: '', owner: '', blocks: false, status: 'open'}],
  keywords: [{keyword: '', searches: null, source: '', asOf: '', mark: ''}],
  datadive: {niches: [{id: '', name: '', date: '', competitors: 0}], missing: [], note: ''},
  handoff: {extraAsins: []},
  catalog: {asOf: 'YYYY-MM-DD', source: '', listings: [{asin: '', brand: '', node: '', nodeId: '', path: '', productType: '', rank: null, sold: null}], suggested: {nodeId: '', productType: '', why: ''}, alternative: {nodeId: '', productType: '', why: ''}, ours: '', note: ''},
  order: {date: 'YYYY-MM-DD', designDays: null},
  rdBoard: {main: '', fit: 'yes | maybe | no', itemId: '', searches: null, searchesWhy: ''},
  sources: [],
  outcome: {launched: null, heroUnitsDay31to90: null, optionUnitsDay31to90: {}, note: null},
};

function main(argv) {
  if (argv.includes('--template')) { process.stdout.write(JSON.stringify(TEMPLATE, null, 2) + '\n'); return 0; }
  const file = argv.find(a => !a.startsWith('--'));
  if (!file) { console.error('Usage: node research-run.js <run.json> [--check] | --template'); return 2; }
  const run = JSON.parse(fs.readFileSync(file, 'utf8'));
  const r = compute(run), md = render(run, r);
  const pl = r.plan;
  console.log(`${run.run.product}: end state ${pl.endState.target} variations over ${pl.endState.launches.length || 1} launch(es); ${pl.existing ? 'next' : 'first'} launch ${pl.count}${pl.existing ? ' new' : ''} variation(s); hero ${pl.hero ? pl.hero.name : 'none'}; first order ${pl.variations.map(v => `${v.name} ${num(v.units)}`).join(', ') || 'none'}`);
  r.directions.forEach(d => console.log(`  ${d.verdict.padEnd(16)} ${d.name} [${d.stage}${d.rise.looked ? `, ${d.rise.met} of 4 rising signals` : ''}]: ${d.why}`));
  if (!r.directions.some(d => d.rise.looked) && ((run.run || {}).date || '') >= r.settings.contenders.lookedForFrom) console.log('  Rising designs not looked for (directions[].rising): read the four signals so a possible contender is not missed (rising-designs.md).');
  const notChecked = r.directions.filter(d => d.variation.status === 'unknown' && !d.outside);
  if (notChecked.length && ((run.run || {}).date || '') >= r.settings.trueVariation.checkFrom) console.log(`  Not checked as a true variation of the hero (directions[].variation): ${notChecked.map(d => d.name).join(', ')}. Record how each differs from the hero; anything but color, pattern, texture, design or size (in the same pack count) makes it a separate listing.`);
  r.directions.filter(d => d.variation.mismatch).forEach(d => console.log(`  Variation theme: ${d.name}: ${d.variation.mismatch}`));
  if (r.plan.endState.separate.length) console.log(`  Separate listings, their own offering: ${r.plan.endState.separate.map(x => x.name).join(', ')}`);
  if (r.plan.noHero) console.log('  No hero: no design that passed sells now, and possible contenders alone do not start a family.');
  console.log(`  Money: ${r.sums.word}${r.sums.margin != null ? ` (${pct(r.sums.margin)} after ads)` : ''}; target landed cost ${money(r.sums.target)}; market price ${money(r.sums.marketPrice)}; competition ${r.level.level}`);
  console.log(`  Timing: ${r.time.line}`);
  if (r.leaders.total) console.log(`  Leaders: about ${big(r.leaders.total)} a year across ${r.leaders.brands.length} brand(s)${r.leaders.complete ? '' : ' (comparison listings only)'}; top three ${r.leaders.top.map(b => `${b.brand} ${big(b.year)}`).join(', ')}; average ${big(r.leaders.average)} a brand`);
  if (r.catalog.present && r.catalog.suggested) console.log(`  Browse node for Catalog: ${r.catalog.suggested.node} (${r.catalog.suggested.nodeId}), ${r.catalog.suggested.count} of ${r.catalog.total} listings read${r.catalog.alternative ? `; alternative ${r.catalog.alternative.node} (${r.catalog.alternative.nodeId})` : ''}`);
  else if (((run.run || {}).date || '') >= '2026-11-16') console.log('  Browse node for Catalog: not read yet (run.catalog).');
  const rec = r.offer.recommended;
  if (r.offer.present) console.log(`  Pack and price: ${r.offer.hero.length} hero option(s)${rec ? `, recommended ${rec.id ? rec.id + ' ' : ''}${rec.pack} at ${money(rec.price)} (cost target ${money(rec.target)}, ${money(rec.targetMoreAds)} with ads at ${Math.round(r.settings.offer.premiumAdShare * 100)}%)` : ''}${r.offer.variations.length ? `; ${r.offer.variations.map(g => `${g.name} ${g.recommended ? `${g.recommended.pack} at ${money(g.recommended.price)}` : 'no option recommended'}`).join(', ')}` : ''}`);
  r.offer.notes.forEach(n => console.log(`  Pack and price: ${n}`));
  if (r.launch.advertise) console.log(`  For the launch: advertise ${r.launch.advertise} only; lowest price ${r.launch.prices.map(x => `${x.name} ${money(x.lowest)}`).join(', ')}; day-14 check ${r.launch.fortnight ? `against ${r.launch.fortnight.units.median} units and ${pct(r.launch.fortnight.conversion.median)} conversion` : 'against your own past launches'}`);
  if (r.pattern.entrantsUndated) console.log(`  ${r.pattern.entrantsUndated} recent entrant(s) have no listing date (competitors[].listed, Keepa listedSince): read it so an older brand or a new option on an older family is not counted as new.`);
  if (((run.listing || {}).tableStakes || []).length && !((run.listing || {}).ranked || []).length) console.log('  Listing points are not ranked (run.listing.ranked): rank them so Growth and Brand Visuals know what matters most.');
  if (((run.listing || {}).ranked || []).length && !((run.listing || {}).imageRefs || []).length && ((run.run || {}).date || '') >= '2026-11-30') console.log('  Image references not read yet (run.listing.imageRefs): note which reference listing shows each job best (in the box, how to apply, size), for Brand Visuals.');
  if (((run.listing || {}).ranked || []).some(t => t.where)) console.log('  listing.ranked[].where is no longer printed: a research run ranks the points and says how sure it is; where each one goes is decided at the listing build.');
  r.triggers.filter(t => !t.recorded).forEach(t => console.log(`  Check not yet recorded: ${t.area} ("${t.word}")`));
  const sheet = run.run.sheet || {};
  const bd = r.board;
  console.log(`  Idea tracker: ${bd.files ? `${bd.main}, ${bd.niche || 'no niche size'}, ${bd.searches == null ? 'no searches' : num(bd.searches)}, ${bd.priority || 'no priority'}, ${bd.subitems.length} subitem(s). ${bd.where}` : bd.where}`);
  bd.notes.forEach(n => console.log(`  Idea tracker: ${n}`));
  console.log(sheet.url ? `  Google Sheet: ${sheet.tab || 'written'} ${sheet.url}` : `  Google Sheet: not written. ${sheet.note || 'It is the default output: write the Sheet from the record, then add run.sheet.url and run this again.'}`);
  if (argv.includes('--check')) return 0;
  const out = file.replace(/\.json$/, '.md');
  fs.writeFileSync(out, md);
  const indexed = refreshIndex(path.dirname(file));
  console.log(`Wrote ${out}${indexed ? ' and refreshed the index in README.md' : ''}`);
  return 0;
}

module.exports = {DEFAULTS, STAGES, variationOf, sellsNow, termGrowth, risingSignals, stageOf, compute, forTheLaunch, rdBoard, rdPriority, nicheBand, recentEntrants, render, packMarket, offer, RANK_RULE, matureBenchmark, headTerm, provenOnHeadTerm, moneySums, competitionLevel, entryPattern, timing, judgeDirections, entryPlan, complianceTriggers, markKeywords, leaders, browseNodes, refreshIndex, TEMPLATE};
if (require.main === module) process.exit(main(process.argv.slice(2)));
