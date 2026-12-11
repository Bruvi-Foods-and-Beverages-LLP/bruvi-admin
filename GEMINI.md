# BRUVI HQ Admin — Antigravity / Gemini Agent Rules

Before creating or modifying any UI, styling, or API integration in `bruvi_admin`, follow:

1. [DESIGN_GUIDE.md](./DESIGN_GUIDE.md) — Exact Figma design system, `globals.css` radius traps, typography, cards, tables, and form controls.
2. [.agents/rules/figma-design-system.md](./.agents/rules/figma-design-system.md) — Pixel-level Figma token checklist.
3. [.agents/rules/empty-states-and-api.md](./.agents/rules/empty-states-and-api.md) — 100% backend-backed data, UUID validation, and Figma-preserving empty states.

## Mandatory Rules

* **100% Figma Fidelity:** Always inspect the target Figma node via `figma-developer-mcp` (`get_figma_data`) before implementing or editing a screen. Never approximate radii, font sizes, font weights, padding, or colors.
* **Beware `globals.css` Radius Overrides:** `--radius-xl` is **`24px`** (a full pill on `36px`-tall inputs/selects), `--radius-lg` is `16px`, and `--radius-md` is `12px`. Always use explicit arbitrary values (`rounded-[12px]`, `rounded-[16px]`, `rounded-[18px]`, `rounded-[4px]`) when matching Figma `borderRadius`.
* **Beware `globals.css` Unlayered Typography Overrides:** `.text-body-s` (`400`), `.text-body` (`400`), `.text-caption` (`500`), and `.text-title` (`700`) are unlayered in `src/app/globals.css`, so they override Tailwind `font-bold`/`font-extrabold`. Always use `.text-label` for `body-s/Manrope Bold` (`14px/20px`, `700`), `.text-caption-bold` for `12px/16px` `700`, and `font-sans text-[18px] leading-[26px] font-extrabold` for `title/Manrope ExtraBold` (`800`).
* **Zero Mock Data:** Never import `src/lib/*/mock-*-data.ts` in any page or component.
* **Empty States Keep Full Structure:** Never replace a Figma card/table layout with a plain `<p>` message. Keep the header, tabs, toolbar, card borders (`rounded-[16px]`), and full-bleed `#F5F7FA` table header bar, and render `InventoryEmptyState` / `TableEmptyRow` inside.
