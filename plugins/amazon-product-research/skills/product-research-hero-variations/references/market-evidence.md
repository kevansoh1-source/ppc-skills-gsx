# Market evidence for design variations

Use this guide for comparing listings and checking Keepa in either research mode. If the brief starts with a keyword, use [keyword-first research](keyword-research.md) to define the product format and find candidates. Then continue with **Build a comparable set**.

## Start with the exact product

Find the target ASIN in your own catalogue and on the Amazon listing. Record marketplace, ASIN, parent if known, current design, dimensions, material, pack quantity, unique designs, copies of each design, and any fixed printing or functional details. Verify constraints against the listing or approved product spec. Keepa identifies listings and tracks the market. It does not establish manufacturing specs or permission to change them.

For a palette-only request, each proposed edition recolors the same set of existing designs. Keep the count, copy allocation, content, and format as specified. For example, a bookmark pack of 50 designs × 2 copies = 100 bookmarks, or 30 designs × 4 copies = 120. A marine reference can inform an animal palette without replacing the existing species. Record the constraint in the recommendation and tracker note.

## Build a comparable set

1. Search a main buying term, a format-specific term, and promising design terms on the requested marketplace. Use Amazon search, Keepa Product Finder/search, or an approved discovery tool such as SoldScope. Treat search results as leads. Search terms and coverage belong in the run record.
2. Prioritize the same use case, construction, quantity, dimensions, and price band. Include a market leader and at least one verified hero ASIN for every shortlisted direction, including pilots. The hero should visibly demonstrate the trait the designer is meant to carry over. Separate nearby formats and use them only for the specific comparison they support. For example, a 10-piece gift set can illustrate a muted color treatment with weaker evidence for a bulk paper pack. Keep reusable dry-erase boards out of paper meal-planner comparisons.
3. Open the exact child ASIN for each relevant variation, verify its selected design and image, then capture the badge and price from that page. Inspect siblings even if a search result already shows a leader. Record category, brand, parent ASIN when known, selected label, visual traits, pack size, price with currency, check date, and screenshot filename. Group related competitors by family so multiple siblings do not look like independent corroboration.
4. Check your own related designs to avoid proposing a near-duplicate. Record the strongest baseline even if it is close to the existing product. A winner already represented in the catalog can validate the current design and leave a lower-volume but distinct direction as a pilot.

For a competitor-brand brief, group the catalog by product format and parent. Itemize the exact child ASIN for each promising concept and pair it with an original design direction of your own. Keep sibling finishes or sizes separate in the evidence and count the brand once when measuring market breadth. Separate the live purchase badge from third-party estimates and show independent brand examples where available. When the user asks to fill a Source ASIN field, use the exact reference child for that concept. For keyword-only discovery, leave Source ASIN blank and record the references in the hero fields.

## Cross-check demand and history

