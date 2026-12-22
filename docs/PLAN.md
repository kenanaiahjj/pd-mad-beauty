# MAD Beauty: tech stack and build plan

Draft v0.1 · 2026-12-22 · based on *MAD Beauty Developer Briefer v1.0* (10 Dec 2026)

Status: **proposed**. Nothing is scaffolded yet. Items marked ⚠ depend on answers we don't have.

---

## 1. What we're building, in one paragraph

One web app serving four audiences: customers (installable PWA: email OTP sign-up, MAD Points wallet, member QR, vouchers, booking, reservation-fee checkout), receptionists (cross-lounge day calendar, walk-ins, counter registration, credit points, validate vouchers), staff (phone "my schedule"), and managers (services, schedules, allowed pairs, fee rules, refunds, clinical approvals, reconciliation and reports). Three lounges share one database, one points balance and one Asbir Pay merchant account. Full payment stays on the existing POS. Nothing integrates with it; the receipt number is the link.

## 2. Recommended stack

> **Provisional (2026-12-22).** We don't yet know whether the Asbir squad has a house stack. These choices hold for planning but get re-checked against the squad's stack before week 1. Most of section 3 (availability engine, points ledger, vouchers, webhooks, clinical data) is stack-independent and carries over to any Postgres-backed stack.

| Layer | Choice | Why |
|---|---|---|
| App | **Next.js (App Router) + TypeScript**, one app | One codebase for PWA + desk + staff + manager via route groups. Same stack as Asbir Handoff, so the Asbir squad isn't learning something new. |
| UI | **Tailwind v4 + shadcn/ui** | Fast to build dense counter screens and a polished customer PWA. Lounge brand (name, logo, colours) comes from a `brands` table → CSS variables, so the Asia's Lashes 2027 rebrand is a data change. |
| Visual style | Close to the Lovi app, in light pink. See [DESIGN.md](DESIGN.md) | One set of tokens for the customer app and the shadcn dashboards. |
| Database | **Postgres on Supabase**, Singapore region (`ap-southeast-1`) | Relational data with hard integrity needs (double-booking, unique receipts, single-use vouchers). Close to PH users. Matches Handoff. |
| ORM / migrations | **Drizzle** | Typed SQL, plain migrations, and it allows raw Postgres features we need (exclusion constraints, ranges). |
| Auth | **Supabase Auth, email OTP (6-digit), passwordless** for customers. Staff/managers on the same auth with a role claim. | Matches the brief exactly: email + 6-digit code, no passwords, no SMS. ⚠ The brief's "5 tries / resend after 30 s / valid 10 min" rules: Supabase covers expiry and rate limits. If the exact retry rules matter we wrap our own OTP table and only use Supabase for sessions. |
| Hosting | **Vercel**, Singapore functions region (`sin1`) | Preview deploys per PR, cron/schedules and durable workflows on the same platform. |
| Background jobs | **Vercel Workflows** (durable, can sleep) + **Vercel Schedules** | Reminder at T-24h / T-2h, push → Messenger → SMS fallback after 5 min, slot-hold expiry, voucher expiry (24h), points expiry (12 months), nightly reconciliation. All of these are "wait, then do" jobs. |
| PWA | **Serwist** service worker + web app manifest + **Web Push (VAPID)** | Add-to-home-screen prompt after first booking, push notifications. Note: iOS only allows push for PWAs installed to the home screen (iOS 16.4+), so the install prompt matters. |
| i18n | **next-intl**, `en` + `fil` | Cebuano templates slot in later (phase 2). |
| Email | **Resend + React Email** (recommendation) ⚠ | Delivery, bounce, open and click webhooks the brief requires. Brief says provider is chosen with the Asbir squad; Postmark is the alternative. |
| SMS | **Semaphore** (PH gateway) | As suggested in the brief, fallback only, ~₱0.56 per message. Sender name registration takes days, so start early. |
| Messenger | **Meta Messenger Send API** from each lounge page, utility messages to opted-in users ⚠ | Needs a Meta app, page access and app review. This is the longest lead-time item. Start it in January. |
| Payments | **Asbir Pay**, behind our own `PaymentProvider` interface ⚠ | All nine capabilities are still to confirm. We build against the interface with a sandbox adapter so booking work isn't blocked, then swap in the real adapter. |
| QR | `qrcode` to render; native `BarcodeDetector` with `zxing` fallback to scan on the counter tablet | Member QR and voucher QR. |
| Analytics | **Mixpanel** (group convention: Title Case events, snake_case props) | Money and points events sent **server-side** so they can't be dropped by ad blockers. |
| Errors / logs | **Sentry** + Vercel logs | |
| Tests | **Vitest** for the rule engines, **Playwright** for end-to-end flows | Registration under 30 s and booking under 60 s become automated checks. |

### Alternatives considered

- **Separate apps** (customer PWA vs staff back-office): cleaner bundles but two deploys and duplicated auth. Not worth it at ~1,000 customers. Route groups give the separation.
- **Firebase**: weak fit for the relational integrity rules below.
- **React Native / native apps**: out of scope per the brief.

## 3. The parts that need real engineering

These are where bugs cost money or trust. Each gets its own module with unit tests.

