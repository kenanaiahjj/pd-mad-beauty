# MAD Beauty independent verification

> Update, 2026-12-23: P2-5 to P2-8 below are fixed. See "Brief gaps closed" in [COVERAGE.md](COVERAGE.md).

22 December 2026. Checked against *MAD Beauty Developer Briefer v1.0* (10 December 2026). The two earlier reports, [BRIEF-AUDIT.md](BRIEF-AUDIT.md) and [BRIEF-FIX-REPORT.md](BRIEF-FIX-REPORT.md), were treated as claims to test. No source code was changed.

> **Fixed since, 22 December 2026.** The six issues P0-1 and P1-1 to P1-5 are fixed, each with a test, and were rechecked in a browser by the same agent that wrote this report. The findings below are left as they were first written.
>
> | Issue | Now |
> |---|---|
> | P0-1 | A fee paid with store credit goes back to where the credit came from, so the first visit can still be refunded. 400 random sequences of credit, cancel and refund broke no rule. |
> | P1-1 | The message says "store credit" when no cash is sent |
> | P1-2 | A forfeited fee that is later refunded leaves the forfeited total |
> | P1-3 | A receipt correction uses the rate from the day of the sale |
> | P1-4 | Walk-ins pay no fee by default. Drips still do, which MAD Beauty should confirm. |
> | P1-5 | Using a voucher after the sale takes the extra points off, and Add points warns about an unfinished voucher |
>
> P2 and P3 items are still open.

## 1. Executive summary

**The app works end to end on sample data, and most of the reported fixes are real. It is not finished.** Of the 44 reported fixes, 28 hold up fully, 13 are partial and 3 fail. Six problems with money or points remain (P0-1 and P1-1 to P1-5). The fixes introduced three of them.

The most serious problem: a customer who asks for a refund can become permanently unable to get it, even when the lounge was the one that cancelled (issue P0-1).

| Status | Requirements |
|---|---|
| Total reviewed | **99** |
| Fully verified | **55** |
| Partially verified | **25** |
| Failed | **4** (31, 41, 81, 12) |
| Missing | **0** whole rows. Missing parts of screens are in section 5 |
| Unable to verify here | **5** (7, 14, 23, 97, 99) |
| Backend-dependent | **7** (9, 42, 43, 44, 47, 56, 65) |
| Deferred or out of scope | **3** (45, 54, 57) |

Of the 84 requirements that can be judged in a frontend demo (99 less the last three groups), 55 are fully verified, or 65%.

**How statuses are used**

- **Verified:** the behaviour was exercised and matched the brief. Leftover cosmetic differences are listed as P3.
- **Partial:** the main path works, but a rule, action or field in the brief is wrong or absent.
- **Failed:** an ordinary action gives a wrong result on the main point of the requirement.

**How evidence is marked**

| Mark | Meaning |
|---|---|
| **B** | Exercised in a real browser through the interface |
| **R** | My own script run against the app's rule code, not through the interface |
| **T** | The project's automated tests |
| **S** | Source read only |

## 2. Fix verification matrix

All 44 fixes. Bare file names are under `src/lib/demo/`. Screen paths are under `src/components/`. "Original issue" is shortened from the first audit.

### Money, booking and vouchers