| Source | Capture and interpret |
| --- | --- |
| Amazon product page | Exact child and selected design, image, displayed price, and the badge verbatim with its time window. `800+ bought in past month` is a rounded listing signal. A missing badge is unknown. Never total badges as exact units or assign a parent's count to its children. |
| Keepa | Exact child and locale, history window and first usable observation, current rank with category, comparable 90-day or longer rank statistic when available, and relevant price steps. Use the same price series throughout a comparison. Label Buy Box, New, and Amazon prices separately. Distinguish offer gaps from discounts. A listing date, tracking start, and first sale are separate events. |
| Your own sales report (Seller Central or your PPC tool) | Your actual units, period, marketplace, and ASIN. Optional price, sales, or profitability figures must be clearly labeled and appropriate for the destination. Keep actual own units separate from badges and competitor estimates. |
| SoldScope or other discovery tool | Search volume or estimated units with source, period, and level. Identical sales estimates across children may be family estimates. Use them for discovery and context rather than a child split. |
| SoldScope Review Analyzer | For the lead hero of each recommended direction: the negative review themes with mentions, share of reviews and star impact, one buyer quote, and the category's top return reasons. Amazon's own analysis of the last 6 months of reviews, for any ASIN. See [Read what buyers say about each hero](#read-what-buyers-say-about-each-hero). |

For a connected Keepa session, look up the baseline if supplied, check families for shortlisted parent listings, and pull price/rank history for the exact lead listings in small batches. Common tool names are `get_products`, `get_product_variations`, `compare_products`, and `get_price_history`. Check the exposed schema before calling them and watch the account's token balance. In the browser, use the matching locale and read the same series from the product chart. [Keepa product fields](https://keepa.com/api-docs/product-object.html) · [Keepa variation and rank behavior](https://keepa.com/api-docs/best-sellers.html)

- Compare BSR only within the same marketplace and category. Lower rank is better. Shared family BSR and rank drops do not reveal how many units each color sold. If prices, badges, or child mappings differ between sources, prioritize a fresh exact listing for the current display, label both dated observations if the difference matters, and leave unresolved fields unknown.
- Use complete, comparable calendar windows for seasonal claims. Record the first date with usable rank and any partial months, out-of-stock stretches, or price changes that complicate the comparison. A repeated peak needs repeated cycles. Separate keyword seasonality from product seasonality. A young listing can show a recent trend while leaving annual seasonality unknown.
- If you calculate averages from Keepa change points, weight each value by the time it was in effect within the window. Clip at both boundaries, carry the prior known value into the window where justified, and exclude null spans from the denominator. Label estimates from downsampled data. Keep the statistic type consistent across windows. A browser-only run can report supported chart observations without calculating an average.

## Read what buyers say about each hero

A purchase badge shows that a design sells. It does not show what its buyers wish were different. A hero with 1,000+ bought and a steady complaint about thin paper is a reference for the artwork and a warning for the spec, and the factory quote is the cheapest place to act on it.

1. Wait until the shortlist is fixed. Run `review_analyzer_get` (child ASIN, the requested marketplace) on the **lead hero of each recommended direction**, pilots included, and on your own baseline listing for an existing-ASIN run. Use at most **six lookups a run**. Each new ASIN uses one Review Analyzer search from your SoldScope plan. Repeating an ASIN within the hour is free. Six is a starting cap: change it to suit your allowance.
2. Save each answer to a file and read it from there. From each, record with the check date:
   - the one or two negative themes with the strongest negative star impact, each with its mentions, its share of reviews and one buyer quote;
   - whether that share is higher than the category's share for the same theme, which separates a fault of this listing from a complaint about the whole format;
   - the category's top return reasons, once per category.
3. Sort each complaint into one of three kinds, because each goes to a different place:
   - **Product or spec** (paper weight, size, ink, adhesive, count short): a question for the factory quote. Record it as "what to fix" and say which fixed spec it would touch. A change to a fixed spec needs its own approval.
   - **Artwork** (colors differ from the photo, designs repeat, text too small): a design instruction for the brief.
   - **Listing or packaging** (smaller than expected, arrived bent): a note for Growth and Supply chain. It is not a design direction.
4. Treat a theme with fewer than 5 mentions as weak, and say so. An empty answer means Amazon has no review themes for that ASIN, usually a young listing. Record it as unknown, not as "no complaints".
5. Put the result in the evidence tab's column F ("What to take into the brief") as a second line starting **Fix:**, and in the brief beside what to borrow. Review themes describe the hero, not your future product, and they do not move a direction up or down the ranking.

When SoldScope answers "API requests limit exceeded", read the hero's Amazon page instead: the "Customers say" summary and the theme chips under it, quoted verbatim with the date. Label it as Amazon's summary without counts. For your own ASIN, MarketplaceAdPros `get_review_topics` returns the same themes without using the SoldScope allowance. It does not work on a competitor's ASIN.

SoldScope's Listing Analyzer (up to 10 competitors side by side, with a Listing Quality Score) is in SoldScope's web app only. An assistant cannot run it through the connector. A person can run it on the finalists and attach the export as supporting evidence.

Two things to know when reading an answer:

- **The share is per side.** A negative theme's share is its share of the negative mentions, and a positive theme's share is its share of the positive ones. A 40% negative theme can be two reviews. Read the mentions first, then the share.
- **Counts are small.** Smaller listings often return 1 or 2 mentions per theme. "Customers say" from SoldScope live product info carries more counts and costs nothing extra, so use it for every listing in the [comparison](competitor-comparison.md) and keep the Review Analyzer for each direction's lead hero.

## Rank directions and write a brief

Use the [visible listing guidance section](evidence-sheet.md) to carry evidence into the brief. For each important instruction, connect the product spec or buyer concern to what a designer should show or the bullet copy should say. Keep dated Keepa comparisons linked as internal evidence.

Rank by direct child-level evidence, fit to the base product, corroboration across comparable brands, and how distinct the idea is from your existing assortment. Call a direction a pilot when the signal comes mainly from adjacent formats, smaller packs, a single listing, or sparse history. State why the strongest visible competitor does or does not change the proposed shortlist. Price and traffic differences limit what a badge can say about a design on its own.

For each direction, give a plain-language palette or artwork treatment, the hero ASIN link and any useful supporting ASIN, what to carry into your version, what to fix from the hero's reviews (or "reviews not read" with the reason), the fixed specs, and the main limitation. Use the marketplace product URL for the exact child. Keep the hero first when listing multiple ASINs. If there is no verified relevant ASIN, record the idea as a research gap and leave it off the shortlist. Add timing or quote conditions only when backed by the relevant seasonality, lead time, and commercial requirement for that run. Keep product ideas, approvals, and production actions separate. Use the [evidence sheet guide](evidence-sheet.md) for delivery.

Once the directions and their heroes are fixed, compare your offer with the competitors', set the price and target landed cost, and give each direction a Go, Pilot or Hold verdict, following the [competitor comparison, price and verdict guide](competitor-comparison.md). The ranking above decides the order of the directions. The verdict says whether each one is worth ordering. The [entry plan](entry-plan.md) then says how many of them to launch, which one is the hero variation and how many packs of each to order, the [compliance check](compliance-check.md) lists what a person has to confirm, and the [hand-off](growth-handoff.md) gives Growth and PPC the competitor ASINs, keywords and listing points ranked by priority. The price step also ends in pack and price options for the hero and a recommended count and price for every variation. The ranking by what sells is joined by a look for designs that are rising but do not sell much yet: every direction is labelled Selling now, Possible contender or Not proven yet, so the plan does not only copy what already sells ([rising designs](rising-designs.md)). The result is written to a Google Sheet by default, as [a finished evidence tab](evidence-sheet.md).
