# Rising designs: selling now or possible contender

A plan built only on what sells today copies whatever is already popular. So every design variation run also looks for designs that are rising but are not best sellers yet, and labels every direction. The labels sit beside the verdict; they do not replace it.

Everything here is a starting rule, not yet checked against a launch. Tune the lines to your own results.

## The labels

| Label | When | What it means for the plan |
| --- | --- | --- |
| **Selling now** | Two or more independent brands sell the design at 50 or more a month (their bought-past-month badges), or one listing sells 300 or more a month. | The verdict rules apply as before ([verdict guide](competitor-comparison.md)). **The hero comes only from these.** |
| **Possible contender** | It does not sell now yet, and **at least two of the four rising signals** below are met, **one of them on Amazon**. | Verdict **Pilot**: a **200-pack test**, never the hero, **not advertised at first**, **at most one in a launch**. Money that fails or a missed season still makes it Hold. |
| **Not proven yet** | Neither: it sells a little (one brand under 300 a month) and shows fewer than two signals, or it was not looked at. | The verdict rules apply as before (usually Pilot or Hold). |

A design that sells now stays **Selling now** however many signals it shows; the signals are still shown beside it, because a design that sells and is rising is a stronger choice. An off-Amazon trend alone never makes a contender: it has to show on Amazon too.

## The four rising signals

Each is met, not met, or not read. Record what was read in the direction's `rising` block in the run file (the template is `research-run.js --template`). The script decides the label; nobody types it.

| # | Signal | Met when | Run file |
| --- | --- | --- | --- |
| 1 | **A new listing climbing fast** | A listing of the design was first listed within about **6 months** (183 days) of the run and its sales rank **at least halved**: rank then ÷ rank now is 2 or more. Total sales can still be small. | `rising.listings[]`: `asin`, `brand`, `listed`, `rankThen`, `rankNow`, `sold`, `source`, `asOf` |
| 2 | **A search term growing** | A style term for the design ("boho planner stickers", "coquette bookmarks", "dark academia stickers") has **500 or more searches in 30 days** and is **up 30% or more on the same weeks a year ago**. A term that did not exist a year ago counts as new this year. | `rising.terms[]`: `keyword`, `searches30d`, and either `weekly` (56 weeks or more) or `searchesNow` and `searchesYearAgo` |
| 3 | **Converts well with few rivals** | A term for the design converts at **1.2 times the head term or better**, measured the same way for both, and **10 or fewer listings** on its page one show the design. | `rising.conversion[]`: `keyword`, `rate`, `headRate`, `measure`, `competing` |
| 4 | **Rising off Amazon** | **Two or more independent sources** (TikTok, Etsy, Pinterest, Google Trends) show the design or style rising, each with a dated figure or link. Two TikTok rows are one source. | `rising.offAmazon[]`: `source`, `evidence`, `url`, `asOf` |

With weekly searches, the script compares the last four weeks with the same four weeks a year earlier, so a seasonal term is not mistaken for a trend. With two figures it compares them as given: make them the same weeks.

## Where each signal comes from

Read the signals after the shortlist of directions that sell now is fixed (step 3 of the skill) and before the comparison and verdicts (step 4), so a contender gets its own pack and price option and verdict like any other direction. Each client uses what it has; the browser route works in all of them.

### 1. New listings climbing (Keepa)

- **Find them.** The listings already read on page one for the head term: any first listed within 6 months (`listedSince` from `get_products`, already read in step 5, no extra cost). Then one Keepa `product_finder` search for new listings that climb: `title` with the head term's words, `categories_include` with the node most of page one sits in (from the browse node step), `trackingSince_gte` set to 183 days before the run (Keepa minutes = Unix milliseconds ÷ 60,000 − 21,564,000), and `deltaPercent90_SALES_gte` of 30 (the rank is at least 30% better than its 90-day average), sorted by `current_SALES`. It costs 10 tokens plus 1 a hundred listings returned. Use `product_finder_fields` (free) to check a field name before building the search.
- **Read them.** `get_products` on the ten best hits at most (1 token each): `listedSince`, the monthly sold badge, and the sales rank history. **rankThen** is the listing's average rank in its first 30 days with a rank, or in the 30 days 60 to 90 days before the run when it is older than that. **rankNow** is its average over the last 30 days. Group the hits by design from their main images and titles. A design that is in no direction yet becomes a new direction, with the climbing listing as its reference listing.
- **Budget.** About 25 Keepa tokens for this signal; check the balance first (`get_token_status`) and say what it spent. Keepa refills about a token a minute.
- **Browser.** keepa.com Product Finder with the same filters, then each product's sales rank chart.

