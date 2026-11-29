# Microsoft reseller marketplace: plan and decision notes (29 Nov 2026)

A proposal, not a commitment. Nothing here is built. Screens are in the design previews sent with this note (sample data only).

## 1. What is being asked

A reseller portal on techzoidtechnologies.com where TechZoid creates reseller accounts, resellers manage their own customers and subscriptions,
place Microsoft orders, track them, and get invoices, in the manner of distributor marketplaces such as Ingram Micro's.

## 2. The decision that comes before any code

How an order reaches Microsoft. There are three routes; the choice is commercial and contractual, not technical.

| Route | What it means | Who can do it | Effort |
| --- | --- | --- | --- |
| A. Manual fulfilment | Resellers place orders on the portal; TechZoid staff place them in Partner Center (or the distributor's portal) and update status | Any CSP partner that may sell to resellers under its agreement | Lowest. Good for proving demand |
| B. Distributor-backed | The portal calls a distributor's marketplace API for customers, subscriptions and invoices | A reseller of that distributor, if it offers API access and permits white-labelling | Medium. Depends on their API and terms |
| C. Direct Partner Center integration | The portal calls Microsoft's Partner Center APIs itself | Only a CSP **Indirect Provider** (or a direct-bill partner approved for it) with its own resellers | Highest. Needs Microsoft's approval and ongoing obligations |

**Open fact to confirm first:** is TechZoid today a CSP Direct Bill partner, or an Indirect Reseller buying through a distributor? Which distributor? Only the
first can become route C. This must be confirmed with Microsoft's Partner Center account and the current distributor agreement. It is not stated anywhere on
the site, and the site must keep claiming only partner levels it holds.

## 3. Recommendation

Phase it, and do not start with route C.

1. **Phase 0 (2 to 4 weeks, no code):** confirm CSP status; ask the distributor for API access and white-label terms; ask Microsoft what Indirect Provider
   status needs; draft the reseller agreement, KYC list and credit policy with your CA and counsel; pick three to five pilot resellers.
2. **Phase 1, portal with manual fulfilment (rough estimate 8 to 12 weeks):** reseller sign-up and KYC, approval, partner tiers and price lists, customer
   records, cart and orders, credit limit, statements and GST invoices, notifications, admin queue. Orders are placed in Microsoft or the distributor by hand.
3. **Phase 2, automate fulfilment (rough estimate 6 to 10 weeks after approval/API access):** provider adapter for Partner Center or the distributor:
   customer creation, agreement acceptance, orders, seat changes, status sync, invoice reconciliation.
4. **Phase 3, scale:** reseller API keys, usage and renewal reminders, bulk operations, reporting, support tooling.

Estimates are rough and exclude Microsoft's or the distributor's approval time, which is outside our control.

## 4. What the site already has

Customer accounts and companies, quotes, orders, licences and renewals, payments, GST invoices and documents, email, an admin panel with roles, an audit log,
and a CRM. A reseller is a company with a new role and new records, not a new system. New roles and data are listed below.

## 5. New data (additions only; existing tables and APIs unchanged)

- `ResellerAccount`: company, status (applied, approved, suspended), tier, credit limit, agreement version and date, KYC status.
- `PriceTier` and `ResellerPrice`: discount or price per tier and product, with effective dates.
- `ResellerCustomer`: the reseller's customer, tenant domain and id, agreement acceptance record, relationship status.
- `ResellerSubscription`: provider subscription id, product, seats, term, billing, status, renewal date, change window.
- `ResellerOrder` and lines: status, provider reference, credit check, errors.
- `Ledger`: invoices, payments, credit used, statements.
- `ProviderEvent`: raw provider responses and webhooks, for audit and replay.

## 6. Architecture

The portal talks to a marketplace service; the service talks to a provider adapter (Manual, Partner Center, Distributor). Swapping the adapter does not change
the portal. Orders go through a job queue with retries; every state change is audited. See the architecture preview.

## 7. Rules that change the design

- Microsoft subscriptions follow its current New Commerce Experience rules: seats can be added at any time, but reductions and cancellations are limited to a
  short window after purchase or to renewal. The portal shows only the actions currently allowed for each subscription.
- Customers must accept the Microsoft customer agreement before purchases. The portal records acceptance and blocks ordering until it is present.
- Microsoft requires CSP partners to meet its security requirements, including multi-factor authentication. The Partner Center API uses secured application
  access; credentials live in the secrets store, never in the repository.
- GST: TechZoid invoices the reseller; the reseller invoices its customer. TCS/TDS, e-invoicing and credit notes need your CA's sign-off before launch.
- Personal data of resellers' customers falls under India's data protection law; we store the minimum, and the agreement allocates responsibility.
- Credit risk is TechZoid's: you pay the provider whether or not the reseller pays you. Set limits, tiers and collection rules before launch.

## 8. Risks and the honest case against

- Margins on Microsoft cloud are thin; a marketplace pays only with volume. Pilot first and measure.
- Becoming a provider brings obligations: first-line support to resellers, escalation to Microsoft, compliance, and reconciliation of monthly invoices.
- A distributor may restrict white-labelling or API use. Read the agreement before designing around it.
- We must never claim partner levels or authorisations the business does not hold.

## 9. Decisions needed from you

1. Is TechZoid a Direct Bill partner or an Indirect Reseller today, and through whom?
2. Pilot size and the credit you are willing to extend.
3. Who in TechZoid will own reseller operations, KYC and collections?
4. Does the pilot start with route A, or do you want to wait for B or C?
5. Which other brands (Adobe, Autodesk) should the same portal serve later?

## Phase 1 as built (manual fulfilment)

Dark-launched: nothing in the public navigation links to it. Reachable at `/partner` (and `/partner/apply`) for any signed-in user; staff work in Admin, Resellers and Admin, Reseller orders.

**Flow.** A signed-in user with a company applies at `/partner/apply`. Staff with `resellers.approve` open the application, choose a pricing tier, set a credit limit, note what they checked (KYC) and approve. The reseller then adds customers (name, Microsoft tenant domain, optional GSTIN), records that each customer accepted the Microsoft Customer Agreement, and orders from the marketplace. Staff place each order in Partner Center by hand, then mark it Submitted, then Provisioned with the Microsoft subscription ID per line (and optional renewal date). The reseller sees each step.

**Rules enforced in code, not only on screen.**
- A reseller is an ordinary customer account whose company has an APPROVED `ResellerAccount`. No new user role, so nobody gains admin access by being a reseller.
- Prices are recomputed on the server from the catalogue at the moment of ordering: catalogue price less the tier discount, GST per line. Nothing the browser sends about money is used. Tier changes affect later orders only (each order stores the discount it was priced at).
- Orderable: active Microsoft variants of type CSP or annual/monthly subscription with a price. Anything else is not sold here.
- Credit: the ledger sums to what the reseller owes. An order that would exceed the limit is refused; the check and the charge happen in one transaction with the reseller row locked.
- Ordering for a customer needs their recorded Microsoft agreement.
- A reseller can withdraw an order only while it is still Placed; cancelling reverses the charge once.
- Marking Provisioned needs a subscription ID on every line. Provisioned and Cancelled are final.
- Every reseller page and action resolves the reseller from the signed-in user's company and looks customers and orders up within that reseller.

**Capabilities.** `resellers.read` (see everything), `resellers.write` (move orders), `resellers.approve` (decide, tier, credit, ledger, tiers). Director: read+approve. Sales manager and Operations: read+write. Accounts: all three. Admin: all.

**Not built yet (later phases).** Partner Center, Ingram Micro and Savex API connections (see below), automatic subscription sync, online payment of the balance, scheduled renewal-reminder emails. A starting tier called Standard (0%) is created by a content migration; set real tiers in Admin, Resellers.

**Verification.** `BASE=http://localhost:3101 node scripts/verify/reseller.mjs` drives the whole flow against a local server (18 checks).

## Complete panel (second pass)

Added on top of Phase 1:

- **Invoices (uploaded by hand, never generated).** Raise the invoice in your accounting software, then on the order page enter its number, date and total including GST and attach the PDF (Reseller orders, open the order, Invoices). The reseller sees it under Invoices and on the order, can download it, and is emailed. The file is a private document owned by the reseller's company; no other reseller can open it. Staff can remove a wrong invoice (the file is kept on record) and upload a corrected one. Uploading and removing needs `resellers.approve`.
- **Renewals** (`/partner/renewals`): provisioned subscriptions by renewal date with 30-day and overdue badges.
- **Change requests:** a reseller asks to reduce seats, cancel or renew a provisioned line; staff answer under Reseller orders, Change requests, and the reseller is emailed. Adding seats is a new order.
- **Customers:** edit and archive (blocked while orders are in progress; the tenant domain cannot change).
- **Reports** (`/partner/reports`), **Account** (terms, contact, team). Ordering, changes and customer edits need the company's `orders.act` right (company admin, procurement, finance); viewers and IT can look but not spend credit.
- **Margin:** staff record cost per seat on each order and see margin excluding GST. Never shown to the reseller.

### Ingram Micro and Savex

Neither is connected by API (confirmed: both are web portals only), so there is no live link and none is faked. Instead each order carries a **fulfilment channel** (Partner Center, Ingram Micro, Savex or undecided) and the channel's own order number. Staff work between the panel and the distributor's portal using:
- a **to-do sheet** (CSV) of orders still to place, per channel (`/admin/reseller-orders/export?channel=INGRAM`);
- an **import** page that takes a pasted sheet of results (distributor order number, status, subscription ID, renewal date), applies each order independently, reports every row that could not be applied, and emails the reseller on each change. A result that arrives already Provisioned passes through Submitted first.

If either distributor later offers an API, the single place to add it is `src/lib/reseller/service.ts` (`moveOrder` / `updateChannel`); the data model already holds the channel, channel order number and cost.

## Onboarding, messages and email (third pass)

**Onboarding.** `/partner/apply` is a public page explaining the steps. A visitor creates an account (the register page now returns them to where they were heading) and completes `/partner/onboarding`: business details (GSTIN, PAN, address, years in business, partner ID, expected volume, a note), document uploads (GST certificate and PAN card required; cancelled cheque, incorporation and Microsoft partner certificate optional), and acceptance of the reseller terms. It saves as a **draft** as they go and cannot be submitted until the required items are present. Registration facts are written to the company record, not copied. Staff review everything on the reseller page, mark each document as checked, and can **ask for more information** (emailed; the applicant edits and resubmits), approve with a tier and credit limit, or reject. Applicants with a draft or an information request are always sent back to onboarding rather than the portal.

**Invitations.** Admin, Resellers, Invite a reseller emails a personal link (valid 14 days, single use, bound to the invited email address). They register or sign in, accept, and arrive with a draft carrying the tier and credit limit staff chose. Approval is still a person's decision.

**Order conversation.** Resellers and staff can message each other on any order; each message is emailed to the other side (staff are notified internally).

**Email on every update.** The reseller contact and the person who placed the order are emailed, from one place (`src/lib/reseller/notify.ts`), for: order placed, every status change (submitted, provisioned, needs attention, cancelled), an invoice added or withdrawn, a staff message, subscription details corrected, a change request received, answered or declined, an order withdrawn, a payment or ledger adjustment, and each onboarding step (received, more information needed, approved, rejected, suspended, reinstated, invitation). Channel, distributor order number and cost are staff-only and never emailed.

**Also added:** the reseller's own PO/reference on each order, "order the same again", CSV downloads of orders and statement, and a dashboard with renewals due in 30 days, open requests and a needs-attention banner.

## International resellers and fuller onboarding (fourth pass)

**Country first.** Onboarding opens by asking where the business is registered. That one answer sets the labels (GSTIN in India; TRN in the UAE; VAT number in the UK and EU; EIN, ABN and so on elsewhere), the documents required, and the starting billing currency. India: GST certificate and PAN. Elsewhere: company registration or trade licence and the signatory's ID, plus a tax registration certificate if a tax number is given. India's GSTIN and PAN are checked for shape; other tax numbers are only checked for plausibility.

**More detail collected.** Entity type, trading name, registration number, date of incorporation, years in business, employees, turnover band, website; registered and billing addresses; main, finance and technical contacts and an authorised signatory (name and title); customer segments, regions served, other brands resold, Microsoft partner ID, current and expected seats, how they heard of us; one or two trade references; the credit and payment terms they would like; and three declarations (terms, sanctions and anti-bribery, data use). Staff see all of it on the review page. A draft can be saved part-way; submitting checks what is missing and says so in plain words.

**Currency and tax follow the site's existing rules** (lib/currency.ts, lib/quote-currency.ts):
- A reseller is billed in INR, or in USD or AED, and only if an administrator has set a rate for it under Admin, Settings. No rate means the currency is not offered. EUR, GBP and others are not offered because the site has no rate fields for them; adding one is a settings and schema change.
- INR means Indian GST at the catalogue rate on each line. Any other currency is an export of services: no Indian GST, and the reseller accounts for any local tax. The tax mode is derived from the currency, never set separately.
- Prices are converted from the rupee catalogue at the administrator's rate when the order is placed; the rate is stored on the order, so a later change of rate never alters an order already placed. Tier discounts apply after conversion.
- Credit limit, statement, ledger, invoices, reports, CSVs and emails are all in the reseller's billing currency. The currency cannot be changed once the reseller has orders or a statement.
- Staff enter their cost per seat in rupees (what is paid to the distributor), and margin is shown in rupees, with the sale converted at that order's stored rate.
- Customers carry their own country and tax ID.

**Business points to settle.** The catalogue is the Indian price list; Microsoft's regional price lists differ, so a dollar or dirham price converted from rupees may not match what a customer in that country would pay elsewhere. A reseller outside India also needs Microsoft to permit that sale and region. Both are decisions for you, not for this panel.