1. **Availability engine.** A slot is bookable only if *every* chosen staff member is free for the whole duration plus each service's buffer, within shifts and outside breaks/days off. "Do these together" only for manager-allowed pairs. Enforce at the database level too: a Postgres **exclusion constraint** on `(staff_id, tstzrange)` for service lines, so two bookings for the same staff and time are impossible even under race conditions.
2. **Slot holds.** A pending-fee booking holds the slot for 10 min. Hold rows have `expires_at`. A scheduled job releases them every minute, and the availability query also ignores expired holds, so a late job never blocks a real customer.
3. **Points ledger.** Append-only `points_ledger` (earn, redeem, expire, reversal, welcome bonus). Balance is computed from it, never edited. `pos_receipt_no` is **unique** on earn entries (brief: one receipt can't credit twice). Only managers can post a correction, which is a new reversing entry, never an edit.
4. **Vouchers (Scenario B).** Single-use, 24-hour codes. Validation is one conditional `UPDATE … WHERE status = 'active' AND expires_at > now()` that locks it at once. Expired vouchers return points through the ledger. Manager approval above ₱500.
5. **Payments + webhooks.** Every payment row carries `lounge_id`, `booking_id`, `amount`. Webhooks are verified, stored raw, and processed idempotently (unique on provider event id). Success confirms the booking with no staff action. Refunds only from the manager view, with a reason.
6. **Clinical data (Lovely Nest drips).** Health answers are **sensitive personal information** under the Philippine Data Privacy Act. Separate table, readable only by clinical roles (enforced in the app and by Postgres row-level security), encrypted at rest, every read logged.
7. **Config, not constants.** Every "Recommendation (to be finalized)" figure (fee amounts, cancel window, earn rate, point value, voucher steps, approval threshold, hold time, expiry) lives in a `settings` table the manager can change, with history.

## 4. Data model (first cut)

`brands` · `lounges` · `users` (+ role) · `customers` (email, verified_at, mobile?, birthday?, consent, marketing_opt_in, allergy_flag, notes) · `staff` · `staff_shifts` / `staff_time_off` · `services` (lounge, duration, buffer, from_price, fee_rule, clinical) · `allowed_pairs` · `bookings` (status, source, fee_required) · `booking_lines` (service, staff, time range) · `holds` · `clinical_forms` · `payments` · `refunds` · `webhook_events` · `points_ledger` · `vouchers` · `rewards` (phase 2, scenario C) · `pos_receipts` · `messages` (channel, status, bounce, open) · `push_subscriptions` · `settings` · `audit_log`.

Booking statuses: `pending_fee`, `pending_clinical_review`, `confirmed`, `checked_in`, `completed`, `cancelled`, `no_show`.

## 5. App surfaces and routes

| Surface | Route group | Screens from the brief |
|---|---|---|
| Customer PWA | `/(customer)` | C01–C10 |
| Receptionist (tablet) | `/desk` | R01–R06 |
| Staff (phone) | `/me` | S01 |
| Manager | `/admin` | M01 + services, schedules, pairs, fee rules, refunds, clinical queue, reports |
| Group admin | `/group` | Not in the brief: overview of the lounges, staff accounts, roles, activity log |
| Webhooks / jobs | `/api/webhooks/*`, workflows | Asbir Pay, email, Messenger, SMS delivery |

## 6. Build phases (suggested; squad starts January 2027)

All screens and rules already exist on sample data ([COVERAGE.md](COVERAGE.md)). The phases below still cover the database, sign-in, server and outside services.

| Phase | Weeks | Scope | Exit check |
|---|---|---|---|
| 0. Foundations | 1–2 | Repo, CI, Vercel + Supabase envs, schema v1, auth + roles, brand/settings tables, i18n shell, design tokens | Staff can sign in with a role; a lounge's brand renders from data |
| 1. Booking core | 3–6 | Services, schedules, availability engine, holds, receptionist calendar + new booking, staff "my schedule", multi-staff + allowed pairs, clinical review queue | All four Part 1 acceptance checks pass as automated tests; booking created in under 60 s |
| 2. PWA + points | 5–9 | Email OTP registration (incl. counter "pending verification"), home, wallet, member QR, customer booking flow, earn points by receipt, vouchers (B), daily reconciliation (M01) | Registration under 30 s; duplicate receipt rejected; unverified can't redeem |
| 3. Fees + messages | 8–11 | Asbir Pay adapter + webhooks + refunds, fee rules, email/push/Messenger/SMS with fallback, reminders, message logging | Payment confirms booking with no staff action; fallback chain verified |
| 4. Pilot | 12–14 | One lounge live, fix, then all three. Mixpanel dashboards for the success metrics | 90-day metric tracking running |

Overlaps are deliberate: phases 1 and 2 share the customer and booking tables.

**Start now, outside the code:** receptionists' 4-week baseline sheet (no-shows, bookings), Meta app + page access for Messenger, Semaphore sender name, the domain, and the Asbir Pay capability questions.

## 7. Decisions needed before week 1

| # | Question | Proposed answer |
|---|---|---|
| 1 | Does the Asbir squad have a house stack that overrides this? | Use the stack above (matches Asbir Handoff) |
| 2 | Asbir Pay: the 9 capability items, plus API docs and a sandbox | Get answers in the first week of January. Build against the adapter interface until then |
| 3 | Email provider | Resend |
| 4 | App domain | One neutral MAD Beauty domain (brief's default) |
| 5 | Redemption at launch | Scenario B vouchers (brief's default) |
| 6 | Who signs off drip wording and the health form | Lovely Nest doctor, before phase 2 ends |
| 7 | Data Privacy Act: privacy notice, consent text, DPO contact | Needed before registration goes live |
| 8 | Counter hardware: tablet model and camera for QR scanning | Any recent iPad/Android tablet with a rear camera |
