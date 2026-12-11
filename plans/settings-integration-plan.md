# Settings (A150–A158.3): Figma fidelity + backend integration plan

Figma: `Bruvi — QA 3`, section **Setting** (`829:313415`), 16 frames.
Admin UI: `bruvi_admin/src/components/settings/*`. Backend: `bruvi_backend/src/modules/workspace-settings`,
`finance` (payment providers), `staff/management` (hq-access), `gst`. DB: hosted dev Supabase (CLI-linked).

## Ground rules

1. **Every value on screen comes from the DB or is computed from live tables.** Figma placeholder copy is
   *seeded* into the DB, never hardcoded in the UI.
2. **N/A instead of fake status.** A provider or integration with no working connector in this backend
   (Pine Labs, Paytm, Swiggy, Zomato, Tally, Google Profile, Segment, Petpooja, WhatsApp API, Slack) keeps
   its seeded card copy but shows status **N/A**, no fabricated keys, sync times or health, and its
   destructive or connect actions are disabled with the reason.
   Real connectors (Razorpay, Shadowfax, Firebase, MSG91, Google Maps) report status from deployed config.
3. **Audit every write.** Settings writes go through `security definer` RPCs that check the actor role,
   bump a `revision` (409 on stale writes) and append to the audit trail.
4. Migrations follow the repo's future-dated numbering. Seeds live in migrations (idempotent `on conflict`).
   Brand logo PNGs are uploaded by a one-off script because storage objects can't be created from SQL.

## Current state vs Figma

| Frame | Live today | Gap |
|---|---|---|
| A150 General | `workspace_settings.general`, empty row | Seed Figma values; GSTIN line from principal GST registration; "Applies to all N stores"; hours override summary |
| A151 Brand | `workspace_settings.brand`, empty; swatches + fonts hardcoded | Seed footer + logos; palette, typography and splash copy stored in DB and rendered from it |
| A152 Payment | `payment_gateway_configs` with invented Pine Labs/Paytm keys | N/A for unconnected providers; Razorpay from env; today's mix + refund tiers + refunds-today from live tables; editable tiers |
| A153 Notifications | 3 push templates only; matrix checkboxes disabled | Event × channel matrix table (7 events, seeded) editable; quiet hours setting; template editor for every event with a push template |
| A154 / A154.1 Tax | `gst` module, data present | Visual diff only; Add GST registration drawer check |
| A155 / A155.1 Integrations | env-derived 5-provider list, plain rows | Integration catalog table seeded with the 8 Figma cards (N/A) + real providers; search/filter chips; Configure drawer persisting config |
| A156 / A156.1 Roles | `hq_access_settings` live | Seed IP allow-list rows; Invite HQ user drawer |
| A157 / A157.1 Audit logs | settings-only activity | Platform `audit_logs` table (AuditService currently writes nowhere), unified feed, entry drawer with field diff |
| A158 / .1 / .2 / .3 API & developers | empty states | `api_keys` (hashed, shown once), `webhook_endpoints`, `webhook_deliveries`; create key, revoke, add endpoint; seeded rows |

## Phases

**Phase 1: General, Brand, Payment** (this change)
- Migration `…_settings_figma_seed`: seed general/brand values; extend brand with `palette`, `typography`,
  `splash`; payment section (`refundTiers`); mark Pine Labs/Paytm `N/A` and clear their invented key and merchant fields.
- Backend: `GET general` adds `meta` (principal GSTIN and state, active store count, hours summary);
  `GET/PATCH payments` settings; payment providers compute status N/A and today's mix.
- UI: render all of the above from the API and fix Figma copy/spacing.

**Phase 2: Notifications.** `notification_event_channels` table + RPCs, quiet hours, template editor per event.

**Phase 3: Integrations.** `workspace_integrations` catalog + config RPC + Configure drawer.

**Phase 4: Roles, Audit logs.** IP seed, invite drawer, `audit_logs` table + unified feed + drawer.

**Phase 5: API & developers.** Keys/webhooks/deliveries tables, create/revoke flows, modals A158.1–.3.

**Phase 6: Tax diff + full visual pass** against every frame at 1440 and wide screens.

Each phase: migration dry-run → user approval → `db push` → backend typecheck + unit tests → admin typecheck →
browser verification against the Figma frame.
