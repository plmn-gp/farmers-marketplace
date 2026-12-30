# 03: Check the database with one command

**What to build:** One command builds a throwaway database, applies every migration in order, loads the example data, runs the access checks and removes the database. Guests of a new database see the example farms; every other new farm stays hidden until Farm Approval.

**Blocked by:** None (can start immediately)

**Status:** claimed

- [x] Postgres 17 with PostGIS; new migrations are picked up without editing the command
- [x] Example data is loaded after all migrations
- [x] The first error stops the command and returns a failure
- [x] The container is removed after success and after failure
- [x] A clear message when Docker is not running
- [ ] Works on Windows (no shell script)
- [x] An access check covers example farms visible and new farms hidden
- [x] The approval fix is in the example-data generator and the file is rebuilt
- [x] The broken readme recipe is replaced

## Comments

30 December 2026: 14 migrations and 56 access checks pass on Postgres 17 in about 5 seconds. The stand-ins use the default table privileges read from the hosted project. Written without shell commands, but not yet run on Windows. Resolve after that run.
