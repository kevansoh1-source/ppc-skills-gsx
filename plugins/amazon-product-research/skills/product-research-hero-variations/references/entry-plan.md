# Entry plan: the end state, the first launch, the hero and how many to order

A run that starts from a buyer keyword or a reference ASIN ends with a plan for entering the niche: how many variations to develop, which one leads, how many packs of each to order and when the order has to be placed.

The plan has two parts:

- The **end state**: the family as it is meant to look when it is mature, for example eight variations, every one of them selling to the **head term**.
- The **first launch**: the small step ordered now, one to three variations. The later launches in between are dated and gated: each waits for at least **40 days of sales** from the launch before it.

The result opens with a **Launch plan at a glance**: the head term and its searches, what the leaders make a year, the recommendation, the end state, and how many variations the first launch starts with and what they are.

Everything here is a starting rule, not calibrated on a launch. The plan is a recommendation: purchase orders, price and approvals stay with their owners. Every number below is a setting in `research-run.js` that the run file can change.

## The goal the plan serves

- **Bigger niches.** Products on head terms of about 10,000 searches a month or more, not one listing on a 400 to 1,000 search keyword.
- **A family of variations** differentiated by design or color more often than by quantity (black, then white, gold, purple).
- **Not all at once.** One to three variations first, to try the market, build history and build rank before scaling. A hero plus one variation is a fine first launch.
- **A hero.** The variations are not ordered equally. One is the hero: it takes the larger order (500 packs against 200 for each of the others) and it is the only one advertised. The others convert the traffic the hero pays for.

## Two meanings of "hero"

A competitor listing a direction borrows from is its **reference listing** (or hero reference). **The hero variation** is your own lead variation. Write both terms in full when both appear.

## Does a family with more variations convert better?

The reasoning: two sellers each pay $1 a click; one shows the buyer three options and the other one, so the first should close more often. Evidence is mixed: in some niches the top sellers are single listings; in others the best sellers carry the most options (but winners may add options after they win). Two effects are more certain: every variation shares the family's reviews, and a second design catches the buyer the hero misses. The cost is certain too: each extra variation is a 200-pack order that may sell slowly. That is why a first launch stops at three and the rest of the family has to earn its place. If you have your own catalogue data (conversion by number of selling options per family), check it.

## Step 1. Read how rivals are set up

For the six to ten families in the [comparison](competitor-comparison.md), record:

- **How many options each family has and what they vary by.** Keepa `search_products` gives the option count; `get_product_variations` lists the children (1 token).
- **Each option's own purchase badge**, for three to five families. Keepa `get_products` on the children (1 token each). This is the only direct evidence of which design or color buyers choose.
- **Recent entrants**: under 500 ratings, selling 50 or more a month, from a brand with no established listing in the sample.
- **When each listing was first listed**: Keepa `listedSince` (or `trackingSince`) as `listed`, and for a family the oldest child's date as `familyListed`. A brand or family first listed more than **18 months** before the run is not a recent entrant, whatever its ratings. This catches a new option on an old family (it sells from day one on the family's rank) and an old brand that stayed small (a slow seller, not a new one). Name every listing the dates ruled out.

An existing DataDive niche gives option counts and estimated sales for free (`get_niche_competitors`). Do not run a new dive for this step. Keepa refills about a token a minute: read the families first, then the children of the strongest three.

## Step 2. How many variations in the first launch

- **New family.** Halfway between the median option count of all sampled families and that of the recent entrants (a half rounds down), kept between **2 and 3**. With no usable sample, 2: the hero and one variation.
- Never more than the directions that passed with Go, Go on condition or Pilot.
- **One only** when an option would sell fewer than 200 packs in 180 days, or when only one direction passed.
- **New options for an existing product.** Up to three in one launch, never past the end state.
- Directions that passed and were not chosen take the first places in later launches.
- **At most one possible contender** a launch ([rising designs](rising-designs.md)): the last place of a launch of three; a launch of two takes one only when no design that sells now is left.

