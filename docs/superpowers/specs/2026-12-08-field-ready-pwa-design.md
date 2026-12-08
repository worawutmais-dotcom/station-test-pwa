# Field-ready Station Test PWA

## Intent

Make the existing Thai field app reliable for a tester on a phone and produce an English, evidence-based PPTX for stakeholders.

## Goals

- Keep Station 21 points and Tower 26 sites separate.
- Make the map usable with zoom controls and direct Station selection.
- Save result choices without rebuilding the complete form.
- Make R1/R2/R3 comparison select and calculate the same rounds shown in the UI.
- Define completion as 3 location photos, 9 Ookla photos, and all 12 RAT/service results.
- Export an English PPTX with an embedded map and available evidence photos.

## Non-goals

- No new cloud backend or OAuth change in this release.
- No claim that a missing field photo was uploaded to Drive.

## Chosen approach

Extend the static offline-first app. Small testable browser-compatible helpers compute completion and comparison summaries. The PPTX exporter reads IndexedDB media asynchronously and embeds available images while retaining a concise summary plus appendix.
