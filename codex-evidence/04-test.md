# Foundation verification · 8 December 2026

Tested with Node 24.22.3, npm 11.19.1, Next.js 16.5.1, TypeScript 5.9.3 and Vitest 5.1.2.

| Check | Observed result |
| --- | --- |
| npm ci --offline --no-audit --no-fund | Restored dependencies from the lockfile and local npm cache. npm warns that ESLint 9 is deprecated. |
| npm run lint | Passed. |
| npm run typecheck | Route generation and strict TypeScript check passed. |
| npm test | 34 tests passed across fixture consistency, outcomes, operator boundaries and invalid inputs. |
| npm run build | Production build passed and prerendered the landing and sample pages. Turbopack originally failed to bind its local PostCSS worker port in this environment. Development and production scripts now select Next's Webpack mode. |
| Local browser smoke | Temporary Playwright script launched headless Chrome against next start on loopback. At 1440, 390 and 320 CSS pixels the skip link received first focus, sample navigation reached the joining-documents heading, neither route overflowed horizontally and no page errors were observed. |

The finite fact vocabulary and three synthetic applicant cases exercise the foundation only. Full accessibility evaluation, live extraction evaluations, account isolation and interactive preflight tests belong to subsequent slices.

## Guest preflight · 8 December 2026

Lint, typecheck and production build passed. Vitest passed 36 tests, including two new aggregation tests for blocker order, snapshot independence and stage. PLAYWRIGHT_CHANNEL=chrome npm run test:e2e passed both production guest journeys at 1440 × 900 and emulated 360 × 800. The tests opened source evidence using the keyboard, checked focus restoration, edited facts, confirmed stale-report suppression, reran and inspected the report, changed academic route and verified reset on reload. Physical devices and assistive technology were not tested.

## Landing page refinement · 8 December 2026

Lint, type checking, production build and 36 unit tests passed. All six Playwright checks passed in desktop and emulated mobile Chrome. The new tests exercise arrow-key selection, feature and footer navigation, horizontal reflow, and actual preview animation starts with normal and reduced-motion preferences.

After the footer redesign, lint, the production build with TypeScript checks, 36 unit tests and all six desktop/mobile Chrome end-to-end tests passed.
