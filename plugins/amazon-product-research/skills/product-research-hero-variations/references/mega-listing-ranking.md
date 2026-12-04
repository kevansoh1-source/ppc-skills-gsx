# Rank candidates for a mega listing

Use this guide when the brief asks which existing keyword opportunities could support one large Amazon variation family. Define the marketplace, candidate rows or list, number of picks, and any limits on product format, material, or seasonality. If you need to find candidates first, follow the [opportunity discovery guide](opportunity-discovery.md).

## Screen the whole list

1. Read the exact buyer phrase, proposed product format, and existing evidence for every candidate. Find the columns by heading in your ideas list. If expanding a ranking, carry forward the requested candidates and discover distinct new formats using the [opportunity discovery guide](opportunity-discovery.md#expand-an-existing-ranking). Rerank the combined set when the brief asks for a new order.
2. Check exact-phrase search demand in SoldScope. Record the marketplace, latest rolling 30-day estimate, and snapshot ending date. For a typical month, take the median of the last available 30-day estimate in each of the previous 12 calendar months, including the latest month if it is complete. Label shorter coverage. Flag spikes or declines that change the ranking. Use related terms for context and keep their estimates separate.
3. Aim for **six relevant listing families per keyword**. Prefer the same buyer, use, format, dimensions and pack size. Record the exact child URL, brand, parent if known, past-month badge, USD price, rating and review count, visible child count and option types, Amazon browse path and node ID where shown, and observation date. For an existing three-hero sample, append three distinct families and retain the original three and their dates unless the brief calls for a refresh. Flag comparability gaps and count only eligible families. Report a smaller sample when six suitable families are unavailable.
4. Narrow the list before pulling deeper competition and history. Use the existing evidence to pick a plausible group of finalists and include close alternatives where the decision could change. Scale the number of detailed checks to the brief and tool access. Record how many candidates received each level of review.

## Compare finalists

| Factor | Evidence that affects the ranking |
| --- | --- |
| Room to compete | Check the exact query’s organic results, independent brands, estimated CPC, and concentration of clicks when available. A relevant seller with relatively few ratings and a strong badge can show a route into the niche. Brand Analytics top-three click share measures clicks on the three most-clicked products for that query. Use it alongside the actual organic listings. Seller estimates, CPC, ratings, and result counts are directional evidence. |
| Fit for one parent | Define the fixed product, what buyers would select, and an illustrative range of distinct designs. Count genuinely comparable options when looking at competitor families. A family with many sizes or unrelated subformats provides weaker evidence for design breadth. Check the proposed product type and the variation theme available in the current marketplace. |
| Durable demand | Combine exact-phrase volume and its historical baseline with multiple relevant seller badges. Check Keepa’s price and Best Sellers Rank (BSR) across comparable months and outside the keyword’s peak. Use category and time period with every rank comparison. Treat shared rank as family context. A recent high badge or keyword spike by itself provides limited evidence of persistent demand. |

## Rank by brand breadth and design fit

**Count distinct brands at 500+ and 1,000+.** Use the rounded Amazon past-month badge from the exact child page. Deduplicate parent families, then count each brand once per threshold even when it has several eligible families. Normalize obvious spelling, case, and punctuation differences in brand names. Use the strongest eligible badge observed for that brand. The 500+ count includes the 1,000+ brands. Keep unknown badges or brands out of the counts and note the coverage. The counts describe the sampled listings. Record each counted brand and its supporting ASIN in a note. [Amazon sales trend explanation](https://sellercentral.amazon.com/seller-forums/discussions/t/144c8912-02b6-442a-bb7c-663f5e27125d)

**Check price at the same listing.** Count how many distinct brands have an eligible listing showing both 500+ and a price at or above the brief’s target. For example, a 500+ badge on a $5.99 child and a $9.99 price on a different child with an unknown badge are separate observations. Keep the underlying price and pack size visible. If the workbook’s existing average uses the first three heroes, label that basis. If the brief calls for a six-hero average, use verified prices and show the denominator. Use your normal price floor (`priceFloor` in the settings, $7.99 by default) unless the brief specifies another target. Your lowest acceptable price (`priceFloorLowest`, $6.99 by default) sits under it, so note a family that qualifies only between the two.

**Explain the buyer’s reason to choose the design.** Describe the familiar product and the design difference a buyer can see, then list the specifications that stay fixed across variations. Assign one of these design-fit labels and explain it in a sentence.

| Design fit | What qualifies |
| --- | --- |
| Design-led | Buyers recognize the use immediately and the artwork, theme, cover or palette materially changes their choice. A reusable sticker book can vary its scenes while keeping the book, pages and sticker construction fixed. |
| Design helps | Buyers care about the design alongside performance, contents or construction. An erasable pen’s palette matters alongside tip quality and erasability. |
| Specs lead | Size, capacity, compatibility, performance or price does most of the work. A colored 3 × 5 index card is still bought primarily for size, ruling, stock and count. |

### A default order

Use the following groups when the brief prioritizes several selling brands and design differentiation. Treat the thresholds as a ranking preference. A smaller niche can still earn a pilot.

1. **First tests.** Design-led, with at least four brands at 500+ and at least two of those brands at the target price.
2. **Validate price or format.** Design-led with at least three brands at 500+, or Design helps with at least four brands at 500+ and two at the target price.
3. **Smaller pilots.** Remaining Design-led and Design helps candidates. State which evidence or cost test would move the candidate up.
4. **Lower design leverage.** Specs lead candidates. Retain their demand evidence for comparison.

Within each group, prefer design fit, then more 500+ brands, more 1,000+ brands, and more qualifying brands at the price target. Keep the prior order on a tie when reranking existing rows. Search volume, historic demand, and comparable organic results provide context. Explain format differences or brand concentration that materially affect confidence.

### Source checks

- **SoldScope.** Look up the exact phrase for search history. For competition, use keyword research with the exact phrase, wait for the job to finish, and select the matching result. Record the organic rank date and confirm that the returned organic ASIN is the product you are discussing. Reverse-ASIN results can surface related buyer terms. If the connector is unavailable, use an approved dated export. A manual Amazon search can show relevant organic results and competing brands. Label CPC, click share, and exact volume as unknown where the data is unavailable.
- **Keepa.** Check parent mapping, family dimensions, and lead ASIN price and BSR history. Compare the same marketplace and rank category. Use complete, comparable periods where possible. For averages from change points, use the time-weighted method in the [market evidence guide](market-evidence.md). Treat a single year or short history as evidence of observed persistence, with annual patterns still uncertain.
- **Amazon variation themes.** Confirm the final product type using the marketplace’s product-type definition, category template, or an approved seller connector. Inspect the allowed values for `variation_theme.name` and exclude deprecated themes. Verify that the proposed children truthfully differ on the chosen attributes. Treat the plan as conditional if the final product type or theme remains unverified. A competing family is a reference for market behavior. [Amazon variation guidelines](https://sellercentral.amazon.com/help/hub/reference/external/GH3RMVV3ZDYRRQ5S?locale=en-EN)

## Deliver the ranking

Give each pick a rank, keyword, dated search demand, exact hero links, prices and child counts, both brand counts, design fit, one-parent plan, and main risk. State the fixed specifications, design range, and candidate theme or verification gap. Put supporting data and dates in notes if the table gets wide. Keep development estimates separate from order quantities and launch approvals. Write the ranking to your ideas Sheet, which is the default ([evidence sheet](evidence-sheet.md)); return a read-only ranking only when the request asks for one.

## Worked example · Amazon US, 6 November 2026

The Mr. Pen reference had 22 children across color and size. Each candidate was compared on six listing families with browse nodes, exact child links, prices and family counts. The figures below are dated examples; pull fresh ones for a new run. [Mr. Pen reference](https://www.amazon.com/dp/B0C29MQYPY)

- **Reusable sticker books ranked first.** All six sampled brands reached 1,000+ at $7.99 or above. Illustrated scenes give buyers a choice while book size, pages and sticker construction stay fixed. [Lead listing](https://www.amazon.com/dp/B0G2M26YJ5)
- **Positive affirmation stickers entered at #3.** Four sampled brands reached 1,000+ and six reached 500+. All six had a qualifying listing at $7.99 or above. Pack count and finish still need a like-for-like test. [Lead listing](https://www.amazon.com/dp/B0F1ZXDBTL)
- **Magnetic bookmarks ranked #14.** Six sampled brands reached 500+, but only one qualifying listing reached $7.99. Artwork has room to compete, with price and pack size still to validate. [Price reference](https://www.amazon.com/dp/B0CYT9Z4F4)
