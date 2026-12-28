# Performance report

Lighthouse and PageSpeed Insights were **not run**: PageSpeed is not reachable from this environment and no field data (CrUX) was available. So Core Web Vitals (LCP, INP, CLS) are **not measured** and no target is claimed.

Measured from the sandbox on 28 Dec 2026 (one request each, not representative of UAE users):

| Page | Time to first byte | Total | HTML size |
|---|---|---|---|
| / | 0.79 s | 1.72 s | 411 KB |
| /products | 0.77 s | 1.65 s | 381 KB |
| /microsoft-365 | 0.83 s | 1.50 s | 141 KB |
| /terms | 0.76 s | 1.45 s | 154 KB |

Observation: the home page HTML is large (411 KB, which includes the data for the shelves added in #250). Worth a Lighthouse run from a UAE location before further home-page additions.
