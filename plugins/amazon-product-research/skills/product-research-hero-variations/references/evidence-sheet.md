# The evidence sheet: Google Sheets output

A research run is written to a Google Sheet first, without anyone asking for an "update". The Sheet is where the team reads the result; the reply in chat is a short summary that opens with the link.

## Where it goes

| Kind of run | Written by default | Where |
| --- | --- | --- |
| Keyword discovery | One row per opportunity | The first empty rows of your ideas list |
| Mega listing ranking | The new idea rows and the ranking | The ideas list and a ranking tab. Existing rows are reordered only when the request asks for a rerank |
| Design variation research (from an ASIN or a keyword) | An evidence tab with every section below, and one idea row linking to it | The product's existing evidence tab, or a new tab named `<Product> Evidence` |

- **One workbook.** Use the workbook the person names, or ask once which one and remember it. Do not start a new spreadsheet for each run, and do not add a second tab for a revision: correct the tab that is there.
- **Order of work.** The research, the run file and `research-run.js`, the Sheet copied from the record, then the Sheet's link saved in the run file (`run.sheet`) and the script run again so the record points to it.
- **The reply.** Open with the link. Then the launch plan at a glance in a few lines: the head term, what the top three brands make a year and the average a brand, the recommendation, the pack and price options with the one recommended, the end state, and how many variations the first launch starts with. The detail stays in the Sheet.
- **What the default does not cover.** Someone else's file (a design brief), owner columns such as Priority or Decision, inserting rows that move other people's rows, and anything outside the workbook.
- **Read-only is the exception**: only when the request says so or the Sheet cannot be edited. Say which in the reply's first line and record why in `run.sheet.note`.

## What a finished evidence tab holds

A design variation run is finished when its tab holds these sections, in this order. A section the run has nothing for is left out and the reply says why, never left as an empty heading.

| # | Section | What it holds |
| --- | --- | --- |
| 1 | Title | The product's name alone |
| 2 | Section links | One link a cell to every section below; title and links frozen |
| 3 | Summary | Two or three sentences: one family of N variations that all sell to the head term (with its searches); what the top three brands make a year and the average a brand; how many to start with, the hero and its packs ("the only one advertised"); the recommended offer |
| 4 | Fixed specification | What the brief fixes (designs, size, material, claims still to test) and whose it is to change |
| 5 | Launch plan at a glance | Rows below |
| 6 | What each variation looks like | The image gallery |
| 7 | Reference listings for the brief | One row a reference: design priority, main image, exact listing, bought past month, price, what to take into the brief (and a **Fix:** line from the reviews) |
| 8 | Research verdict | One row a direction (verdict, label, demand, offer, money, and whether it is a true variation of the hero and what differs), Biggest risk, Not known yet, What would change it |
| 9 | Rising designs: possible contenders | The rule in one row, then one row a direction read with its label and the four signals |
| 10 | Competitor comparison | Your offer first, then every listing; Where we win, Where we lose, What the brief does, Competition level, Price and target cost, How rivals enter, Sources and cautions |
| 11 | What the leaders make a year | How to read it, one row a brand largest first, a total row |
| 12 | Entry plan | How many variations, hero and why, first order, launch timing, expected sales, one row a variation |
| 13 | Compliance and rights | One row a flag: "things to check, not findings" |
| 14 | Hand-off | Competitor ASINs in one line, DataDive, For PPC, For the launch, starter keywords |
| 15 | Listing points | Ranked, with priority and how sure (no placement), then what buyers complain about, then image references per job |
| 16 | Run record | Where the run file and record are kept |
| 17 | Set aside for their owners | Only when the run has proposals for cells it does not own |

**Set aside what belongs to others.** A run often has a view on cells it does not own (Priority, Competition level, Decision, a block for a design brief). Put the proposals in one block at the very end, tinted pale gold, with the date and "keep, change or delete", one row a proposal named with the cell it is for. Leave a note on the owner's cell pointing to it, and change nothing else there.

## Launch plan at a glance

Directly under the title rows, above everything else. Copy it from the **Launch plan at a glance** section of the run record. Rows, in order:

