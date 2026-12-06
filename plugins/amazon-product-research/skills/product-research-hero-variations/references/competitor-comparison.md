# Competitor comparison, price and verdict

Competitors are more than artwork references. This guide sets your offer beside theirs, says what price the product has to sell at and what it may cost, and ends in a call. It adds five things to a run, in this order:

1. A **competitor comparison**: your offer beside five or six competitors, and short lines on where you win, where you lose and what the brief does about it.
2. **What the leading brands make a year**, each brand's listings added together, presented as the top three brands and the average a brand.
3. The **price and the target landed cost**, before the factory quote arrives.
4. **Pack and price options**: two to four for the hero with one recommended, and a recommended count and price for every variation.
5. A **verdict** for each direction: Go, Go on condition, Pilot or Hold, with the reasons and the biggest risk. A direction that does not sell to the family's head term is **Outside this family** instead, and a direction not yet checked against the head term cannot be a plain Go ([entry plan](entry-plan.md)). A direction that is a different product from the hero (anything but another color, pattern, texture, design or a size with the same use, in the hero's pack count) is a **Separate listing**: its own offering with its own reviews, never a place in the family; one not yet compared with the hero's spec cannot be a plain Go either ([a true variation of the hero](entry-plan.md)).

The thresholds are starting rules, not calibrated on a launch. Change them in the run file's `settings`. The verdict is a recommendation: priority, decisions and approvals stay with the people who own them. The sums are done by `scripts/research-run.js`.

## When to run it

In every design variation run, and for mega listing finalists researched in depth. Start once the shortlist of directions is fixed and each has a verified hero ([market evidence](market-evidence.md)). Skip it for a discovery-only keyword screen.

## Build the comparison set

- Put **your product first**: your existing ASIN, or the planned spec when the product is new.
- Add **five or six competitor families, one per brand**, closest to yours in use, format and pack size.
- Always include the **hero of each recommended direction**, even when its pack differs. Mark a row that is not like for like (a pack more than 25% smaller or larger, or a different format).
- Compare exact child ASINs. Record beside each **how many options its family has and what they vary by** (color, design, quantity, size). The entry plan is built on it.
- In a bigger niche, sample up to ten families, so at least two or three **recent entrants** are in the set: under 500 ratings, and first listed within 18 months (Keepa `listedSince`).

## Where each field comes from

| Field | Source | Caution |
| --- | --- | --- |
| Price, live purchase badge, coupon, rating, ratings count, bullets, image and video counts, A+, Amazon's Choice, family size, "Customers say" themes | SoldScope `product_live_info_start`, then `product_live_info_get` (up to 10 ASINs a call) | Ratings and "Customers say" cover the whole family, not the one pack. Write "family" beside them. |
| 90-day average price, lowest price, listed date, FBA fee, referral fee rate | Keepa `search_products` or `get_products` | Keepa's badge can lag the live page. When they differ, use the live page and record both with dates. |
| Options in the family, what they vary by, each option's own badge | Keepa `search_products`, `get_product_variations` (1 token), `get_products` on the children (1 token each) | The only direct evidence of which design or color buyers choose. Read the children of the strongest three to five families. |
| Competitors' estimated sales, the niche's keywords | An existing DataDive niche (`list_niches`, `get_niche_competitors`, `get_niche_keywords`; free) | Date it by the day the niche was dived. Never run a new dive without the person's yes: it spends tokens. |
| Pack, designs, size, material | The listing's title and bullets | Take your own spec from your product file or the approved brief. |
| Your cost and ad share | Your own records (your PPC tool or Seller Central reports) | Date the cost; give the ad share's window. |

Use "Customers say" for the complaint in every row. Keep SoldScope's Review Analyzer for the lead hero of each direction ([market evidence](market-evidence.md)). Without connectors, read the same fields from each Amazon page and Keepa in a browser.

## Write the comparison table

One row per listing, yours first:

| A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- |
| Brand and listing, linked to the exact child | Offer: price (90-day average), pack, price per piece, coupon | Spec: size, material and finish, designs, family size | Bought past month | Rating (ratings count, "family" when shared) | Trust, what buyers say, what the listing leads with |

