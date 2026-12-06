---
name: product-research-hero-variations
description: >-
  Amazon product research for a family of design or color variations. From a high-volume buyer keyword or a
  reference ASIN it finds the design or color directions that sell, compares your offer with competitors'
  (price, pack, price per piece, ratings, complaints, how many options each family has), works out the market
  price and the target landed cost before the factory quote, gives a few pack and price options with a premium
  one, says what the leading brands make a year, gives each direction a Go, Pilot or Hold verdict, labels each
  "Selling now" or "Possible contender" (a design that is rising but does not sell much yet), names the head term
  the family is built to rank for, sizes the end state of the family from that head term, keeps only true
  variations of the hero in the family (another color, pattern, texture, design or same-use size; anything else
  is a separate listing with its own reviews), and writes the first
  launch plan: one to three variations, which one is the hero (the larger order and the only one advertised),
  how many packs of each to order, and whether the order lands before the keyword's peak. It also lists
  compliance and rights checks and prepares a hand-off for the listing, PPC and catalog work. Output goes to a
  Google Sheet evidence tab and a saved run record. Use when someone asks to research a product, a niche, a
  keyword or an ASIN, plan design or color variations, find which designs sell, decide the hero variation or how
  many variations to launch, price a new product before a quote, or find more product ideas or keywords.
---

# Amazon product research: hero variation planning

A run ends in a recommendation a person can act on: what family to build, which variation leads it, how many packs of each to order, at what price, and what has to be true first. The decisions (price, purchase orders, approvals) stay with the people who own them.

## What you need

| Tool | Used for | Without it |
| --- | --- | --- |
| **Keepa** (connector or keepa.com) | Prices, 90-day averages, bought-past-month badges, family children and each option's badge, listed dates, sales rank history, main images, the top 20 for a keyword | Read the same from Amazon pages and keepa.com in a browser |
| **SoldScope** (connector) | Dated 30-day and weekly search volume, keyword discovery, live product info ("Customers say"), Review Analyzer | Amazon autocomplete and a dated export; label volumes as supplied |
| **MarketplaceAdPros** (optional) | Browse node and product type of any ASIN; your own sales and ad share | Read the node from the listing's breadcrumb |
| **DataDive** (optional) | An existing niche's competitors and keywords, free | Skip; never run a dive without the person's yes |
| **Google Sheets** (connector or browser) | The evidence tab, the default output | A read-only draft with paste-ready rows |
| **Node.js 18+** | `scripts/research-run.js` (the sums and the run record) and `scripts/asin-links.js` (ASIN links in the Sheet) | Do the sums by hand from the references |

## Your settings

The rules are starting rules, not calibrated on your launches. Set your own in the run file's `settings` block (the script merges them over its defaults):

- `minimumMargin` (0.20): the minimum gross margin after fees and ads.
- `priceFloor` (7.99) and `priceFloorLowest` (6.99): the normal and the lowest acceptable price for a new product.
- `order` (`hero` 500, `heroSlow` 300, `heroMax` 1000, `option` 200): first order sizes in packs.
- `optionShare` (0.23 / 0.34 / 0.53): what a variation sells against its family's best seller. Replace with your own catalogue's figure.
- `endState.guide`: the most variations a head term of a given size carries.
- `trueVariation.allowed` (color, pattern, texture, design, size): the only ways a variation may differ from the hero. Anything else makes it a separate listing. Add `count` to keep pack counts in one family.
- `ownLaunch` and `firstFortnight` (null): your own launch benchmarks. When set, the record prints them as a cross-check and at the day-14 check.
- `rdBoard`: an optional idea tracker (a project board) the record can prepare values for.

## What a finished run holds

The evidence tab, in this order ([evidence sheet](references/evidence-sheet.md)):

1. **Title, section links and summary**: the head term and its searches, what the top three brands make a year and the average a brand, how many variations the family grows to and starts with, the hero and its order, and the recommended offer. Then the fixed specification.
2. **Launch plan at a glance**: Head term, What the leaders make, Recommendation, Pack and price, The hero, The variations, End state, First launch, Selling now and possible contenders, Later launches, Browse node, one table row for every place in the end state with its reference image, What opens each later launch, Outside this family, Separate listings: their own offering.
3. **What each variation looks like**: a gallery of main images grouped by variation.
4. **Reference listings for the brief**.
5. **Research verdict**: one row a direction, then Biggest risk, Not known yet, What would change it.
6. **Rising designs: possible contenders**.
7. **Competitor comparison**.
8. **What the leaders make a year**.
9. **Entry plan**: the detail behind the first launch.
10. **Compliance and rights**: things for a person to check.
11. **Hand-off**: competitor ASINs, DataDive, For PPC, For the launch, starter keywords.
12. **Listing points**: ranked by priority with how sure the evidence is, no placement; what buyers complain about; image references per job.
13. **Run record**, and a **Set aside for their owners** block for proposals on cells the run does not own.

