# Technical SEO audit (live techzoid.ae, 28 Dec 2026)

| Check | Result |
|---|---|
| HTTPS, HSTS | Pass: HTTP/2, `strict-transport-security: max-age=63072000; includeSubDomains; preload`. http → https and www → apex redirect (301). |
| Canonical | Pass: self-referencing, `https://techzoid.ae`, no trailing slash. |
| hreflang | Pass on pages with a pair: en-IN → techzoidtechnologies.com, en-AE → techzoid.ae, x-default → India. UAE-only pages carry none. |
| robots.txt | Pass: allows the site, disallows /admin, /account, /api, /enquiry, /login, /search, faceted product URLs. |
| Sitemap | Pass: 440 URLs, UAE addresses only. A check (`sitemap-indexable.mjs`) fails the build if any listed page is noindex; passed live after #250. |
| llms.txt | 200. |
| Structured data (home) | Organization, LocalBusiness, WebSite, WebPage, FAQPage present. No Offer price, no ratings, no reviews. Not run through Google's Rich Results Test (not reachable from here); structural validity only. |
| One H1, title, description | Pass on 18 pages checked in a browser at 3 sizes. |
| Indexing | /adobe, /autodesk, /autocad now index, follow on the UAE site. |
| Known items | 87 titles over 60 characters and 5 groups of near-duplicate descriptions were found in a crawl on the Indian build (Dec 2026); not yet rewritten. |
