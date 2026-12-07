# Prompt 18: traffic growth (guides and money pages), 7 December 2026

## Part A: the ten requested guides

| # | Requested URL | Result |
|---|---|---|
| 1 | /blog/microsoft-365-business-basic-vs-standard-vs-premium | **Skipped: already exists at exactly this address.** Now linked from the Microsoft 365 article, the Basic page and the Teams guide. |
| 2 | /blog/microsoft-365-vs-google-workspace-india | **Skipped: same intent as** /blog/microsoft-365-versus-google-workspace-for-indian-smes (compares the two suites for Indian SMEs). Linked from the business email page and the Teams guide. |
| 3 | /blog/zoho-mail-vs-google-workspace-vs-microsoft-365 | **Skipped: covered by** /blog/what-is-business-email-hosting-india (the three providers, how to choose) and /blog/secure-business-email-providers-india (comparison table). Both linked from the business email page. |
| 4 | /blog/autocad-vs-autocad-lt-which-to-buy | **Skipped: already exists as** /blog/autocad-vs-autocad-lt. |
| 5 | /blog/revit-vs-autocad-for-architects | **Skipped: already exists as** /blog/revit-vs-autocad. |
| 6 | /blog/best-architecture-software-india | **Written.** |
| 7 | /blog/adobe-premiere-pro-price-in-india | **Written.** |
| 8 | /blog/google-workspace-plans-compared-india | **Skipped: covered by the** /google-workspace hub (plan comparison table, FAQs) **and the four plan pages.** |
| 9 | /blog/teams-vs-google-meet-vs-zoom-for-business | **Written.** Zoom is covered only by what Zoom's own page states (free Basic plan: 40 minutes, 100 participants); no other Zoom figures, because none could be verified. |
| 10 | /blog/best-hp-business-laptops-india | **Written**, from the four HP notebooks in the catalogue (specifications from TechZoid's product records). |

Every guide has a comparison table, a "Which should you choose?" section, a "Get a quote from TechZoid" section, 6 FAQs, Article + BreadcrumbList + FAQPage data, a "Last reviewed" line and the byline "TechZoid Technologies licensing team". Each is linked from at least three existing articles (migration `2026-12-prompt-18-guides`) and from the Compare-with block of at least one money page.

## Part B: the nine pages

| Page | Changed |
|---|---|
| /blog/what-is-microsoft-365-plans-apps-price-india | Answer box; compare-with; Why buy block; six buyer FAQs; price source/date note; "Last reviewed" |
| /products/microsoft-365-personal | H1 "Microsoft 365 Personal subscription price in India"; compare-with; six buyer FAQs |
| /business-email | Title now names Google; Google Workspace brand card; compare-with; Why buy block (Microsoft and Google lines); six buyer FAQs; price source/date note |
| /products/adobe-creative-cloud-all-apps-teams | H1 "Adobe Creative Cloud All Apps for Teams price in India"; compare-with; six buyer FAQs; price source/date; GeM and support lines |
| /products/microsoft-365-business-basic | compare-with; six buyer FAQs; price source/date; GeM and support lines |
| /products/adobe-acrobat-pro-teams | H1 "Adobe Acrobat Pro for Teams price in India"; compare-with; six buyer FAQs; price source/date; GeM and support lines |
| /cad-software | compare-with (architecture guide, AutoCAD vs LT, Revit vs AutoCAD); Why buy block (Autodesk Reseller); six buyer FAQs; price source/date |
| /products/windows-11-pro | This address 301-redirects (existing redirect, unchanged) to /products/windows-11-pro-upgrade, where the page lives. Changed there: H1 "Windows 11 Pro price in India (Home to Pro upgrade)"; compare-with; six buyer FAQs; price source/date |
| /products/adobe-illustrator-teams | H1 "Adobe Illustrator for Teams price in India"; compare-with; six buyer FAQs; price source/date; GeM and support lines |

The six buyer FAQs are: moving a licence, GST invoice, delivery, renewal, cancellation, devices. An older question on the same subject is dropped in favour of the checked one. The price list review date is one constant, `PRICE_LIST_REVIEWED_ON` in `src/lib/price-review.ts`; update it when the price list is reviewed.

Shared changes: every product page with a guide, every category page and every blog post (byline, "Last reviewed" label, Why-buy GeM and support lines, price source note).

## Part C: /review
`/review` is noindex and not in the sitemap. Its button uses `GOOGLE_REVIEW_URL` in `src/lib/office-map.ts`, which is an **empty placeholder**: the Place ID is not in the repository and was not guessed. Until it is filled in, the button opens the business's Google listing (the existing `GOOGLE_BUSINESS_PROFILE_URL`), where "Write a review" is shown.

## Surface
No page exists: `/products/microsoft-surface` returns 404, there is no Surface product in the catalogue, navigation or sitemap.

## Sources checked on 7 December 2026
- Microsoft Learn: new-commerce cancellation policy (seven-day window, prorated), create-a-new-subscription (renewal, auto-renew), billing frequency changes, assign licences to users, Teams add-on licensing, Teams service description, Teams limits and meeting capacity, recording and transcription; Windows 11 requirements; Microsoft Services Agreement (consumer renewal, cancellation); Microsoft support page on reduced functionality after a subscription ends.
- Adobe: adobe.com/in subscription terms (14-day full refund; prepaid annual not refunded; 50% of remaining obligation on annual-billed-monthly; auto-renewal), adobe.com/in Teams plans pages, Premiere product page; helpx Admin Console and activation pages as search summaries only (helpx returned 403).
- Autodesk: terms of use (subscription types: three installs, one at a time), assign-access and renewal pages, refund policy, AEC Collection included-software page, Revit product details, all read as search summaries of the official pages because autodesk.com returned 403 to direct fetches.
- Google Workspace: workspace.google.com/pricing and support.google.com (licence reassignment, plan terms, Meet limits).
- SketchUp: help.sketchup.com Studio page and sketchup.com plans page (search summaries): Studio = Pro + Scan Essentials + V-Ray + Revit Importer, Windows only.
- Zoom: zoom.com small-business page (search summary): Basic plan 40 minutes and 100 participants.
- TechZoid's own /terms and /refund-policy for GST invoice, delivery, cancellation and refund statements.

## Not verified directly (flagged for a human)
- Autodesk, Adobe help and SketchUp pages could not be fetched directly; claims from them rest on search summaries of the official pages.
- Zoom paid-plan limits and features are deliberately not quoted. Zoho Mail terms are deliberately left as "ask us for current terms".
- Windows 11 licence-transfer terms could not be retrieved; the answer defers to the licence type and the quotation.
- HP notebook specifications come from TechZoid's own product records, not hp.com/in.
- The live site says "typically within one business day of a confirmed purchase order" for delivery (house text); the Personal page and business email use "confirmed on the quotation".

## Copying check
Word-sequence overlap of each new guide's text against 12 competitor pages (Wroffy, PI Software, Dolphin, Radiant), by 4-, 6- and 8-word runs: highest 4-word 0.7%, highest 6-word 0.06%, highest 8-word 0.0%. Limit: under 10%.

## Changed URLs (submit to Google)
New:
https://techzoidtechnologies.com/blog/best-architecture-software-india
https://techzoidtechnologies.com/blog/adobe-premiere-pro-price-in-india
https://techzoidtechnologies.com/blog/teams-vs-google-meet-vs-zoom-for-business
https://techzoidtechnologies.com/blog/best-hp-business-laptops-india

Changed:
https://techzoidtechnologies.com/antivirus-endpoint-security
https://techzoidtechnologies.com/architecture-software
https://techzoidtechnologies.com/backup-software
https://techzoidtechnologies.com/bim-software
https://techzoidtechnologies.com/blog/adobe-creative-cloud-for-enterprise
https://techzoidtechnologies.com/blog/adobe-creative-cloud-price-in-india
https://techzoidtechnologies.com/blog/adobe-creative-cloud-subscription-plans-for-business-india
https://techzoidtechnologies.com/blog/adobe-vip-versus-vip-marketplace
https://techzoidtechnologies.com/blog/autocad-subscription-price-in-india
https://techzoidtechnologies.com/blog/autocad-subscription-versus-the-alternatives
https://techzoidtechnologies.com/blog/autocad-vs-autocad-lt
https://techzoidtechnologies.com/blog/autodesk-aec-collection-explained
https://techzoidtechnologies.com/blog/autodesk-flex-versus-named-user-subscriptions
https://techzoidtechnologies.com/blog/autodesk-named-user-licensing-what-changed
https://techzoidtechnologies.com/blog/best-cad-software-india
https://techzoidtechnologies.com/blog/best-video-editing-software-for-business-india
https://techzoidtechnologies.com/blog/business-laptop-buying-guide-india
https://techzoidtechnologies.com/blog/common-software-licensing-mistakes
https://techzoidtechnologies.com/blog/csp-vs-enterprise-agreement-which-microsoft-licensing-model
https://techzoidtechnologies.com/blog/gst-input-credit-on-software-purchases
https://techzoidtechnologies.com/blog/hidden-cost-of-unused-software-licences
https://techzoidtechnologies.com/blog/how-government-departments-procure-genuine-software
https://techzoidtechnologies.com/blog/how-to-buy-genuine-microsoft-licences-in-india
https://techzoidtechnologies.com/blog/how-to-choose-business-firewall-hardware-india
https://techzoidtechnologies.com/blog/maya-vs-3ds-max-which-autodesk-tool-to-buy
https://techzoidtechnologies.com/blog/microsoft-365-basic-vs-business-basic-vs-personal-vs-family
https://techzoidtechnologies.com/blog/microsoft-365-business-basic-price-in-india
https://techzoidtechnologies.com/blog/microsoft-365-business-basic-vs-standard-vs-premium
https://techzoidtechnologies.com/blog/microsoft-365-business-premium-price-in-india
https://techzoidtechnologies.com/blog/microsoft-365-business-premium-security-you-already-own
https://techzoidtechnologies.com/blog/microsoft-365-business-standard-price-in-india
https://techzoidtechnologies.com/blog/microsoft-365-business-standard-vs-business-premium
https://techzoidtechnologies.com/blog/microsoft-365-copilot-licensing-in-india
https://techzoidtechnologies.com/blog/microsoft-365-licensing-guide-for-indian-businesses
https://techzoidtechnologies.com/blog/microsoft-365-versus-google-workspace-for-indian-smes
https://techzoidtechnologies.com/blog/microsoft-office-ltsc-2024-vs-microsoft-365
https://techzoidtechnologies.com/blog/perpetual-versus-subscription-software-licensing
https://techzoidtechnologies.com/blog/planning-a-cloud-migration-that-does-not-cost-more
https://techzoidtechnologies.com/blog/preparing-for-a-software-licence-audit
https://techzoidtechnologies.com/blog/revit-vs-autocad
https://techzoidtechnologies.com/blog/secure-business-email-providers-india
https://techzoidtechnologies.com/blog/top-10-cloud-computing-services-india
https://techzoidtechnologies.com/blog/top-firewall-brands-india-fortinet-sophos-sonicwall-cisco
https://techzoidtechnologies.com/blog/what-is-a-digital-licence
https://techzoidtechnologies.com/blog/what-is-business-email-hosting-india
https://techzoidtechnologies.com/blog/what-is-cad-software-types-and-uses-india
https://techzoidtechnologies.com/blog/what-is-microsoft-365-plans-apps-price-india
https://techzoidtechnologies.com/blog/what-to-check-before-a-software-renewal
https://techzoidtechnologies.com/blog/windows-10-end-of-support-upgrade-to-windows-11-pro-india
https://techzoidtechnologies.com/blog/windows-11-pro-upgrade-licence-price-in-india
https://techzoidtechnologies.com/blog/windows-11-pro-versus-enterprise-for-business
https://techzoidtechnologies.com/blog/windows-server-2025-core-licence-price-in-india
https://techzoidtechnologies.com/blog/windows-server-2025-licensing-explained
https://techzoidtechnologies.com/blog/zoho-mail-price-plans-and-setup-india
https://techzoidtechnologies.com/business-email
https://techzoidtechnologies.com/business-laptops
https://techzoidtechnologies.com/cad-software
https://techzoidtechnologies.com/data-centre-solutions
https://techzoidtechnologies.com/data-loss-prevention
https://techzoidtechnologies.com/email-security
https://techzoidtechnologies.com/firewall-security
https://techzoidtechnologies.com/pdf-software
https://techzoidtechnologies.com/products/3ds-max
https://techzoidtechnologies.com/products/adobe-acrobat-pro-teams
https://techzoidtechnologies.com/products/adobe-creative-cloud-all-apps-teams
https://techzoidtechnologies.com/products/adobe-illustrator-teams
https://techzoidtechnologies.com/products/adobe-lightroom-teams
https://techzoidtechnologies.com/products/adobe-photoshop-teams
https://techzoidtechnologies.com/products/aec-collection
https://techzoidtechnologies.com/products/autocad
https://techzoidtechnologies.com/products/autocad-lt
https://techzoidtechnologies.com/products/autocad-revit-lt-suite
https://techzoidtechnologies.com/products/autodesk-civil-3d
https://techzoidtechnologies.com/products/autodesk-inventor
https://techzoidtechnologies.com/products/autodesk-product-design-manufacturing-collection
https://techzoidtechnologies.com/products/autodesk-revit-lt
https://techzoidtechnologies.com/products/fusion-360
https://techzoidtechnologies.com/products/google-workspace-business-plus
https://techzoidtechnologies.com/products/google-workspace-business-standard
https://techzoidtechnologies.com/products/google-workspace-business-starter
https://techzoidtechnologies.com/products/google-workspace-enterprise
https://techzoidtechnologies.com/products/maya
https://techzoidtechnologies.com/products/microsoft-365-business-basic
https://techzoidtechnologies.com/products/microsoft-365-business-premium
https://techzoidtechnologies.com/products/microsoft-365-business-standard
https://techzoidtechnologies.com/products/microsoft-365-family
https://techzoidtechnologies.com/products/microsoft-365-personal
https://techzoidtechnologies.com/products/microsoft-office-home-2024
https://techzoidtechnologies.com/products/microsoft-office-home-and-business-2024
https://techzoidtechnologies.com/products/microsoft-office-ltsc-professional-plus-2024
https://techzoidtechnologies.com/products/microsoft-office-ltsc-standard-2024
https://techzoidtechnologies.com/products/onedrive-for-business-plan-1
https://techzoidtechnologies.com/products/power-bi-premium-per-user
https://techzoidtechnologies.com/products/power-bi-pro
https://techzoidtechnologies.com/products/revit
https://techzoidtechnologies.com/products/seqrite-endpoint-security
https://techzoidtechnologies.com/products/windows-11-pro-upgrade
https://techzoidtechnologies.com/video-editing-software
https://techzoidtechnologies.com/web-application-firewall
https://techzoidtechnologies.com/zero-trust-network-access
