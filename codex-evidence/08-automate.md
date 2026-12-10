# Automate

The [CI workflow](../.github/workflows/ci.yml) defines pull-request and manual checks on Ubuntu 24.04. Its token has read-only contents permission. Checkout credentials are discarded before running project commands. Each job provisions PostgreSQL 17, generates a disposable session secret, migrates the test database and runs the desktop and emulated-mobile Playwright projects with authenticated checks enabled.

On 10 December 2026 the workflow YAML parsed locally. A clean archive of the tracked application restored its lockfile from the npm cache. Lint, typecheck, all 55 Vitest tests, migrations, the production build and all 22 Playwright tests passed. Local browser verification used macOS, Chrome and embedded PostgreSQL 19. GitHub-hosted Ubuntu, its service container and the Chromium installation step await the first hosted run.
