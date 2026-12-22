# MAD Beauty frontend fixes and review handoff

The frontend now handles the highest-risk failures reproduced in the original audit. Split refunds clear the correct credit, cancellation policies apply to the remaining balance, locked vouchers expire, visits must fit opening hours, and unpaid bookings no longer display a confirmation.

All changes run in the browser with simulated data. No live payment, messaging, POS, or analytics service was connected. The final run passed 43 automated tests, TypeScript, and ESLint.

## Scope and evidence

The baseline is [BRIEF-AUDIT.md](BRIEF-AUDIT.md), based on the December 10, 2026 Developer Briefer v1.0. Its findings describe the app **before** these changes. The audit covered 99 rows, including 42 partial and two missing requirements. The table below maps those 44 rows to implementation work and representative Chrome checks. It does not reclassify all 99 rows as passed.

Browser checks used isolated profiles, sample records, and controlled clocks for time-dependent cases. Some checks started from prepared records to reproduce uncommon states. The browser runs were one-off checks. The nine new regression tests in [audit.test.ts](../tests/audit.test.ts) run with the project test suite.

## Changes and browser results

| Audit IDs | Change | Observed in Chrome |
|---|---|---|
| 41, 40 | Track credit by booking and apply refunds, deductions, and cancellation outcomes to the remaining amount. | Two ₱100 refunds against ₱200 of credit left ₱0. A late cancellation after a ₱100 refund on ₱540 forfeited ₱440. |
| 50 | Enforce expiry during validation, approval, and receipt submission. Show deadlines and allow release. | A locked voucher expired when the clock advanced. Reception could release a lock. Automated tests also cover pending approval and prevent duplicate point returns. |
| 38, 95 | Guard the confirmation route by booking status. Check the end of each service against lounge hours. | An unpaid booking showed the payment path. A confirmed visit showed its reference, reminders, receipt, calendar download, and move action. A 90-minute service had no slot in a shortened opening window. |
| 11, 12, 13, 29, 30 | Show fee and channel details on the calendar, summarize counter bookings, support walk-in fee decisions, and connect staff completion to customer and receipt history. | Checked the reception summary, waiver request, fee link, customer history, staff check-in, and linked completion. Undoing a check-in and a no-show left zero active events and two visible reversals in Tracking. |
| 10, 15, 24 | Use neutral app metadata, expand Filipino text and validation, and clarify rewards and voucher eligibility. | Checked Filipino booking, visits, wallet, and a validation error. Checked earning information and the verified-member voucher path. A native-language review remains open. |
| 17, 19, 21, 64, 96 | Support pending registration, code verification, email correction, consent records, page-specific messaging preferences, and timing from email entry to member QR. | Corrected a pending email, verified the saved profile, and reached the member QR. Checked timing events and separate Messenger choices for different lounges. |
| 27, 28, 37 | Distinguish automatic and named staff, show overlapping service times and savings, group available slots, and itemize checkout. | Checked staff choices, simultaneous service timelines, dayparts, cutoff, estimate, fee, and remaining balance. |
| 46, 73, 74, 83 | Simulate channel failures, fallback, delivery, bounce, open, click, and cost records. Separate provider opens from in-app reads. | Failed push and opted-in Messenger produced one SMS after five minutes. Checked 24-hour and two-hour reminders, channel rates, and segment cost. Opening the inbox did not create a provider open. |
| 52, 53, 69, 77 | Record the redemption actor, receipt, and lounge. Reconcile daily exceptions and count shared fees once. | Checked daily matching, validator details, and the reconciliation CSV. A ₱50 refund reduced a shared ₱540 fee to ₱490 once. |
| 58, 59, 60, 71, 72, 78, 79 | Add a launch date, first-90-day reporting, baseline comparisons, booking duration, fee conversion, source breakdowns, and weekly rates. | Checked target calculations, source categories, and lounge and service breakdowns using controlled dates and sample transactions. These checks validate calculations only. |
| 81, 82, 92 | Use transaction dates, historical balances, point origins, and the settlement rate recorded at redemption. | December earnings left November’s closing balance at 2,453 points. A ₱0.75 redemption rate stayed unchanged after the configured rate increased to ₱1.50. |
| 84 | Record attempt-level payment events, registration milestones, source attribution, installation, and reversals. | A failed Maya payment and retry produced separate start events. Checked campaign attribution, sign-out, a synthetic install event, and simulated push permission. |
| 86, 87, 89, 94 | Configure cancellation and absence outcomes, gross or net points, provider fees, and settlement delay. Save the terms applied to each new transaction. | Checked automatic late refunds. A ₱1,200 bill less ₱100 earned 55 points net or 60 gross. A simulated 2.5% fee on ₱540 recorded ₱13.50 and a two-day settlement date. |

