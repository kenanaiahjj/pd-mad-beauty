# MAD Beauty brief audit

December 22, 2026 · Developer Briefer v1.0, December 10, 2026 · Frontend simulation

## Summary

The main booking, clinical, points and payment paths work in the demo. Resolve the money and voucher defects before relying on the balances. Two partial refunds can leave spendable credit after a full refund. A locked voucher remains usable after expiry. The app confirmed a service ending 30 minutes after the lounge closed. An unpaid visit can display a confirmation. Daily totals and historical settlement figures can disagree with the underlying transactions.

All 18 appendix screens have implementations. Counts below cover **99 requirement rows**, including separate screen and rule checks. Each row counts once. The field, channel and event registers expand those checks without adding to the totals. A partial screen can have a working core flow. A test can be a browser action, a rule test or an executed calculation. Simulation satisfies a frontend check. Backend dependencies and deferred items are separate from gaps.

| Status | Rows |
|---|---|
| Built and tested | 39 |
| Built, not tested | 6 |
| Partly built | 42 |
| Missing | 2 |
| Needs backend | 7 |
| Phase 2 or out of scope | 3 |

Ran each command once. `npm test` passed 34 of 34 tests. `npx tsc --noEmit` and `npx eslint src tests` exited 0 with no diagnostics. The tests in `tests/rules.test.ts:116–125` cover one full credit reversal. The split reversal below fails. The tracking check at line 258 does not establish coverage of all properties. The claim in `docs/COVERAGE.md` that all financial rules are settings also needs qualification.

**Evidence key.** Plain demo filenames resolve under `src/lib/demo/`. Component paths resolve under `src/components/`. Bare customer screen filenames resolve under `src/components/customer/screens/`. Other paths start at project root. U followed by a number means the test starting at that line of `tests/rules.test.ts`. B numbers identify browser runs below. Unmarked code findings are source traces. Pages refer to the printed brief.

## Gaps in priority order

Each row gives the reproduction path, result and proposed change. Where a path was traced only, the browser log defines the limit of what was exercised. Image-only differences concern content or actions, not styling.

