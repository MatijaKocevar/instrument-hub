# UI instructions

Rules for `ui/src/` in addition to the repository `AGENTS.md`.

- Keep feature code in `ui/src/features/<feature>/` and organize each slice
  by role: `components/`, `hooks/`, `utils/`, `types/`. Sub-areas such as
  `arrangement/editor/audio`, `arrangement/editor/midi`, and
  `arrangement/transport` use the same split. The slice entry component and
  `index.ts` stay at the slice root.
- Name every UI file and folder in kebab-case:
  `arrangement-page.tsx`, `use-arrangement-engine.ts`,
  `midi-piano-roll-workspace.tsx`. Exported components and hooks keep their
  PascalCase/camelCase identifiers. `src/api/schema.d.ts` is generated and
  exempt.
- Shared code lives in `src/api/`, `src/state/`, the stateless presentational
  primitives in `src/ui/`, and the Tailwind dynamic-class lookup
  `src/class-variants.ts`. Cross-feature imports go through
  `features/<feature>/index.ts`.
- Style with Tailwind utilities in `className`. Do not add CSS files under
  `features/`. `src/styles.css` is the only stylesheet and holds the
  Tailwind imports, base/theme variables, and keyframes.
- Global state is the Zustand store in `src/state/app-store.ts`. Use
  `useAppSelector` with focused selectors for state and exported functions
  from `src/state/actions.ts` for actions. Do not add class-based stores or
  action layers, or React context store providers. Keep `src/state/`
  grouped as root files, `actions/`, `runtime/`, `types/`, and `utils/`.
- Run `pnpm typecheck` and `pnpm run build` in `ui/` after changes. Do not
  create test files or test tooling.
- Never run concurrent Ninja/CMake diagnostics against an active
  `build-debug` build; it corrupts `.ninja_log`/`.ninja_deps` and forces a
  full rebuild including JUCE. See the repo `AGENTS.md` build budget rules.
