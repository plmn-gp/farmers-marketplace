# 04: Database checked on every pull request

**What to build:** GitHub runs the database check, so a change that opens private data turns the pull request red.

**Blocked by:** 01, 03

**Status:** resolved

- [x] Runs the same command as at home
- [x] Reported separately from the other jobs
- [x] Removing approval from the public farm rule makes it fail

## Comments

30 December 2026: built and checked in a clean clone with Node 24, including the breaks on purpose. Built together with 01, which waits for the same run. Resolve after the first green run on GitHub.

30 December 2026: first GitHub run on pull request 10 is green for all three jobs (Website 37 s, Mobile app 36 s, Database 22 s).