Every ASIN on the tab links to its Amazon listing. The reply opens with the link to the tab.

## Which guide for which brief

- **A category or "find me product ideas / keywords"**: [opportunity discovery](references/opportunity-discovery.md). For "more products like X" where X sells even for new sellers, its six-point screen. A discovery-only list stops after the keyword rows.
- **One large parent listing, or rerank a shortlist**: [mega listing ranking](references/mega-listing-ranking.md).
- **Design variations from a keyword or an ASIN**: the steps below, with [keyword research](references/keyword-research.md) and [market evidence](references/market-evidence.md).

## Steps

1. **Start.** For an ASIN, verify the baseline, marketplace, variants and fixed specs. For a product you already sell that never had a run, run steps 2 to 7 as kind `new options for an existing product`, with your live listing as `ours`. For a keyword, read [keyword research](references/keyword-research.md): define the comparable format, apply exclusions, and keep dated search volume apart from pack-level sales signals.
2. **Screen comparable listings.** Exact child listings with dated badges, prices, artwork and variant labels; Keepa family mapping and price and rank history. Keep badges, estimates and your own verified units apart. Missing values stay unknown. Shared rank cannot show a child's share.
3. **Rank the directions** by the strongest comparable live badge per theme, ties broken by independent brands, persistence checked in Keepa. Every recommended direction, pilots included, has at least one verified reference listing. Then read what buyers say about each direction's lead reference (SoldScope Review Analyzer, at most six a run): the main complaint goes in the brief as **what to fix**. Then **look for rising designs** and label every direction Selling now, Possible contender or Not proven yet ([rising designs](references/rising-designs.md)).
4. **Compare, price and judge** ([competitor comparison](references/competitor-comparison.md)): your offer beside five or six competitor families (up to ten in a bigger niche); what the leaders make a year (top three and the average a brand); market price and target landed cost; two to four pack and price options for the hero with a premium one, each costed at 10% and 15% ads, and a recommended count and price for every variation within 15% of the best seller of its kind; a verdict for each direction.
5. **Entry plan** ([entry plan](references/entry-plan.md)): read how rivals are set up (option badges, recent entrants by ratings and listed date); choose the head term; size the end state from its searches and what sells on it; check every variation sells to the head term; check every variation is a **true variation of the hero** (it may differ from the hero's fixed spec only in color, pattern, texture, design or a size with the same use, in the hero's pack count; anything else, another pack count included, is a **Separate listing** with its own reviews, out of the family; not checked is an open condition); first launch of one to three; the hero only from Selling now; hero 500 packs (300 when slow, up to 1,000), others 200; later launches each after 40 days of sales; launch timing against the keyword's peak.
6. **Compliance and rights** ([compliance check](references/compliance-check.md)): flags for a person, never findings or legal advice. An open blocking check makes a Go conditional.
7. **Hand-off** ([hand-off](references/growth-handoff.md)): competitor ASIN line, DataDive (free reads only), starter keywords with brand terms marked, ranked listing points (Lead with it, Core, Supporting; never placement), image references per job, a suggested browse node, and **For the launch** (Advertise, Do not advertise, Lowest price, Check at day 14).
8. **Save the run.** From the skill folder:

   ```text
   node scripts/research-run.js --template > research-runs/2026-12-04-my-product.json
   ```

   Fill it with what the research found, then run `node scripts/research-run.js research-runs/2026-12-04-my-product.json`. It does the sums for steps 4 and 5, opens the record with the **Launch plan at a glance**, scans for compliance words nobody recorded, and writes `2026-12-04-my-product.md` beside the JSON. `--check` prints without writing. It calls no connector. Keep run files wherever suits you; if that folder has a `README.md` holding `<!-- runs:start -->` and `<!-- runs:end -->`, the script keeps an index of runs between them.
9. **Write the Google Sheet**, the default output: the evidence tab copied from the record ([evidence sheet](references/evidence-sheet.md)), every ASIN linked (`scripts/asin-links.js`), main images as `IMAGE()` formulas when the session cannot upload. Put the tab's link in the run file's `run.sheet` and run the script again.
10. **Reply** with the link first, then the launch plan at a glance in a few lines.

Return a read-only draft only when asked, or when the Sheet cannot be edited, and say which in the first line. This skill researches and writes the research Sheet. Listing, production, purchasing and sharing changes need their own go-ahead.

## Tests

From the skill folder: `node --test scripts/research-run.test.js scripts/asin-links.test.js`.
