# Getting ready for a real backend

The prototype is front end only. Nothing here is built. It says what to replace once the stakeholders approve.

## How a change works today

A screen calls `act(rule, "Saved")` in `src/lib/demo/act.ts`. The rule is one named function that takes plain input, checks it, then saves or throws a `RuleError` with a message for the person. Screens don't edit data themselves, apart from Undo.

With a backend, each function becomes one endpoint with the same input and the same refusals. `act` waits for the reply and shows the message.

| Area | Functions | File |
| --- | --- | --- |
| Services and types | `saveService`, `removeService`, `restoreService`, `saveServiceOrder`, `featureService`, `saveKind`, `removeKind`, `saveKindOrder` | `catalog.ts` |
| Lounges and closures | `saveLounge`, `removeLounge`, `addClosure`, `saveClosure`, `removeClosure` | `rules.ts`, `catalog.ts` |
| Staff and access | `saveStaff`, `removeStaff`, `saveAccount`, `setAccess`, `resendInvite`, `cancelInvite` | `rules.ts`, `catalog.ts`, `accounts.ts` |
| Customers | `register`, `saveProfile`, `requestEmailChange`, `fixNewEmail`, `saveNotes`, `removeCustomer` | `rules.ts`, `catalog.ts` |
| Visits | `createBooking`, `reschedule`, `setVisitService`, `removeVisitService`, `cancelBooking`, `checkIn`, `markNoShow` | `rules.ts` |
| Points and vouchers | `creditPoints`, `correctSale`, `makeVoucher`, `validateVoucher`, `redeemVoucher`, `cancelVoucher` | `rules.ts` |
| Money checks | `refund`, `addPosDiscount`, `removePosDiscount`, `resolveMismatch` | `rules.ts` |
| Rules and wording | `saveRules`, `saveWording` | `rules.ts`, `catalog.ts` |

Two saves do more than their name says. `saveStaff` with another lounge also moves that person's account, and leaves their old visits flagged. The service form calls `saveService` and `featureService` together, so both must save or neither.

## What has to change

- **Undo** puts the old data back in the browser. Each one needs its own endpoint, or a short delay before the change is sent.
- **Pictures** are shrunk and saved inside the data. `readPicture` in `src/lib/read-picture.ts` becomes the upload and returns an address. Pictures can already be web addresses.
- **Who may do what** is only shown, not enforced. The server has to check it.
- **Two people at once:** the server has to check again that a time is free when it saves.
