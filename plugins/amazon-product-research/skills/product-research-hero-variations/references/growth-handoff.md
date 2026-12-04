# Hand-off for listing, PPC and catalog

After a product is developed, the people who build the keyword list, the listing and the launch campaigns usually start from zero. This hand-off gives them what the research already found, so they do not learn what competitors offer after the product is fixed. Role names used here: **Growth** builds the keyword list and the listing copy, **Brand Visuals** makes the images, **PPC** runs the ads, **Catalog** files the listing.

The hand-off has these parts, in this order:

1. The **competitor ASIN list**, ready to paste into DataDive.
2. What **DataDive** already holds for this niche.
3. A **starter keyword list** with volumes.
4. **Listing points**, ranked by priority, with how sure the evidence is, and **image references per job**. Where each point goes in the listing is not set here.
5. **A suggested browse node** for Catalog.
6. **For the launch**: which variation to advertise, the lowest price each goes live at, and the day-14 check, in fixed words a launch step can read.

## 1. Competitor ASIN list

- every competitor family in the [comparison](competitor-comparison.md), by its exact child ASIN;
- each direction's reference listings;
- the best-selling listing of any brand seen on the head term that the comparison left out for a different pack (marked).

Aim for 8 to 15, as one comma-separated line a person can paste, with which are like for like. Leave out your own ASINs: the listing builder adds the seed.

## 2. DataDive

Reads are free; a dive spends Dive tokens for every ASIN and cannot be undone.

