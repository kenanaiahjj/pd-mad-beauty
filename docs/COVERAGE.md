# Brief coverage

Checked 2026-12-22 against *MAD Beauty Developer Briefer v1.0*. Every screen runs on sample data kept in the browser. Nothing is sent, charged or stored on a server.

## Screens

| Brief | Where |
|---|---|
| C01 Email and code, C02 Your details | `/start`, `/welcome` |
| C03 Home, C04 Wallet | `/`, `/wallet` |
| C05 Services, C06 Staff and together, C07 Time | `/book` |
| C08 Fee checkout, C09 Confirmed | `/pay`, `/asbir-pay` (simulated Asbir Pay page), `/booked` |
| C10 Voucher | `/voucher` |
| Visits, move, cancel, receipt, inbox, profile, language | `/visits`, `/visit`, `/inbox`, `/profile` |
| R01 Day calendar, R02 New booking or walk-in | `/desk`, `/desk/new` |
| R03 Counter registration, R04 Customer lookup | `/desk/register`, `/desk/customers` |
| R05 Voucher, R06 Points, scenario A manual discount | `/desk/voucher`, `/desk/points` |
| S01 My schedule, staff booking, clinical review | `/me`, `/me/new`, `/me/clinical` |
| M01 Reconciliation | `/admin/reconciliation` |
| Approvals, bookings, fees and refunds, customers, services, schedules, rules and pairs, lounge brands, messages | `/admin` and its pages |
| Daily, weekly and monthly reports, success metrics, tracking | `/admin/reports` |

## Brief gaps closed on 2026-12-23

- A receipt belongs to one customer at one lounge, for points and vouchers.
- A manager approves a large voucher at the counter with a PIN, five tries for each voucher. The page shows a preview PIN. Real PINs need the server.
- Reception can put services from several lounges in one visit. It happens at the drip's lounge, or else at the first service's lounge. Customers can do this too, for the lounges a manager allows under Rules (now only Mija Studio and Asia's Lashes), and only for services that can run at the same time.
- A drip can't be cleared after its time. It moves to the "needs a new time" list.
- Moving a visit into the next 24 hours sends one message.
- A correction that leaves points below zero needs a yes.
- Philippine mobile numbers are checked. Customers have a member number, such as MAD-0000-0001.
- Add points has a field for other POS discounts. The counter has the privacy notice.

Not added: Reports in reception's menu. The mockups show it, but the brief's role table gives reports to managers. Still open: hair and facial services, which need MAD Beauty's real menu. Tests: `tests/brief.test.ts`.

## Added beyond the brief

**Superadmin** (`/group`), for whoever runs all three lounges:

- **Overview:** the lounges side by side, what needs a look, and the latest activity.
- **Team and access:** invite people, change their role and lounges, turn access off and on.
- **Roles:** what each role can open. From the brief: only clinical staff see health answers, and only managers correct receipts or refund. The other rows are a proposal for MAD Beauty to confirm.
- **Activity log:** staff actions in every view are recorded, with who, when and which lounge. It says when notes or allergies change, but never what they say, and health answers never appear. It does include refund, cancellation and correction reasons as staff typed them.

## States checked

- **Sign-in:** wrong code, fifth wrong try, expired code, resend timer, slow email saved as pending verification, returning customer.
- **Booking:** time too close to move online, late cancel keeps the fee, early cancel gives store credit, lounge cancel, clinical review pending, cleared and declined.
- **Payment:** hold timer, simulated Asbir Pay checkout (approve, decline or cancel), failed payment, expired hold releases the time, paid, partial refund.
- **Points and vouchers:** too few points, unverified email, duplicate receipt, voucher locked, used, unknown, expired with points returned, manager approval.
- **App:** loading, empty lists, unknown visit, page not found, offline. The error page is built but was not triggered in testing.

## Acceptance checks

| Check | Result |
|---|---|
| A slot shows only when all chosen staff are free | Tested |
| A drip can't confirm before clinical review | Tested |
| Two staff together only for allowed pairs | Tested |
| An unpaid hold releases its slot | Tested |
| Unverified customers can book and earn, not redeem | Tested |
| A receipt number can't earn twice | Tested |
| One balance across the lounges | Tested |
| Payment confirms the booking without staff | Works with simulated payments. Needs Asbir Pay |
| Payments carry lounge, booking and amount | Works with simulated payments |
| Refunds update the booking and receipt | Works with simulated refunds |
| Registration under 30 seconds, booking under 60 | Timed by the app. Needs a test with real people |

## Not real yet

| Part | Needs |
|---|---|
| Shared data across devices | Database and server. Today each browser has its own copy |
| Staff sign-in and roles | Sign-in. The access table and accounts exist but limit nothing yet, and invites aren't emailed. **Anyone can open every view**, including clinical answers, so use sample data only |
| Who did what, in the activity log | Staff sign-in. Each view uses one sample person for now |
| Redemptions by receptionist | Staff sign-in |
| GCash, Maya, QR Ph, refunds, settlement reports | Asbir Pay's nine answers. The checkout is simulated at `/asbir-pay` until then |
| Email codes, email delivery times, bounces, opens | Email provider |
| Push | Service worker is ready. Needs keys and a server to send |
| Messenger and SMS | Meta page access and an SMS gateway |
| Mixpanel | Project key. Event names and properties already follow the brief |
| POS totals for reconciliation | The day's POS report. Sample lines for now |

## Needs a person

- Lovely Nest's doctor: health questions and drip wording.
- A native speaker: Filipino text.
- MAD Beauty: every fee, points and voucher amount. All are settings in `/admin/rules`.
- Baseline no-show rate, for the "half of baseline" target.

### Questions for the stakeholders

Open since 2026-12-23. The app keeps today's behaviour until they answer.

1. **Last-minute drips:** customers can book a drip about 20 minutes ahead, though a nurse must review it first. Should there be a minimum notice?
2. **Visits with no receipt:** a free redo can't be completed, because completing a visit needs a sale. Should that be allowed?
3. **Booking further ahead:** reception's day list stops at two weeks unless they start from the calendar. Should it go further?
4. **Discount requests:** neither the customer nor reception can cancel one. It runs out after 10 minutes. Should they be able to?
5. **Changing a visit's services:** when reception adds or swaps a service, should the reservation fee change too? It stays the same for now.

Phase 2 in the brief, so not built: tiers, Cebuano, rewards catalog (C), points on fees (D).
