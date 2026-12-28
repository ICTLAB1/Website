# QA rounds (live https://techzoid.ae, 28 Dec 2026)

Tool: `scripts/verify/uae-qa.mjs` (Playwright, Chromium) at 1440×900, 820×1180 and 390×844, plus the post-deploy CI jobs.

| Round | When | Scope | Result |
|---|---|---|---|
| 1 | before the #253 deploy | 24 pages × 3 sizes | 18 existing pages passed; the 6 new policy pages were not yet live (404, expected) |
| 2 | after the #253 deploy | 24 pages × 3 sizes (72 page views) | **0 problems**: status 200, no sideways scroll, one H1, no broken images, no empty links, title and description present |
| 3 | after the #253 deploy | customer journey on desktop and mobile | passed, see below |

Round 3 (not a real purchase; nothing was submitted):
- Search finds Microsoft 365 Business Standard (/products/microsoft-365-business-standard), Adobe Creative Cloud (All Apps, Single App, Enterprise, Pro Plus) and AutoCAD (/products/autocad, AEC Collection, LT).
- The Business Standard page shows AED 347.93, no rupee sign, no GST, with "Get my bulk quote" and "Add to Enquiry".
- Adding a product puts it in the enquiry list at /enquiry?market=ae, which shows the quantity field and a submit button.
- /legal-notice, /privacy, /refund-policy and /contact load with one H1, a telephone link and an email link.
- Post-deploy CI: link check, no-noindex check, price check, IndexNow: all passed.

Not covered: submitting an enquiry (would send a real message), real devices, screen readers, Lighthouse.
Fixes found by the rounds: none beyond the cookie-notice wording fixed before the third release.