Two is the floor when two directions pass: one listing teaches nothing about which design buyers choose, and the second variation is a 200-pack order that buys that answer.

Check the variation theme (Color, Style or Design) before promising one family: the category must support it and every option must fit it.

## Step 3. Which variation is the hero

For a **new family** the hero comes only from a direction labelled **Selling now**. A possible contender is never the hero; with no Selling now direction the family is a **Hold**. Rank the directions that passed:

1. All year ahead of season-only.
2. More **independent brands** selling it with a verified badge.
3. More competitor families in which it is the **best-selling option** (from step 1).
4. The higher badge on a **like-for-like** pack.

Say why in one sentence naming the brands and badges. When the top two are close, prefer the one buyers understand at a glance from the main image. For **new options on an existing product**, the existing best seller stays the hero. The hero is the only variation the launch campaigns advertise, and it should be the family's default child.

## Step 4. How many to order

| Variation | First order |
| --- | --- |
| Hero of a new family | **500 packs**, or four months at the low rate when that is more, up to **1,000**. **300** when 500 would be more than 180 days at the low rate. |
| Every other variation | **200 packs** each (the minimum order). |
| New option on an existing product | **200 packs** each. The existing product's reorder is calculated separately. |

Four months is 30 days to read a launch plus a 90-day lead time: the first order has to last until a reorder can land. Then check the cover:

- **Sells out before a reorder can land** (cover under four months at the expected rate): for the hero, decide the reorder at day 30; for another variation, reorder as soon as it sells.
- **Too much stock** (cover over 180 days at the low rate): say so and suggest less.
- Round to whole cartons and the factory's minimum. Label every quantity a recommendation.

Show the cash the first order ties up: packs × landed cost, or × the target landed cost of each variation's recommended option when there is no quote yet.

## Step 5. The end state and the launches that reach it

### A mature family: Mr. Pen retractable gel pens