| ID | Page and requirement | Original issue | Claimed fix | What I did | Actual result | Status | Source |
|---|---|---|---|---|---|---|---|
| 41 | p12 Refund credited fees without leaving extra credit | Two ₱100 refunds of a ₱200 credited fee left ₱100 of credit | Credit tracked by booking | B: refunded a ₱540 credited fee as ₱270 twice. R: ₱100 twice on ₱200. B: spent the credit, then had the lounge cancel | The original case is fixed: credit ends at ₱0 and a third refund is refused. But once credit has been spent and returned, no refund is possible | **Failed** (P0-1) | rules.ts:282-293, 377-383; admin/fees-screen.tsx:60 |
| 40 | p12 Correct remaining fee after a partial refund | Late cancel after a ₱100 refund recorded no forfeit | Outcomes use the remaining amount | B: ₱540, refund ₱100, cancel late. R: lounge cancel and no-show | ₱440 forfeited, ₱440 refunded and ₱440 forfeited | **Verified** | rules.ts:336-363, 503 |
| 50 | p14-15 R05 lock, approval, receipt, expiry, recovery | Locked codes outlived their expiry | Deadline enforced, dates shown, release added | B: lock, approval, expiry, release, reuse. R: single point return | Expiry, release and dates work. Vouchers are accepted on another customer's receipt, and there is no manager approval at the counter | **Partial** (P2-1, P2-6) | rules.ts:636-694; desk/voucher-screen.tsx:54-98 |
| 38 | p12 C09 truthful confirmation | An unpaid visit said "See you" | Page guarded by status | B: opened `/booked` unpaid and paid | Unpaid shows "Pending fee" and a pay action. Paid shows reference, reminders, receipt, calendar and move | **Verified** | customer/screens/booked.tsx:36-85 |
| 95 | p4, 9 Only real opening hours | A visit ended 30 minutes after closing | End time checked | B: closed Mija at 11:00. R: create, move, drop | The 90-minute service has no times. The 60-minute one offers only 10:00. All three routes refuse | **Verified** | rules.ts:75-95, 114, 146 |
| 86 | p21 Configurable window and forfeit | Outcomes were fixed | Late and missed outcomes added | B: late set to refund, no-show set to credit | Late cancel refunded ₱540. No-show gave ₱540 credit. Customer wording followed the setting | **Verified** | rules.ts:363, 509 |
| 87 | p21 Early credit, configurable | Outcome was fixed | Early outcome added | B: changed the setting and read the policy text. R: ran the outcome | Works. Refund on request after credit is covered under 41 | **Verified** | rules.ts:363 |
| 89 | p21 Net bill basis, fee counted once | Instruction only | Net or gross setting | B: ₱1,200 bill with a voucher, both settings | Net and gross points differ as expected, and the fee is not deducted twice | **Verified** | desk/points-screen.tsx:100-150 |
| 94 | p21 Asbir Pay terms | No fields | Rate and delay fields | B: set 2.5% and 2 days, then paid ₱540 | Stored ₱13.50 and 24 December | **Verified** | rules.ts:274-279 |
| 92 | p21 Settlement at ₱0.50 per point | Used the current rate | Rate saved at redemption | R: changed the rate afterwards | Earlier redemptions unchanged. The welcome-point sponsor is a placeholder | **Verified** | rules.ts:672-673, 698-742 |

### Reception, staff and customer screens

