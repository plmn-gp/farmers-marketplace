# Automatic checks

Status: ready-for-agent
Source: the retrospective of 30 December 2026 (main at `48e5e1f`), findings 1 to 6
Applies to: the whole repository, Agri Data and Farmers Marketplace. Marketplace terms follow its glossary.
Agreed: Dimitar started part 1 on 30 December 2026. The shared documents (part 3) wait for a talk with Plamen.

## Problem Statement

Two people and their agents change the same code, and nothing checks it for them. Mistakes surface only when someone happens to look:

- The code that broke the website build was written on 29 December and found on 30 December, when the pull request was already open. The existing check command skips the website's 26 tests and its production build.
- The written recipe for checking the database rules stops with an error, because it applies only the first migration. At least three pieces of work rebuilt a test database by hand.
- A newly created database shows guests an empty catalogue. The example farms are loaded without Farm Approval.
- The app asked for a column that does not exist, so sellers saw "Купувач" instead of the buyer's name. The type check could not notice, because the database connection carries no types.
- The project handoff says things that are no longer true, so a new developer or agent starts from wrong facts.
- Several protections were missing on the server and were found only by reading the code. No written rule says they must be there.

## Solution

Every pull request is checked by GitHub, and the result appears on the pull request before anyone merges. The same checks run on a developer's computer with the same commands, so a red result can be reproduced and fixed at home.

A fresh database can be built and checked with one command, and it shows the example farms to guests. A wrong column name fails the type check. The handoff describes only the current state, and a short standards document tells reviewers what every change must satisfy.

The work arrives as three pull requests:

| Part | Contents | Can start |
|---|---|---|
| 1. Checks | GitHub checks, database check command, example farms | On Dimitar's "start" |
| 2. Types | Types generated from the database, used by the app | After part 1, and after the mobile redesign is merged |
| 3. Documents | Handoff cleanup, coding standards | After Dimitar and Plamen have talked |

## User Stories

### Checks on every pull request

1. As a developer, I want every pull request checked automatically, so that I do not depend on someone remembering to run the checks.
2. As a developer, I want the checks to run again on each new commit, so that the result always describes the latest code.
3. As a developer, I want the checks to run on `main` after a merge, so that two changes that only break together are noticed.
4. As a developer, I want the website production build included, so that a broken build is found before Vercel finds it.
5. As a developer, I want the website's tests included, so that wrong statistics or rankings do not reach readers.
6. As a developer, I want the app's lint, type check and tests included, so that a website change cannot silently break the app, or the reverse.
7. As a developer, I want the database access checks included, so that a migration cannot quietly open private data.
8. As a developer, I want each failure to name the part that failed, so that I know where to look without reading the whole log.
9. As a developer, I want all independent parts to finish even if one fails, so that I see every problem at once.
10. As a reviewer, I want to see green or red on the pull request, so that I can spend my reading time on what a machine cannot judge.
11. As Dimitar, I want a failing check to be plainly visible, so that I do not approve a merge that breaks the site.
12. As the team, we want the checks to need no passwords or keys, so that nothing can leak from them.
13. As the team, we want the checks to touch no hosted database, so that a pull request can never change real data.
14. As the team, we want the checks to finish within a few minutes, so that nobody is tempted to go around them.

### The same checks at home

15. As a developer, I want one command that runs everything not needing a database, so that I can check before pushing.
16. As a developer, I want GitHub to use the same commands as I do, so that "works on my machine" and "works on GitHub" mean the same thing.
17. As a developer, I want the required Node version written in one place, so that my computer and GitHub agree.
18. As a new teammate, I want the checks to pass from a clean clone, so that I can trust my setup on the first day.
19. As an agent, I want the commands documented where I already look, so that I do not invent my own.

### Checking the database

20. As a developer, I want one command that builds a throwaway database and runs the access checks, so that I stop rebuilding it by hand.
21. As a developer, I want that command to apply every migration in order, so that I test the database we really have.
22. As a developer, I want new migrations picked up automatically, so that nobody has to edit the command when they add one.
23. As a developer, I want the example data loaded after the migrations, so that the order matches how Supabase creates a new database.
24. As a developer, I want the command to stop at the first error and return a failure, so that a broken migration cannot look like a pass.
25. As a developer, I want the throwaway database removed afterwards, also when a check fails, so that nothing is left running.
26. As a developer on Windows, I want the command to work there too, so that both of us can use it.
27. As a developer without Docker running, I want a clear message, so that I do not mistake it for a broken database rule.
28. As a developer, I want the access checks to stay runnable in the Supabase SQL editor, so that the hosted database can still be checked by hand.

### Example farms

29. As a guest of a newly created database, I want to see the example farms and their products, so that the app is not empty.
30. As a developer, I want the example farms to count as approved, so that I can try search, the map and the Basket straight away.
31. As the team, we want every other new farm to stay hidden until Farm Approval, so that this fix does not weaken the rule.
32. As a developer, I want the example data still generated from the app's fixtures, so that the two never drift apart.

### Types from the database

33. As a developer, I want a wrong table, column or function name to fail the type check, so that it never reaches a user.
34. As a seller, I want to see the buyer's real display name, so that I know who is asking.
35. As a developer, I want the types generated and never written by hand, so that they always match the migrations.
36. As a developer, I want GitHub to fail when a migration changes and the types were not regenerated, so that they cannot go stale.
37. As a developer, I want one command that regenerates the types, so that fixing that failure takes seconds.
38. As a developer, I want the app to keep running on its fixtures when no backend is configured, so that the website teammate does not need Supabase.

