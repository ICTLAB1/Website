# Implementation log

| Release | What |
|---|---|
| #248 | UAE home design, header, hreflang |
| #249 | No UAE links to India-only pages; link check in CI; /crm wording |
| #250 | Fuller UAE home; type size; /adobe, /autodesk, /autocad indexable; no-noindex check; footer wording |
| #252 | UAE-specific Terms, Privacy, Refund and Cancellation, Delivery, Cookie pages; UAE consent defaults to denied |
| #253 | Legal Notice, Acceptable Use, Disclaimer, Accessibility, Support, SLA pages; UAE cookie notice wording; audit reports; QA script |

Production commit after #253: 86712c9 (main). Rollback: revert the squash commit for the release on main and run the deploy workflow again; no database migration is involved in #252 or #253.
