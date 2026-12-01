# Under ₹45,000 — treatment

**Format:** an interactive, self-contained HTML report (not a film), English.
**Style:** Dark Tech Keynote (`styles/dark-keynote/STYLE.md`), chosen by the user.
**Topic:** the best phones on sale in India on 1 Dec 2026 at a selling price of ₹45,000 or less, from every major brand, ranked separately in seven categories.

## Brief, as agreed

- Price rule: base variant, current selling price on Amazon.in, Flipkart or the brand store, **without** bank offers, ≤ ₹45,000. *As built:* where the base variant was out of stock, the next variant up is priced; phones up to ₹2,000 over the cap are marked *stretch*, shown in every ranking below a dashed line, and cannot win.
- All major brands: Samsung, Apple, Google, OnePlus, Xiaomi/Redmi, Poco, Vivo, iQOO, Oppo, Realme, Motorola, Nothing, Honor. If a brand has no phone under the cap, the report says so and names its closest model. *As built:* Tecno joined the field; Apple, Google and Honor have nothing in the band (closest: iPhone 17e ₹64,900, Pixel 10a ₹51,765, Honor 90 ₹50,999).
- A separate ranking for each of seven categories: Performance & gaming · Camera · Battery & charging · Display · Software & updates · Build & durability · Value.
- No voice, no music, no subtitles: this is a report. The film steps (TTS, score, mix, mux) are dropped.
- No logos, no press photos, no real OS screenshots. Phones appear only as UI: names, numbers, and a to-scale outline glyph drawn from published dimensions.

## How a film style becomes a page

The style's invariants stay: near-black stage with a lift at the upper centre, cool off-centre glow and vignette; hairline grid on a 48 px module; three raised dark surfaces with 1 px borders and an inner top highlight; a cool neutral ladder; **one accent** for the single most important element on screen; a problem colour that exists only while the problem does; Inter / Inter Tight 600 / JetBrains Mono; snap-grid motion with a small overshoot; short typed spawns; light reveals; numbers locking out of glyph noise; transitions as UI expanding and collapsing.

What changes: the **camera is the reader's scroll**. Pinned sections scrub their animation with scroll progress, so the "shot" plays at the reader's speed and every state can be paused on. Expanding a tile into a full dossier is the "dive into a small UI element". The reader can stop anywhere; nothing important is only visible mid-motion. `prefers-reduced-motion` shows every final state with no motion.

## 1. Three candidate structures

1. **A countdown.** Seven categories tick by like a release checklist, each a UI moment, ending on the overall pick. Clear, but it hides the answer until the end. A buyer reading a report wants the answer first.
2. **Side by side.** Phones duel two at a time in split screen until one is left. Fun, but a bracket throws away information: the loser of round one might win the battery category.
3. **A zoom ladder.** One number → the whole field → seven category boards → every spec in one plan view → one phone's dossier → back out to a single lit tile. Each level is a new fact, and the reader can jump between levels.

**Chosen: 3, the zoom ladder,** with the short answer placed right after the field so the report works for a reader who stops early. It also gives the style its best moves in the right order: the number, the snap grid, the type streams, the plan view, the dive, the put-away.

- **Opening image:** the cap itself. "₹45,000" fills the screen and locks digit by digit out of glyph noise, with no caption over it. One line below.
- **The problem image:** marketing claims ("200 MP", "IP69", "7,300 mAh", "144 Hz", "120 W", "AI") pile up in the problem colour, faster and faster as the reader scrolls. That's the real state of this price band: the most crowded segment in India, every box shouting a number.
- **The turn:** in one beat, every claim flies to the phone it actually belongs to and lands inside that phone's tile as a plain measured spec line. The claim was true, it just wasn't the whole story. The problem colour is gone for good: from here on the page measures instead of shouting.
- **Ending:** the verdict grid puts itself away one tile per scroll step, worst overall first, until a single tile is left lit in the accent on the empty grid. Then one line: who should buy it, and what the other category winners are for.
- **Rhythm shape (in place of a score):** dense at the opening (the noise), one hard stop (the snap), an even march through seven boards, a breath on the matrix, a slow subtraction at the end. The pace changes three times; it never stays even.

## 2. Logline and arc

**Logline:** Twenty-five phones from twelve brands, in India's most crowded price band, all claim to be the best; measured against one cap and seven tests, each category has a different winner, and only one phone holds up across all of them.

