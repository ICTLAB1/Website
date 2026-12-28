# Mobile and tablet report

`scripts/verify/uae-qa.mjs` (Playwright, Chromium) on the live site at 1440×900, 820×1180 and 390×844 for 24 pages: the 18 existing pages passed on all three sizes (status 200, no sideways scroll, exactly one H1, no broken images, no empty links, title and description present). The six new policy pages were not yet live in that run (404) and are re-tested in QA round 3.
Not tested: real devices, iOS Safari, very small screens under 360 px, the mobile menu interactions beyond load.
