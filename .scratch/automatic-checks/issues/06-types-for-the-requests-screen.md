# 06: Database types for the Request screens

**What to build:** A wrong column name in the Request screens fails the type check, and GitHub notices types that no longer match the migrations.

**Blocked by:** 04, and `feature/mobile-design` merged into `main`

**Status:** resolved on `feature/security-fixes`, 1 January 2027

- [x] One command regenerates the types from the throwaway database
- [x] The connection uses the types and stays empty without a backend
- [x] Request queries have no forced conversions
- [x] Reading `full_name` from buyer profiles fails the type check
- [x] A migration without regenerated types fails the database job