- **Setup:** one number, ₹45,000, and the noise around it.
- **Turn:** the claims snap into a grid; the same phones are measured the same way.
- **Ending:** one tile left lit, plus the category winners for buyers whose priorities differ.

## 3. Benchmark

- **Product-launch pages with scroll-scrubbed reveals.** *Learn:* one line per screen, a big number on its own screen, motion that the scroll drives and can pause. *Don't take:* their layouts, typefaces, product imagery, colours, copy.
- **Launch and changelog pages of developer tools.** *Learn:* 1 px hairlines, a single accent, dense information that stays calm, monospace labels. *Don't take:* any component design, illustration or brand colour.
- **Test-based review sites with comparison tables.** *Learn:* a published scoring method, the best value in a row marked without colouring the whole table, sticky headers and spec groups. *Don't take:* their scores as ours (every number here is sourced and cited), their table design.

## 4. Section list (the shots)

| # | Section | Framing | "Camera" (scroll) move | Why |
|---|---|---|---|---|
| 0 | Top bar | thin dark surface, mono kicker left, 01–10 index right, a small white status dot (the accent is kept for the content) | the dot slides and snaps to the section in view | the reader always knows where they are; the dot is the page's only living element |
| 1 | **The number** | locked, giant ₹45,000 at ~60 % of the width, generous dark around it | near-locked; a light sweep crosses once | the cap is the subject; it has to read in one look |
| 2 | **The noise → the field** | pinned for ~2 screens; claims fill the frame | scroll scrubs the pile-up; the contender tiles drop into the grid, then every claim flies into its own phone's tile along curves that all bend the same way and lands as a mono spec line | the turn of the whole report: from claims to measurements |
| 3 | **The short answer** | eight tiles: overall pick (accent) + seven category winners | tiles land on the grid as the section enters | the answer for readers who stop here |
| 4–10 | **Seven category boards** | each board: mono kicker, one-line finding, the leader's giant number, then the full ranking | rows stream into their slots along curved trails tinted by the category's code | one idea per screen; the leader's number is the message |
| 11 | **Value map** | price on x, all-round score on y, the cap as a vertical hairline | dots drop in; the best-value point lit | price against quality in one view |
| 12 | **The matrix** | top-down plan: every spec, every phone, sticky names and spec labels | lateral track across the plane (horizontal scroll), group headers stick | the detail a buyer checks before paying |
| 13 | **Dossiers** | a grid of collapsed tiles | a tile expands into a full-screen panel and collapses back into its own slot | going inside one phone without losing the field |
| 14 | **Your weights** | seven sliders, the overall order beside them | rows re-sort along curved paths that all bend the same way | the ranking adjusts to the reader's priorities |
| 15 | **Verdict** | the field as a dim grid | scroll-scrubbed put-away until one tile is left lit | the ending rhymes with the field it started from |
| 16 | **Method & sources** | mono log on the lowest surface | none | every number traceable |

## 5. Beat sheet (reading order)

1. Load: the stage and grid are already there; "₹45,000" scrambles and locks one digit per sixteenth (125 ms at 120 bpm), the ₹ last. A light band sweeps once (≤ 1.3 s). Status line types in: phones · brands · categories · price check date.
2. Scroll 0–100 % of the noise section: claims spawn by a seeded rule, slow then faster (accumulation), tilted, in the problem colour. At 60 % the contender tiles drop into the grid; at 70 % every claim flies into its owner's tile on a curved path and turns into a neutral mono spec line; the red is gone.
3. Short answer: eight tiles land, overall pick in accent.
4. Each category board: kicker → one-line finding → giant number scrambles in → rows stream into place in rank order, 60 ms apart.
5. Value map: dots drop onto the plane by price, the cap line draws, the best-value dot lights.
6. Matrix: rows appear in groups; "best in row" marked in bright text with ▲, never in the accent; the selected phone's column is the only accent.
7. Dossiers on demand.
8. Weights on demand; a toast confirms each change ("Battery ×2 · #1 is now …", or "Battery ×2 · Redmi Turbo 5 stays #1" when the leader holds).
9. Verdict: the put-away, then the single line.

## 6. Motion grid (in place of a cue map)

- One clock: 120 bpm; beat = 500 ms, sixteenth = 125 ms. Spawns 250 ms, flights 500 ms, panel expand 375 ms, digit locks one per 125 ms.
- Easing: fast-out with one small overshoot (`back`, s ≈ 1.3), immediate settle. No floaty sine drift, no fades to blank, no scale pops on body text.
- Each element type has one motion: tiles drop and bounce, rows fly along curves, numbers scramble, panels expand, toasts rise.