| ID · page | Requirement | Reproduce | Current result and evidence | Suggested fix |
|---|---|---|---|---|
| 41 · 12 | Refund credited fees without leaving extra credit | Early cancel ₱200, refund ₱100 twice as manager | rules.ts:321–335. Node probe left ₱100 credit after full cash return | Track outstanding credit by payment, reverse each returned amount |
| 40 · 12 | Correct remaining fee after partial refund and cancellation or absence | Pay ₱540, refund ₱100, cancel inside 24 h | rules.ts:301–310,340,438, visit.tsx:112. B2. Late cancellation records none on ₱440 left. Lounge refund and no-show also skip partial state | Apply outcome to remaining balance and update deduction, messages and reports |
| 50 · 14–15 | R05 immediate lock, approval, receipt, expiry and recovery | Validate before expiry, advance clock past expiry and submit receipt | desk/voucher-screen.tsx:67–79, rules.ts:555–585,815. B6. Locked codes survive expiry and can be used, no made/expiry times or cancel control | Enforce final deadline, show dates and provide audited release |
| 38 · 12 | C09 truthful confirmation, reference, receipt, reminder times, calendar and move | Open /booked?id= with own unpaid booking ID | booked.tsx:29–56. B2. Pending fee still says See you. No visible reference, 24/2 h schedule or direct move action | Guard status, link to pay or visit, add reference and timing |
| 21 · 7,8 | R03 counter QR, direct entry and pending fallback | Save pending before Send code, inspect otp and customer card | desk/register-screen.tsx:22–32,45–80, rules.ts:694–695. B1. Direct pending save produces no OTP, welcome has points only, redirects without member QR or explicit fix-email action | Create resumable verification, show QR and allow correction |
| 95 · 4,9 | Only real opening hours | Set Mija close to 11 AM in admin/lounges-screen.tsx:65, book 10 AM Classic lash set tomorrow | rules.ts:70–85,107–117,139–147. B8 confirmed a 10 AM–11:30 AM service despite an 11 AM close. Lounge closing time bounds start only | Check end against lounge close on create and move |
| 77 · 19 | Daily paid and to deduct | Part-refund a paid visit and compare card to daily | reports.ts:126–127, rules.ts:340. B7. Partial balances omitted, linked fee repeated across staff | Use remaining amount, separate gross and net, avoid summing duplicated staff fees |
| 92 · 21 | 8. Monthly issuing lounge pays redeeming lounge ₱0.50 per point | Change point value after cross-lounge use, revisit month | rules.ts:600–639. U247, B7. FIFO uses current point value, validation month and skips unassigned welcome lots | Snapshot rate and use date, assign welcome sponsor and record settlement |
| 82 · 14,19 | Monthly points, voucher lifecycle and outstanding | Select prior month after earning or making a manual discount | reports.ts:39–41,52–64. Node probe December ₱1,000 earn changed November outstanding 2,260 to 2,310. A counted as voucher, usage dated at validation | Calculate closing balances, separate scenarios, date actual use |
| 53 · 13–15,19–20 | M01 daily matching, exceptions, counts and export | Open seeded reconciliation and compare to p20 | rules.ts:643–668, admin/reconciliation-screen.tsx:34–53. B6, U174. Six lines ₱950 includes POS-only and pending. Missing separate app, matched and review values, validator, points and fee totals | Separate populations and add requested counts, values and fee breakdown |
| 52 · 14,19 | Redemptions by receptionist, lounge and receipt | Compare export columns to validation event | rules.ts:564,573,663, admin/reconciliation-screen.tsx:34. B6. No validator ID or by-person breakdown | Store actual demo account IDs and show actor totals |
| 46 · 13 | Communication matrix and delivery logging | Send fresh OTP, then compare push-on and Messenger-on bookings in Messages | rules.ts:736–795,823–828. U205,217,266. See matrix. New OTP absent, parallel sends, synthetic opens | Log pre-member attempts, sequence by delivery, separate inbox reads |
| 84 · 18–19 | Exact event timing, names and common properties | Fail then retry Maya, check Tracking, compare counter and staff sources | rules.ts:23–31,247,267,564,736. B1–7 and U258. See event register | Capture each attempt, propagate actor and lounge context and enforce event schemas |
| 96 · 7,13 | Record registration consent and messaging scope | Register and inspect saved customer | types.ts:36–54, start.tsx:86–90, profile.tsx:25–26. B1. Privacy checkbox discarded, Messenger permission global | Record consent version, time and page opt-ins |
| 12 · 5,12 | R02 lookup, multiple lines, staff, together, time, summary and fee link | Book first-time walk-in, see ₱200 due and QR | new-booking.tsx:40,69–120, booking-sheet.tsx:59–63. B3. No line prices, total, verification badge, walk-in waiver choice or send-link action. QR after creation | Add summary, explicit walk-in policy and shareable fee request |
| 30 · 9–11 | R06 complete visit, unique receipt, bill, deduction and preview | Open Add points without check-in, post distinct receipt | desk/points-screen.tsx:69–84, rules.ts:465–481. B5. No voucher breakdown or no-show action here. Sale without visit can also earn | Show bill components, link no-show action, confirm standalone sale policy |
| 58 · 17–18 | First 90 days and baseline comparison | Open Targets and look for cohort boundaries | reports.ts:78–95, admin/reports-screen.tsx:85. B7. No launch anchor or baseline input | Add launch date, baseline and common observation end |
| 60 · 17 | No-shows below 5% and half baseline | Compare confirmed list with Targets | reports.ts:80,97. B7. Only completed plus missed denominator, no before/after fees | Persist confirmation history and compare fee cohorts |
| 72 · 18 | Fees paid per prompt 80% | Make a desk booking without opening payment | reports.ts:88,109. B7. Any paid row over fee-bearing bookings, including unopened checkout | Track prompts and count fully covered fees |
| 69 · 17 | Unmatched redemptions zero | Compare to seeded used vouchers without matching receipts | reports.ts:106. B7. Counts unresolved exceptions over 30 days including POS-only and pending, drops resolved mismatches | Count missing POS matches separately from follow-up work |
| 15 · 6,21 | English and Filipino | Switch to Filipino, open Book and Visits | profile.tsx:60, book.tsx:74–75,252, booking-status.tsx:4, messages.ts:6–55. B8. Clinical review badge, statuses and some feedback remain English | Localize remaining status and validation strings |
| 59 · 17 | Online share 30% | Book a future visit and inspect share | reports.ts:79,96. B7. PWA/all by visit date includes future dates | Use creation timestamps within period |
| 64 · 17 | Median email entry to QR under 30 s | Pause entering email then compare seconds_total | start.tsx:57,89, desk/register-screen.tsx:27, reports.ts:84–86,101. B1. PWA starts at send, ends before QR. Direct pending saves can count | Time input to visible QR, separate pending |
| 73 · 18 | Delivery ≥95% by channel, email bounces below 2% | Compare failed push-off and bounce rows | reports.ts:69–74,110. B7. Delivered plus opened over records includes disabled push. Email target 98% substitutes for bounce rate | Measure actual attempts and separate bounce KPI |
| 78 · 19 | Weekly no-show and late rates by lounge and service | Expire a hold and compare current week | reports.ts:15–29. B7. All visits including expired holds denominator for both | Use agreed eligible denominators and separate unpaid releases |
| 79 · 19 | Weekly online versus reception | Create staff booking in week | reports.ts:30–31. B7. Staff counted as reception | Break out all three sources |
| 81 · 19 | Monthly collected, forfeited, refunded per lounge | Compare transaction dates with scheduled day | reports.ts:43–50. B7. Payment and refund dates, forfeiture by scheduled day and current status | Record forfeiture timestamp and reconcile provider totals |
| 83 · 19 | Monthly delivery and cost by channel | Change SMS cost then inspect prior month | reports.ts:65–73. B7. SMS count times current rate, all other costs forced to zero | Store send-time price and segments, mark unknown tariffs |
| 86 · 21 | 2. Configurable 24 h window and forfeit | Open Rules and pairs | rules.ts:287,307,438, types.ts:171. B2. Window editable, loss policy fixed | Separate late and missed outcome settings |
| 87 · 21 | 3. Early credit default, refund on request configurable | Inspect early outcome options | rules.ts:303–306,321. U102,116. Fixed default | Expose default and permitted refund routes |
| 89 · 21 | 5. Configurable net POS bill, fee counted once | Open Rules then Add points | desk/points-screen.tsx:81–84, rules.ts:478. B5. Manual instruction only, no basis setting | Add versioned basis and corresponding entry guidance |
| 94 · 21 | 10. Asbir Pay fee and settlement settings | Inspect Rules and pairs | types.ts:171–187, admin/rules-screen.tsx:16–21. B8. No fields, commercial values unknown | Add unset provider terms with effective date |
| 10 · 3,4 | Rebrand by changing one record | Rename Asia’s Lashes and inspect page metadata | seed.ts:26–30, home.tsx:66, calendar.tsx:152. B8. src/app/layout.tsx:6 still names all lounges in metadata | Derive description from brand records or omit names |
| 11 · 5 | R01 shared calendar, filters, dashed holds, linked IDs, card actions | Compare paid Grace and walk-in on day grid before opening | calendar.tsx:21–45,139–152,198–210, booking-sheet.tsx:51–79. B3. Grid shows status but lacks paid and walk-in annotations on blocks | Surface channel and fee state on blocks |
| 13 · 6 | S01 day, linked staff, allergies, notes, unpaid, own completion | Open Joy’s schedule and inspect navigation | staff/day-screen.tsx:31–49, staff/shell.tsx:18–22. B4–5. Date strip and inline notes, no week overview, Clients, Alerts or Profile destinations shown in image | Confirm secondary destinations or add them |
| 17 · 7 | C01 email, six digits, paste, validity, resend and slow hint, returning entry | Send code and inspect screen | start.tsx:52–81,162–182. B1. Timer and delayed hint present, no visible ten-minute validity in code step | Show expiry and existing-account guidance |
| 19 · 7 | C02 required name and privacy, optional birthday, mobile and marketing | Open details after new code | start.tsx:85–92,145–160. B1. Controls work, no linked privacy notice or SMS explanation here, birthday requires year | Link notice, explain mobile use, confirm birth year need |
| 24 · 8 | C03 balance, member QR, next visit, three tiles, rebook and voucher prompt | Open Bea’s home | home.tsx:30–67, customer/member-card.tsx:24–35. B1–2. Missing verified badge, earn-rate guidance and points conversion prompt on home | Add verification and wallet guidance |
| 27 · 9 | C06 staff per line, together, time saved and availability preview | Choose lash and gel together | book.tsx:84–102,155–181. B2. Named choices and savings work, no Any available choice, per-person next slot or timeline | Add automatic assignment option and line timeline |
| 28 · 9 | C07 common times and fee notice | Choose Volume lash set and a provider | book.tsx:114–140. B2. Valid slots and fee shown, no grouped dayparts or cancellation window here | Show free-change cutoff and group times |
| 29 · 10 | R04 QR/email lookup, customer card, notes, allergy, visits, voucher actions | Open returning member and compare Visits to Wallet | desk/customers-screen.tsx:52–121. B1,5. History lacks receipt and points deltas from image | Join visit rows to sales and show credits |
| 37 · 12 | C08 methods, timer, policy, service estimate and balance | Reach checkout for ₱1,800 lashes | pay.tsx:45–76. B2. No estimated total, remaining POS amount or assigned staff | Show estimate, staff and ₱1,260 remaining with ₱540 fee |
| 71 · 18 | Receptionist booking median under 60 s | Compare staff and desk Booking Created events | reports.ts:108, new-booking.tsx:24,116. B3. Includes staff durations, excludes zero | Filter receptionist and time through success |
| 74 · 18 | Reminder opens 60% push/Messenger, 40% email | Read an inbox entry then compare tracking | reports.ts:90–92,111–112. B7. Push and Messenger pooled. Inbox read treated as push open | Split channel metrics and provider opens |

