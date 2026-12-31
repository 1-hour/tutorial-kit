# Framework roadmap

## Current delivery slice

- Editorial Learning OS visual layer: warm paper background, ink typography, indigo/orange task accents, and stronger tutorial-card hierarchy.
- Learning progress and completion celebration remain client-side and preserve existing lesson flows.
- Completion celebration is deployable with the framework when built using the sibling content repository (`CONTENT_DIR=../content`).

## Deployable scope

- Home and tutorial catalogue pages with the Editorial Learning OS treatment.
- Existing tutorial detail pages, progress tracking, focus session, search, and completion confetti.
- Static export/build output after supplying the content repository path.

## Verification before release

- Run `CONTENT_DIR=../content pnpm build` and the desktop/mobile Playwright suites.
- Verify a fresh all-step completion triggers once, self-check completion persists, refresh does not replay, and reduced-motion users see no animation.
