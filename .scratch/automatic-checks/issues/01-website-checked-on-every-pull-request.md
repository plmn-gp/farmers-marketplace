# 01: Website checked on every pull request

**What to build:** GitHub runs the website lint, type check, tests and production build on every pull request and on `main`. The root `check` command runs the same things at home.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The Node version is recorded once and GitHub reads it
- [x] The root `check` command includes the website tests and the production build
- [x] The job uses the repository commands, no secrets and read-only access
- [x] Including the server functions in the website type check makes it fail
- [x] A wrong expected value in a website test makes it fail

## Comments

30 December 2026: built and checked in a clean clone with Node 24, including the breaks on purpose. Resolve after the first green run on GitHub.

30 December 2026: first GitHub run on pull request 10 is green for all three jobs (Website 37 s, Mobile app 36 s, Database 22 s).