## Full requirement table

### Browser evidence

Tested the running app at `http://localhost:3000` in fresh, isolated Chrome contexts. Blocked external page requests and service workers. Hid the Next.js development badge when it intercepted phone controls. Inspected rendered content, disabled controls, routes and localStorage changes. Used 390 × 900 for customer and staff, 820 × 900 and 1440 × 900 for reception, manager and group views. The initial 34 route and width combinations had no document-level horizontal overflow. Nested scrolling and physical touch behavior were not exhaustively checked.

- **B1 Registration.** Opened the counter QR destination `/start?from=counter`, sent a code, filled six digits, entered name and required consent only, reached Welcome with 50 points. Signed back in as Bea. In a separate run five wrong entries locked verification. Advanced browser time, resent and tried the expired code. At reception tested direct verified entry and slow save. Slow Test had no OTP or Registration Started event, earned 150 on ₱3,000 to reach 200 and booked a pending-fee walk-in. A separate pending profile verified successfully after requesting a fresh code from the desk card.
- **B2 Customer.** Picked lash and gel, attempted a third, booked together in 90 minutes and separately in 160. Failed Maya, retried successfully, refunded ₱100 of ₱540 from Fees, read the updated receipt and cancelled late. Tracking showed fee_outcome none. Rebooked the same service with Mika, paid GCash, moved to 11 AM, cancelled early and observed ₱540 credit. Separate fully paid late cancellation forfeited ₱540. Left checkout unpaid, advanced 11 minutes and saw release. Directly opening the confirmation route before payment showed “See you Wednesday” while status remained pending_fee. This did not change the stored status.
- **B3 Desk.** Created Brow shaping bookings via Walk-in, Phone, Messenger and staff New booking. Checked stored origins. Confirmed three sequential services for Bea with Joy, Carla and Ella. Checked Ana in. In another context advanced two hours, marked Ana absent and saw No-show. Cancelled Grace’s paid visit as lounge, saw ₱540 refunded. Submitted a full manager refund with reason and checked Refund Issued.
- **B4 Clinical.** Stylist Joy saw the denial at `/me/clinical`. Booked Hydration drip, answered five questions, consented, paid by QR Ph and saw pending review. Switched preview to nurse Ana, viewed answers, cleared and checked confirmed state. Declined a seeded drip with a reason and observed Clinical Review Completed and Refund Issued. U179 covers a missing counter form.
- **B5 Points.** Marked Joy’s linked service done. Found Tess at reception, tried 004013 and saw duplicate rejection. Submitted AUD22 for ₱1,000, then corrected to ₱800 in manager Posted sales. Result was 40 points. Separate in-memory probe using seed and rules with Nina reproduced the two-refund defect. After the two ₱100 refunds, paidLeft was zero and credit was ₱100.
- **B6 Redemption.** Made and typed a ₱50 voucher, locked and used it. Approved seeded ₱600. In another profile set threshold ₱49, made ₱50, validated, approved, used AUD99, entered matching POS line, saw Matched and rejected reuse. Reissued Grace’s locked code in Follow up. Set validity to 0.01 hours and advanced browser time beyond expiry. Active status became expired, locked still accepted AUD99. For A requested 120 points, entered four digits in customer view, approved as manager and finished with AUD33.
- **B7 Reports.** Opened Daily, Weekly, Monthly, Targets and Tracking, compared counts and traced formulas. Added a December sale in an isolated in-memory seed to check November outstanding. Reviewed preloaded missing, extra, amount mismatch, waiting and matched lines. Opened a new inbox item and checked unread state cleared.
- **B8 Settings and roles.** Inspected manager rules, services, staff, messages, brands and group overview, roles, team and activity. Changed approval and validity in isolated contexts. Changed Mija closing time to 11 AM and confirmed a 90-minute lash set starting at 10 AM. Switched to Filipino and reopened Book. Reviewed sample access and log tests. No actual invitations or external calls.

### Requirements and acceptance checks

