# Field-ready Station PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a mobile-ready Station Test PWA with correct comparison and an English evidence PPTX.

**Architecture:** Keep browser persistence and IndexedDB. Add a standalone state helper for derived completion/comparison values, enrich the UI without unnecessary rerenders, and make PPTX export asynchronous so it can embed map and media.

**Tech Stack:** Static HTML/CSS/JavaScript, IndexedDB, PptxGenJS, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-08-field-ready-pwa-design.md`

## Global Constraints

- Thai UI; English report slides.
- Preserve offline-first local data.
- Do not include client secrets or new cloud credentials.

## Review Focus

- Empty, partial and complete Station records calculate correctly.
- R1/R2 selections drive both KPI and table outputs.
- A result click does not rebuild the Station form.
- A missing photo never stops PPTX export.
- Export includes the map and only evidence that exists.

### Task 1: Derived field-state helpers

**Files:** Create `field-state.js`, `test/field-state.test.mjs`; modify `app.js`.

- [ ] Write failing Node tests for completion and comparison selection.
- [ ] Implement helpers and make the tests pass.
- [ ] Commit.

### Task 2: Mobile field UX

**Files:** Modify `app.js`, `map.css`, `professional.css`.

- [ ] Write a failing test for complete status derivation.
- [ ] Add zoom controls and prevent a result click from calling `render()`.
- [ ] Verify Station map and selection flow at mobile viewport.
- [ ] Commit.

### Task 3: English evidence PPTX

**Files:** Modify `app.js`, add report tests where pure helpers apply.

- [ ] Add a failing test for English report summary data.
- [ ] Export map and available photo media asynchronously.
- [ ] Generate and inspect a sample PPTX package.
- [ ] Commit.