## 7. Sound

None. No voice, music or foley, and no subtitles; the report is read, not played.

## 8. Type and title design

- **Inter** (variable, OFL) for headlines, body and UI. Headlines are one line on desktop, weight 600, tracking −2 %.
- **Inter Tight 600** for the giant numbers, tracking −4.5 %, tabular figures. A giant number never has a caption laid over it.
- **JetBrains Mono** for kickers, labels, spec values in tables and status lines: uppercase, wide tracking, small. (It has no ₹ glyph; Inter supplies it.)
- **Toasts** for transient feedback: a bottom-centre dark translucent pill, 1 px light border, an accent "speaking" dot, Inter 500.
- Colour ladder: stage ≈ #07090D, surfaces #0E1117 / #131720 / #1A1F2A, borders 8 % white, text #E9EDF4 / #A7AFBF / #7C8598. **Accent: electric violet #8B7CFF**, used once per screen (our demo is lime; this report should not look like it). **Problem colour: #FF4D4D**, only in the noise section. Category codes (desaturated, only in motion, as trails): seven muted hues.

## 9. Data and scoring (stated in the report)

- Prices from live Amazon.in and Flipkart listings checked on 1 Dec 2026; brand-store prices from trackers and price-rise reports. Specs from brand pages, 91mobiles and Gadgets 360, with nanoreview filling gaps. AnTuTu v11 and Geekbench 6 are nanoreview aggregates of user runs (the realme P4s's come from 91mobiles' lab); PCMark battery runs (Gadgets 360, or 91mobiles' lab) are shown, not scored. Expert ratings from Gadgets 360 and 91mobiles (six categories out of 10): averaged where both reviewed a phone (14 of 25), otherwise moved by half the average gap between the outlets. GSMArena and DXOMARK were not checked. Every number is listed in `FACTS.md` with its source, and the market paragraph has its own claim-by-claim source table.
- Each category score is 0–10 and mixes measured specs with expert ratings; the formula for each is printed under its board. Missing data is shown as "—" and never filled by guesswork.
- Overall = the mean of the seven category scores (equal weights) unless the reader changes the weights. Ranks count phones under the cap only; ties go to the cheaper phone.

## Not the demo again (checked after reading `DEMO.md`)

| | Demo (*Room to Think*) | This report |
|---|---|---|
| Structure | hook → accumulation → freeze → press → reveal → number → breath → echo | zoom ladder: number → field → answer → seven boards → plan view → dossiers → put-away |
| Opening | a cursor typing the title in close-up | the price cap as a giant number |
| Signature | the collapse: everything flies to its type's row | claims fly to the phone they belong to and become plain spec lines; seven category boards, each led by one giant number |
| Camera path | one continuous pull-back, then a whip | the reader's scroll: pinned scrubs, a dive into a tile, a lateral track across the matrix |
| Rhythm / score | phasing marimbas, silences | no sound; dense → hard stop → even march → breath → subtraction |
| Ending | the cursor finishes its sentence | one tile left lit on the empty grid, then the category winners |
| Accent | lime | electric violet |

## What was built

- `phones-under-45k.html`: one self-contained file (fonts, styles, data and script inline, about 675 KB) that works offline. Sections, as named in the top bar: 01 The cap, 02 The field, 03 Short answer, 04 Categories (seven boards), 05 Value map, 06 Matrix, 07 Dossiers, 08 Weights, 09 Verdict, 10 Method.
- `sh build.sh` rebuilds everything from `data/phones.json` (facts, each with its source URL) and `data/copy.json` (words): the scores (`tools/cats.mjs`), the report, `FACTS.md` and `data/scored.json`. It then screenshots desktop, phone and reduced-motion passes into `out/` with a contact sheet, lists overflowing and clipped text, writes `poster.jpg`, and exits non-zero on any console error. `CHECK=0 sh build.sh` skips the screenshots.
- Fit rules: a field tile that is too small drops whole spec lines, never part of one; verdict tiles all drop the same detail at the same step (price, rank and score first, then the brand line), so the grid stays even.
- Fonts: subset from the OFL sources in `fonts/src/` with `pyftsubset <ttf> --unicodes=… --flavor=woff2`; the build warns when the text uses a character outside the subset.