| ID | Page | Requirement | Status | Evidence and test |
|---|---|---|---|---|
| 1 | 4,6 | All staff free for full lines, shifts, breaks, days off and 5–10 min buffers | Built and tested | rules.ts:70–114, admin/services-screen.tsx:65, admin/staff-screen.tsx:52–72. U24,32,286 and B2 |
| 2 | 4,6 | Allowed pairs only, different staff, move all lines | Built and tested | rules.ts:51–59,180–196,342–400. U41,127,299,316 and B2 |
| 3 | 4,9,21 | Two online, larger at desk | Built and tested | book.tsx:74–84, rules.ts:184, new-booking.tsx:86. B2 two, B3 desk. Third online selection blocked, desk confirmed three lines |
| 4 | 4–6 | PWA, reception phone, Messenger enquiry, walk-in and staff creation | Built and tested | rules.ts:180–225, new-booking.tsx:69–120. B2–3 checked stored via |
| 5 | 4–6 | Pending fee/review, confirmed, checked in, completed, cancelled, no-show | Built and tested | booking-status.tsx:4–12, rules.ts:204,258,298,428,437,474. B2–5 |
| 6 | 4,6 | Consent and clinical gate including counter form, clearance and decline | Built and tested | rules.ts:194,233–238,259,270–284,425. B4 and U80,93,179. Counter can reserve before form |
| 7 | 4 | No whitening claims, clinical approval | Built, not tested | staff/clinical-screen.tsx:44–54. B4 and source search found no such claim. Doctor sign-off outstanding |
| 8 | 4 | Only clinical staff screens show stored answers | Built and tested | staff/clinical-screen.tsx:19–20,46–47, log.ts:21–40. B4 and accounts suite. Other roles see status |
| 9 | 4 | Enforce account, lounge and clinical access | Needs backend | accounts.ts:53–94, store.ts:16–34. B4 preview role picker, no authenticated boundary |
| 10 | 3,4 | Rebrand by changing one record | Partly built | seed.ts:26–30, home.tsx:66, calendar.tsx:152. B8. src/app/layout.tsx:6 still names all lounges in metadata |
| 11 | 5 | R01 shared calendar, filters, dashed holds, linked IDs, card actions | Partly built | calendar.tsx:21–45,139–152,198–210, booking-sheet.tsx:51–79. B3. Grid shows status but lacks paid and walk-in annotations on blocks |
| 12 | 5,12 | R02 lookup, multiple lines, staff, together, time, summary and fee link | Partly built | new-booking.tsx:40,69–120, booking-sheet.tsx:59–63. B3. No line prices, total, verification badge, walk-in waiver choice or send-link action. QR after creation |
| 13 | 6 | S01 day, linked staff, allergies, notes, unpaid, own completion | Partly built | staff/day-screen.tsx:31–49, staff/shell.tsx:18–22. B4–5. Date strip and inline notes, no week overview, Clients, Alerts or Profile destinations shown in image |
| 14 | 6 | Installable PWA, prompt install and push after booking | Built, not tested | src/app/manifest.ts:3–11, booked.tsx:54, customer/install-prompt.tsx:14–78. B2 saw Add. Native install and permission untried |
| 15 | 6,21 | English and Filipino | Partly built | profile.tsx:60, book.tsx:74–75,252, booking-status.tsx:4, messages.ts:6–55. B8. Clinical review badge, statuses and some feedback remain English |
| 16 | 6 | Upcoming, past, move, cancel and same-staff rebook shortcut | Built and tested | visits.tsx:16–20, book.tsx:38–47, visit.tsx:54–57,96–125. B2 returned Mika and same service |
| 17 | 7 | C01 email, six digits, paste, validity, resend and slow hint, returning entry | Partly built | start.tsx:52–81,162–182. B1. Timer and delayed hint present, no visible ten-minute validity in code step |
| 18 | 7 | 10 min, 30 s resend, five tries, no passwords or SMS OTP | Built and tested | rules.ts:700–731. B1 and U190, start.tsx:163–170. Code filled in one operation, device autofill untried |
| 19 | 7 | C02 required name and privacy, optional birthday, mobile and marketing | Partly built | start.tsx:85–92,145–160. B1. Controls work, no linked privacy notice or SMS explanation here, birthday requires year |
| 20 | 7,8 | Verified completion gives QR and welcome points, returning code reuses account | Built and tested | welcome.tsx:23, rules.ts:683–696, start.tsx:65–75. B1 |
| 21 | 7,8 | R03 counter QR, direct entry and pending fallback | Partly built | desk/register-screen.tsx:22–32,45–80, rules.ts:694–695. B1. Direct pending save produces no OTP, welcome has points only, redirects without member QR or explicit fix-email action |
| 22 | 7,11 | Unverified can book and earn, cannot make or redeem points | Built and tested | rules.ts:182,465,503,527. B1 pending earned and booked. U145. Validation trusts issuance, no recheck on R05 |
| 23 | 7,10 | Scan to member QR under 30 seconds | Built, not tested | start.tsx:57,89. B1 opened QR destination only. No physical timing |
| 24 | 8 | C03 balance, member QR, next visit, three tiles, rebook and voucher prompt | Partly built | home.tsx:30–67, customer/member-card.tsx:24–35. B1–2. Missing verified badge, earn-rate guidance and points conversion prompt on home |
| 25 | 8,11 | C04 shared balance and history, receipt numbers, large QR, active voucher | Built and tested | wallet.tsx:25–63, rules.ts:451. B6 saw Mija and Asia receipts together and new code |
| 26 | 9 | C05 lounge and service selection, from price, total and review warning | Built and tested | book.tsx:74–84,230–281. B2,4 selected two and saw drip badge |
| 27 | 9 | C06 staff per line, together, time saved and availability preview | Partly built | book.tsx:84–102,155–181. B2. Named choices and savings work, no Any available choice, per-person next slot or timeline |
| 28 | 9 | C07 common times and fee notice | Partly built | book.tsx:114–140. B2. Valid slots and fee shown, no grouped dayparts or cancellation window here |
| 29 | 10 | R04 QR/email lookup, customer card, notes, allergy, visits, voucher actions | Partly built | desk/customers-screen.tsx:52–121. B1,5. History lacks receipt and points deltas from image |
| 30 | 9–11 | R06 complete visit, unique receipt, bill, deduction and preview | Partly built | desk/points-screen.tsx:69–84, rules.ts:465–481. B5. No voucher breakdown or no-show action here. Sale without visit can also earn |
| 31 | 10–11 | Global duplicate earn rejection and manager correction | Built and tested | rules.ts:457,469,486–497, admin/customers-screen.tsx:50–65. B5 and U134. Corrected number reserved, old number released |
| 32 | 9 | Expiry after 12 months of inactivity | Built and tested | rules.ts:798–811. U228. Last earn or completed visit or join, whichever is latest |
| 33 | 11–12 | GCash, Maya, QR Ph fee only, success auto-confirms except review. Tag paid and failed with lounge, booking, amount | Built and tested | rules.ts:241–267. B2,4 and U59. Simulated only |
| 34 | 4,6,11 | Failed and abandoned holds release in ten minutes | Built and tested | rules.ts:68,209,762–767. B2 and U69 |
| 35 | 11 | Reception deduction and email plus in-app receipt | Built and tested | booking-sheet.tsx:57, rules.ts:261,340, messages.ts:22, visit.tsx:78–84. B2–3 saw payment records and receipt |
| 36 | 11–12 | Manual refunds manager only, reason, partial/full receipt updates | Built and tested | admin/fees-screen.tsx:51–66, rules.ts:315–336, visit.tsx:84. B2–3, U116. Automatic exceptions below |
| 37 | 12 | C08 methods, timer, policy, service estimate and balance | Partly built | pay.tsx:45–76. B2. No estimated total, remaining POS amount or assigned staff |
| 38 | 12 | C09 truthful confirmation, reference, receipt, reminder times, calendar and move | Partly built | booked.tsx:29–56. B2. Pending fee still says See you. No visible reference, 24/2 h schedule or direct move action |
| 39 | 12 | Normal early credit, free move, late forfeit, lounge full refund, no-show | Built and tested | rules.ts:287–312,342,433–440. B2–3, U102,328. Applies to fully paid bookings |
| 40 | 12 | Correct remaining fee after partial refund and cancellation or absence | Partly built | rules.ts:301–310,340,438, visit.tsx:112. B2. Late cancellation records none on ₱440 left. Lounge refund and no-show also skip partial state |
| 41 | 12 | Refund credited fees without leaving extra credit | Partly built | rules.ts:321–335. Node probe left ₱100 credit after full cash return |
| 42 | 11,21 | Live three methods and hosted or embedded checkout | Needs backend | pay.tsx:54–76. B2 simulation |
| 43 | 11,21 | Success, failure and refund callbacks, full and partial provider refunds | Needs backend | rules.ts:241–267,315. Local transitions only |
| 44 | 11,21 | One merchant, lounge tags, daily/monthly settlement export and pricing | Needs backend | types.ts:95, reports.ts:43–50. Sample tags only |
| 45 | 11,16 | Stored balance for D | Phase 2 or out of scope | types.ts:93. Store credit is local, provider support unknown |
| 46 | 13 | Communication matrix and delivery logging | Partly built | rules.ts:736–795,823–828. U205,217,266. See matrix. New OTP absent, parallel sends, synthetic opens |
| 47 | 13 | Provider delivery, bounce, click, page opt-in and background jobs | Needs backend | store.ts:61–66, rules.ts:787–795. Browser sweep only |
| 48 | 14,17 | A manual discount, customer code, manager exception, POS receipt | Built and tested | rules.ts:526–539,568–590, customer/confirm-discount.tsx:25–38. B6 and U236 |
| 49 | 14–15 | C10 fixed steps, balance, QR, single use, active expiry and return | Built and tested | voucher.tsx:18–54, wallet.tsx:54–63, rules.ts:501–523,814–817. B6 and U152 |
| 50 | 14–15 | R05 immediate lock, approval, receipt, expiry and recovery | Partly built | desk/voucher-screen.tsx:67–79, rules.ts:555–585,815. B6. Locked codes survive expiry and can be used, no made/expiry times or cancel control |
| 51 | 14,17 | Above-threshold approval and manager reissue | Built and tested | rules.ts:542–546,563–575, admin/reconciliation-screen.tsx:89. B6, U167. Reissue limited to locked B |
| 52 | 14,19 | Redemptions by receptionist, lounge and receipt | Partly built | rules.ts:564,573,663, admin/reconciliation-screen.tsx:34. B6. No validator ID or by-person breakdown |
| 53 | 13–15,19–20 | M01 daily matching, exceptions, counts and export | Partly built | rules.ts:643–668, admin/reconciliation-screen.tsx:34–53. B6, U174. Six lines ₱950 includes POS-only and pending. Missing separate app, matched and review values, validator, points and fee totals |
| 54 | 16–17,21–22 | C catalog, D fee redemption, tiers, mobile incentives and Cebuano deferred | Phase 2 or out of scope | types.ts:121–137,171–187, rules.ts:247. Scope review |
| 55 | 21–22 | Single app, register on next visit, B launch default, A exception | Built and tested | start.tsx:65–92, wallet.tsx:40–63, desk/points-screen.tsx:90–112. B1,6. No import surfaced |
| 56 | 21 | Production domain and transactional mail selection | Needs backend | src/app/layout.tsx:6, messages.ts:10. Local only |
| 57 | 22 | Native apps, chatbot, SMS OTP, marketing automation, memberships, packages, referrals, promos, birthday vouchers, POS integration/replacement, payroll, commissions, reviews, passes and rebrand excluded | Phase 2 or out of scope | Route and model inspection, types.ts:212–240. No such workflow found. Group admin is an acknowledged addition |
| 58 | 17–18 | First 90 days and baseline comparison | Missing | reports.ts:78–95, admin/reports-screen.tsx:85. B7. No launch anchor or baseline input |
| 59 | 17 | Online share 30% | Partly built | reports.ts:79,96. B7. PWA/all by visit date includes future dates |
| 60 | 17 | No-shows below 5% and half baseline | Partly built | reports.ts:80,97. B7. Only completed plus missed denominator, no before/after fees |
| 61 | 17 | Walk-ins registering on visit day 70% | Built and tested | reports.ts:89,98. B3,7. Same Manila join day over walk-in bookings, assumes one visit per arrival |
| 62 | 17 | Registered profiles 600 | Built and tested | reports.ts:81,99. B1,7. Includes pending |
| 63 | 17 | Verified within seven days 90% | Built and tested | reports.ts:100. U274. Immediate verification assumes joined timestamp |
| 64 | 17 | Median email entry to QR under 30 s | Partly built | start.tsx:57,89, desk/register-screen.tsx:27, reports.ts:84–86,101. B1. PWA starts at send, ends before QR. Direct pending saves can count |
| 65 | 17 | Median send to arrival under 20 s | Needs backend | reports.ts:102. B7 provider placeholder |
| 66 | 17 | Mobile capture, no target | Built and tested | reports.ts:103. B7 nonempty mobile divided by profiles |
| 67 | 17 | Repeat visits 50% | Built and tested | reports.ts:79–83,104. B7 two or more completed in trailing 90 days per profile |
| 68 | 17 | Members redeeming at least once 25% | Built and tested | reports.ts:105. B6–7 any used A or B per member |
| 69 | 17 | Unmatched redemptions zero | Partly built | reports.ts:106. B7. Counts unresolved exceptions over 30 days including POS-only and pending, drops resolved mismatches |
| 70 | 18 | Two or more lounges 15% | Built and tested | reports.ts:82,107. B7 distinct completed lounges per member |
| 71 | 18 | Receptionist booking median under 60 s | Partly built | reports.ts:108, new-booking.tsx:24,116. B3. Includes staff durations, excludes zero |
| 72 | 18 | Fees paid per prompt 80% | Partly built | reports.ts:88,109. B7. Any paid row over fee-bearing bookings, including unopened checkout |
| 73 | 18 | Delivery ≥95% by channel, email bounces below 2% | Partly built | reports.ts:69–74,110. B7. Delivered plus opened over records includes disabled push. Email target 98% substitutes for bounce rate |
| 74 | 18 | Reminder opens 60% push/Messenger, 40% email | Partly built | reports.ts:90–92,111–112. B7. Push and Messenger pooled. Inbox read treated as push open |
| 75 | 18 | Push enabled 40% | Built and tested | reports.ts:113. B7 fraction of profiles with push flag |
| 76 | 19 | Daily bookings, pending reviews per lounge and staff | Built and tested | reports.ts:117–133, admin/reports-screen.tsx:40–42. B7 noncancelled visits, linked visit once per participating staff |
| 77 | 19 | Daily paid and to deduct | Partly built | reports.ts:126–127, rules.ts:340. B7. Partial balances omitted, linked fee repeated across staff |
| 78 | 19 | Weekly no-show and late rates by lounge and service | Partly built | reports.ts:15–29. B7. All visits including expired holds denominator for both |
| 79 | 19 | Weekly online versus reception | Partly built | reports.ts:30–31. B7. Staff counted as reception |
| 80 | 19 | Weekly registrations and verification | Built and tested | reports.ts:23,32–33. B7 rolling seven join dates and current verified share |
| 81 | 19 | Monthly collected, forfeited, refunded per lounge | Partly built | reports.ts:43–50. B7. Payment and refund dates, forfeiture by scheduled day and current status |
| 82 | 14,19 | Monthly points, voucher lifecycle and outstanding | Partly built | reports.ts:39–41,52–64. Node probe December ₱1,000 earn changed November outstanding 2,260 to 2,310. A counted as voucher, usage dated at validation |
| 83 | 19 | Monthly delivery and cost by channel | Partly built | reports.ts:65–73. B7. SMS count times current rate, all other costs forced to zero |
| 84 | 18–19 | Exact event timing, names and common properties | Partly built | rules.ts:23–31,247,267,564,736. B1–7 and U258. See event register |
| 85 | 21 | 1. Flat ₱200 or ₱300 and 30% for long or drip, new, missed, high-value and regular rules | Built and tested | seed.ts:69, rules.ts:152–164, admin/rules-screen.tsx:17,40. B2–4, U49. Never override excludes service |
| 86 | 21 | 2. Configurable 24 h window and forfeit | Partly built | rules.ts:287,307,438, types.ts:171. B2. Window editable, loss policy fixed |
| 87 | 21 | 3. Early credit default, refund on request configurable | Partly built | rules.ts:303–306,321. U102,116. Fixed default |
| 88 | 21 | 4. ₱20 per point, ₱0.50 value | Built and tested | rules.ts:451–454, seed.ts:69. B5–6 and B8 |
| 89 | 21 | 5. Configurable net POS bill, fee counted once | Partly built | desk/points-screen.tsx:81–84, rules.ts:478. B5. Manual instruction only, no basis setting |
| 90 | 21 | 6. ₱50/₱100 steps and 24 h | Built and tested | seed.ts:70, voucher.tsx:18–46. B6 including shortened expiry |
| 91 | 21 | 7. Manager above ₱500 | Built and tested | rules.ts:563. B6 changed to ₱49, tested ₱50 and U167 |
| 92 | 21 | 8. Monthly issuing lounge pays redeeming lounge ₱0.50 per point | Partly built | rules.ts:600–639. U247, B7. FIFO uses current point value, validation month and skips unassigned welcome lots |
| 93 | 21 | 9. Configurable ₱0.56 SMS | Built and tested | seed.ts:70, reports.ts:73. B8 saw setting, U205 fallback |
| 94 | 21 | 10. Asbir Pay fee and settlement settings | Missing | types.ts:171–187, admin/rules-screen.tsx:16–21. B8. No fields, commercial values unknown |
| 95 | 4,9 | Only real opening hours | Partly built | rules.ts:70–85,107–117,139–147. B8 confirmed a 10 AM–11:30 AM service despite an 11 AM close. Lounge closing time bounds start only |
| 96 | 7,13 | Record registration consent and messaging scope | Partly built | types.ts:36–54, start.tsx:86–90, profile.tsx:25–26. B1. Privacy checkbox discarded, Messenger permission global |
| 97 | 4,6,10 | Counter camera scanning | Built, not tested | scan-button.tsx:40–65, customer-search.tsx:18–30. Search and code entry exercised, camera untested. Requires BarcodeDetector or manual entry |
| 98 | 4 | Manager edits services, shifts and pairs | Built, not tested | admin/services-screen.tsx:61–67, admin/staff-screen.tsx:52–72, admin/rules-screen.tsx:42–54. B8 forms inspected, mutations untried |
| 99 | 4,5 | Reception booking under 60 seconds | Built, not tested | new-booking.tsx:24,116. B3 automated completion only. Human target unverified |

