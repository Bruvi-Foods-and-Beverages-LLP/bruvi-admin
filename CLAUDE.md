# BRUVI HQ Admin — Agent & Figma Implementation Guide

Before editing any UI or API integration in `bruvi_admin`, read the design and architecture guides in `.claude/`:

1. [Figma Design System & Token Rules](./.claude/figma-design-system.md) — **Mandatory** border-radius, color, typography, card, table, and form-control rules (including `globals.css` `--radius-*` traps).
2. [Empty States, Dynamic Data & Verification](./.claude/empty-states-and-api.md) — **Mandatory** rules for 100% backend-backed data, UUID/error handling, Figma-aligned empty states, and pre-flight checks.

## Non-Negotiable Rules

1. **100% Figma Fidelity:** Never invent, simplify, or strip down a Figma layout. Inspect the exact Figma node via `figma-developer-mcp` (`get_figma_data`) before writing or refactoring any view.
2. **Beware `globals.css` Radius Tokens:** In this repo, `--radius-xl` is **`24px`** (a pill on `36px`-tall controls), NOT `12px`. Always use `rounded-[12px]` (or `rounded-md`) for inputs/selects/buttons and `rounded-[16px]` for cards.
3. **Zero Mock Data:** Never import `mock-*-data.ts` in production components. Every screen must read/write live NestJS `/v1/admin/*` endpoints.
4. **Preserve Structure in Empty States:** When data is empty, keep the exact Figma page header, tab bar, toolbar, card borders, and table header bar, and render a structured empty state inside the content area.
5. **Fluid Page Width — Never Cap Pages:** Figma frames are drawn at 1440px, so page content measures 1136px there — that is a *sample* width, not a maximum. The dashboard `<main>` (`src/app/(dashboard)/layout.tsx`) owns the fixed horizontal gutter (`px-4 md:px-8`, matched by the topbar). Page root wrappers must be `w-full` with **no** `max-w-*` and **no** `mx-auto`, so tables, grids and cards expand to show more on wide screens. Only modals, drawers, popovers and prose/text blocks may use `max-w-*`.
