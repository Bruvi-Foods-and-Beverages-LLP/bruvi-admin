# Empty States, Backend Data & Verification (`bruvi_admin`)

1. **Zero mock data:** Never import `src/lib/*/mock-*-data.ts` in any page or component. All data must come from `bruvi_backend` `/v1/admin/*` endpoints.
2. **Validate UUID params before fetching:** When a route param feeds a `ParseUUIDPipe` endpoint, validate it with `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i` and pass `enabled: isUuid` to `useQuery`. Render a clean not-found `InventoryEmptyState` for invalid UUIDs or `404` responses.
3. **Preserve Figma structure in empty states:** Keep the page header, tab bar, toolbar, card borders (`rounded-[16px]`), and `#F5F7FA` column header bar intact, and render `InventoryEmptyState` / `TableEmptyRow` inside.
4. **Preserve URL context:** Carry `?store=`, `?item=`, `?to=`, and `?new=1` across drill-down links.
5. **Verify before finishing:** Run `npx tsc --noEmit` in `bruvi_admin` and grep for `mock-` in the modified feature folder.