### Section 5 channel comparison, page 13

Actual simulated dispatch from `rules.ts:736–795`, templates in `messages.ts:6–55`, inbox at `inbox.tsx:14–24`. Yes means an attempted record. Push disabled still creates a failed push record visible in the inbox. Optional channels omitted are allowed.

| Message | Email | Push and inbox | Messenger | SMS | Status |
|---|---|---|---|---|---|
| Six-digit OTP | Existing profile only, template lacks digits | No | No | No | Partly built |
| Booking confirmed | Yes | Yes | Opt-in | No | Built and tested |
| Fee receipt | Yes | Yes | Optional, omitted | No | Built and tested |
| 24 h reminder | Yes | Yes | Opt-in, parallel | Conditional after 5 min | Partly built |
| 2 h reminder | No per matrix | Yes | Opt-in, parallel | Conditional after 5 min | Partly built |
| Cancellation | Yes | Yes | Opt-in, parallel | Conditional after 5 min | Partly built |
| Reschedule | Yes | Yes | Opt-in, parallel | Conditional after 5 min | Partly built |
| Points earned | Optional digest omitted | Yes | No | No | Built and tested |
| Points redeemed | Optional digest omitted | Yes | No | No | Built and tested |

Only confirmed visits qualify. The one-second sweep uses strictly less than 24 and 2 hours. Inside two hours it skips the earlier reminder. Moving inside a window premarks that reminder sent (`rules.ts:350–352`). U217 checks just inside 24 hours and at one hour, not exact boundaries. Push and eligible Messenger are attempted together. SMS waits five minutes only when push is disabled, Messenger is off and mobile exists. It does not evaluate actual delivery or recheck the mobile at dispatch. U205 tests the disabled case. Simulated email bounces and two-second delivery exist. Inbox clicks are not reliable evidence of push opens. The manager list shows the latest 100 filtered rows (`admin/messages-screen.tsx:20–34`). Welcome, review and refund are additional transactional messages.

