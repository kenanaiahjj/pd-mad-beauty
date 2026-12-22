# MAD Beauty

Booking, loyalty points and reservation fees for Mija Studio, Asia's Lashes and Lovely Nest. Every screen in the brief is built with sample data kept in the browser. There is no database, real sign-in or payment yet, so don't enter real customer details. [COVERAGE.md](docs/COVERAGE.md) lists what works and what is simulated.

Run `npm run dev` and open http://localhost:3000. Check with `npm test`, `npm run lint` and `npm run build`.

- `docs/`: plan ([PLAN.md](docs/PLAN.md)) research ([RESEARCH.md](docs/RESEARCH.md)) and visual style ([DESIGN.md](docs/DESIGN.md))
- `src/app/`: screens, one folder per audience: `(customer)`, `desk` (receptionist), `me` (staff), `admin` (manager), `group` (group admin), `api/webhooks`
- `src/lib/demo/`: the booking, points and fee rules, and the sample data. The rules move to `src/server/` when the database is added
- `src/server/`: backend, still empty, one folder per feature: `booking`, `points`, `payments`, `notifications`, `customers`, `clinical`
- `src/components/`, `src/db/`, `src/lib/`: shared UI, database, helpers
- `src/styles/tokens.css`: colours, type and shapes for every screen
- `prototypes/design-preview/`: first style mock-up, replaced by the app
- `tests/`
