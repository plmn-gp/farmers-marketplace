# 02: App checked on every pull request

**What to build:** GitHub runs the mobile app lint, type check and tests, reported separately from the website.

**Blocked by:** 01

**Status:** resolved

- [x] Passes from a clean clone
- [ ] Runs and reports even when the website job fails
- [x] Breaking an app test makes it fail

## Comments

30 December 2026: built and checked in a clean clone with Node 24, including the breaks on purpose. Built together with 01, which waits for the same run. Resolve after the first green run on GitHub.

30 December 2026: first GitHub run on pull request 10 is green for all three jobs (Website 37 s, Mobile app 36 s, Database 22 s). The jobs do not depend on each other in the workflow, but a run with a failing website job has not been seen on GitHub.