## Data and database readiness

Line numbers here refer to `src/lib/demo/types.ts`. Fields grouped by entity share the stated use. Technical keys and flags need not appear as customer labels. Missing database controls below are design needs, not extra acceptance checks.

| Entity and line | Fields | Needed by page and use | Status | Population and display |
|---|---|---|---|---|
| Lounge 7 | id, name, short, color, logo, image, opens, closes | 3–5 brand and calendar | Built and tested | Names, hours, calendar color and tiles. Empty seed logos, upload untried |
| Service 9 | id, loungeId, name, kind, minutes, buffer, price, feeRule, active | 4,9,12 | Built and tested | Menu, timing, staff and fee selection. No historical price snapshot |
| Staff 21 | id, loungeId, name, role, kinds, starts, ends, breakStarts, breakEnds, daysOff, datesOff | 4–6 | Built and tested | One recurring shift and break plus exceptions. Dates off initially empty |
| Pairs 222 | kind combinations and enabled flags | 4,6 | Built and tested | Global category pairs, no lounge-specific service pair IDs |
| Customer 36 | id, name, email, verified, mobile, birthday, notes, allergy, marketing, messenger, push, language, credit, joined, verifiedAt | 4,7–10,13,17 | Partly built | Card, profile and targets. verifiedAt only on delayed verification. Joined and verification timestamps absent from card. Credit scalar lacks history |
| Consent 36 | accepted privacy notice version, timestamp, channel, withdrawal and page-specific Messenger opt-in | 7,13 | Missing | Checkbox required, privacy acceptance never stored. Only global marketing and Messenger booleans |
| OTP 239 | email, code, sentAt, firstSentAt, tries, sends | 7,18 | Partly built | One shared challenge, replaced on another email, cleared on success. No arrival or persistent challenge ID |
| Member QR | MAD plus customer ID | 6–10 | Built and tested | qr.tsx:4 derived. Image rendered, camera untested |
| Booking 69 | id, customerId, loungeId, day, lines, status, source, via, fee, feeStatus, holdUntil, health, review, reminded, remindedSoon, reason, late, created | 4–6,11–13 | Built and tested | Calendar and visit. Reminder flags internal. Reference hidden on C09 |
| Booking lifecycle 69 | confirmed, checked-in, completed, cancelled, forfeited and no-show timestamps, actor, old and new slot, fee prompt | 17–19 | Missing | Current state and selected events only. Cannot reconstruct all denominators |
| Line 65 | id, serviceId, staffId, start, minutes, done | 4–6 | Built and tested | Linked by booking. Concurrent timing derived. No completion time |
| Health 67 and review 82 | answers, medicines, consent, by, outcome, note, at | 4,6,18 | Partly built | Clinical only in screens. Consent not shown in review. No form version, signed time or stable reviewer account link |
| Payment 95 | id, bookingId, loungeId, customerId, amount, method, status, at, refunds amount/reason/to/at | 11–12 | Built and tested | Receipt and manager rows. Failed entries lack persisted failure reason beyond event |
| Payment provider | merchant, external attempt/refund IDs, callback ID, settlement period, gross, charges, net, status history | 11,19,21 | Needs backend | No provider ledger or idempotency keys |
| Credit | issued, payment link, amount consumed, reversed, remaining | 12 | Missing | Only customer credit and payment method, no allocation |
| LedgerEntry 107 | id, customerId, loungeId, points, kind, receipt, bill, bookingId, voucherCode, note, at | 9–10,14,19 | Partly built | Welcome and reserve entries have blank lounge. Original receipt overwritten, old value in note. No structured actor or corrected-entry link |
| Voucher 121 | code, customerId, points, value, scenario, confirmCode, status, created, expires, loungeId, receipt, approvedBy, validated | 14–15 | Partly built | A starts validated before confirmation. B lounge assigned on lock. Generic approver. R05 omits dates |
| Redemption | usedAt, validatedBy, approval time and account, replacement link, origin allocations, confirmation time | 14,19–21 | Missing | Use and reissue inferred, no durable per-person or rate allocation |
| PosDiscount 139 and resolved 229 | id, loungeId, receipt, value, day, resolution text by key | 13–15,20 | Built and tested | Manual lines, no resolver or timestamp in resolution map |
| Message 156 | id, customerId, bookingId, type, vars, channel, status, fallback, waiting, read, at | 13,18–19 | Partly built | Last status, no click, per-transition times, provider ID, retry link, destination, segment price or persistent bounce reason on row |
| Settings 171 | flatFee, percentFee, longMinutes, highValue, freeCancelHours, holdMinutes, pesosPerPoint, pointValue, welcomePoints, voucherStep, voucherHours, approvalAbove, onlineMax, expiryMonths, smsCost | 9,12,21 | Partly built | All exposed. Missing outcome, basis, historical settlement and provider policy fields |
| TrackedEvent 189 | name, at, props | 18–19 | Partly built | Untyped property bag. No event ID, delivery state or schema version |
| Account 194 | id, name, email, role, loungeIds, staffId, status, invited, seen | 4 and group addition | Built and tested | B8 team. seen is sample history, no real login update |
| LogEntry 210 | id, at, accountId, who, area, loungeId, text | 4,10,14 | Built and tested | B8 and log.ts:114–123. Preview actors, notes omitted. No structured financial transaction link |
| State 212 | day, nextId, customerId, staffId, collections, using, lang, utm, otp | all simulation | Built and tested | store.ts:27–44. Prior Manila day discarded on fresh load. IDs and counters internal |