| ID | Page and requirement | Original issue | Claimed fix | What I did | Actual result | Status | Source |
|---|---|---|---|---|---|---|---|
| 11 | p5 R01 shared calendar | Blocks lacked paid and walk-in labels | Labels added | B: calendar at three widths, check in, move, no-show, Undo | Labels work. No Walk-in button, no Bookings or Reports in the menu, and a visit across two lounges is refused | **Partial** (P2-4, P2-5) | desk/shell.tsx:13-18; rules.ts:194 |
| 12 | p5, 12 R02 new booking and walk-in | No prices, total or walk-in fee choice | Summary, waiver and fee link. "Walk-ins default to no fee" | B: new walk-in, Gel manicure, fresh data. Also two and three services | Prices, total, badge and pairs work. **The walk-in is charged ₱200 and held as "Pending fee"**. The claim is false | **Failed** (P1-4) | seed.ts:10; rules.ts:205-206 |
| 13 | p6 S01 staff day | No week, clients, alerts or profile | Added | B: all five areas, check in, finish my service, staff booking | Works. Labels differ from the mockup (P3) | **Verified** | staff/shell.tsx:20-25; staff/day-screen.tsx |
| 29 | p10 R04 customer card | History lacked receipts and points | Added | B: search, card, notes, allergy, history | History works, and allergy reaches the stylist. No member number, no "none noted" for allergies, no Validate voucher action | **Partial** (P2-8) | desk/customers-screen.tsx:52-135 |
| 30 | p9-11 R06 credit points | No voucher breakdown or no-show | Breakdown and links added | B: completed visit, duplicate receipt, sale before voucher | Deduction and duplicates work. Entering the sale first gives too many points with no warning | **Partial** (P1-5) | rules.ts:535-556; desk/points-screen.tsx:100-150 |
| 10 | p3-4 Rebrand by changing one record | Metadata named all three lounges | Neutral metadata | B: renamed Mija | New name on Home, Book, calendar and vouchers. Old name gone | **Verified** | src/app/layout.tsx:5-6 |
| 15 | p6, 21 English and Filipino | Statuses and errors stayed English | More text translated | B: all customer pages in Filipino | Nearly complete. "Verified" on the profile, "Visit" in points history and the code preview line stay English | **Partial** (P3) | customer/screens/start.tsx:172 |
| 24 | p8 C03 home | No verified badge or voucher prompt | Added | B: verified, pending and zero-point members | All present, except lounge tiles don't say what each lounge offers | **Partial** (P3) | customer/screens/home.tsx |
| 17 | p7 C01 email and code | Ten-minute limit not shown | Added | B: paste, resend, five wrong tries, expiry | Rules and wording work. The mockup's lounge list and "No password" note are absent | **Partial** (P3) | customer/screens/start.tsx; rules.ts:825-842 |
| 19 | p7 C02 details and consent | No linked privacy notice | Notice and mobile explanation added | B: required fields, consent, saving "123" as a mobile | Consent works. Any text is saved as a mobile number, and SMS fallback then uses it | **Partial** (P2-7) | customer/screens/profile.tsx:38; start.tsx:90 |
| 21 | p7-8 R03 counter registration | Pending save sent no code, no QR | Resumable code, QR, fix email | B: verified now, saved pending, corrected the email, verified later | All work. Staff tick consent for a privacy notice they can't open or show | **Partial** (P2-7) | desk/register-screen.tsx:57-123 |
| 64 | p17 Email entry to QR under 30 s | Clock started late, stopped early | Timing widened | B: full registration with a controlled clock | Recorded 38.6 s for a run of about 40 s and showed it in Targets | **Verified** | rules.ts:789-818 |
| 96 | p7, 13 Consent and messaging scope | Consent not stored, Messenger global | Version, time and per-lounge choice | B: registered, turned one lounge off | Consent version and time on the card. Only that lounge changed | **Verified** | rules.ts:812, 887; profile.tsx:56-60 |
| 27 | p9 C06 staff and timing | No "Any available", next time or timeline | Added | B: two services, together and apart | All present. 90 minutes together against 160 apart | **Verified** | customer/screens/book.tsx:192-222 |
| 28 | p9 C07 time and notice | No dayparts or cutoff | Added | B: several services and days | Works. Taken times are hidden, where the mockup strikes them out | **Partial** (P3) | time-picker.tsx:51-57 |
| 37 | p12 C08 checkout | No estimate, staff or balance | Added | B: ₱1,800 service | Estimate, staff, ₱540 fee, ₱1,260 left and countdown shown | **Verified** | customer/screens/pay.tsx |

### Messages, reconciliation, reports and events

