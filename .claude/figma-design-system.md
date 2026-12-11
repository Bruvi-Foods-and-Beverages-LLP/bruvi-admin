# Figma Design System & Token Rules (`bruvi_admin`)

## 1. Why Agents Drift from Figma (Read First)

Agents commonly introduce subtle visual mismatches in `bruvi_admin` for four reasons:
1. **Assuming default Tailwind `--radius-*` values:** [src/app/globals.css](../src/app/globals.css) overrides Tailwind's radius scale:
   - `--radius-xs`: `4px`
   - `--radius-sm`: `8px`
   - `--radius-md`: `12px`
   - `--radius-lg`: `16px`
   - `--radius-xl`: **`24px`** (causes `rounded-xl` on `36px`-tall inputs/selects to render as full pills!)
   - `--radius-xxl`: `32px`
   - `--radius-pill`: `9999px`
   **Rule:** Use explicit arbitrary radii (`rounded-[12px]`, `rounded-[16px]`, `rounded-[18px]`, `rounded-[4px]`) whenever matching a Figma `borderRadius` number so theme overrides never surprise you.
2. **Using `<Card>` defaults blindly:** `<Card>` in `src/components/ui/card.tsx` defaults to `rounded-xl border border-[#DCE2EA] shadow-sm`. Figma dashboard cards have **`rounded-[16px] shadow-none`** and **no outer `p-5`** when they contain full-bleed table headers.
3. **Native `<select>` chevron placement:** Native `<select>` ignores `pr-*` for its OS arrow. Always use `appearance-none pl-9 pr-9` plus `<BruviIcon name="chevron-down" size={16} className="pointer-events-none absolute right-3 text-text-secondary" />`.
4. **Wrapping dynamic table headers:** Long ingredient/item names in compact matrix headers wrap to 3–4 lines unless given `max-w-[84px] truncate whitespace-nowrap` and `title={name}`.

---

## 2. Exact Component & Token Mapping

### Page Header & Tab Bar
- **Breadcrumb:** `text-[12px] leading-4 font-medium text-text-muted` (or `14px` regular where specified in Figma).
- **Page Title (`h1`):** `font-display font-black text-[32px] leading-[38px] tracking-[-0.0329em] text-text truncate`.
- **Header Action Buttons:** `size="compact"` (`h-9 px-4 rounded-[12px] text-[14px] font-bold`).
  - Secondary: `variant="workspace"` (`bg-white border-[1.5px] border-[#BCC6D3] text-[#0F2340]`).
  - Primary: `variant="default"` (`bg-[#1C3A66] text-white`).

### Filter Toolbars
- **Dropdown (`<select>`):** `h-9 appearance-none pl-9 pr-9 rounded-[12px] border border-border-input bg-white text-[14px] font-bold text-text`.
- **Search Input:** `h-9 w-full sm:w-[320px] pl-9 pr-3 rounded-[12px] border border-border-input bg-white text-[14px] font-normal text-text placeholder:text-text-muted`.
- **Filter Chips:** `h-9 px-3 rounded-[18px] text-[14px] font-bold`.
  - Active: `bg-primary text-white`.
  - Inactive: `bg-white border border-border text-text hover:bg-background-subtle`.

### Cards & Full-Bleed Tables
- **Card container:** `<Card className="rounded-[16px] shadow-none overflow-hidden">` (no outer `p-5` when it contains a table).
- **Table header bar:** `h-9 bg-background-subtle` (`#F5F7FA`, **not** `/50` opacity) + `border-y border-border` (or `border-b border-border` at top of card), `text-[11px] font-bold uppercase tracking-[0.04em] text-text-muted`.
- **Edge-to-edge padding:** First column uses `pl-5 pr-3`, last column uses `pl-3 pr-5`.
- **Row Typography:**
  - Primary item title: `text-[14px] font-bold text-text`
  - Secondary SKU/subtitle: `text-[12px] font-medium text-text-muted`
  - Unit / Counted date: `text-[14px] font-normal text-text-muted`
  - Primary quantity (`On hand`): `font-display text-[14px] font-extrabold tnum`
  - Par / Reorder / Use per day: `text-[14px] font-semibold text-text tnum`
  - Cover: `text-[14px] font-bold tnum`
  - Status pill: `rounded-[12px] px-2.5 py-0.5 text-[12px] font-bold`
  - Heatmap cover pills (`Days of cover`): `h-7 min-w-[60px] rounded-[4px] text-[12px] font-bold tnum`
- **Footer bar:** `px-5 py-3.5 border-t border-border`, left count in `text-[12px] font-medium text-text-muted`, right links (`Store stock →`, `← Prev`, `Next →`) in `text-[14px] font-bold text-primary`.

### Grid Proportions
- **5-card KPI strip:** `grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4`, first card inverse (`bg-surface-inverse border-surface-inverse text-white`).
- **Overview / Two-column split:** `grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start`.
