---
title: "Modeling 2026 U.S. military PT & WHtR divergence in TS"
description: "How MilPTCalc models 2026 U.S. military PT and WHtR rules with five decoupled browser engines, monotonicity table checks, and honest CAC limits."
publishDate: "2026-12-12"
tags: ["typescript", "browser", "architecture", "cloudflare", "testing"]
---

In 2026, all five U.S. military branches converged on Waist-to-Height Ratio (WHtR) for body composition—yet no two branches compute it the same way. Take a single measurement pair: **70.0 inches tall, 38.5-inch waist, 200 lbs (male)** (`38.5 / 70.0 = 0.5500`):

- **U.S. Army (`AD 2026-13` / `DA Form 5500`)**: Truncates to 3 decimal places (`0.550`), fails ABCP outright (`< 0.550` required), prohibits any Step-2 retest, and rescinded the former 465-point score exemption.
- **U.S. Navy (`NAVADMIN 264/25` / `PRP Guide-4`)**: Truncates to 4 decimal places (`0.5500 > 0.5499`), triggers Step-2 `(Height − Waist) × Weight` (`31.5" × 200 lbs`), estimates well under 26% body fat, and **passes**.
- **U.S. Air Force (`DAFMAN 36-2905`)**: Does not measure at the navel at all—Airmen measure on bare skin at the midpoint between the lowest rib and the top of the iliac crest, truncate to 2 decimal places, and only trigger Tier 2 BFA if the overall 50/20/15/15 PFRA composite is Unsatisfactory.
- **U.S. Marine Corps (`MARADMIN 066/26` & `073/26`)**: Rounds both height and waist down to `0.5"`, looks up an exact `≤ 0.52` height table (36.0" max at 70.0"), and allows Step-2 multi-site tape or BIA plus `250+` / `285+` dual PFT & CFT performance buffers.
- **U.S. Space Force (`SPFMAN 36-2905 IC3`)**: Tracks WHtR separately during the Guardian's birth month using the navel MESA 4oz tape method, with inclusive `≤ 26.0% / ≤ 36.0%` Tier 2 BFA limits (unlike Air Force's strict `< 26% / < 36%`).

