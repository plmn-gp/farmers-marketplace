# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase. This is a multi-context repo.

## Before exploring, read these

- **`GLOSSARY-MAP.md`** at the repo root. It points at one glossary per context. Read each one relevant to the topic.
- **`mobile/docs/adr/`** for Farmers Marketplace decisions, and **`docs/adr/`** for system-wide ones.

If any of these files don't exist, **proceed silently**. The `/domain-modeling` skill creates them when terms or decisions get resolved.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in the glossary. Don't drift to synonyms the glossary explicitly avoids. If a concept is missing, reconsider the wording or note the gap for `/domain-modeling`.

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding it.
