# Staff-side parts

From [Fluid Functionalism](https://www.fluidfunctionalism.com/) (MIT, see `LICENSE`), copied on 2026-12-22 from its Base UI versions. Used only by `/desk`, `/me` and `/admin`. The customer app keeps `src/components/ui`.

- `tabs`, `table`, `select`, `switch`, `checkbox`, `scroll-area`, `fluid-hover-highlight` and `lib/`: the library's files, changed to our pink, sizes, corners and font.
- `glide.tsx`: our wrapper around its hover hook, for the side menu and lists. Mark items with `data-glide`.
- `choices.tsx`: our option pills, built on `glide`.

Don't install over this folder with `shadcn add`. That would undo our changes and write into `src/components/ui`, which the customer app uses.