| ID | Page and requirement | Original issue | Claimed fix | What I did | Actual result | Status | Source |
|---|---|---|---|---|---|---|---|
| 46 | p13 Message matrix and log | All channels sent at once | Fallback in order | B: failed push and Messenger, waited 5 minutes. R: 7 combinations | Fallback works. A moved visit now also gets a reminder in the same minute | **Partial** (P2-9) | rules.ts:410-411, 889-957, 977-988 |
| 73 | p18 Delivery and bounce rates | Counted switched-off push | Per-channel attempts | R: compared rates before and after sending | Correct. Bounces separate | **Verified** | reports.ts:87-101, 152-153 |
| 74 | p18 Reminder opens | Inbox reads counted as opens | Separated | B: simulated an open. R: inbox read | Only the simulated open counted | **Verified** | rules.ts:911-920; reports.ts:154 |
| 83 | p19 Delivery and cost | Cost used today's rate | Cost saved per message | R: inspected saved SMS cost and parts | Cost and parts stored when sent | **Verified** | rules.ts:877-880 |
| 52 | p14, 19 Redemptions by receptionist | No validator | Recorded | B: used a voucher, read the CSV | Validator, lounge and receipt shown | **Verified** | rules.ts:645; admin/reconciliation-screen.tsx:32-75 |
| 53 | p13-15, 19-20 M01 reconciliation | Totals mixed | Separated | B: filter, resolve, add POS line, export | Counts and values separate correctly | **Verified** | rules.ts:744-776; reports.ts:178-221 |
| 69 | p17 Unmatched redemptions | Counted all exceptions | Only missing matches | R: seeded cases. B: resolving a row | Resolving a row doesn't hide the mismatch | **Verified** | reports.ts:129-131 |
| 77 | p19 Daily paid and to deduct | Partial fees left out, staff double counted | Net amount, counted once | B: refunded ₱100 of ₱540. R: shared visit | Gross ₱1,620, net ₱1,520. Counted once | **Verified** | reports.ts:159-176 |
| 58 | p17-18 First 90 days and baseline | Absent | Launch date and baseline | B: changed both | The window and baseline work. The sample members joined before the default launch date, so the page reads 2 members and 0% | **Partial** (P2-3) | reports.ts:104-115; seed.ts:11, 26 |
| 59 | p17 Online share 30% | Used visit date | Uses creation date | R and S | Correct | **Verified** | reports.ts:112, 135 |
| 60 | p17 No-shows below 5% | Wrong base | Confirmed visits, fee groups | B: set a 12% baseline | Target became "At most 6%", with and without fee split | **Verified** | reports.ts:114, 136-139 |
| 71 | p18 Reception under 60 s | Mixed in staff | Reception only | B: one reception and one staff booking | Only the reception time counted | **Verified** | reports.ts:150 |
| 72 | p18 Fees paid per prompt | Counted unopened links | Prompt recorded | R: unopened, opened, paid | 94.1%, 88.9%, then 94.4% | **Verified** | reports.ts:123-127, 151 |
| 78 | p19 Weekly rates | Expired holds counted | Separated | R: let a hold expire | Listed as released, rates unchanged | **Verified** | reports.ts:19-45 |
| 79 | p19 Online against reception | Staff merged in | Three sources | B: one of each | 12 online, 8 reception, 1 staff | **Verified** | reports.ts:19-45 |
| 81 | p19 Monthly collected, forfeited, refunded | Used the visit date | Uses event dates | B and R: refunded a forfeited fee | ₱540 appears as both forfeited and refunded | **Failed** (P1-2) | reports.ts:67, 217 |
| 82 | p14, 19 Monthly points and vouchers | Later activity changed old months | Closing balances | R: added December activity, reread November | November unchanged | **Verified** | reports.ts:47-85 |
| 84 | p18-19 Events | Missing attempts and fields | Attempts and sources recorded | B: failed and retried payment, Undo. R: checked fields on every event | Most are right. `fee_outcome` is missing on some cancellations. Released, refused and reissued vouchers record no end event | **Partial** (P3) | rules.ts:27, 355-368, 694, 974 |

**Totals:** 28 verified, 13 partial, 3 failed.

## 3. Remaining issues

### P0: critical

**P0-1. A refund on request becomes impossible after store credit is spent and returned.** Requirement 41, p12. Regression.

1. As Bea, book a Volume lash set for a later day and pay ₱540 by GCash.
2. Cancel it early. Bea gets ₱540 store credit.
3. Book another Volume lash set and pay with the credit.
4. In `/desk`, open that second booking and choose Lounge cancels. The ₱540 credit comes back.
5. Open `/admin/fees`.