## Decisions that need confirmation

These choices keep the demo usable while the brief leaves alternatives open.

- **Fees and points.** Walk-ins default to no fee. Points default to the net bill. Standalone POS earnings remain available. Confirm walk-in exceptions, mixed-service fee calculations, and standalone sales with MAD Beauty.
- **Vouchers and settlement.** A lock does not extend the deadline. The default cross-lounge rate is ₱0.50 per point. Mija Studio is a placeholder sponsor for welcome points. Confirm the sponsor, approval threshold, receipt reuse, and settlement policy.
- **Messaging.** The two-hour reminder follows the page 13 matrix and omits email. The 24-hour reminder includes email. Confirm the intended Messenger sequence and when the SMS waiting period starts.
- **Reports.** Weekly no-show and late-cancellation rates use visits that reached confirmed status. Shared fees count once under the first staff member. The launch date and baseline are demo inputs. Confirm the denominators and attribution before using the figures for business decisions.
- **Provider terms.** Asbir Pay pricing and settlement delay start unset. The values in the browser checks are examples. Older demo records can lack timestamps or provider terms, so historical reports can be incomplete.

## Reproduce the verification

Run these commands from the project root with dependencies installed.

```sh
npm test
npx tsc --noEmit
npx eslint src tests
npm run dev
```

The recorded results were 43 of 43 tests passed, zero TypeScript diagnostics, and zero lint diagnostics. The original suite had 34 tests. A production build was outside this verification run.

Open the local URL printed by Next.js in a fresh browser profile. Start with the first three table rows, then compare the same transactions across the customer, reception, and admin views. Use sample data only. Check that changing a rate after a transaction leaves the earlier record unchanged.

For code review, start with [booking and money rules](../src/lib/demo/rules.ts), [state and persistence](../src/lib/demo/store.ts), [message simulation](../src/lib/demo/messages.ts), [report calculations](../src/lib/demo/reports.ts), and [record definitions](../src/lib/demo/types.ts). The role-specific screens are under `src/components/customer`, `desk`, `staff`, and `admin`.

## Remaining verification

- **Device and human checks (7, 14, 23, 97–99).** Clinical approval, physical camera scanning, OS installation and push, realistic registration and booking speed, and a complete pass through manager service, shift, and pairing edits remain open. Synthetic browser events do not establish device support.
- **Backend dependencies (9, 42–44, 47, 56, 65).** Authenticated role isolation, concurrent writes, payment callbacks, merchant statements, real delivery and latency, background jobs, and production domain and mail setup still require integration work.
- **Product and clinical review.** The privacy notice is a preview. MAD Beauty and the clinical owner still need to approve consent, medical wording, retention, and role visibility. The demo cannot establish actual 90-day outcomes.
- **Deferred scope (45, 54, 57).** The original Phase 2 and out-of-scope items remain deferred.

## Request for Claude

Review the current source against the original brief and audit. Reproduce the high-risk cases first. For each remaining discrepancy, include the audit ID, file and line, reproduction steps, expected result, and observed result. Separate frontend defects from unresolved business decisions, physical-device checks, and backend dependencies. Keep all verification simulated.
