# Content, themes, media and settings

Status: claimed
Type: task
Blocked by: 01, 02

## Scope and acceptance criteria

Seed existing homepage content, theme descriptions and site metadata into versioned records. Provide structured forms for homepage text and featured data, theme presentation/order/visibility, navigation links, media and site settings. Preserve slugs and existing shared URLs. Theme creation must not imply unsupported routes or statistics exist.

Show alt text, attribution and usage for media. Check file types/sizes and prevent removal of referenced assets. Changes remain drafts until explicitly included in a release. Preview shows the actual public components with those revisions. Verify content publishing and restoration through ticket 05.

See [the specification](../spec.md).

## Comments

Implemented the homepage and theme draft editor with bounded text fields, supported featured crops, theme order/visibility, reasons for changes and authenticated revision previews using the real homepage components. Published defaults are seeded from the existing website in src/agri-data/data/site-content.json. Public pages continue reading only that bundled published document.

Drafts reuse atlas_revisions and its audit/RLS policies. Generated migration 20261230135603_atlas_content_drafts.sql adds a serialised parent-revision check to reject stale saves. It has not been applied to a live project. The connector currently returns Unknown tool and the CLI has no authenticated account, so live persistence/RLS tests remain blocked.

Media uploads, general settings, navigation editing, actual publishing/restoration and live project verification remain open. Do not mark the overall ticket resolved from unit or mocked-provider browser checks alone.
