# 06: Report a farm, listing, chat or person, and let the team read it

**What to build:** Any signed-in user can report what looks dishonest from where they see it, and the team reads the Reports in the app and can act. Spec stories 54 and 56. Today only a Request can be reported, and the team has no screen for Reports.

**Blocked by:** 05 (Let the team hide any farm at once)

**Status:** ready-for-agent

- [ ] "Докладвай" is available on a farm, a listing and a chat, and for the other person in a Request.
- [ ] A reason is required, and the person sees that the Report was received.
- [ ] A guest is asked to sign in first.
- [ ] The team sees a list of Reports, newest first, with the reason and what was reported.
- [ ] From a Report about a farm or listing, the team can open the farm and hide it.
- [ ] Only the team can read Reports, proven by a database access check.

## Comments

- 28 December 2026: built in the branch (app only; the team already reads reports since 20261228120200). Criteria are met in code and covered by checks in `supabase/tests/rls-checks.sql`, but the database part is not on the hosted project yet: it waits for Dimitar's OK to push, then a rolled-back rehearsal. Tick the boxes after that run passes.