- **Expected:** the manager can return ₱540 to GCash. Page 12 says early cancels are "Refund to GCash or Maya on request", and lounge cancellations are refunded in full.
- **Actual:** neither row has a Refund button. The rule itself answers "The customer has already used this credit."
- **Evidence:** B, plus R on both versions. The pre-fix code refunds ₱540 to GCash in the same case.
- **Cause:** paying with credit lowers `creditRemaining` on the first booking (rules.ts:285-291). Returning that credit never raises it again (rules.ts:390).
- **Fix:** record which booking each credit payment drew from, and restore it when that payment is refunded.

### P1: incorrect rules or major gaps

**P1-1. "Refund sent" is shown when no money goes back.** Requirement 36, p12.

1. Pay a booking with store credit.
2. In `/admin/fees`, refund it.

- **Expected:** the manager is told it returns as store credit, or can choose cash.
- **Actual:** the toast says "Refund recorded". The customer's inbox says ₱540 "was refunded". Only store credit was added, and the dialog doesn't say so.
- **Evidence:** B. rules.ts:389-395, admin/fees-screen.tsx:70-75.
- **Fix:** name the destination in the dialog, toast and message.

**P1-2. A forfeited fee that is later refunded is counted twice.** Requirement 81, also the daily fee totals in 53. Regression.

1. Note Lovely Nest's monthly figures: collected ₱3,360, forfeited ₱540, refunded ₱0.
2. Refund Pat Aquino's kept ₱540 in `/admin/fees`.

- **Expected:** forfeited ₱0, refunded ₱540.
- **Actual:** forfeited ₱540 and refunded ₱540.
- **Evidence:** B, plus R on both versions. The pre-fix code gives ₱0 and ₱540.
- **Fix:** reduce the forfeited amount when it is refunded, in reports.ts:67 and 217.

**P1-3. Correcting only a receipt number can remove points.** Requirement 31, p10. Regression.

1. In `/admin/rules`, change pesos per point from 20 to 40.
2. In `/admin/customers`, edit Mia's sale 004015 (₱1,200). Change only the receipt number.

- **Expected:** no change in points. The dialog also says "Points change by 0".
- **Actual:** the balance falls from 429 to 399.
- **Evidence:** B, plus R on both versions. The pre-fix code leaves the balance alone.
- **Cause:** rules.ts:567 recalculates an old sale at today's rate. The hint in admin/customers-screen.tsx:63 compares two figures at today's rate, so it hides the loss.
- **Fix:** save the earn rate with each sale and use it for corrections and the hint.

**P1-4. First-time walk-ins are charged a fee by default.** Requirement 12, p5.

1. Reset the sample data. Open `/desk/new` and register a new customer.
2. Keep Walk-in selected, choose Gel manicure and the current time.

- **Expected:** "Reservation fee: not required", as in mockup R02.
- **Actual:** "Fee due now ₱200", saved as "Pending fee". The fix report says walk-ins default to no fee. A returning customer's ordinary walk-in is free, but only because the normal fee rules already exempt it.
- **Evidence:** B. The default is `waiveWalkIn: false` (seed.ts:10).
- **Fix:** make the waiver on by default. First decide whether drips stay excluded (section 6).

**P1-5. Points are over-credited when the sale is entered before the voucher.** Requirement 30, p9-11.

1. Validate Grace's ₱100 voucher, but don't mark it used.
2. In Add points, credit a ₱1,200 sale to Grace.
3. Go back and mark the voucher used on the same receipt.

- **Expected:** 55 points, because points come from the bill after vouchers.
- **Actual:** 60 points, and no warning at either step.
- **Evidence:** B. rules.ts:551 and 664-681.
- **Fix:** warn when the customer has a locked voucher, and correct the points when a voucher lands on a receipt already credited.

### P2: incomplete behaviour and edge cases

