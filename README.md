# Best phones under ₹45,000 in India

An interactive comparison of 25 phones from 12 brands on sale in India, made in the Lemo-Opuscar "Dark Tech Keynote" style. Prices were checked on 1 Dec 2026 and are a snapshot of that day.

**To view it,** open `phones-under-45k.html` in any browser. It is one self-contained file that works offline.

## Results

| Category | Winner | Price | Score /10 |
|---|---|---|---|
| Overall pick | Redmi Turbo 5 | ₹43,999 | 7.78 |
| Performance | OPPO K13 Turbo Pro | ₹42,999 | 9.1 |
| Camera | Nothing Phone (4a) | ₹36,499 | 8.1 |
| Battery | vivo T5 Pro | ₹38,815 | 8.6 |
| Display | realme P4s | ₹32,498 | 9.2 |
| Software | Samsung Galaxy A27 | ₹29,999 | 8.1 |
| Build | Motorola Edge 70 | ₹34,949 | 9.6 |
| Value | Motorola Edge 70 Fusion | ₹30,489 | 10.0 |

- The Edge 70 Fusion's value score uses a ₹30,489 price from an Amazon.in reseller. At Flipkart's ₹37,999, the realme P4s would be the better buy.
- The Nothing Phone (3) costs ₹45,999, ₹999 over the cap, as a limited-time Amazon deal. It edges the Turbo 5 overall, 7.82 to 7.78.

The scores are this report's own calculations from the figures in `data/phones.json`. The formulas are in `tools/cats.mjs` and in the report's Method section.

## What's here

| Path | What it is |
|---|---|
| `phones-under-45k.html` | The report: fonts, styles, data and script are all inline |
| `poster.jpg` | A screenshot of the report, for sharing |
| `FACTS.md` | Every figure in the report, with its source link |
| `data/phones.json` | The facts: prices, specs and ratings, each with its source URL |
| `data/copy.json` | The words: headlines, findings and verdict lines |
| `data/scored.json` | Scores and winners, written by the build |
| `research/` | The raw research notes and data from 1 Dec 2026, before checking. `data/phones.json` is the checked version |
| `src/` | The report's stylesheet and runtime script |
| `tools/` | `build.mjs` builds the report, `cats.mjs` does the scoring, `shoot.mjs` runs the checks and makes the poster |
| `fonts/` | Font subsets embedded in the report. The full fonts and their licences (`OFL.txt`) are in `fonts/src/` |
| `TREATMENT.md` | Design notes: style, structure and rules, and what was built |
| `CREDITS` | Fonts, data sources and trademarks |

## Updating it

1. Edit `data/phones.json` for facts (update the source URL of any figure you change) or `data/copy.json` for words.
2. Run `sh build.sh`. It needs Node 20+ and does two things:
   - It rewrites the report, `FACTS.md` and `data/scored.json`.
   - It checks the result: screenshots go into `out/`, and `poster.jpg` is remade. The checks use the headless Chrome from the Lemo-Opuscar library at `/Users/sudiptabasak/lemo-opuscar`, which is set by `LIB` in `build.sh`. `CHECK=0 sh build.sh` skips them and needs only Node.

If new text uses characters the font subsets don't include, the build warns. `TREATMENT.md` ("What was built") explains how to remake the subsets.
