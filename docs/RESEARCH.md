# MAD Beauty: similar products and what to learn from them

First pass · 2026-12-22 · four web searches. Most sources are vendor marketing pages (several written by competitors about each other), so treat feature and price claims as unverified until checked with the vendor.

## 1. The landscape

| Product | What it is | Relevant to MAD Beauty |
|---|---|---|
| **Qashier Bookings + Treats** (SG/PH) | Booking, POS and loyalty on one platform, sold in the Philippines. Treats loyalty runs in the browser, no app download | Closest local equivalent. Validates "points without an app install" (our PWA). But it assumes you use *their* POS, which MAD Beauty is keeping. |
| **Zenoti** | Enterprise salon/spa/medspa suite, built for multi-site groups: multi-location dashboards, cross-location staff rostering, deposits, **parallel booking** (several services, same start time). Custom pricing | The feature set we're building, at enterprise price. Good reference for the parallel-booking UX. |
| **Boulevard** | Premium salon/spa/medspa software for 2–20 locations, per-service deposits; loyalty on higher tiers | Reference for a polished premium client experience. US-focused. |
| **Vagaro** | Single-location strength; multi-location is closer to "multi-account". From ~$24/month | Shows why "one balance across three lounges" is not a given in off-the-shelf tools. |
| **Fresha** | Low-cost, marketplace-driven; competitor claims new-client marketplace fees around 20% of ticket | Marketplace fees argue for owning the customer relationship, which is a stated goal of the brief. |
| **Phorest** | Salon software with online deposits; recommends higher deposits for new clients and past no-shows | Matches the brief's fee rule (new customers, past no-shows pay; regulars skip). |
| **Booksy** | Booking + no-show protection (cancellation fees); claims 20% fewer cancellations | Supporting evidence for reservation fees. |
| **Salonized** | "DUO" treatments: auto-finds availability for multiple staff at once, also online | Same problem as our "Do these together". |
| **HitPay** | Payment links with GCash, Maya, QR Ph; slot stays unconfirmed until the deposit lands | The exact hold-until-paid pattern. A fallback or benchmark if Asbir Pay can't do something. |
| **Parlon** (PH) | Beauty and wellness marketplace, 700+ partner merchants | Discovery channel, not a replacement. Could list the lounges later. |
| **Pink Parlour, Lay Bare** (PH) | Salon chains with their own native apps; Pink Parlour shows loyalty points and appointments | Local customers already know branded salon apps. Ours is a PWA, so the "Add to home screen" step needs to be well designed. |

## 2. Why build instead of buy

Off-the-shelf tools cover most of the booking and loyalty features. What none of them gives MAD Beauty together:

1. **Asbir Pay** as the payment rail (the group's own product). Every vendor above routes deposits through its own payments.
2. **Keep the existing POS.** Qashier, Zenoti and others want to be the POS; MAD Beauty doesn't want to replace it.
3. **One owned customer database** across three brands, with no marketplace fees.
4. **Lovely Nest clinical review** for drips, with health data visible to clinical staff only.
5. **Brand as config** for the Asia's Lashes rebrand.

Worth stating in the plan so the "why not just use Zenoti/Qashier?" question is answered up front. If Asbir Pay or the custom POS links were dropped, buying would become a serious option.

## 3. Ideas to borrow

- **Risk-based fees** (Phorest): already in the brief. Keep the rule configurable by customer history.
- **Parallel booking** (Zenoti, Salonized DUO): show both staff side by side and the time saved; auto-pick the earliest time where both are free.
- **Hold until paid** (HitPay): confirm the slot only on the payment webhook, as the brief says.
- **Browser-based loyalty** (Qashier Treats): sign-up and wallet in the browser, install optional.
- **Rooms and chairs**: one guide notes good salon schedulers book the room together with the staff. The brief doesn't mention rooms or drip chairs. **Ask:** does Lovely Nest have limited drip chairs or treatment rooms that also need booking?

## 4. Follow-ups

- Get a Qashier demo to benchmark counter speed and loyalty UX in the Philippine market.
- Confirm whether rooms and chairs are a constraint at any lounge.
- Check PH no-show baselines independently (the 20–30% figure found is vendor-cited); the 4-week baseline sheet in the brief is the real answer.

## Sources

- [HitPay: booking deposits for salons and spas (PH)](https://hitpayapp.com/ph/blog/booking-deposits-salons-spas-southeast-asia)
- [HitPay: wellness payment solutions](https://hitpayapp.com/my/solutions/wellness-payment-solutions)
- [Qashier: salon booking and loyalty on the same platform (PH)](https://qashier.com/ph/resources-center/628/why-salon-booking-loyalty-same-platform-philippines)
- [Qashier: guide to running a modern beauty salon in the Philippines](https://qashier.com/ph/blog/2026/04/13/complete-guide-running-modern-beauty-salon-philippines/)
- [Phorest: online deposits](https://www.phorest.com/blog/guarantee-client-commitment-online-deposits-feature/)
- [Booksy: no-show protection](https://biz.booksy.com/features/no-show-protection)
- [HashMicro: Philippine online booking systems](https://www.hashmicro.com/ph/blog/online-booking-system/)
- [Zenoti: best salon software comparison](https://zenoti.com/thecheckin/best-salon-software-comparison)
- [Zenoti: Boulevard alternatives](https://www.zenoti.com/thecheckin/alternatives/boulevard)
- [Zenoti: Zenoti vs Vagaro](https://www.zenoti.com/en-uk/thecheckin/zenoti-vs-vagaro)
- [Vagaro: Fresha alternatives](https://www.vagaro.com/learn/fresha-alternatives)
- [Capterra: Zenoti vs Vagaro](https://www.capterra.com/compare/131057-153752/ZENOTI-vs-Vagaro)
- [Zenoti: parallel booking](https://www.zenoti.com/en-uk/thecheckin/online-booking-details-that-make-a-difference-for-salons-and-spas-guest-specific-service-durations-and-parallel-booking)
- [Zenoti: salon scheduling software guide](https://www.zenoti.com/thecheckin/salon-scheduling-software-guide)
- [Salonized: advanced calendar (DUO treatments)](https://salonized.com/en/advanced-calendar)
- [Tatler Asia: Parlon profile](https://www.tatlerasia.com/style/beauty/claire-ongcangco-parlon)
- [Pink Parlour Philippines on the App Store](https://apple.co/3bZEFFv)
- [Lay Bare on the App Store](https://apps.apple.com/ph/app/lay-bare/id1492384941)