| No. | Requirement | Reproduce | Expected | Actual and evidence | Fix |
|---|---|---|---|---|---|
| P2-1 | 50, p14-15 | Use Bea's voucher on receipt 888001, then Grace's on the same receipt | A receipt belongs to one customer | Both accepted. Bea's was also accepted on Liza's receipt 004014. B, rules.ts:664-681 | Refuse a receipt already linked to another customer |
| P2-2 | 6, p4, 6 | Leave a drip in review, move the clock 5 days past the visit, clear it | A past visit can't be confirmed | "The visit is confirmed", for a visit already past. B, rules.ts:311-323 | Close or flag reviews once the visit time passes |
| P2-3 | 58, 62, 63, 66-68, 70, 75, p17-18 | Reset the data, open Reports, Targets | Figures that reflect the sample activity | 2 members, 0% repeat, 0% redeemed. Before: 10, 80%, 30%. The formulas are right, but the sample members joined before the launch date. B, seed.ts:11, 26 | Move the sample launch date or joining dates |
| P2-4 | 11, p5 | Open `/desk` | Bookings and Reports in the menu, a Walk-in button | Not there. B, desk/shell.tsx:13-18 | Add them, or confirm they belong to managers |
| P2-5 | 11, p5 | Try one visit with staff from two lounges | Mockup R01 shows V2 as this kind of visit | Refused: "All services in a visit must be at one lounge." R, rules.ts:194 | Confirm the rule, then allow or document it |
| P2-6 | 50, 51, p14-15 | Validate a ₱600 voucher at reception | A manager can approve with a PIN there | Reception waits until someone opens the manager view. B, desk/voucher-screen.tsx | Add a simulated manager PIN step |
| P2-7 | 19, 21, p7-8 | Save "123" as a mobile. Open counter registration | A valid number, and a notice to read | "Saved". No privacy notice link at the counter. B, profile.tsx:38, register-screen.tsx | Check the format, link the notice |
| P2-8 | 29, 25, p8, 10 | Open a customer card and the wallet | Member number, "none noted", Validate voucher | All three absent. The wallet also has no member number. B | Add them |
| P2-9 | 46, p13 | Move a visit to a time inside the next 24 hours | One message | "Your visit has moved" and "See you soon" in the same minute. Regression. B, rules.ts:410-411 | Mark reminders as sent when the new time is already inside the window |
| P2-10 | 26, p9 | Open `/book` as a new customer | Lounge tabs, "fee required for new customers", a selected count | Not there. The fee appears later. B | Add them |
| P2-11 | 30, p9-11 | Add a sale that had another POS discount | A field for voucher or discount | Only an instruction to enter the right bill. B, points-screen.tsx | Add the field |
| P2-12 | 31, p10 | Correct a large sale down after its points were spent | A defined outcome | The balance goes negative. R, rules.ts:559-571 | Decide the policy, then warn the manager |

### P3: minor

- **Text and layout differences from the mockups:**
  - Taken times are hidden, not struck out (C07, R02).
  - The unavailable ₱100 option gives no "Not enough points" reason (C10).
  - The sign-in page has no lounge list or "No password" note (C01).
  - Lounge tiles don't say what each lounge offers (C03).
  - Staff see Day and Week, where the mockup has Today, Tomorrow and Week (S01).
  - The marketing choice doesn't say "by email and Messenger".
- **Filipino:** three leftover English phrases (matrix row 15).
- **Vouchers:** Validate locks the code at once, without a separate check first. "Cancel and return points" ends the voucher.
- **Receipts:** "0Z2" and "Z2" count as different numbers. R.
- **Booking rule:** the rule code accepts a time in the past, though no screen offers one. R. Enforce it in the backend.
- **Reminders:** a visit booked less than 2 hours ahead gets its reminder within seconds of confirmation. B.
- **Events:** see matrix row 84. Expired vouchers are also recorded as coming from the customer app. R.
- **Fixed values:** code limits and reminder times aren't in Rules. The brief doesn't clearly ask for them to be. S.
- **Report periods:** Daily covers today only and Weekly the last 7 days only. B.
- **Emails:** the text of a simulated email can't be opened. B.
- **App icon:** one size only, with no version for Android's shaped icons. S.
- **Touch size:** "Turn points into a voucher" on Home is 20 px high. B.

## 4. Regressions