1. **Head term**: the term in quotes, its 30-day searches, source and date, and that every variation has to sell to it. Put it in the sub line under the title too.
2. **What the leaders make**: the yearly revenue of the brands read and the average a brand, in bold; the top three brands with their figures; the median; what a middle place is worth; one sentence on what the figure is (revenue before fees, cost and ads; badges are floors; the date).
3. **Recommendation**: the hero's verdict and its reason in one line.
4. **Pack and price**, **The hero**, **The variations**: three rows, each opening with one bold sentence. The options (A · 200 at $8.99, B · 300 at $9.99, ...) with price per piece, the best seller each is set against, cost target and what it needs, and why the recommended one; the cross-read for the hero; and each variation with its **recommended count and price**, why, and its other options.
5. **End state**: how many variations and why (the guide for the head term's searches, what the brand with most options sells, what passed). A picture to plan toward, not an order.
6. **First launch** (or **Next launch** for an existing product): how many, their names, which is the hero, packs of each, total, order date and landing date.
7. **Selling now and possible contenders**: the labels with their designs and signals.
8. **Later launches**: what each adds, the earliest order date (40 days of sales after the one before), when it lands, and when the family reaches its end state.
9. **Browse node for Catalog**: the suggested node in plain words, the alternative, "a proposal: the node is Catalog's decision", and a small table of every node read.
10. **A table of every place in the end state**: the reference listing's **main image**, the **variation** with its launch and dates, the **verdict and role** with its label, the **first order in packs**, **sells to the head term** (Yes, No, Not checked yet, with listings and brands on page one) and the **evidence**. Live options first, then the first launch, then later launches. An unresearched place says **Candidate, not researched yet**; an empty one **Open**.
11. **What opens each later launch**: the gates in one row.
12. **Outside this family**, **Separate listings: their own offering** (a direction or candidate that is a different product from the hero: what differs, and the verdict the rules would have given it on its own) and **Beyond the end state for now**, when not empty.

When the recommended option changes, change every cell that carries the old figures (summary, recommendation, cash, plan table, verdicts, comparison, first order). Search the tab for the old figures before handing it back.

## What each variation looks like: the image gallery

One reference picture per variation does not show a pattern. The gallery shows every listing behind a variation, side by side.

- **Where**: below the launch plan, above the reference listings.
- **What**: the main image of every reference listing and of **every listing in the first 20 results for the head term**, each shown once (the Keepa keyword search already run returns them).
- **Groups**: one for each place in the end state, then **Other listings on page one**, **Outside this family**, and **On page one, a different product**. Every one of the 20 lands in exactly one group, and a **How to read it** row gives the count in each.
- **A tile** is two cells: the picture (row about 190 px) and a caption (about 70 px): the brand in bold; `#7 on page one` or `Not on page one`, then the badge; then the linked ASIN, price and pack. Up to five tiles a row. The group's name sits in column A, with one line: how the listings describe the look, and how many listings from how many brands are on page one.
- **Say what the count means**: a place with one listing, or one brand only, says so ("1 listing on page one, one brand only"). It still sells to the head term by the rule, and it rests on one seller.
- **Name a group from the listing's title, bullets and pictures**, never from a model number.
- **A session that cannot see pictures** sorts by title and bullets only, says so, and asks the person to move any tile in the wrong group.

### Main images through the Sheets API

A session that writes through an API cannot upload a picture, so it writes a formula that shows Amazon's own main image:

1. Keepa `get_products` with `raw: true`: in `images`, the entry whose `variant` is `MAIN`, its large file name `l` (e.g. `81iNBExi57L.jpg`).
2. Write `=IMAGE("https://m.media-amazon.com/images/I/81iNBExi57L._SL500_.jpg")`. Centre it; row 136 px in a table, 190 in the gallery.
3. Put the brand, pack, ASIN and date in a note on the cell.
4. Read it back. `#REF!` with "allow access to fetch data from external urls" means a person with edit access has to click **Allow access** on the yellow bar once. Say so in the reply.
5. The picture is live. Where the look on the research date matters, replace it with an uploaded capture.

## Every ASIN links to its Amazon listing

Every ASIN on the tab and in the idea row is a link to `https://www.amazon.com/dp/<ASIN>`, so a reader can click straight through: in the summary, launch plan, gallery captions, reference listings, comparison, leaders, hand-off (link by link in the competitor line) and listing points. Only the ASIN is linked (Sheets blue `#1155CC`, underlined); the words around it stay plain, so one cell can carry several links. Formula cells are left as they are.

- **With Node.** After writing the values, save the same grid of cell text (one array a row, empty strings for blank or merged cells) as JSON and run, from the skill folder:

  ```text
  node scripts/asin-links.js grid.json --sheet-id <tab id> --start-row 1 --start-col A --out links.json
  ```

  It prints one `updateCells` request for each cell that names an ASIN (text plus `textFormatRuns`, field mask `userEnteredValue,textFormatRuns`, so fonts, borders and notes stay). Send them as the `requests` of one `spreadsheets.batchUpdate`, split into calls of about 25 KB. Add `--link "Evidence & screenshots=#gid=<tab id>"` for an idea row cell that also links to the tab. Tests: `node --test scripts/asin-links.test.js`.
- **Read the cell back first** if someone may have edited it since.
- **By hand or in a chat client without Node**: select the ASIN in the cell, press Ctrl+K (Cmd+K on a Mac), paste the link, Enter.

## How the tab looks

The Sheet is how the result is presented, so the presentation matters.

- **A reader lands on the answer.** Row 1 is the product's name alone, Montserrat bold 20 on your brand colour (e.g. teal `#31BEBA`). Under it the section links, **one link in each cell**, as many rows as needed: `=HYPERLINK("#gid=<tab id>&range=A<row>","Competitors")`. Title and link rows frozen. Then the summary at 12 point with the date and sources in small grey type, then the fixed specification.
- **Never put several links in one cell.** A click on such a cell lists every link named after the tab, so the reader cannot tell them apart.
- **One grid**: seven columns, 180, 210, 210, 100, 120, 210 and 210 px. Every table and merged row sits on them.
- **Flat and quiet**: gridlines hidden, white background, no fills behind headings, no banding, no boxes. Hairlines `#E8EAED` between rows.
- **Headings**: Montserrat bold 14 with a dark rule under it and an empty 28 px row above. Date and caveat on the same line in 9 point grey. Sentence case.
- **Tables**: header row 9 point grey with one grey rule (`#BDC1C6`) under it. Body Arial 10, charcoal `#231F20`, top aligned. Column A names the row in bold; nothing else is bold except a verdict. Numbers right aligned with thousands separators.
- **A verdict is a coloured word, not a coloured cell**: bold, first in its cell. Green `#0B6B3A` for Go and Yes, amber `#8A5A00` for Pilot, red `#8C1D18` for Hold, Outside this family and Separate listing, grey `#5F6368` for a candidate not researched.
- **Two tints only**: pale teal `#E6F7F6` on the rows of the launch ordered now, pale gold `#FEF6D8` on the set-aside block.
- **Row heights by hand** (merged cells do not grow): about 5.9 px a character at 10 point (5.3 at 9) against the cell width less 20, 16 px a line (15 at 9), plus 12. A cell with many linked ASINs needs more (about 590 characters with ten links in 420 px needed 180 px). Read heights back after writing.
- **Restyling a tab that exists**: unmerge first, then reset the format, then merge and style. Resetting `userEnteredFormat` also clears number formats and borders. Inserted rows move everything below: correct the section links and `run.sheet`.
- **Check it.** Through an API you cannot see the tab: read back merges, frozen rows, fonts, fills, row heights and every section link's target, and say the look was checked by read-back, not by eye. With a browser, look at every section at normal zoom and follow two links.

## Keyword discovery and ranking rows

- **Discovery**: one row per opportunity in the first empty rows of the ideas list: product format, exact phrase, 30-day searches with source and snapshot date, and a note naming the screen used.
- **Mega listing ranking**: rank, keyword, dated demand, the six hero links with prices and child counts, brand counts at 500+ and 1,000+, design fit, the one-parent plan and the main risk. Append new ranks; reorder only on request.

## Verify before handing it back

Read back every written range. Check the section links land on their headings, every ASIN is linked, row heights fit, the `IMAGE()` cells resolve (or the reply asks for **Allow access**), and the figures match the run record.