### Documents and standards

39. As a new developer or agent, I want the handoff to state only what is true now, so that I do not act on old facts.
40. As a developer, I want finished history kept in Git and decisions kept in the decision records, so that the handoff stays short.
41. As a reviewer, I want a short list of standards, so that reviews ask the same questions each time.
42. As a buyer or seller, I want every privacy and permission rule enforced by the server, so that a modified app cannot get around it.
43. As a reviewer, I want each such rule to have a check that tries to break it, so that I can see it holds.
44. As Plamen, I want to agree to shared rules before they are merged, so that they are ours and not imposed.

## Implementation Decisions

### Part 1: checks

- **GitHub Actions** runs on every pull request and on every push to `main`. It has read-only access to the code and uses no secrets.
- **Three independent jobs:** website (lint, types, tests, production build), mobile app (lint, types, tests) and database (migrations, example data, access checks). Each reports separately.
- **GitHub calls the repository's own commands.** No check exists only in the workflow. The root `check` command is extended with the website tests and the production build. The database check is its own command, because it needs Docker.
- **The Node version** is recorded once and read by GitHub. It must be able to load TypeScript files directly, which the app's tests and the example-data generator need (22.18 or later).
- **The database check** uses a throwaway PostGIS container with the hosted project's major version, 17. It loads the Supabase stand-ins, then every migration in filename order, then the example data, then the access checks.
- **The stand-ins** are extended to cover what the migrations use today: user emails, the service role, file storage, scheduled jobs and the realtime publication. The `pg_cron` extension does not exist in the container, so the command skips that one statement. Migrations already applied to the hosted project are not edited.
- **The command is written in Node**, not shell, so that it behaves the same on Windows, Linux and GitHub.
- **Example farms are approved by a separate update after they are inserted.** Setting approval in the insert does not work: a database trigger clears approval on every new farm. That trigger stays unchanged. The change goes into the generator, and the generated file is rebuilt.
- **The broken recipe** in the backend readme is replaced by the new command.
- **Blocking a merge on red** needs a GitHub branch rule, set by the repository's owner. Whether the current plan allows it has not been checked. Without it the result is visible but advisory.

### Part 2: types

- Types are generated from the throwaway database with the Supabase command line tool, already a development dependency, and committed.
- The database job regenerates them and fails if the result differs from the committed file.
- The app's single database connection is created with these types. It remains empty when no backend is configured.
- **Forced conversions of query results are removed.** Several screens and hooks currently convert results through `unknown`, which would hide a wrong column even with a typed connection. Row types are derived from the generated ones instead.
- This part touches files the mobile redesign is moving, so it starts after `feature/mobile-design` is merged.

### Part 3: documents

- The project handoff keeps the current state, how to start, the rules and the next steps. Dated "latest" sections go, once anything still true has been moved. It must no longer say that the address check is not deployed or that `main` cannot create farms.
- The remaining-work and backend documents are corrected for the same facts.
- A short coding standards document is added at the root and linked from the agent instructions. Its first rules:
  1. A privacy or permission rule is enforced in the database. Hiding a button is not protection.
  2. Every such rule has an access check that tries to break it as the wrong person.
  3. Names from the database come from generated types, without forced conversions.
  4. A migration already applied to the hosted project is never edited. A new one is added.
  5. A bug fix comes with a check that failed before it.

## Testing Decisions

A good test here breaks something on purpose and expects a red result. It looks at whether the command passes or fails and at what it reports, not at how the workflow is written.

- **One seam: the check commands.** GitHub and developers both use them, so testing them tests both. No new test framework is added.
- **Database rules** stay in the existing access checks, which run in one transaction and roll back. They already try actions as a guest, buyer, seller and stranger. There were 55 on 30 December.
- **New access check:** a guest sees the example farms, and a newly created farm is still hidden from guests.
- **Proof that the checks catch the real mistakes.** Try each once on a temporary branch, and record the result in the pull request:

| Break on purpose | Must fail |
|---|---|
| Include the server functions in the website's type check again | Website |
| Change an expected value in a website test | Website |
| Read `full_name` from buyer profiles | Mobile app (part 2) |
| Remove approval from the public farm rule | Database |
| Add a migration without regenerating the types | Database (part 2) |

- **Clean start:** the first green run on GitHub is the proof that everything passes from a fresh clone.

## Out of Scope

- Reorganising the project's memory notes (finding 7). It is outside the repository and handled separately.
- Automatic deployment, database pushes to the hosted project, and app builds with EAS.
- Browser or phone tests that click through screens.
- Git hooks on developers' computers.
- Checking or testing the deployed Google address check.
- New features, visual changes and database rule changes.

## Further Notes

- **Checked while writing this spec:** the current scripts, the readme recipe, the stand-ins, the approval trigger and the forced conversions, all on `main` at `48e5e1f`. The approval trigger was read, not run.
- **Taken from the retrospective, not repeated here:** the 55 checks passed in about a second on Postgres 16, with the example data loaded before the approval migration. Version 17 and the new order still need a first run.
- **Possible surprise:** earlier mobile type checks used type files that Expo generates locally and Git ignores. On a clean clone the mobile job may need to generate them first.
- **To confirm in part 2:** that the type generator accepts the plain PostGIS container. If not, use the Supabase tool's own local database for that step.
- **If a check becomes a nuisance,** make it faster or remove it openly. Do not skip it or mark it as allowed to fail.
- **Coordination:** the root scripts and shared documents belong to both developers, so Plamen should know about part 1 before it is merged.
