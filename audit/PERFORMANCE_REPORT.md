# Performance report: Core Web Vitals (lab), live techzoid.ae, 28 Dec 2026

## How it was measured
Lighthouse (current npm release) driving Chromium, against the live site, one run per page and form factor. Mobile uses Lighthouse's default simulated slow-4G / 4x CPU; desktop uses its desktop preset. 
**Limits, so these numbers are not over-read:**
- The test machine is not in the UAE, and each result is a single run (Lighthouse varies by about ±10%).
- Google Tag Manager and Google Analytics are blocked from this environment, so the tags did not load. A real visit with consent given will be somewhat slower.
- These are *lab* values. Real-user Core Web Vitals (CrUX / Search Console) are not available here. **INP cannot be measured in the lab**; Total Blocking Time is shown as the usual stand-in.

## Results as a visitor sees the site today (Christmas pop-up showing)
| Page | Mobile score | Mobile LCP | Mobile TBT | CLS | Desktop score | Desktop LCP |
|---|---|---|---|---|---|---|
| / | 0.81 | 5.0 s | 90 ms | 0 | 0.98 | 0.9 s |
| /products | 0.97 | 2.4 s | 40 ms | 0 | 0.97 | 1.2 s |
| /microsoft-365 | 0.82 | 4.8 s | 80 ms | 0 | 0.98 | 1.1 s |
| /autocad | 0.82 | 4.7 s | 90 ms | 0 | 0.98 | 1.1 s |
| /terms | 0.81 | 4.9 s | 100 ms | 0 | 0.97 | 1.1 s |

Mobile LCP is above the 2.5 s target on four of five pages. **The cause is the Christmas greeting pop-up**, not the pages: Lighthouse's breakdown shows the largest element is the pop-up image `/festive/christmas-2027.webp` (1536×1024), which is inserted after the page loads and so is not in the first HTML (1.0 s resource-load delay, 0.4 s download). The pop-up is scheduled to be taken down on 3 Jan 2027.

## Steady state (the same pages with the pop-up image blocked, to approximate after the takedown)
| Page | Mobile score | LCP | TBT | CLS |
|---|---|---|---|---|
| / | 0.98 | 2.2 s | 50 ms | 0 |
| /products | 0.97 | 2.3 s | 50 ms | 0 |
| /microsoft-365 | 0.99 | 2.0 s | 40 ms | 0 |
| /autocad | 0.99 | 1.9 s | 40 ms | 0 |
| /terms | 0.98 | 2.2 s | 50 ms | 0 |

## Against the targets
- **LCP ≤ 2.5 s:** met in the steady state on all five pages (1.9–2.3 s); not met on mobile while the pop-up shows (4.7–5.0 s). Desktop 0.9–1.2 s.
- **CLS ≤ 0.1:** met everywhere (0).
- **INP ≤ 200 ms:** not measurable here. TBT is 0–100 ms, which does not point to a problem, but only field data can confirm it.
- Server response: 250–340 ms root-document time in Lighthouse.

## Not done
- No change to the pop-up: it is removed in six days, and a fix would have shipped after that date. If it is kept longer, serving its image with a preload hint would bring mobile LCP back near 2.5 s.
- No real-user data. Check Search Console → Core Web Vitals for techzoid.ae once it has traffic (the property must be verified first).
- The home page HTML is about 400 KB; it was not trimmed.
