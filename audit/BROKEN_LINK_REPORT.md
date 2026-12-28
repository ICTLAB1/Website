# Broken link report

- A crawler (`scripts/verify/uae-links.mjs`) fetches every page in the UAE sitemap with the UAE Host header and checks every internal link on it. It runs in CI against the built container and after each deploy against the live techzoid.ae (strict mode: a missing page counts).
- Result after the #252 deploy: the live job "Check the UAE site's links" passed.
- Fixed earlier in this project: /global links in header and footer, 45 India-only pages linked from UAE pages, links to app.zoidflow.com, /brands/* redirects, the CSP-reseller blog link.
- Browser pass (`scripts/verify/uae-qa.mjs`) on 18 live pages × 3 screen sizes: no empty or "#" links.
- Not covered: external links (to publishers) are not checked automatically.
