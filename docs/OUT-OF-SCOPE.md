# Not in the brief, but likely to be asked for

Started 22 December 2026. None of these are in the developer briefer v1.0. The first list is small gaps in things the app already does, and the before-launch ones were fixed on 22 December 2026. The rest are not built. Agree the scope before building any of them.

## Gaps in what we already have

Checked against the code on 22 December 2026. The before-launch gaps are listed under "Fixed" below.

| Gap | What happens today | When |
| --- | --- | --- |
| **Blocking time on the calendar** | Only the daily break and whole days off. No way to block an hour for a meeting or training. | Soon after |
| **Staff who only do some services** | Skills are by type (lashes, nails, brows, drip). A new stylist who does classic sets is also offered for volume sets. | Soon after |
| **Moving everyone when staff call in sick** | Affected visits are flagged, then moved one at a time | Soon after |
| **Same customer registered twice** | Two emails make two people, and their points can't be merged | Soon after |
| **Real photos and descriptions for services** | Managers choose from our set of pictures. No upload and no description. | Soon after |
| **Order of services** | New services go at the end. Managers can hide a service, not reorder or delete it. | Later |
| **Editing message wording** | Reminders and other messages are written in the code, in English and Filipino | Later |
| **Editing the tips on the booked screen** | "Come with clean lashes" and the others are our placeholder wording, fixed in the code | Later |
| **New service types and lounges** | Four types and three lounges are fixed. A massage or a fourth lounge needs a developer. | Later |

### Fixed on 22 December 2026

All on sample data, like the rest of the app.

| Gap | How it works now | Still needed |
| --- | --- | --- |
| **Prices saved with a booking** | Each service in a visit keeps the price it was booked at, through moves and staff changes | |
| **Holidays and closures** | Managers add closed days with a reason, for one lounge or several. Customers see the reason and can't book. Whole days only. | MAD Beauty's holiday list |
| **Staff who leave** | A last working day. Nobody can book them after it, and past visits stay in reports. | Their app access is turned off separately, by a group admin under Team |
| **Lounge address, map and phone** | Shown to customers, with a map link and tap to call | Real addresses and phone numbers. The current ones are placeholders. |
| **Changing a customer's email** | From the customer's profile or at the counter. The old email stays until a code sent to the new one is entered, and is then told about the change. | Real email sending |
| **Different hours on different days** | Lounge hours, shifts and breaks can differ by weekday | Real hours |
| **Editing health questions** | Only a doctor can change or approve them, in English and Filipino. Answers already given keep the questions as asked. | Lovely Nest's doctor still has to approve the draft. Until then it shows as a draft but does not block drip bookings. |

When a closure, new hours or a leaver affects visits already booked, those visits stay and are listed as needing a new time or person. The lounge moves them one at a time. Customers are not messaged until the time changes.

## New features

| Idea | Why it may come up | What we have today | What it would touch |
| --- | --- | --- | --- |
| **Book for several people in one go** (friends, mother and daughter, bridal group) | Common at lounges, and people like to be served together | One booking is for one customer. That customer can have two services at the same time with different staff. For a group, each person books separately. | Guests on a booking, one fee or one each, who earns the points, allergies and health forms per person, cancelling one guest |
| **Book for someone else** (a child, a parent, a gift) | People often book for family | The booking, notes and allergy flag belong to the person signed in | A guest name and contact, who gets the reminders, consent for minors |
| **Waitlist for full days** | Cancellations leave gaps that others would take | A full day shows no times | A waitlist, an alert when a time opens, how long the offer lasts |
| **Repeat bookings** (a refill every three weeks) | Lash refills and nails repeat | "Book again" repeats one visit | A series, changing one or all, fees per visit |
| **Add-ons on a service** (nail art per nail, gel removal) | Affects both price and time | Every service is fixed. Online bookings can have two. | Add-ons per service, extra minutes and price |
| **Staff photos and past work** | People choose a stylist by their work | Staff names only | Uploads, consent from staff and customers |
| **Reference photos from the customer** | "I want nails like this" | Notes are written by staff | Upload, storage, who can see them |
| **Chat with the lounge in the app** | Customers will want to ask before booking | None | Who answers, and when. A phone or Messenger link covers most of it. |
| **Running late button** | Saves a call to the counter | Staff mark a no-show by hand | A message to the desk, a grace period rule |
| **Tips for staff** | Often asked for once payments are in an app | None. Full payment stays at the POS. | Conflicts with the brief's rule that the app only takes reservation fees |
| **Close my account and download my data** | People have rights over their data under the Data Privacy Act | None in the app | Needs legal advice before launch |
| **Rating a visit privately** | Lounges want to hear about a bad visit before it reaches Facebook | None. Public reviews are ruled out below. | One question after the visit, who sees it |
| **Gift cards** | Common at Christmas and for birthdays | None | Real money held for customers, so it needs legal and accounting advice |
| **First-visit or slow-day offers** | Fills quiet mornings | One price per service | Offer rules, how they mix with points |
| **Patch test reminder** | Lash glue and tint can cause reactions | An allergy note on the customer | A rule per service and a short visit before the first set |
| **Before and after photos on a visit** | Helps staff repeat a look | Written notes | Storage, consent, who can see them |
| **Rooms, chairs and drip stations** | Two staff may be free with only one bed | Only staff time is checked | Capacity per lounge in the booking rules |
| **Stock for lashes, polish and drips** | Lounges run out | None | A separate system, probably not this app |
| **More languages** | Tourists and Cebuano speakers | English and Filipino | Cebuano reminders are already in Phase 2 |

## Already ruled out or postponed by the brief

Do not add these without a change to the brief.

- **Out of scope for now:** native iOS and Android apps, booking through a Messenger chatbot, SMS codes, marketing automation, memberships, packages, referrals, combo promos, birthday vouchers, POS integration, commissions and payroll, reviews, wallet passes, and the Asia's Lashes rebrand itself.
- **Phase 2:** points tiers, Cebuano reminders, incentives for adding a mobile number, the rewards catalogue, and points used towards the reservation fee.

## Suggested order

1. The "soon after" gaps, starting with blocking time and staff who only do some services.
2. Booking for several people. The largest item here, because it changes fees, points and health forms.
