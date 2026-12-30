# 06: Database types for the Request screens

**What to build:** A wrong column name in the Request screens fails the type check, and GitHub notices types that no longer match the migrations.

**Blocked by:** 04, and `feature/mobile-design` merged into `main`

**Status:** ready-for-agent

- [ ] One command regenerates the types from the throwaway database
- [ ] The connection uses the types and stays empty without a backend
- [ ] Request queries have no forced conversions
- [ ] Reading `full_name` from buyer profiles fails the type check
- [ ] A migration without regenerated types fails the database job