For production, persist unique normalized email, a global earn-receipt constraint and receipt correction history. Use atomic slot reservations, unique point postings, one-use voucher transitions and immutable payment, credit and points entries. Give each attempt, refund, reminder and provider callback a stable deduplication key. Store effective-dated settings, charge and allocation snapshots, Manila business dates and closed settlement periods. Link users to role and lounge grants. Keep versioned clinical consent, forms and restricted answers separately with read auditing. Store device subscriptions, page permissions and message outcomes independently. Keep a durable history across days. The demo reseeds on a new Manila day, which limits longitudinal testing.

## Event register, pages 18–19

All 29 exact event names appear. Status here describes each event’s own trigger and fields. The following common limitations apply across rows. `rules.ts:23–31` initializes customer_id, lounge_id, source, platform, utm_source, utm_medium and utm_campaign. Platform is web. IDs default to empty strings. Booking helpers fill both. Message events omit lounge even with booking context. Registration before profile creation lacks a customer link. Campaigns populate only when utm_source exists (`customer/gate.tsx:23–25`). The shared state can carry attribution between sessions. System and manager are outside the three allowed sources. Preserve originating source, add actor separately and link anonymous registration attempts to the completed profile. Numeric references below are lines in `rules.ts`. To reproduce each event check, run the named action, open Reports → Tracking and compare the latest row to the listed fields. For timing checks compare the displayed event sequence before and after the action. For missing events capture the transition at its source. Use account IDs for validation and approval, preserve the original actor on automatic actions, and track reversal and reissue separately from expiry.

