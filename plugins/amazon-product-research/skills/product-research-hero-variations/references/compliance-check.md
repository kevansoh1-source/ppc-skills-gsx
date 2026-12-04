# Compliance and rights check

A short check at research time, so that a direction which needs a certificate, a licence or a test report is known before the artwork and the quote, not at the print file or after the stock lands.

**These are flags for a person to look at.** They are not findings that anything is wrong, and they are not legal advice. The skill reads words in the brief, the directions and the reference listings, and asks the question a person has to answer. Procurement, Brand Visuals and Catalog give the answers.

## When to run it

In every design variation run, after the directions are fixed and before the verdicts are final. It takes a few minutes and no connector allowance.

## What to look for

| Area | Raised by | The question | Who answers | Blocks a Go until answered |
| --- | --- | --- | --- | --- |
| Children's product | "kids", "children", "toddler", "classroom", "students", "boys", "girls" in the title, keyword or brief | Is it made for or marketed to children 12 and under? Then it needs a Children's Product Certificate and tracking information on the product or pack. Plain printed paper has exemptions from some tests. Coatings, laminates, adhesives, magnets and anything worn on skin do not get them by default. Ask the factory what it holds. | Procurement | No, unless the factory has nothing on file |
| Skin contact | Temporary tattoos, face or body stickers, nail stickers | Cosmetic ingredient and labelling rules apply, and Amazon asks for safety documents for temporary tattoos. Get the ingredient list and the safety report before the artwork. | Procurement | **Yes** |
| Magnets or small parts | "magnetic", "magnets", "button battery", "small parts" | Magnets and small parts carry their own safety rules and warning labels, stricter for children's products. | Procurement | **Yes** |
| Bible text | "Bible", "scripture", "verse", "psalm", "prayer", "Christian" | Which translation is quoted? NIV, ESV, NLT, NKJV, NASB and CSB are copyrighted and their publishers set quotation limits and credit lines. KJV and WEB are public domain in the US. Record the translation for every verse. | Brand Visuals | No. Record the translation in the brief |
| Licensed characters, teams or brands | A character, team, franchise, celebrity or brand name in a reference listing's title, artwork or keywords | Do not design with it and do not put it in listing copy or backend keywords. A reference listing that uses one is not a design reference for that element. | Brand Visuals | **Yes** |
| Claims that need evidence | "waterproof", "water resistant", "non-toxic", "eco-friendly", "recycled", "FSC", "biodegradable", "acid-free", "tear proof", "scratch proof", "made in USA" | Which test report, certificate or spec backs the claim? Without one the claim stays off the product, the pack and the listing. | Procurement, Growth | No. Remove the claim or get the evidence |
| Printed facts or quotes | Trivia, facts, quotes, lyrics, affirmations printed on the product | Keep a source for each printed fact. Quotes and lyrics by living or recently dead authors can be copyrighted. | Brand Visuals | No |
| Reference artwork | Every direction | A reference listing shows what sells. Borrow the idea (a white ground, a monthly layout), never the drawings, the characters or the exact layout. | Brand Visuals | No |
| Phrases and slogans on the product | A phrase is the design ("Blessed", "Mama Bear") | A common phrase can be a registered trademark for paper goods or stickers. Search the phrase at the US trademark office before it goes on a design. | Brand Visuals | No, unless a live registration covers the product class |
| Competitor brand names in keywords | A brand name in the keyword list or in a reference title | Keep it out of the title, bullets, A+ and backend keywords. The [hand-off](growth-handoff.md) marks these keywords. Whether to bid on one is PPC's call. | Growth, PPC | No |
| Amazon category or product approval | A product type Amazon gates (some toys in Q4, topicals, some children's categories) | Can you list it? MarketplaceAdPros `get_listing_restrictions` on a competitor's ASIN only shows whether that brand is gated, not whether the category needs approval, so ask Catalog. | Catalog | **Yes**, when Catalog says approval is needed |

Add a row for anything else the brief raises. Leave out rows that do not apply.

## How it changes a verdict

- An open check marked **Yes** turns a Go into **Go, on condition**, with the check named as the condition. It never turns a direction into a Hold by itself.
- Every other check is carried into the brief as a line for its owner.
- When the answer comes back, set the row to cleared with the date and who answered.

## Record it

In the run file's `compliance` list: the area, what to check in one or two sentences, why it came up, who answers, whether it blocks a Go, and `open` or `cleared`. The script also scans the run for the trigger words above and lists any area the list does not cover yet, so a kids' product cannot go through without its row.

In the evidence tab, add the rows under **Compliance and rights: things to check, not findings**, after the entry plan. In the design brief, put only the lines the designer needs (the translation to use, the claim to leave out) in the listing guidance block.

Questions for teammates go in a shared questions list, one row each, so none is lost in chat.

## Limits

- The trigger words catch what is written down. A risk nobody wrote about is not caught.
- The skill does not read regulations or certificates. It does not say a product is compliant.
- Rules differ by marketplace. This check is written for Amazon US.