Keepa, read 14 Nov 2026. One option, Assorted Colors Ink 12 Pack ([B0C29MQYPY](https://www.amazon.com/dp/B0C29MQYPY)), stood alone for about 11 months (from April 2023). Then waves of six ink themes (March to July 2024), eight barrel colors (July 2024) and five seasonal ink themes (October 2024). The family carries 22 options on a head term, "gel pens", of about 470,000 searches a month.

- **Built in waves, not at once.** So the plan has launches, each ordered after the one before has sold.
- **The first option is still the best seller** (about 27% of the family's badge total). So the hero stays the hero and the only one advertised.
- **A few options carry the family.** The top four sell 64% of the badge total, the top eight 83%; thirteen of 22 sell 100 a month or fewer. So a place has to be earned by a design shown to sell, and later variations stay at 200 packs.
- **Later options are cheap tests.** The eight barrel colors barely sell. A variation not on pace is not reordered.

One brand in one niche is an example, not proof.

### Choosing the head term

The head term is the broadest search term every variation can rank for **and whose searchers are this product's buyers**.

1. **Start from the buyer and the use.** When the brief or the reference listings name one buyer or use ("for small business", "for teachers", "for kids"), look for a term that carries it.
2. **Take the narrower term when it is big enough.** A term with the buyer or use in it at **10,000 searches or more** in 30 days is the head term; the broader term goes in the keyword list. When none reaches 10,000, the broadest term stays. (Example: "thank you stickers small business", about 43,000, rather than "thank you stickers", about 333,000, for a product made for small businesses.)
3. **Check both page ones** (one Keepa keyword search each, 10 tokens). The narrower term is right when the reference listings and directions show on its page one.
4. **Say which was chosen and what the other would change**: the end state's band, which directions show, the leaders' total.

### The end state

- **Name the head term first**, with its 30-day searches and date (`niche.mainKeyword`, `searches30d`, `searchesAsOf`).
- **The most the head term can carry** (a ceiling to plan under, not a target; `settings.endState.guide`):

  | Head term, searches in 30 days | Plan for at most |
  | --- | --- |
  | Under 2,000 | 2 variations |
  | 2,000 to 5,000 | 4 |
  | 5,000 to 20,000 | 8 |
  | 20,000 to 75,000 | 12 |
  | 75,000 to 250,000 | 16 |
  | 250,000 or more | 20 |

- **The number the research suggests**, under that ceiling, is the larger of: **what sells on the head term today** (the brand with the most design or color options showing 50+ a month, from the families read; a family that varies only by count or size is one design) and **what passed here** (options live plus directions that passed and fit the head term). The researcher can set another number with the reason (`endState.target`, `targetWhy`).
- **Every variation has to sell to the head term.** For each direction and candidate record `headTermFit`, `fitEvidence`, `sellsTo`:
  - **Yes** when a listing of that design is in the top 20 for the head term (one Keepa keyword search covers every direction). Name the listing, its position and date, and count listings and brands. A design only one brand shows still passes, and the plan says the place rests on one seller.
  - **No** when its listings rank for a different term and not the head term: verdict **Outside this family**, listed as its own listing to research.
  - **Not checked yet**: an open condition. A Go becomes Go on condition, and it is checked before ordering.
  - **Name the design from the listing's title, bullets and images**, never from a model number.
- **Every variation is a true variation of the hero.** A family holds only the hero's own product (the fixed specification) changed in one or more of these ways: **color**, **pattern**, **texture** (a grain or a perforation on the same material; filed under Pattern), **design** (a print or a layout; filed under Style) and **size** when the use stays the same (a longer roll of the same tape), always in the hero's pack count (`settings.trueVariation.allowed`). Anything else is a different product and its own listing: another pack count, a different material, format, function, sheets per pad, or dimensions that change what it does. For each direction and candidate record `variation`: `ofHero` (yes, no or unknown), `differsBy` (what differs from the hero), `theme` (the variation theme it would be filed under) and `evidence` (what was compared). Compare the hero's spec with the direction's **planned** spec, not with its reference listings, which only show that the design sells.
  - **Yes** when it differs only in the allowed ways; the record shows "Yes: differs by color (Color theme)". When `theme` names a theme the difference does not belong to (a grain filed under Color or Size, as some leaders do), the record warns: filed under the wrong theme, Amazon may stop sharing reviews across the family.
  - **No**, or any difference outside the list, makes the verdict **Separate listing**. It takes no place in the plan, keeps in its reason the verdict the rules would have given it, and is listed under the plan as **Separate listings: their own offering**, to research as its own family when it is wanted. When the same look would work on the hero's own spec (muted colors on the hero's own pad size and sheet count), add that as a candidate.
  - **Not checked** is an open condition for runs from `settings.trueVariation.checkFrom`: a Go becomes Go on condition until the spec is compared.
  - **Pack count.** Amazon would share reviews across pack counts, but by default the count is chosen once, in the hero's pack and price options, and a 4-pack or 6-pack beside a 2-pack hero is its own listing. Add `count` to `settings.trueVariation.allowed` (with `themeFor.count` "Number of Items") to keep pack counts in one family instead.
  - **Why.** Amazon announced on 7 Jan 2026, and rolled out from 12 Feb to 31 May 2026, that reviews are shared across variations by their theme: across color, pattern, pack count, a size with the same function, a secondary scent and model fitment, but not across material, flavor, a size that changes what the product does, primary scent, fit or other significant differences (its example: a 2-waffle and a 4-waffle maker). When a family mixes in significant differences, reviews may not be shared across any of its children. So a family padded with different products risks the hero's reviews for every child.
  - **Example.** A hero of 2 magnetic list pads of 60 sheets: a set of 4 smaller memo pads of 50 sheets in muted colors is a separate listing (pack count, sheets and size differ), while the same muted colors on the hero's own 2 x 60 pad are a Color variation, and a different printed layout on the same pad is a Style variation. For a repair tape: other colors are Color variations, and a textured grain on the same material, roll size and adhesive is a Pattern variation.
- **What fills the places**: options live, then directions that passed in rank order, then candidates seen but not studied (`endState.candidates`). Places left over are **open**.
- **It is a picture, not an order.** Nothing beyond the first launch is ordered or promised.

### The launches

- **Launch 1** is steps 2 to 4.
- **Each later launch** adds up to **3** variations at **200 packs** each, in the order of the places.
- **Earliest dates.** A later launch is ordered only when the one before has at least **40 days of sales**, and lands 90 days later (100 when it lands October to December). The dates are earliest possible, not a schedule.
- **What opens a later launch**: 40 days of sales on the launch before; every new variation shown to sell to the head term; the hero at or above its low expected rate, in stock, with its reorder placed; a profit check on the real landed cost; from the third launch on, at least half the live variations on pace for 200 packs in 180 days.
- **Research again before ordering**: a short run of its own (badges, verdict, compliance), because today's evidence will be months old.
- **Possible contenders**: at most one a launch, read again when its launch opens.

## Expected sales

Estimates with a low and a base case, kept apart from verified units and badges.

| What | Rule |
| --- | --- |
| Hero of a new family, base | The median badge of the recent entrants on like-for-like packs. With none sampled, a quarter of the median like-for-like listing. |
| Hero, low | Half the base. |
| Cross-check (optional) | Your own new listings' median units a month in days 31 to 90 (`settings.ownLaunch`). |
| Every other variation | 0.34 of the hero (low 0.23, high 0.53): what an option typically sells against its family's best seller (`settings.optionShare`). Replace with your own catalogue's figure. |
| New option on an existing product | Your current pack's units a month × 0.34 (0.23 to 0.53), capped at what its best reference sells. |
| Possible contender | The low share, 0.23 of the hero. |
| Sales that only move from your existing design | 50% when the option's best reference sells no more than your pack, 25% otherwise. An assumption. |

### The day-14 check

The hand-off's **For the launch** ends with the day-14 check: compare the hero's first 14 days of units and session conversion with your own past launches. Set `settings.firstFortnight` (median, quartiles and conversion of your launches) to print the benchmark in the record.

- **Units low, conversion normal:** buyers who see it buy it; too few see it. Check ads, rank on the head term and price before changing the listing.
- **Conversion low:** the listing or price is losing buyers. Look there first.
- **Both normal:** carry on to the 40 days that open the next launch.

## Launch timing (estimate)

1. Read 56 weeks of weekly searches for the head term (SoldScope). The term **peaks** when its best week is at least twice the median week; otherwise it is evergreen and timing is not a constraint.
2. **Peak weeks**: the run of weeks at twice the median or more around the best week, moved forward a year.
3. **Landing date** = order date + design and proof days (when known) + 90 days (+10 when landing October to December).
4. **Order-by date** = first peak week − 21 days − lead time.
5. Say **On time**, **Late** (lands inside the peak) or **Misses the peak**, and give the order-by date for the next peak.

A missed peak is a Hold only for a direction that sells only in season.

## Let the script do the sums

Fill a run file and run `scripts/research-run.js`. It applies every rule above and writes the record a person reads. It calls no connector.

## Where the plan goes

- **Google Sheet first**, by default: an evidence tab that opens with the Launch plan at a glance ([evidence sheet](evidence-sheet.md)).
- **Run record**: `<date>-<product>.md`, written by the script beside the run file, linking to the Sheet.

## Open questions

- Whether the volume guide's bands are right. Check how many variations each head term really kept selling once families reach their second launch.
- Whether top-20 on page one is the right test for "sells to the head term". It reads rank, not sales from that term.
- Whether a design only one brand shows on page one is enough for a place.
- Whether three variations a launch suit most products, and whether the factory accepts 200 for every variation.
- Whether the hero-only advertising plan holds once a second variation outsells the hero.