I ran the same cases on the source as it stood before the fixes and on the current source.

| Behaviour | Before the fixes | Now | Issue |
|---|---|---|---|
| Refund after credit is spent and returned | ₱540 to GCash | Refused | P0-1 |
| Forfeited fee, then refunded | Forfeited ₱0, refunded ₱540 | ₱540 in both | P1-2 |
| Receipt-only correction after a rate change | Points unchanged (566) | 30 points lost (536) | P1-3 |
| Visit moved into the next 24 hours | One set of messages | Move notice plus a reminder | P2-9 |
| Targets on the sample data | 10 members, 80% repeat | 2 members, 0% repeat | P2-3 |

The 43 project tests pass with all five present, so the tests don't cover them.

## 5. Previously overlooked requirements

Neither earlier report raised these as open problems.

| Finding | Brief | Issue |
|---|---|---|
| Credit-paid refunds say money was sent | p12 | P1-1 |
| Sale entered before the voucher earns too much | p9-11 | P1-5 |
| A voucher can go on another customer's receipt | p14-15 | P2-1 |
| Drip reviews stay open after the visit date | p4, 6 | P2-2 |
| No Walk-in button, Bookings or Reports for reception | p5, R01 | P2-4 |
| A linked visit across two lounges is refused | p5, R01 | P2-5 |
| No manager PIN at the counter | p14-15, R05 | P2-6 |
| No mobile check, no notice at the counter | p7-8 | P2-7 |
| Member number and "none noted" absent | p8, 10 | P2-8 |
| New-customer fee note and lounge tabs absent in Book | p9, C05 | P2-10 |
| No field for other POS discounts | p9-11, R06 | P2-11 |

The first audit listed receipt sharing and mixed-visit fees as questions, but did not test them as defects.

## 6. Assumptions and unresolved decisions

The brief doesn't settle these. The app has picked an answer for each.

| Decision | What the app does now |
|---|---|
| Does the walk-in waiver cover drips? | Updated 22 December 2026: no. Walk-ins are free except for drips, and the user chose to keep it. Page 12 says any drip needs a fee. The page 5 mockup shows no fee, but for a lash and nail walk-in |
| Which services count in a mixed drip and nails visit? | Only the drip's 30% |
| Can one receipt carry several vouchers? | Yes |
| Who pays for welcome points between lounges? | Mija Studio, as a placeholder |
| Does reissuing a voucher restart its 24 hours? | Yes, with no limit. One stayed alive for more than 93 hours |
| Does locking a voucher extend its deadline? | No |
| Is manager approval needed for every manual discount, or only above ₱500? | Every one |
| Can a sale earn points without a visit? | Yes |
| Can a corrected receipt's old number be used again? | Yes |
| Does the 2-hour reminder also go by email? | No |
| What are the launch date and no-show baseline? | A demo launch date, no baseline |
| What does Asbir Pay charge, and when does it settle? | Blank |
| Who approves the privacy notice and drip wording? | Preview text. No whitening claims found, but a doctor hasn't signed off |
| What can each role open? | A proposed access list, not enforced. Group admin isn't in the brief |

**Not frontend gaps**

- **Backend:** 9, 42, 43, 44, 47, 56, 65. Real sign-in and roles, live payments and callbacks, statements, real messages, background jobs, domain.
- **Phones and people:** 7, 14, 23, 97, 99. Camera scanning needs a browser feature that Safari and Firefox lack. The app falls back to typing the code.
- **Phase 2:** 45, 54, 57.

## 7. Test evidence

### Commands

| Command | Result |
|---|---|
| `npm test` | 43 of 43 pass |
| `npx tsc --noEmit` | No errors |
| `npx eslint src tests` | No errors |

A production build was not run.

### Browser

Headless Chromium with a fresh profile for each run and a controlled clock starting at 9:00 AM Manila time, 22 December 2026. No console errors in any run.