I built [MilPTCalc](https://milptcalc.com/) as a browser-only [2026 military PT and WHtR calculator](https://milptcalc.com/) suite covering all five branches from 16 official `.mil` publications, running 100% locally in the browser with zero sign-up and zero server uploads.

## Abandoning a unified scoring abstraction

My first draft tried to squeeze all five branches into one generic `BranchStandard` schema. That broke almost immediately once we read the actual 2026 directives:

- The [Air Force PT test calculator](https://milptcalc.com/air-force-pt-calculator) (`DAFMAN 36-2905`) uses 50/20/15/15 weighting where WHtR has no standalone failure minimum, temporary AF Form 469 profiles trigger a Hold rather than partial scoring, and 4-group high-altitude deductions begin at `5,250 ft`.
- The [Army AFT calculator](https://milptcalc.com/army-aft-calculator) (`AD 2025-06`, `AD 2026-07`, `AD 2026-13`) switches between a 300-point age/sex-normed General scale and a 350-point sex-neutral Male|Combat (`M|C`) scale across 24 combat specialties, awards 60 pts (General) or 70 pts (Combat permanent profile) on alternate aerobic events, and pairs with standalone 3-decimal WHtR.
- The [Navy PRT & BCA calculator](https://milptcalc.com/navy-prt-calculator) (`OPNAVINST 6110.1L`, `PRP Guides 1, 4 & 5A`) averages 12-tier category scores across 11 age brackets, adjusts cardio above `5,000 ft`, and grants a High-Performance BCA Exemption only if a Sailor clears all 3 events with zero waivers, `≥90` overall, and `≥80` on every event.
- The [Marine Corps PFT calculator](https://milptcalc.com/marine-pft-calculator) and [Marine Corps CFT calculator](https://milptcalc.com/marine-cft-calculator) (`MCO 6100.13A Ch-5`, `MARADMIN 613/25`) cap Push-Ups at 70 points while setting Female Pull-Up minimums at 60 points, adjust MANUF times by `−5s / +5s` for the dummy grenade throw, apply altitude tables at `≥4,500 ft` (except Ammunition Lift), and never rescale Partial PFT/CFT totals back to 300.

Instead of fighting leaky abstractions, MilPTCalc separates each branch into an independent TypeScript engine (`src/engines/*.ts`) and normalized JSON table while unifying only the UI result envelope (`NormalizedScoreResult`) for the radial gauge, component breakdown bars, and copy/print scorecard.

## Catching printed errors inside official PDFs

General-purpose calculator sites like Omni Calculator, Inch Calculator, or Calculator.net rarely expose table provenance, and manual transcription of multi-column PDF charts easily introduces silent column shifts.

Extracting all 9 scoring and Step-2 body-fat matrices programmatically and asserting 2D monotonicity across every row and column surfaced genuine typographical errors inside the official 2026 publications themselves:

- **DAFMAN 36-2905 Attachment 9 (Male BFA, p.92 & p.97)**: Three cells misprint `35`, `3`, and `48` where the DoDI 1308.03 Hodgdon–Beckett equation and every neighboring cell prove `34%`, `32%`, and `18%`—the `48` typo at `70.0"` height / `19.50"` CV would falsely fail a passing Airman.
- **DAFMAN 36-2905 Table A3.1 (p.68) & SPFMAN p.61**: The embedded altitude raster prints `"5350 ft - 5499 ft"` in both Group 1 and Group 4 column headers, contradicting the text thresholds (`5,250–5,499 ft` through `≥6,600 ft`).
- **MCO 6100.13A Table 3-7 (p.77–78)**: Female 31–35 MANUF at altitude reaches its official `4:52 = 40 pts` cutoff on p.77, followed by a stray 60-second-shifted duplicate fragment on p.78.

Rather than silently patching or hiding these findings, every affected calculator includes a collapsible **Official Manual Errata & Notes** panel citing the exact manual, page number, and regulatory basis.

## Being honest about CAC-restricted charts

Two official scales simply do not exist in public `.mil` PDFs:

1. **Space Force raw rep/time charts** (`SPFMAN 36-2905 §7.1, p.44`) are hosted exclusively inside CAC-gated `myFitness`.
2. **Navy Stationary Bike calorie tables** (`PRP Guide-5A, p.20 & p.32`) are computed dynamically inside the official Navy PFA app and `PRIMS`.

Rather than guessing unofficial tables or copying Air Force 50/15/15 scales onto Space Force's 60/20/20 structure, the [Space Force HPA calculator](https://milptcalc.com/space-force-hpa-calculator) discloses the §7.1 boundary up front and focuses on the 100% publicly published rules: 60/20/20 composite and Partial HPA rescaling (`earned / possible × 100`), `≥5,250 ft` altitude adjustments, 2.0 km walk cutoffs, and MESA WHtR / Tier 2 BFA. Likewise, the Navy calculator keeps Stationary Bike selectable with an explicit `PRIMS` citation.

## Explore the live calculators

All eight pages run locally in the browser on Cloudflare Workers with full SSR HTML, searchable official scoring tables, and one-click printable scorecards:

- [2026 Military PT & WHtR Hub](https://milptcalc.com/)
- [Air Force PT Test Calculator (2026 PFRA)](https://milptcalc.com/air-force-pt-calculator)
- [Army AFT Calculator (2026 Standards)](https://milptcalc.com/army-aft-calculator)
- [Navy PRT & BCA Calculator (CY2026)](https://milptcalc.com/navy-prt-calculator)
- [Marine Corps PFT Calculator (2026)](https://milptcalc.com/marine-pft-calculator)
- [Marine Corps CFT Calculator (2026)](https://milptcalc.com/marine-cft-calculator)
- [Space Force HPA Calculator (2026)](https://milptcalc.com/space-force-hpa-calculator)
- [2026 Military WHtR Calculator (All 5 Branches)](https://milptcalc.com/military-whtr-calculator)
- [GitHub Showcase & Architecture Notes](https://github.com/littlesmilelove/milptcalc)
