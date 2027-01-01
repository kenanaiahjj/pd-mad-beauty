# MAD Beauty: visual style

2026-12-22. Reference: the [Lovi iOS app on Mobbin](https://mobbin.com/apps/lovi-ios-a3579a78-5f71-4605-8b4f-07b28595c3f5/edb007ea-76af-4349-a20e-6c02973808ec/screens), followed for its restraint as much as its shapes, with its blue changed to rose. Made quieter on 2026-12-22, because the first version was too loud and looked generated.

- See it: run `npm run dev`, then open `/` for customers, `/desk` for reception, `/me` for staff, `/admin` for managers and `/group` for the superadmin. The first mock-up is in `prototypes/design-preview/` and uses older colours.
- Tokens: [src/styles/tokens.css](../src/styles/tokens.css). The customer app and the dashboards both read this file.

## The main rule

Lovi's blue (`#5363fd`) is as strong as our rose. Lovi looks calm because the blue appears only on the main button and on what is chosen. Everything else is white, warm grey and near-black, and the product photos bring the rest of the colour. So:

1. Rose is for the main button, the chosen item, the current tab, small links and the unread dot. Nothing else.
2. Pages, picture backgrounds, icons and secondary buttons are neutral.
3. One dark card per screen at most (member card, voucher or booked card).
4. No second accent, no glow around things, no colour washes behind pages, no moving gradients except the sign-in screen.

## Words and hierarchy

The user's rule from 2026-12-22: elements and actions speak for themselves. If something needs explaining, the hierarchy does the work first.

1. Write a fact as a row, not a sentence: name on the left, value on the right (`Line` in `src/components/customer/screen.tsx`). Details go under the name in 14px grey.
2. A button is one or two words: Move, Cancel, Rebook, Pay ₱540.
3. Say each thing once per screen, plus on the main button when it is a price.
4. Use a mark instead of a word when it is well known: the verified tick, a map pin, minus and plus.
5. Keep a sentence only for money rules, deadlines, consent, errors and what to do next. The brief needs the earn rate, the fee rules, the estimate, the privacy notice and the reason for asking for a mobile number, so those stay, but short.

Spacing: 8px between white sections, 12px between rows, 20px either side of a hairline, 28px between a choice and its summary. Order of size: page title 32px, amount to pay 40px, section title 19px, text 16px, details 14px.

## What we saw in Lovi

From about 35 Lovi screens on Mobbin. Colours were sampled from the pictures, so they are close, not exact.

| Part | Lovi | Ours |
|---|---|---|
| Page background | `#f7f5f4`, flat | `--canvas`, the same |
| Sections | White, 28px corners, thin gaps between them | Same, 16px in from the screen edge |
| Main button | Solid blue pill, a thin pale edge about 10px deep, white text. Nearly invisible when disabled | Rose, `--glow-rim`; disabled is `--fill-strong` |
| Secondary text | Plain grey, straight under the title, no label above it | `--ink-muted` |
| Lists (settings) | One white group, hairlines, black line icons, grey chevron | Inbox, profile, points history |
| Product lists | Photo, name, grey detail line, round tick | Book, Visits |
| Choices | White capsule for the current filter; a thin blue outline for a chosen plan; round tick for multi-select | White capsule for filters, rose outline with a faint tint for times and payment, rose tick on a tinted row for services and staff |
| Details and settings | Name left, value right, hairline, grey chevron | Same in Profile. You type in the row, and Save appears only after a change |
| Tab bar | Thin black icons, the current one solid pink | Same, in rose |
| Colour behind a page | A faint sky on Today, almost nothing elsewhere | A faint blush on Home only |
| Badges | Small solid pills | Soft tints, because ours sit on more rows |
| Yellow price pill | Marks a link to a shop | Not used. Prices are plain text |

## Components

| Element | Rule |
|---|---|
| Main button | `Button size="cta"`, 60px pill. One per screen or section. In a list of cards, only the current one gets it |
| Quiet buttons and unchosen options | No outline. White on the grey page, grey inside a white section. `--quiet` in `globals.css` picks the right one |
| Filters and days | Plain grey text. Only the current one gets a white capsule |
| Fields | Grey fill, no outline until focused or wrong |
| Keyboard focus | Buttons, links, rows and switches: one 2px rose line, 2px outside the shape. White on the dark card and the sign-in picture. Inside the edge (`--ring-offset`) where a list or table would cut it off. Set once in `globals.css`; components add nothing |
| Focused field | Rose edge and a faint rose halo |
| Field with an error | `--bad-line` edge, with the reason under the field. Never the browser's own pop-up: use `useProblem` (`TextField` already does) |
| Hover and disabled | Quiet controls go one grey darker on hover. Disabled is `--fill-strong` for the main button and fields, faded for the rest |
| Chosen option | Rose outline with a faint tint, in every view. Never a solid rose pill, which is for buttons |
| Service | Always shown with its picture: booking, staff choice, visit |
| View or filter switch | A white pill sliding in a grey track: `Choices view` (Day and Week, All and To follow up). Rose outline is only for a choice that gets saved |
| Weekdays | An even grid, seven across or four on narrow cards: `Choices week` |
| Date field | `DateInput`: reads "2 Dec 2026" or "Add date", and a tap anywhere opens the calendar |
| Sheets on phones | A form with several fields opens at its top with no keyboard. A single field gets the keyboard at once |
| Corners | Sections 28px, cards inside them 24px, pictures and rows 20px, small pictures 12 to 16px, controls full pills. Use the scale in `globals.css`, not one-off values |
| Icons | Line weight 1.6 to 1.7 |
| Other buttons | `variant="secondary"`: neutral fill, dark text. `ghost` for the least important |
| Round buttons | White, 44px, dark icon, soft neutral shadow (`--shadow-orb`) |
| Close button in a sheet | Small grey circle, 28px, inside a 44px touch area |
| Headings | Host Grotesk, 32px, one colour. Section titles 19px, `title`, 32px of space above |
| Body text | Inter Tight, 16px, with 14px grey for details, spacing -0.012em. Large numbers no tighter than -0.03em |
| Lists | Pictures 64 to 68px on `--shell`. Hairlines only in text-only lists |
| Home | Greeting, member card, voucher row, next visit, lounges, book again. Every section has a plain left-aligned title |
| Badges | Soft tint with dark text of the same hue: green for done, amber for waiting, red for a problem, grey for facts. Customers see no badge on a confirmed visit |
| Navigation | Four thin dark line icons with labels, fading into the page. The current one is solid rose |
| Welcome and sign-in | Slow folds of rose and blush, one hue, deeper behind the white logo and line. No tile around the logo. Email, code and details open in a tall sheet |
| Logo | `src/components/logo.tsx`, one colour, from the picture the user sent on 2026-12-22 (`src/assets/brand/logo-original.png`). Its lettering is close to Lovi's own logo, so review it before launch |
| Book | One lounge's menu at a time. When another lounge can join at the same time, the tray offers "Add from Asia's Lashes" and its matching services say "Same time". The lounges sit side by side in one row that stays at the top, so none comes first. Then a slim dark banner (100px) with one service the manager picked, lit from the left by a small straight card (`spill`, `spill-card`) with a darker one fanned out behind it (`spill-back`), which springs into place: dark at the top, bright at the bottom, with one line icon that matches the picture the manager chose (`service-glyph.tsx`). A lounge's own photo fills the card instead. No fingertip or bullet shapes, then services under a heading per type. Search looks through every lounge. Only one row of tabs on this page. A "Your visit" tray appears once something is chosen |
| Lounge marks | `src/components/lounge-mark.tsx`. Each lounge's own logo reduced to one colour and balanced to look the same size. Wine on Home; `seal` puts it on a dark glass tile in booking, a visit and the booked card. The name always sits beside it. An uploaded logo replaces the mark and keeps its colours. The Asia's Lashes butterfly is traced from an 88×100px file, so replace it with the original before launch |
| Member card (`aura`) | Near-black wine, soft beams from the top right, rose light pooling at the bottom, a lit rim, fine grain and a little dust. The light is `AuraLight` (`aura-light.tsx`) and sits behind the content, so it never tints a QR. Keep the middle of each fade a strong pink: pale pink over near-black turns grey. White text stays on the dark side; `--pool` and `--pool-y` move the light when something sits at the bottom. Figures use `aura-figure`, buttons on it `aura-glass`. On Home it stays short (about 230px), so the next visit and the lounges show without scrolling: points beside a small QR, and one glass button: use points, or how many are left to the next voucher, filling up. Wallet has a large QR with the earning rate under it, and the logo. Also used for the booked card, Welcome, the voucher ticket and the points strip at reception. It is the only QR on a page |
| Voucher ticket | `voucher-ticket.tsx`: the same light on a ticket with notches and a tear line, and frosted glass on its corner. Petals pressed into the paper show only where the light crosses. The glass edge splits light into peach and lilac, the only place those colours appear. Shown right after making a voucher (`/voucher?code=`) and small above the QR in the code sheet. The QR itself is always flat and still |
| Gem | `gem.tsx`: a small block of rose glass with a number inside a ring of sparks: points just earned (Welcome, a finished visit) and visit milestones |
| Visit milestones | `milestones.tsx`: a gem for the 1st, 5th, 10th, 25th, 50th and 100th finished visit, with one spark for every visit. Large on the visit that reached it, where it turns into place once. The set is in Visits, four to a row and still, with the next one in grey. A keepsake only: no points or perks |
| Wallet | Member card with the QR, then two tabs: Vouchers and Points history. It always opens on Vouchers, because they run out in a day. A voucher is a row with a small ticket (`MiniTicket`) whose light spills onto it, its end time and a QR icon. The whole row opens its QR in a sheet, so two codes are never on screen together. History shows the latest five, then "Show all" |

### Motion

Buttons shrink slightly when pressed (150ms). Sheets slide up in 450ms and leave in 250ms, the same way they came. There is no confetti. People who ask their phone for less motion get fades instead. Curves are the `--curve-*` tokens. Three things keep moving, all slowly: the welcome background, the light in the member card (7 to 14s each way), and a voucher ticket (its light, 14s each way; a new one also floats by 1 or 2px). The specks of dust on the card twinkle one at a time, every 5 to 10s. The sparks in a gem turn once in 36s. They use only transform and opacity, and stay still when less motion is asked for. Staff pages use `<AuraLight still />`.

Customer app rules, after Emil Kowalski's guidelines:

- Things opened many times a day don't animate: the tab bar, moving between pages, the times on a day, the payment countdown. Home makes its entrance once, on first open.
- Steps of one flow (sign-in, booking, moving a visit) slide 28px in 260ms: forward from the right, back from the left. The back button and the bottom button stay still.
- A value or icon that changes in place settles in 150 to 200ms. The booking tray leaves the way it came, faster.
- A bottom sheet with a bar at the top can be pulled down to close: a flick, or a slow pull past a quarter of its height. The bar and the gesture are one part, `src/components/ui/sheet-handle.tsx`, so never draw the bar by itself. On wide screens dialogs sit in the middle and don't drag.
- A wrong code shakes once, always with the reason in words.
- The booking confirmation is the one slow moment, because it is rare. See Booked screen.
- The Home card turns a little toward the finger or mouse (`lean` in `motion.tsx`), and its light follows.
- While someone chooses an amount, the ticket stays put and its light drifts, like the Home card. Changing the amount moves only the number.
- A new voucher rises under the glass, then the glass slides to its corner (1.5s, once per voucher). The ticket leans toward the finger; the pressed logo and the light change as it turns.
- When points went up since the customer last looked, the number counts up and the beam crosses the card (about 1.5s). Otherwise the member card never moves.
- Next.js keeps visited pages and shows them again, which replays CSS entrances. Use `useStepIn` and `Swap` from `src/components/customer/motion.tsx`, which remember what was already shown.

## What we do not take

Lovi's logo, name, smiley character, photos, illustrations and wording. The product pictures are our own 3D renders and stand in for real lounge photos (`src/assets/products/`). Their background is one warm grey, `--shell`. The earlier pink versions are in `prototypes/products-pink/`.

## Colours

| Token | Value | Use |
|---|---|---|
| `--pink-500` | `#d42a66` | Main button and what is chosen. White text on it is about 4.9:1 |
| `--pink-600` | `#a81c4e` | Small rose text |
| `--pink-50`, `-100`, `-200` | `#fcf5f6`, `#f8eaed`, `#f1d5dc` | Chosen row, soft badge, text selection |
| `--wine`, `-mid`, `-soft` | `#3a1223`, `#7d2c4a`, `#bf6a86` | The dark card only |
| `--canvas`, `--shell`, `--fill`, `--fill-strong` | `#f7f5f4`, `#f5f3f2`, `#f5f3f2`, `#edeae8` | Page, picture background, secondary button, disabled |
| `--ink`, `--ink-muted` | `#232021`, `#6f6a69` | Text |

Headings are one colour. We tried a second pink tone on part of a heading and removed it on 22 December 2026, because it looked generated. Lilac, coral, orchid and yellow were removed the same day for the same reason.

## Dashboards (receptionist, manager)

- Adding or opening something shows over the current page (`src/components/panels.tsx`): from the right on a desktop with a mouse, as a window in the middle on a tablet (`[data-panel]` in `globals.css`): new booking, register, add points, use a voucher, visit and customer card. It fills the screen on phones. Panels can stack, and closing one returns to the one below with its form intact. Forms don't close on an outside tap. Short edit forms (service, staff, team) stay as pop-ups.

- Overview pages, the manager's Today and the group Overview (shared parts in `src/components/overview.tsx`): the key figures sit beside the title with no boxes, work that needs an answer comes next, tables come last. Keep tables to the few columns someone acts on and leave the rest to Reports. Show zero money as a grey dash, and progress as a wine-coloured bar with the count in words.
- Every other staff page follows four rules:
  1. Filters sit in one row above the content, with no visible labels (`Toolbar` in `src/components/app-shell.tsx`, `compact` on the fields).
  2. Facts are rows, name left and value right (`Line`). Settings are rows too, with the unit beside the field (`src/components/admin/rules-screen.tsx`).
  3. A coloured badge marks something to notice. Normal states (paid, active, offered, completed) are plain text in tables and lists.
  4. Buttons repeated on every row (Edit, Open, Refund) have no outline.
- Rare actions stay behind a quiet button, such as the manual discount in Add points. Preview-only controls go last on the page.
- On phones, staff pages keep New booking as a round button at the bottom right.
- shadcn/ui, reading the same tokens, so they match the customer app.
- Same shapes and colours, with more information on screen. Tables stay plain.
- Status always has a word as well as a colour.
- Cards, buttons, text fields, badges and dialogs are shadcn components in `src/components/ui`, shared with the customer app.
- The side menu, tables, tabs, dropdowns, switches, tick boxes, option pills and lists use [Fluid Functionalism](https://www.fluidfunctionalism.com/) (MIT), in `src/components/fluid`. Staff side only.
- One pale grey highlight (`--hover`) glides down a list with the pointer. The chosen item's background slides to its new place. Movement takes 80 to 240ms and is switched off when less motion is asked for.
- We changed its grey to our pink, its sharp corners to 16px or full pills, and its 36px controls to 44px for tablets and phones.
- Reception calendar: keep what sits above the grid short, so staff see the day at once. Arrivals are one strip, filters are 44px with no visible label (`compact` on `SelectField`), and the instructions open from the help button.
- Calendar: drag a visit to a new time, person or day (hold it over the day arrows). On touch, hold first, then drag. All services in a visit move together. A new time asks for a yes, because the customer gets a message. A new person saves at once, with Undo. Click or tap an empty time to book it.
- Calendar blocks: white is still to come, tinted is in the lounge now, grey is done, dashed is pending. Text starts at the top. The time line runs behind the blocks, with the time beside it.
- Keys: Cmd K or Ctrl K finds a customer or page. On the calendar, T is today, J next day, K previous day, N new booking.
- Below 1024px the side menu opens from a button. Tables that don't fit turn into stacked rows (`src/components/data-table.tsx`). Stacked rows leave out `wideOnly` columns, `usual` values, empty values and dashes (`data-none`). The row’s button sits in its top right corner. Tables repeated per lounge set a `width` for each column so they line up.
- To update a part, copy it by hand. `shadcn add` would write over `src/components/ui`.

## A2UI and AI SDK UI

Not used. A2UI lets an AI assistant build interface pieces, and AI SDK UI and Vercel's AI Elements (built on shadcn) are for chat screens. The brief has no assistant. Asked again on 2026-12-22 for the visual restyle: they would not help with it. Look at both again if one is added, for example "ask about today's numbers" for managers.
Trial on 2026-12-22 with `@a2ui/react` 0.17.2, `@a2ui/web_core` 0.19.0 and zod 4.6.7: data bindings in our own components were not filled in, strict checking rejected even A2UI's own components, and the default setting accepted components we had not defined.

## Booked screen

- Right after booking, the Welcome screen's silk fills the page with "You're booked, Bea" and a tick. It then folds down into the visit's card, the tick travels to the card's corner, and light crosses the card once. About 3 seconds, and a tap skips it.
- It plays once for each booking in a browser tab. Opening the page again sets the card down on its own. A visit still waiting for a nurse never gets it, because it isn't confirmed.
- The card leans toward the finger and catches the light.
- Tapping the card turns it to the check-in QR code.
- With less motion asked for, there is no silk and the card fades in.
- Code: `src/components/customer/booked-moment.tsx`, `src/components/customer/appointment-card.tsx`, `screens/booked.tsx`. There are 15 product pictures, all our own renders.

## Sizes: staff, manager and group pages

Follows the `responsive-strategy` skill: a layout changes where its content stops fitting, measured with the sample data, not at device sizes.

| Part | Rule |
|---|---|
| Menu | Full from 76.75rem (`menu:`): 256px beside the widest table. Icons from 48rem, with a button on top for the full menu. Below that, only the button. The width is in `globals.css` and `use-mobile.ts`; change both |
| Tables | `DataTable` turns into stacked rows by the room it has. Pick `stack` by the narrowest width where the longest row fits: `full` 54rem (an iPad on its side still gets the table), `wide` 48rem, `middle` 41rem, `medium` 36rem |
| Side by side sections | Ask their container (`@container`), never the window |
| Page edge and title | Grow smoothly from a 360px to a 1280px window: edge 12 to 24px, title 26 to 32px. Controls and rows stay the same size |
| Notch | Page edges and panels use `env(safe-area-inset-*)` |
| Calendar | Stays a grid and scrolls sideways inside its own frame |

Measured on 2026-12-23: Fees 885px, Messages 869px, Reconciliation 819px, Staff schedules 774px, Services 640px. Measure again when a table gains a column.

## Reading and using staff pages

- **Tables:** give a row `sort` values where order helps, `open` when the row has one obvious action (keep the button for the keyboard), and `total` when the rows add up. No total by staff, because shared visits are in two rows. Don't sort a list that is cut to the latest few.
- **Calendar:** 13px text and 14px names, nothing under 12px. An hour is 90px, so four lines fit. The fee is bold only when there is one. Linked visits (V1) carry a link icon, and the tooltip names the other staff member.
- **Dates:** the date field shows the day on screen and jumps to any other. Page titles match the menu.
- **Money words:** Before refunds, Fees paid (after refunds), Deduct from bills. The same words on every page.
- **My day:** the week starts from today and arrows move a week at a time. The calendar button opens any date, past or future, and Today goes back. A dot marks a day with visits.
- **Removing:** the button is last in the edit window, in the quiet red. Something with visits stays in past records. If it can't be removed, say why or leave the button out. Offer Undo, and ask first when there is none.
- **Pictures:** `PictureField` offers ours first, then "Your photo". Photos are cropped to a square.
- **Messages after saving:** bottom left on a computer, top centre on tablets and phones, so they never cover a button.
- **Windows on a tablet:** the one underneath fades out while another is open.
- **Search:** toolbar search fields have the magnifier. Long lists of people or payments get one.

## Lists that grow

Every list has to work with 40 staff, 70 services and 7 lounges. The controls below appear only when a list is long, so a small lounge keeps the simple page.

- **Pickers:** `SelectField` adds a search box by itself past 10 options (`src/components/fluid/search-select.tsx`). Don't use `Choices` for something that can pass about four options.
- **Tables:** give `page`. Staff schedules and Services also get a search and a lounge filter, past 12 people or 24 services.
- **Customers choosing staff:** up to 7 are listed. Past that, the 5 who are free soonest, then "All 12 staff" with a search. Someone picked from the full list joins the short one.
- **Customers choosing services:** a lounge with more than 9 shows two of each type, then "All 27 services". The search looks at names, types and lounges.
- **Customer lists:** Visits shows the last 5 past visits, Wallet history and Inbox their latest few, then "Show all".
- **Staff clients:** whoever comes next is first, then the most recent. The search appears past 6 clients.
- **Calendar:** columns follow the lounges. Past 8 columns, people who are off with no visits are hidden behind "Show 4 off".
- **Reception booking:** staff starts on "Anyone", which shows every open time and names the person once a time is chosen.
- **Finding times:** use `openTimes` or `earliestTime`. They ask who is free at each time. Never try every combination of staff.
- **Matching:** use `matches` from `src/lib/search.ts`, so words work in any order everywhere.
- **Text in search fields:** 16px on touch screens, or an iPhone zooms in.

## States to cover

- **Empty:** say "yet" when there is nothing at all, and "match" or "found" only when a search or filter hides everything. A long table takes `page`: it says "20 of 63" and has a Show more button.
- **Unsaved changes:** a form that stays open while people work calls `useUnsaved(changed)`. Leaving by a link, Find or closing its panel then asks first. The browser's Back button inside the app doesn't ask, because the page keeps what was typed for when they return. Edit windows ignore a tap outside.
- **Handing over:** staff tap Finish on their part. When everyone has, the visit says "Ready to pay" for staff and reception, and moves to the top of "In the lounge" above the calendar. Until then it says who it waits for. After payment, reception can book the next visit.
- **A page that is kept:** Next.js keeps recent pages alive. A flow that ends, like booking, has to start again the next time (`BookScreen`).
- **Past visits:** reception sees visits left open from earlier days above the calendar. "They came" or "No-show" closes them. Customers see them under past visits, and can't cancel online once the time has come.
- **Allergies:** use `AllergyBadge`. It wraps and is never cut short.
- **Dead ends:** when a step fails or runs out of time, the screen says why and has a button to start again.
- **Money before a choice:** cancelling shows what happens to the fee, in pesos, before the button.
- **Lounge:** forms start on the lounge the calendar is set to (`deskLounge`). With none set, points and vouchers ask. Never guess where a sale happened.
- **Can't be undone:** `ConfirmDialog` asks once, and its note says where the money or points go.
- **Pop-up messages:** bottom left on staff pages, clear of panel titles and the round New booking button. Top on the customer app, clear of its main button.
