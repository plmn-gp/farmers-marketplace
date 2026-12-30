<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project priorities

Use the [Agri Data plan](docs/AGRI_DATA_PLAN.md) for product priorities. The current product is the statistical atlas in `src/app/agri-data/` and `src/agri-data/`. The Expo producer directory is stage 2. Scope the v0.3 marketplace plan and the repository's mobile design, map, marketplace and review skills to that work. Preserve source, year, geography version, units and missing values when working on the atlas.

## Git handoff for all agents

Read the updated repository-root PROJECT_CONTEXT.md after pulling. Before pushing, update it with the outgoing changes, decisions, checks, limitations and next steps, and include the update in the same push. Apply this rule only at pull and push time, including when assisting someone using GitHub Desktop. Skip routine context reads and updates for individual tasks, edits and local commits.

## Product naming

Agri Data is the website at the repository root and in src/agri-data/. Farmers Marketplace is the Expo app in mobile/, with its backend in supabase/. Agri Map is a historical mobile planning name. See docs/PROJECT_NAMING.md for filenames and retained Expo/GitHub identifiers.

## Agent skills

Use the Ponytail plugin workflow whenever writing or changing code, as requested by the owner. Start with `engineering-suite-ponytail:entry-ponytail` and apply its bundled coding workflow. Preserve necessary security, accessibility and verification checks.

### Issue tracker

Specs and tickets are markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, written on each ticket's `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Multi-context: `GLOSSARY-MAP.md` points to each glossary. See `docs/agents/domain.md`.