1. **Look for an existing niche first**: `list_niches` with the head term as `searchText`.
2. **Read what it holds**: `get_niche_competitors` (estimated sales, price, ratings, option counts) and `get_niche_keywords` (keywords with volume and each competitor's rank). Record the niche id, the date it was dived and its competitor count.
3. **Say which ASINs from the list are not in any existing niche.**
4. **Never run a dive without the person's yes.** Report what a dive would add and what it would spend (`get_quota`). `create_niche_dive_from_competitors_list` builds a niche from exactly the pasted ASINs; `run_fast_keywords` finds the keywords one ASIN ranks for, for 1 Dive token.

SoldScope stays the source for dated search volume and Keepa for prices, badges and option lists. When DataDive and a live badge disagree, record both with dates.

## 3. Starter keyword list

A starting point; the master keyword list stays the listing builder's.

- Phrases from the existing DataDive niche when there is one, otherwise from the run's keyword screen.
- Refresh the top 15 to 25 with SoldScope search volume (one batch call) and give the week it ends on. Sort by searches, phrases exactly as buyers type them.
- Mark a phrase that names a **competitor brand**: keep it out of the title, bullets and backend keywords. The script marks these from the brands in the comparison.
- Mark a phrase that describes a different product or buyer, so nobody reads its big number as your demand.
- Say which phrase is the **head term**.

## 4. Listing points

Prepared at research time, because after development is too late to change the spec.

**Ranked first.** One table, usually eight to ten points, then the evidence tables. Each row:

- the **rank and the point** in a few words;
- its **priority**: **Lead with it** (what the best sellers lead with, or the top complaint your product can answer), **Core** (what a buyer checks before buying) or **Supporting** (adds to the case, does not decide it);
- **how sure** the evidence is: **strong** when more than half the listings read state it or a complaint has 5+ mentions, **medium** for a third to a half, **weak** below that or with no count;
- **why it ranks here**, in one line;
- **what to say or do**, ending with whether it is in your spec (yes, no, planned, unknown).

**The ranking does not say where a point goes** (title, which bullet, which image). The research has no search-term or Search Query Performance data for a product that does not exist yet; the listing builder decides placement. A claim that needs a test (waterproof, residue-free) keeps its rank and is said only after the test. A point most rivals make and your spec lacks stays in with "no" or "planned", so sourcing sees it before the quote. In the run file: `listing.ranked` (`point`, `priority`, `sure`, `why`, `action`, `ours`).

Then the evidence, three short tables:

- **What the best sellers lead with**: the first thing each title or first bullet sells.
- **What competitors state or show**: one row a claim, how many state it, whether it is in your spec, what to do.
- **What buyers complain about**: the theme, its counts and whose listing, and the answer (change the product, show it in an image, state it in a bullet). Use "Customers say" for every listing and the Review Analyzer for each direction's lead reference ([market evidence](market-evidence.md)); add the category's top return reasons.

**Image references per job.** For each image job a buyer needs answered (in the box, how to apply, size, proof up close, audience, gift), the reference listing that shows it best, its image number and how ("image 2: the count as a sum, every sheet side by side"). Composition only: never a claim, never which of your images borrows it. In the run file: `listing.imageRefs` (`job`, `brand`, `asin`, `image`, `how`).

Rules: the tables describe competitors; your copy states only what your spec and proof confirm. Ratings and "Customers say" are family-wide. A complaint with fewer than 5 mentions is weak.

## 5. Browse node for Catalog

The browse node decides which Best Sellers list the product ranks in. The run already reads the listings that sell on the head term, so it says where they are filed and suggests where yours goes. A proposal: the node is Catalog's decision.

1. **Read the node of every page-one listing and each reference listing.** MarketplaceAdPros `get_selling_partner_catalog_item` with `include_data` `classifications`, `productTypes` and `salesRanks` gives the leaf node with its path and id, the product type and the rank, for any US ASIN.
2. **Group by node**: listings in it, brands, badges added up, and the best rank in that node.
3. **Check your own listings of the same product type**, and say whether the suggestion matches one of yours.
4. **Suggest one node and one alternative**, each with path and id, product type, listings and brands, what they sell a month, and the leader's rank there. Prefer the node with most of the sales; name a smaller node as the alternative when the product could rank near its top sooner. **Check it against the compliance flags**: a kids' or toys node files the product as made for children (a Children's Product Certificate). If the compliance check says to sell to adults, do not suggest that node even when it sells the most; name it as not suggested and say why.
5. **Write it in plain words**, dated, in the run file's `catalog`. The script prints it in the launch plan at a glance, after the later launches.

## For PPC

- **New family.** Name the hero variation. Launch campaigns advertise it alone; it should be the family's default child. The other variations are not advertised at launch.
- **New options on an existing product.** The existing product keeps its campaigns; the new options get none at first.
- Give the head term, its 30-day searches and its peak weeks.

## For the launch: what the launch steps read

A research run happens months before launch, so its plan is easily lost: every color advertised, the price cut under the floor. The run record's hand-off therefore ends with **For the launch**, written by `research-run.js` with fixed words before each colon so a launch tool or checklist can find them:

| Line | What it says |
| --- | --- |
| **Advertise:** | The hero variation only (for new options, the existing best seller). |
| **Do not advertise:** | Every other variation in the launch, until one has 40 days of sales and a person decides. |
| **Possible contender, a test:** | When the launch holds one: its name, 200 packs, not advertised at launch; after 40 days a person decides whether to reorder, advertise or drop it. |
| **Lowest price, &lt;variation&gt;:** | The price to go live at (the recommended option, else the planned price, else the market price) and the lowest before a look: 15% under it, never under `priceFloorLowest`. |
| **Check at day 14:** | Compare the hero's first 14 days with your past launches ([entry plan](entry-plan.md)); prints your benchmark when `settings.firstFortnight` is set. |

When no run is found for a product, a launch step should say so and carry on with its own rules, never block the launch.

## Where it goes

- **Google Sheet first**, in the product's evidence tab, after the entry plan and the compliance rows: the ASIN line, the DataDive line, the keyword table and the listing point tables. The browse node sits in the launch plan ([evidence sheet](evidence-sheet.md)).
- **Run record**: the section "Hand-off", written by the script.
- Nothing is sent to anyone by the skill. Posting it to a channel or a board needs its own request.

## Example: ranked listing points (affirmation stickers)

| Rank | Point | Priority · how sure |
| --- | --- | --- |
| 1 | The count, all different, no repeats | Lead with it · strong |
| 2 | Every phrase proofread | Lead with it · strong |
| 3 | Where they stick: water bottles, laptops, journals | Core · strong |
| 4 | Real size: 2 inches, shown in a hand | Core · strong |
| 5 | Who they are for: teachers and classrooms, adults | Core · strong |
| 6 | Waterproof vinyl, fade resistant | Core · strong |
| 7 | Peels easily, stays stuck, leaves no residue | Core · strong |
| 8 | Sharp print, readable text, no white border | Supporting · weak |
| 9 | Gift idea | Supporting · strong |
| 10 | Brand A+ content | Supporting · medium |

The two points to lead with are what the best sellers lead with (the count) and the top complaint the product can answer (misspelt phrases). A point can be well supported and still only Supporting (gift idea). No row says title, bullet or image.