| Area | Exercised |
|---|---|
| Customer | Registration, code limits and expiry, booking one and two services, failed and repeated payment, expiry of a hold, move, early and late cancel, credit, drip form, vouchers, manual discount, profile, Filipino |
| Reception | Calendar, check in, move, no-show and Undo, walk-in, phone booking with three services, registration, customer card, points, vouchers |
| Staff and clinical | Day, week, clients, alerts, finishing a service, staff booking, clearing and declining a drip, stylist refused access |
| Manager | Refunds, reconciliation, CSV, corrections, rules, hours, days off, prices, messages, all five report tabs |
| Group | Invite, activity log, reset |
| Between views | Two tabs competing for one slot, voucher lock seen by the customer, price and name changes, late verification, refund seen on the visit |
| Layout | All 35 routes at 390, 820 and 1440 px, with no sideways scrolling or unnamed buttons |

### Rule scripts

300 random sequences of 60 steps produced no crash, over-refund, negative credit or negative points. Those sequences did not include the special cases in P0-1 or P2-12, so they don't disprove them.

### Limits

- Not tried: real phones, Safari, Firefox, camera, installing the app, real notifications, screen readers.
- Checked by rule script or source only: drag and drop on the calendar in this pass, reissuing a voucher from reconciliation, editing shifts.
- Demo clocks and automated typing say nothing about real booking or registration speed.

### All 99 requirements

Rows marked * are in the matrix above. Reasons for the other rows are given here.

| Status | IDs |
|---|---|
| Verified, from the fixes* | 10, 13, 27, 37, 38, 40, 52, 53, 59, 60, 64, 69, 71, 72, 73, 74, 77, 78, 79, 82, 83, 86, 87, 89, 92, 94, 95, 96 |
| Verified, others | 1, 2, 3, 4, 5, 8, 16, 18, 20, 22, 32, 33, 34, 35, 39, 48, 51, 55, 61, 76, 80, 85, 88, 90, 91, 93, 98 |
| Partial, from the fixes* | 11, 15, 17, 19, 21, 24, 28, 29, 30, 46, 50, 58, 84 |
| Partial, others | 6 (P2-2), 25 (P2-8), 26 (P2-10), 36 (P1-1), 49 (P3), 62, 63, 66, 67, 68, 70, 75 (all P2-3) |
| Failed | 12*, 41*, 81*, 31 (P1-3) |
| Unable to verify | 7, 14, 23, 97, 99 |
| Backend | 9, 42, 43, 44, 47, 56, 65 |
| Deferred | 45, 54, 57 |

Evidence for the "Verified, others" rows:

| Evidence | IDs |
|---|---|
| Browser | 1, 2, 3, 4, 5, 8, 16, 18, 20, 22, 33, 34, 35, 39, 48, 51, 55, 88, 90, 91 |
| Browser, except shift edits (source only) | 98 |
| Rule script or project tests | 32, 85, 93 |
| Report shown in the browser, formula checked in source | 61, 76, 80 |

Seven of the partial rows share one cause, the sample launch date (P2-3). Correcting it should move those seven to verified, once rechecked.

## 8. Final verdict

**Ready for a client demonstration?** Yes for a guided walkthrough of booking, clinical review, registration, vouchers and reconciliation. No for handing it over to be explored freely, or for presenting its money reports as correct.

**Fix before a demonstration**

1. P0-1, the refund that can't be made.
2. P1-1 to P1-5, the refund message, double-counted fee, lost points, walk-in fee and over-credited points.
3. P2-3, so Targets doesn't open on zeros.
4. P2-1, vouchers on another customer's receipt.

Add a test for each regression in section 4, since the current tests miss all five.

**Before backend work starts**

1. Fix the rest of the P2 list, or agree to leave items out.
2. Get MAD Beauty's answers to section 6. Walk-in fees, voucher and receipt rules, and settlement affect how data is stored.
3. Store the earn rate with each sale, and link each credit payment to where the credit came from. P0-1 and P1-3 both come from not having these.
4. Confirm Asbir Pay's capabilities and terms.
5. Try the app on a real iPhone and Android phone, including the camera and installing it.
