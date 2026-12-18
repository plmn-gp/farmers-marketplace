---
name: mobile-quality-review
description: Use for Android and iOS acceptance reviews, device testing and regression checks of the Expo marketplace, including gestures and slow connections.
---

# mobile quality review

Read mobile/README.md and mobile/ROADMAP.md. Record build, device, OS and available test coverage. Prefer physical Android and iOS devices with the MapLibre development build. Label emulator and browser evidence separately. Use only authorized test accounts, devices and services. Never count an unavailable device as passed.

Exercise launch, search, province select/reset, drag, scroll, favourite, profile and back. Verify border taps select correctly, dragging never selects and scrolling never toggles a favourite. Check small and large screens, notches, system bars, keyboard dismissal, focused field visibility, hardware back and restored filters. Compare visual states with agri-design-system. Check 48 × 48 targets, enlarged Cyrillic, TalkBack and VoiceOver order, contrast, reduced motion and list alternatives.

Repeat with denied permission, slow, interrupted and restored connectivity. Check loading, empty, retry and stale responses. Inspect startup, dropped frames, list recycling, memory after repeated navigation and dense map redraws. Report severity, steps, expected and actual outcomes, evidence and untested combinations. Review only unless fixes were requested.
