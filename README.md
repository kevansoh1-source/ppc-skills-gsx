# Amazon PPC and product research skills for Claude

Three skills. Two teach Claude to run Amazon Sponsored Products and Sponsored Brands ads the way a
real seller account runs them; the third researches a new product family before you order it.
None of them changes anything on Amazon until a person has seen the plan.

| Skill | What it does |
|---|---|
| **Negative keyword audit** | Finds search terms that cost money and never sell, protects the ones that do, flags negatives that are too broad, and puts everything in an approval sheet. |
| **PPC AI bidding** | Runs one product's ads per run: bids each keyword from its own Search Query Performance conversion and breakeven, invests in rank on smaller searches with stop-loss checks, harvests new keywords, and handles Sponsored Brands video. It is the full system of a live account, so it is large; read its `SKILL.md` and `references/field-guide.md` to see how it works. |
| **Product research** | From a buyer keyword or a reference ASIN: which design or color variations sell, your offer beside competitors', the price and the most a pack can cost before the factory quote, a few pack and price options, what the leading brands make a year, the head term and how many variations the family can grow to (true variations only: another color, pattern, texture, design or same-use size; anything else is its own listing, so reviews stay shared), and a first launch plan (one to three variations, which one is the hero, how many packs of each). Writes a Google Sheet evidence tab and a saved run record. |

## What you need

- **Claude** with the **MarketplaceAdPros** connector (Amazon Ads data and changes).
- Optional: the **Scale Insights** connector and web app, **Google Drive**, **Slack**.
- The bidding skill's scripts need **Python 3** (Claude Code, or the Claude app with code execution on).
- The product research skill uses the **Keepa** and **SoldScope** connectors (optional: MarketplaceAdPros,
  DataDive, Google Sheets), and its scripts need **Node.js 18+**. Set your own price floor, margin and
  order sizes in each run file's `settings`; the defaults are starting rules.

Nothing about anyone else's account is in this repo: product files, IDs and team details were
taken out, and names and ASINs in examples are placeholders.

---

## How to install

Pick the one that matches how you use Claude.

### A. Claude app or claude.ai (website, desktop app)

1. On this page, click the zip for the skill you want in the file list above:
   **`amazon-negative-keyword-audit.zip`**, **`amazon-ppc-ai-bidding.zip`** or
   **`amazon-product-research.zip`**.
   Then click the **download button** (the arrow pointing down, top right of the file view).
   Don't unzip it.
2. Open Claude (the app or https://claude.ai).
3. Click your **name or initials** at the bottom left, then **Settings**.
4. Click **Capabilities** (on some versions it is called **Skills**).
5. Make sure **Code execution and file creation** is switched on.
6. Find **Skills** and click **Upload skill** (or **+ Add**, then **Upload a skill**).
7. Choose the zip file you downloaded (usually in your **Downloads** folder).
8. Make sure the new skill's switch is **on**.

Repeat for each zip you want.

### B. Claude Code (the terminal app)

1. Open Claude Code the way you normally do (type `claude` in your terminal and press Enter).
2. In the Claude Code chat box, type this and press Enter:
   ```
   /plugin marketplace add kevansoh1-source/ppc-skills-gsx
   ```
3. Then type the ones you want, pressing Enter after each:
   ```
   /plugin install amazon-negative-keyword-audit@amazon-ppc-skills
   /plugin install amazon-ppc-ai-bidding@amazon-ppc-skills
   /plugin install amazon-product-research@amazon-ppc-skills
   ```
4. Close Claude Code and open it again.

---

## How to use them

In a new chat, type something like:

> Run a negative keyword audit for ASIN B0XXXXXXXX

> Run the PPC AI bidding audit for ASIN B0XXXXXXXX (preview only)

> Run product research for the keyword "planner stickers"

> Run product research for ASIN B0XXXXXXXX: which variations should I launch first?

On the first run Claude asks for your account details. The negative audit shows its proposals in a
sheet: **delete the rows you don't want**, and the rows you leave are what gets applied. With the
bidding skill, say "preview only" until you have set up `config.json` with your own IDs and read
how it decides. The product research skill writes its result to a Google Sheet you name and saves a
run file and record wherever you keep them; its verdicts and order sizes are recommendations.

## What's inside

| Path | What it is |
|---|---|
| `plugins/amazon-negative-keyword-audit/skills/…` | The negative audit: method, queries, helper script |
| `plugins/amazon-ppc-ai-bidding/skills/…` | The bidding skill: method, rulebook, field guide, Python scripts and their tests |
| `plugins/amazon-product-research/skills/…` | Product research: method, guides in `references/`, Node scripts and their tests |
| `amazon-negative-keyword-audit.zip`, `amazon-ppc-ai-bidding.zip`, `amazon-product-research.zip` | The same skills, packed for upload to the Claude app |

## Updating

- **Claude app:** download the new zip and upload it again (remove the old skill first).
- **Claude Code:** type `/plugin marketplace update amazon-ppc-skills`, then restart Claude Code.
