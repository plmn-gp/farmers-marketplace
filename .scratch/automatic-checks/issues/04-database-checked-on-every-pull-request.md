# 04: Database checked on every pull request

**What to build:** GitHub runs the database check, so a change that opens private data turns the pull request red.

**Blocked by:** 01, 03

**Status:** claimed

- [x] Runs the same command as at home
- [ ] Reported separately from the other jobs
- [x] Removing approval from the public farm rule makes it fail

## Comments

30 December 2026: built and checked in a clean clone with Node 24, including the breaks on purpose. Built together with 01, which waits for the same run. Resolve after the first green run on GitHub.
