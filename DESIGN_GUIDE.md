# BRUVI HQ Admin — Figma Design Guide

This guide is the single source of truth for matching Bruvi's Figma QA-3 designs (`FMrKJWA2jH9cihgaa8cosf`) in `bruvi_admin`.

## 1. `globals.css` Token Traps (Read Before Writing Any Class)

[src/app/globals.css](./src/app/globals.css) overrides Tailwind's default `--radius-*` scale:

| Token | Value | Trap / Correct Usage |
| :--- | :--- | :--- |
| `--radius-xs` | `4px` | Heatmap cover pills (`rounded-[4px]`), waste bar fills |
| `--radius-sm` | `8px` | Small icon tiles |
| `--radius-md` | `12px` | **Inputs, `<select>`, compact buttons, status pills** — use `rounded-[12px]` |
| `--radius-lg` | `16px` | **Cards & table containers** — use `rounded-[16px]` |
| `--radius-xl` | **`24px`** | **TRAP:** `rounded-xl` on `36px` inputs makes them pill-shaped! Do **not** use `rounded-xl` for `12px` boxes |
| `--radius-pill` | `9999px` | Filter chips (`rounded-[18px]` / `rounded-full`) |

## 2. Exact Component Specs

* **Page Title (`h1`):** `font-display font-black text-[32px] leading-[38px] tracking-[-0.0329em] text-text truncate`
* **Header Buttons:** `size="compact"` (`h-9 px-4 rounded-[12px] text-[14px] font-bold`)
* **Dropdown (`<select>`):** `h-9 appearance-none pl-9 pr-9 rounded-[12px] border border-border-input bg-white text-[14px] font-bold text-text` + `<BruviIcon name="chevron-down" size={16} className="pointer-events-none absolute right-3 text-text-secondary" />`
* **Search Input:** `h-9 w-full sm:w-[320px] pl-9 pr-3 rounded-[12px] border border-border-input bg-white text-[14px] font-normal text-text placeholder:text-text-muted`
* **Filter Chips:** `h-9 px-3 rounded-[18px] text-[14px] font-bold` (`bg-primary text-white` active; `bg-white border border-border text-text` inactive)
* **Cards:** `<Card className="rounded-[16px] shadow-none overflow-hidden">` (omit `p-5` when containing a full-bleed table)
* **Table Header Bar:** `h-9 bg-background-subtle border-y border-border text-left text-[11px] font-bold uppercase tracking-[0.04em] text-text-muted` (use `pl-5` on first `<th>` and `pr-5` on last `<th>`; add `max-w-[84px] truncate whitespace-nowrap` + `title={name}` on dynamic matrix columns)
* **Table Body Typography:**
  * Item title: `text-[14px] font-bold text-text`; subtitle/SKU: `text-[12px] font-medium text-text-muted`
  * Unit / Counted date: `text-[14px] font-normal text-text-muted`
  * Primary quantity (`On hand`): `font-display text-[14px] font-extrabold tnum`
  * Par / Reorder / Use per day: `text-[14px] font-semibold text-text tnum`
  * Cover: `text-[14px] font-bold tnum`
  * Status pill: `rounded-[12px] px-2.5 py-0.5 text-[12px] font-bold`
  * Row actions: `text-[14px] font-bold`
* **Two-column Overview Layout:** `grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start`