- **Price per piece** is the price divided by the pieces in the pack. Show the price after a coupon separately.
- **Trust** is the listed date, Amazon's Choice, and the image, video and A+ counts.
- **What the listing leads with** is the first thing its title or first bullet sells.
- A missing value stays **unknown**. Date the table in its heading.

Below the table, one label and a sentence or two each: **Where we win** (only what the table shows), **Where we lose** (include a rival selling the same pack for less), **What the brief does** (the image or bullet that answers each loss), **Competition level**, **Price and target cost**, **How rivals enter** (families sampled, single listings, median options for all families and for recent entrants, what they vary by, what an option sells against its family's best seller) and **Sources and cautions**.

## What the leaders make a year

A badge and a price say what one listing sells in a month. They do not say what the niche is worth to the brand that wins it.

- **The sum.** A listing: its bought-past-month badge × today's price × 12. A brand: all its listings that sell to the head term, added together. `research-run.js` does it from `leaders.brands`; without that block it groups the comparison's listings by brand and says only those were counted.
- **Which listings count.** Every listing of the same product that sells to the head term: each option of the families read, the brand's other listings in the first 20 results, and any a Keepa search for the brand and product finds. Leave out a listing that sells to another term or is a different product, and name what was left out.
- **What it is.** Revenue before Amazon's fees, product cost and ads. Not profit. Badges are floors (4,000+ can be up to 4,999), so it is a floor at today's rate. Say when a listing is under a year old.
- **The two leaders' last twelve months.** A range, labelled an estimate: scale today's count by the listing's sales rank over 365 days (Keepa SALES history). Units move roughly with rank to the power of −0.6 to −1.0.
- **What the leader keeps.** One sentence: the price less the referral fee and FBA fee, for the two leaders.
- **Present the top three and the average.** Name the three brands that make the most, each with its figure, and the average a brand (total ÷ brands counted). Give the median beside it in the detail, because one large brand pulls the average up.
- **A middle place.** One sentence on what a middle place on page one is worth (`leaders.middle`). That is the realistic first target; the leader is the ceiling.
- **Where it goes.** Directly under the head term in the launch plan at a glance, in the summary, under each badge in the comparison table, and its own section. Layout in the [evidence sheet guide](evidence-sheet.md).
- **It does not change a verdict.** It sizes the prize. Your expected sales come from the [entry plan](entry-plan.md), never from the leader's figure.

## Competition level

| Level | Rule |
| --- | --- |
| Low | Two or more sampled brands with under 500 ratings show 300+ bought past month. Newer brands are selling. |
| Medium | Exactly one does. |
| High | Brands show 300+, and all of them have 500 or more ratings. |
| Small niche | No sampled brand shows 300+. |

Name the brands that decide it.

## Price and target landed cost

Do this before the quote, so sourcing can give the factory a number. A full profit check stays the test once the quote arrives.

Settings (defaults in `research-run.js`, change them in the run file): `minimumMargin` 20% after fees and ads, `priceFloor` $7.99 the normal lowest price, `priceFloorLowest` $6.99 the lowest acceptable.

1. **Market price.** The median 90-day average price of the like-for-like packs (same format, pack within 25%). List the prices used. Say when it sits between the two floors and flag one under the lowest.
2. **Fees at that price.** Referral fee (price × the category rate, 15% for most categories). FBA fee × 1.035 for the fuel surcharge. For a new product use the closest comparable pack's fee from Keepa and call it an estimate.
3. **Ad share.** For a product with six months of sales, its own 30-day ad share. For a new one, the 10% placeholder, with your launch figure beside it.
4. **Target landed cost**, the most a pack can cost landed and still leave the minimum margin:

   `target landed cost = price × (1 − minimum margin − ad share) − referral fee − FBA fee × 1.035`

5. **Margin today**, when the cost is known: `(price − referral fee − FBA fee × 1.035 − landed cost − price × ad share) ÷ price`.

| Word | Meaning |
| --- | --- |
| Clears | Margin after ads at least 3 points over the minimum. |
| Thin | Between the minimum and 3 points over it. |
| Fails | Under the minimum. |
| Unknown | No cost yet. Give the target landed cost for the quote. |

Name what the sums leave out: storage, an inbound placement fee you cannot confirm, and low-price FBA rates. A price change is the owner's call: report the room for one and stop there.

## Pack and price options

The run does not stop at the market price. It ends with **a few pack and price options for the hero, one recommended, and a recommended count and price for each variation, set against the best seller of its kind.** The aim is a product that commands a premium price, with a little more spent on marketing it, not the cheapest pack on the page.

1. **Read the pack market.** Group every listing read on the head term by pieces per pack (counts within 5% together). For each group: how many listings, the median badge, its share of packs counted, the price range and price per piece. Then say what selling well costs: the listings selling at least twice the median, and their price per piece. A group of one or two listings is weak evidence; say so.
2. **Write two to four options for the hero**, each a pack and a price: one at the pack size that sells most listings well today; a **premium option**, a higher price the market shows buyers paying for a pack like yours, with the count or finish that earns it (recommend it when the evidence supports it); and, when it helps, a step between. Every option names the **best seller of its kind** it is set against, what the market shows for it, and what it needs to hold that price.
3. **Cost each option twice**: the target landed cost at the usual ad share (10% for a new product), and again with ads at **15% of sales**. The second is the quote to aim for with the premium option.
4. **Recommend a count and a price for every variation**, not only the hero. Read the count from listings of its kind (which count sells most, whether more pieces sell more, what each extra design costs you). Then **price it close to the best seller of its kind**: more than **15% under** leaves money on the table; more than **15% over** means the listing has to show why. Start a new listing at, or one price step under, the best seller and say when it moves to parity. Vary by finish and look, never by count alone, so the family does not compete with itself on price per piece.
5. **Recommend one option and say why**, in one paragraph, and what it changes: the cost target for the quote, the cash for the first order, and the biggest risk.

In the run file: `offer.options` (one row each: `id`, `for`, `pack`, `price`, `role`, `recommended`, `near`, `evidence`, `needs`), plus `offer.why`, `offer.hero`, `offer.variationsLead` and `offer.variations`. The script groups the pack market, costs every option at both ad shares, measures the gap to the best seller, flags a recommended option more than 15% away, and makes the first order's cash follow the recommended option.

## Verdict for each direction

| Verdict | When |
| --- | --- |
| **Go** | Demand is strong: two or more independent brands sell the direction, at least one on a like-for-like pack. The money clears. |
| **Go, on condition** | Demand is strong and the money is thin or unknown: name the condition (the price to test, or the target landed cost the quote must meet). Also when a blocking [compliance check](compliance-check.md) is open. |
| **Pilot** | Demand is limited: a single brand, an adjacent format, a smaller pack or sparse history, and the money does not fail. Also a variation of your existing product whose best hero shows no higher badge than your current pack (it may only move buyers between your own designs). Also a **possible contender** ([rising designs](rising-designs.md)): a 200-pack test, never the hero, not advertised at first. |
| **Separate listing** | It differs from the hero in something other than color, pattern, texture, design or a size with the same use, in the hero's pack count (another pack count, material, format, function, sheets per pad, dimensions that change the use). Amazon does not share reviews across such children, so it is its own offering. Its reason keeps the verdict the rules would have given it, for when it is researched as its own family. |
| **Hold** | The money fails at the market price, no hero could be verified, or the direction sells only in season and its order-by date has passed. A product that also sells all year is not held for missing a peak. |

Write: one line per direction (verdict, then **Demand**, **Offer**, **Money**, a sentence each), the **Biggest risk** with its numbers, **Not known yet**, and **What would change it**. Beside each verdict goes its label, **Selling now**, **Possible contender** or **Not proven yet**, set by the script from the `rising` block.

## After the verdict

1. [Entry plan](entry-plan.md): end state, first launch, hero, orders, later launches, timing.
2. [Compliance and rights check](compliance-check.md).
3. [Hand-off](growth-handoff.md): competitor ASINs, keywords, ranked listing points, browse node, For the launch.
4. Save the run with `research-run.js` and write the [evidence sheet](evidence-sheet.md).

## What the first runs taught

- Ratings and "Customers say" are family-wide: a brand's ratings can include unrelated packs.
- The live badge and Keepa's can disagree a day apart. Record both.
- Check the pack size on the listing, not in a previous run's notes.
- The price-per-piece column changes the reading: a pack can look cheap against premium rivals and still not be the cheapest like-for-like pack.