| Exact event | Status | Trigger location | Key properties and deviations |
|---|---|---|---|
| Registration Started | Partly built | start.tsx:53, desk/register-screen.tsx:48 | entry_point values counter_qr, link, receptionist on first send. Returning login also counted. Direct pending save bypasses it |
| Email Code Sent | Partly built | 703–712 | attempt_number, seconds_since_request since first send. Always pwa even at desk. Unknown customer blank |
| Email Verified | Partly built | 716–731 | seconds_to_verify, verified_at_counter on accepted code. New customer ID blank. Returning login repeats verification |
| Registration Completed | Partly built | 694, start.tsx:89, desk/register-screen.tsx:27 | email_verified, has_birthday, has_mobile, marketing_opt_in. UI patches seconds_total before QR, core omits it |
| Mobile Number Added | Partly built | profile.tsx:38, start.tsx:90 | via profile on addition. Extra registration value outside profile/incentive. Desk entry does not emit |
| Push Enabled | Built, not tested | customer/install-prompt.tsx:78 | lounge_id on permission grant, blank from profile.tsx:25. No live subscription test |
| Booking Created | Built and tested | 219–223 | booking_id, lounge_id, service_ids, staff_ids, line_count, is_multi_staff, booked_by, lead_time_hours, fee_required at reservation including holds. B2–4 |
| Booking Rescheduled | Built and tested | 347,394 | booking_id, hours_before, moved_by on time change. B2, U316 staff-only swap excluded |
| Booking Cancelled | Partly built | 310,762–766 | booking_id, hours_before, cancelled_by, fee_outcome. Extra none for no fee and partial case. Desk customer request labeled pwa, expiry silent. B2 |
| Clinical Review Completed | Built and tested | 278 | booking_id, outcome, reviewer_role on decision. B4 and U93 |
| Checked In | Partly built | 429, staff/day-screen.tsx:48 | booking_id, minutes_late. Always receptionist even from staff. Undo deletes event at 413 |
| Visit Completed | Built and tested | 476 | booking_id, pos_receipt_no, pos_amount, lounge_id when reception posts linked sale. B5 |
| No Show Recorded | Partly built | 440 | booking_id, fee_forfeited, fee_amount. Partial remainder ignored, undo removes event at 421. B3 |
| Payment Started | Partly built | 247 | booking_id, amount, method, points_applied. Inside success only. B2 failure had no start. Gross fee even with credit |
| Payment Succeeded | Partly built | 250–251 | booking_id, payment_id, amount, method, lounge_id. Source system, split credit creates extra success and method credit. U102 |
| Payment Failed | Partly built | 265–267 | booking_id, method, failure_reason on preview decline. Source system. B2 |
| Refund Issued | Partly built | 305–306,335 | booking_id, amount, refund_type, reason. No credit event. Automatic lounge and clinical refunds attributed to manager. Second partial may read full |
| Points Earned | Partly built | 480 | points, pos_amount, pos_receipt_no, credit_method on sale. B5 name lookup logged as email_search. QR branch source only |
| Voucher Generated | Partly built | 508,546 | voucher_id, points, peso_value, reward_id empty for B. Manager reissue attributed to pwa |
| Voucher Validated | Partly built | 564 | voucher_id, validated_by, lounge_id on B lock. Generic receptionist constant |
| Points Redeemed | Partly built | 586–589 | points, peso_value, scenario, pos_receipt_no, earned_lounge_ids, approved_by at use. Generic Manager or blank, welcome lots can have empty origin |
| Voucher Expired | Partly built | 545,575,596,816 | voucher_id, points_returned. Also on reissue, refusal and manual timeout. No locked timeout. Source system |
| Points Expired | Partly built | 810 | points on inactivity sweep. Source system. U228 |
| Message Sent | Partly built | 738 | message_type, channel, booking_id, is_fallback. Logs disabled push, misses new OTP and fails to flag Messenger fallback |
| Message Delivered | Partly built | 794 | message_type, channel, seconds_to_deliver fixed 2. Synthetic only |
| Message Bounced | Partly built | 790 | message_type, channel, bounce_type hard for simulated bounce.example. U266 |
| Message Opened | Partly built | 828, inbox.tsx:24 | message_type, channel. Inbox link only, even when push failed |
| Message Failed | Partly built | 748 | message_type, channel, failure_reason, next_channel only for push_off. Other failures absent |
| PWA Installed | Built, not tested | customer/install-prompt.tsx:27 | lounge_id on appinstalled only while prompt mounted. Installation elsewhere can be missed |

## Questions to resolve

**MAD Beauty**

- Does the R02 walk-in exemption override new, no-show, long and drip fee rules? Can a manager exempt any drip? Which lines count toward 30% in a mixed visit?
- Can a counter drip reserve or pay before the form? Does manager-only refund initiation exclude automatic lounge cancellation and clinical refusal?
- Should a locked voucher remain valid beyond 24 hours? Can several redemptions share a receipt? Who funds welcome points and which rate and date control cross-lounge settlement?
- Should every A request require approval as on page 17, or only above ₱500 as on page 14? Does creating B on the phone meet page 13 confirmation, or is a second confirmation required?
- Are standalone POS earns allowed? Should corrected receipt numbers become reusable? Should expiry follow sale date, scheduled end or actual completion?
- Does “always” email on page 13 include the two-hour reminder? Should opted-in Messenger receive all notices or only failed push? Confirm the five-minute starting point.
- Define confirmed and late-cancel denominators, visit versus booking date, grace for newly registered members, and day-one baseline. Is a month-end balance required alongside today’s balance?
- Confirm the privacy notice, birth year, clinical retention, image-only navigation, neutral domain, provider, baseline and all provisional money settings.

**Asbir Pay**

Confirm GCash, Maya and QR Ph, success and failure callbacks, refund callbacks, full and partial API or dashboard refunds, single merchant with lounge tags, daily and monthly tagged statements, hosted or embedded checkout, stored balance for D, and pricing and settlement terms. How are late successes, split-tender reversals and QR Ph refunds handled?

**Lovely Nest’s doctor**

Approve questions, consent, medicines, contraindication handling and public wording. Who can clear, decline or request more information, and what can nonclinical staff see?

## What remains unverified

No device camera scan, OS autofill, installation, notification permission, installed-mode push, real mail latency, real provider delivery, POS, payment, settlement, medical approval, native-language review, authenticated isolation or simultaneous multi-device use. The browser exercised the QR destination directly. Human 30/60-second targets, 90-day outcomes and four-week baseline remain unmeasured. No full native touch, drag, CSV or calendar file validation. No complete traversal of every optional field, manager edit, role permutation or message failure. Simulated clock changes exercised selected timeouts. Some edge cases used unit tests or source traces alone as noted. The graph index worker failed daemon coordination, so source references use direct searches and reads. The PDF text was checked against all 22 pages and the 18 embedded screen images were inspected. The earlier coverage assessment was treated as a checklist only.
