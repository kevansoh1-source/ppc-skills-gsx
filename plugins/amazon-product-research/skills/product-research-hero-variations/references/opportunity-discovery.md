# Discover Amazon product opportunities

Use this workflow when the brief names a category, material, or buyer and asks which products or keywords to consider. A keyword screen returns one buyer phrase and one plausible product format per opportunity. For a selected keyword, continue with [design variation research](keyword-research.md).

## Find buyer phrases

1. Record the marketplace, requested number of ideas, material scope, and minimum search volume. For a large Amazon US niche, use 10,000 estimated searches in 30 days as a starting threshold unless the brief sets a different one. The threshold is the goal, not a filter of convenience: the method aims at bigger niches where a family grows to several variations (a first launch of one to three, toward an end state of up to eight), not at one listing on a 400 to 1,000 search keyword ([entry plan](entry-plan.md)).
2. Brainstorm by use case and form. For paper products, consider adhesive tabs and labels, cards and cardstock, pads and notebooks, classroom materials, gift packaging, and activity books. For adjacent stationery, consider pens, highlighters, markers, pencils, and cases. Paper can be the main substrate even when the product also uses adhesive, lamination, or a magnet. Label adjacent products separately when their main material or construction differs.
3. Expand promising seeds using SoldScope keyword research or reverse-ASIN lookup. Start with a small set of genuinely comparable competitor ASINs, ideally from different brands or parents. Look for phrases tied to the product's buyer, use, format, or specification. Compare the results with the initial ideas and carry forward phrases whose likely search intent fits. The current workflow uses `keyword_research_search_multi_asin`, polls `keyword_research_get_search_progress`, and reads `keyword_research_get_multi_results` after completion. Check the exposed tool schema and credit cost before running. Amazon autocomplete and relevant search results can supply candidate phrases on a laptop without the connector.
4. Verify exact phrases in the requested marketplace with SoldScope's 30-day volume lookup. Batch up to 100 terms per call where supported. Capture the numeric estimate and the snapshot ending date. Keep a missing metric unknown. Check several historical snapshots for apparent seasonal spikes if the brief prioritizes evergreen demand. Keep overlapping phrases separate in the research notes and use one primary phrase per opportunity. Search volumes for overlapping phrases cannot be added to estimate unique demand.

## Screen and deliver the shortlist

- Prefer a phrase that maps to one identifiable product. “Thank you stickers for packaging” maps to a packaging label roll more directly than “stickers.” A broader term can still qualify when the product itself is clear, such as “construction paper.” State the proposed format so the reader can see how it relates to the search.
- Check your ideas list and your own catalogue before writing. Deduplicate exact phrases and closely related phrases that describe the same product. Keep a related phrase as a separate row when it represents a distinct buying intent or format. For example, erasable writing pens and gel pens for coloring serve different uses. Keep paper products and adjacent stationery in separate groups and sort each group by verified volume when the brief asks for a volume screen. Treat the order as search demand. Product priority is a separate decision.
- For a discovery-only request, report the product format, exact phrase, 30-day estimate, source, marketplace, and snapshot date. Use the requested count and report any shortfall when fewer candidates meet the screen. Write the rows to the first empty rows of your ideas list in Google Sheets, which is the default ([evidence sheet](evidence-sheet.md)); return a list in chat only for a read-only request. Save hero ASINs, screenshots, and a design brief for the opportunities selected for deeper research.

## Find more products like one that sells as a new launch

Some niches let a new seller in. Bible tabs are an example: new brands sell 1,000 to 2,000 a month within a year at premium prices, and buyers choose by color. This screen looks for other niches with the same shape. Use it when the brief names a product that "sells even as a new launch" and asks for more like it.

1. **Read the pattern from the named product first.** On its head term, from the page-one listings (one Keepa keyword search, 10 tokens): which listings are new brands (first listed within 18 months by `listedSince`, under 500 ratings) and what they sell, at what price, how big the families are and what they vary by. Write the pattern down in one or two lines before looking further.
2. **Brainstorm neighbours** by the same buyer (the faith reader, the student, the teacher), the same use (marking, annotating, gifting) and the same build (printed paper, light and flat). Then verify the exact phrases in one SoldScope batch, with the weekly history.
3. **Screen each phrase on six points:**

| Point | Passes when | Why |
| --- | --- | --- |
| Demand | 10,000 searches in 30 days or more, ideally 30,000 | The bigger niche goal |
| Steady | The best week no more than about 2.5 times the median week, or the peak is the season you plan for | A launch that misses a spike learns nothing |
| New brands sell | Two or more brands first listed within 18 months show 500 or more a month on page one | The core of the pattern: the niche lets a new seller in |
| Chosen by design or color | Page-one families carry options by design, color or audience | Variations are the way in ([entry plan](entry-plan.md)) |
| Premium holds | New brands sell at $8.99 or more | Premium pricing, and room for the ad spend |
| Fits your build | What your factories make well, small standard FBA size, a buyer you already serve | What you can make and design |

4. **Say which points each phrase passes**, with the listings and dates behind them. A phrase that passes the first three goes on the list. One that passes all six is a candidate for a full research run.
5. **Check your own catalogue** before writing. A niche where you already have a listing on page one is a "grow what you have" row, not a new product.
6. Write the rows to your ideas list, with the volume note naming the screen and its date ("Screen: like Bible tabs; passes 5 of 6, fails Premium").

## Expand an existing ranking

1. Read the current ranking and all relevant rows of your ideas list. Deduplicate against your ideas list and your own catalogue, including discontinued products. Flag a redesign as a revisit if the brief allows it. Keep closely related keywords separate only when they represent a different buying intent or physical format.
2. Look for a familiar product with artwork, palette, theme or cover choices that matter to buyers. Define the fixed construction, dimensions, count and use. Verify the exact keyword and its search history. Keep a promising lower-volume idea as a pilot if the brief treats volume as a preference.
3. Check the exact query and comparable ASINs. Filter out unrelated results and aim for six different parent families with live prices, badges, and variation counts. Record the observed browse path and leaf node ID when shown. Use the [brand breadth and design-fit rules](mega-listing-ranking.md#rank-by-brand-breadth-and-design-fit) on the combined candidate set when a rerank is requested. Write only to the agreed ranking and empty rows of your ideas list when authorized.

## Check whether one parent listing can support the idea

When the brief calls for a large variation family, define one base product and what can vary, such as the ink palette of a highlighter set or the print color of a label roll. Check independent comparable families in Keepa for parent and child counts, their actual variation attributes, and the lead children’s price and rank history. Review exact Amazon listings and purchase badges for the strongest designs. Confirm the variation theme for the proposed Amazon product type before committing to a family structure. Competitor family size is a market observation. Use the current category rules to decide how to group your products. [Amazon product variation guidelines](https://sellercentral.amazon.com/help/hub/reference/external/GH3RMVV3ZDYRRQ5S?locale=en-EN)

When the brief asks which opportunities to prioritize for one large parent, continue with the [mega listing ranking guide](mega-listing-ranking.md).

