# Empty States, Dynamic Data & Verification (`bruvi_admin`)

## 1. 100% Backend-Backed Data
- **No mock fixtures:** Never import `src/lib/*/mock-*-data.ts` in any page or component.
- **Validate route params before fetching:** If an endpoint uses `ParseUUIDPipe` (e.g., `/admin/inventory/ingredients/:id`), validate the UUID client-side (`/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`) and pass `enabled: isUuid` to `useQuery` / `useInventory`. Render a clean not-found empty state for invalid UUIDs or `404` responses.
- **Preserve operational context in links:** Always carry `?store=<location_id>`, `?item=<ingredient_id>`, `?to=<destination_id>`, and `?new=1` across drill-down links, and never hardcode legacy sample IDs (such as `ing-oat-1l`).

## 2. Empty State Rules
- **Keep the Figma frame intact:** Never replace an entire page or card with a plain `<p>` string. Keep the page header, tab bar, toolbar, card borders (`rounded-[16px]`), and table header bar visible.
- **Use shared empty-state components:**
  - Inside cards/panels: use `InventoryEmptyState` (`compact` for side cards, default for main panels) with a `BruviIcon` inside `bg-surface-brand text-primary`, bold `14px` title, `12px` muted description, and a clear action CTA when the user can create the first record.
  - Inside tables: render the full-bleed `bg-background-subtle` column header bar and a centered empty row (`TableEmptyRow` or `InventoryEmptyState`).
- **Loading & error states:** Use `InventoryQueryState` (5-card + table skeleton while loading; structured `border-error/20 bg-error-surface/30` card with `Retry` button on error).

## 3. Mandatory Verification Before Replying
1. Run `npx tsc --noEmit` in `bruvi_admin` and confirm **0 errors** in all touched modules.
2. Grep for `mock-` in the modified feature directory to confirm zero mock imports remain.
3. Compare every modified control against the Figma node (`get_figma_data`) for:
   - `borderRadius` (explicit `rounded-[12px]` / `rounded-[16px]` / `rounded-[18px]`)
   - `fontSize`, `fontWeight`, and `fontFamily` (`font-display` vs `font-sans`)
   - `padding` and full-bleed vs inset borders
   - single-line truncation (`truncate`) on dynamic column headers and titles.
