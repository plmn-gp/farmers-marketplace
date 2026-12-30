---
name: agri-design-system
description: Use when designing, implementing or reviewing AgriBG screens, controls, typography, visual assets or responsive layouts on mobile or web.
---

# agri design system

Read mobile/ROADMAP.md and the latest explicitly approved AgriBG Product Plan. The baseline is AgriBG_Product_Plan_v0.3.md, sections 2 and 10 (especially 10.1–10.4, 10.12 and 10.15). Look for a supplied or repository copy, then the named file in the user's Downloads if available. Written rules take precedence over concept images and generic skill examples. If absent, use mobile/src/theme.ts and established components, flag unverified details and request the plan before changing design direction.

Match the palette, Bulgarian Cyrillic Inter styles, spacing scale, radii and interaction states to the plan. Reuse semantic tokens across surfaces while respecting the separate builds. Check contrast including dark labels on orange. Keep natural Bulgarian copy and functional hierarchy. Use real product imagery, whitespace, dividers and clear labels. Reject generic AI dashboard templates, repetitive cards, excessive rounding, gradients, shadows and decorative badges. Never put decorative icons in softly tinted rounded squares or other ornamental containers. Reserve containers for real controls.

The mobile app follows the design approved on 30 December 2026, which differs from the plan in these points: the market is the first screen (mobile/docs/adr/0002-market-first-screen.md), there is no green header, the background is `#FFFEFA`, and sections are divided by 8 px sage bands. Two kinds of drawing are allowed: the category icons and the crate on empty screens (mobile/src/components/drawings.tsx). Orange with ink text is only for the „+“ in the menu, „В кошницата“, the basket bar and the selected province. No text under 13.


Compare the result with the relevant screen specification at narrow and wide sizes and enlarged type. Check 48 × 48 logical touch areas, keyboard focus, reduced motion and empty states. Report deviations by section and screen.