### 2. Search terms growing (SoldScope)

- **Find the style terms.** The words the climbing listings and the off-Amazon sources use for the look; Amazon's search suggestions for the head term followed by each letter; SoldScope `keyword_research_search_by_keyword` on the head term; an existing DataDive niche's keywords (`get_niche_keywords`, free; never run a new dive).
- **Read them.** SoldScope `common_search_volume_batch` gives weekly US searches for many terms in one call, back to 2023 (each week dated by its Saturday). Put the weekly rows in `weekly` and the 30-day figure in `searches30d`.
- **Other sources.** Brand Analytics' search terms report (Amazon SP-API `amazon_brand_analytics_report`): a term whose search frequency rank is much better than a year ago is rising; record the two ranks in `note` and use SoldScope for the figures. SQP (MarketplaceAdPros, SoldScope export, SP-API `amazon_get_sqp`) covers only the terms your own listings appeared for.
- **Browser.** SoldScope's keyword research page in the browser, with the same two figures.

### 3. Conversion and competition

- **Rate.** Use one measure for the style term and the head term, and write it in `measure`. When both terms are in your SQP (MarketplaceAdPros or SP-API), market purchases ÷ market searches. Otherwise Brand Analytics: the top three products' conversion share ÷ their click share, for each term. Neither is a true conversion rate; both compare the two terms fairly.
- **Competing.** Count the listings on the style term's page one (Amazon search, or Keepa `search_products` at 10 tokens) whose main image shows the design. Ten or fewer is few.
- Skip this signal when neither source has the term, and say so: not read is not a failure.

### 4. Off Amazon

Trends usually reach Amazon a few months after they show on TikTok, Pinterest or Etsy. For each, write what was seen, with a number and a date, and the link.

- **TikTok.** TikTok Creative Center's trending hashtags (ads.tiktok.com/business/creativecenter, views and the change over 120 days), or the vidIQ connector's TikTok search where the session has it.
- **Etsy.** Search the design and product ("teal planner stickers") and count Bestseller and Popular now badges on the first page.
- **Pinterest.** Pinterest Trends (trends.pinterest.com, US, last 12 months).
- **Google Trends.** trends.google.com, US, past 12 months, the style term against a year ago.

These are pages a person or a browser session reads. No connector writes or posts anywhere. Licensed trends (a character, a brand, a celebrity, a team) are flagged by the compliance check and are not designed with.

## How a contender fits the plan

The rules are in `research-run.js` (`contenders` in its settings) and the [entry plan](entry-plan.md).

- **The hero comes only from a design that sells now.** A new family whose only passing directions are contenders is a **Hold**: nothing is ordered, and the record says which contenders wait for a design that sells.
- **At most one contender in a launch.** A launch of **three** places keeps its last place for the strongest contender waiting. A launch of two takes a contender only when no design that sells now is left to fill it. So a typical first launch is the hero, a design that sells now and one contender.
- **200 packs, planned at the low share.** A contender's expected sales use the low share of the hero (0.23), not the middle one (0.34), because it is a test.
- **Not advertised at first.** It is on the hand-off's `Do not advertise:` line like every variation that is not the hero, and a line of its own, `Possible contender, a test:`, says so. After 40 days of sales a person decides whether it is reordered, advertised or dropped.
- **Still sells to the head term.** A contender shown to sell to a different search term is **Outside this family**, as any direction is. Not checked is an open condition.
- **A contender in a later launch** is read again when its launch opens. If its signals no longer hold, the next place's candidate takes it.

## Where it shows

- **Run record.** The launch plan at a glance has a line **Selling now / Possible contenders / Not proven yet**; the table of places has a column **Selling now or contender**; the verdict table has the label with how many of the four signals are met; a section **Rising designs: possible contenders** shows each signal for every direction read; **For the launch** has the contender line; the index of runs marks a contender in its verdicts.
- **Evidence tab.** The same, as the [tracker guide](evidence-sheet.md) says.
- **Idea tracker (optional).** A contender is named `<design> (possible contender)`, as the hero is `<design> (hero)`.

## Open questions

1. Are the lines right? 50 a month from two brands or 300 from one for "selling now", a halved rank in 6 months, 30% search growth on 500 searches, 1.2 times the head term's conversion with 10 or fewer rivals, two sources off Amazon. Check them against the first contenders that launch: record each contender's units in days 31 to 90 in the run file's `outcome`.
2. Should a contender count toward the end state's number of variations? Today it does, like any direction that passed.
3. Should a launch of two ever hold a place for a contender ahead of a design that sells now? Today it does not.
