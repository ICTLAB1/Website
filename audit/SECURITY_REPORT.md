# Security report

Scope: headers and configuration of the live UAE site and a review of what this project changed. **This is not a penetration test.**

- Headers present: Content-Security-Policy with per-request nonce and strict-dynamic, HSTS (2 years, preload), X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy (camera, microphone, geolocation, payment, USB off), Cross-Origin-Opener-Policy same-origin.
- Pages are `no-store` (private), appropriate for a site with sign-in on the other host.
- Cookies: the Cookie Policy states the session cookie is HttpOnly, Secure and SameSite. The cookie flags were not re-checked on the live UAE host in this pass.
- Dependency advisories: CI job "Dependency advisories" passes on every release.
- This project: UAE analytics now starts denied for every visitor; UAE-only pages return 404 on the Indian host; no secrets or credentials were added or printed.
- Not done: authenticated testing (the customer portal is on the Indian site), file upload testing, database permission review, third-party integration review. Needs access and a separate engagement.
