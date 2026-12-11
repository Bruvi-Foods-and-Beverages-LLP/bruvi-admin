import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormCard } from "@/components/ui/form-card";
import { formatIngredientCost, type IngredientStock, type IngredientWorkspace } from "@/lib/inventory/ingredients";
import { stockUnitLabel } from "@/lib/inventory/stock-units";
import { formatDateTime } from "@/lib/utils/formatters";
import { IngredientTable } from "./ingredient-table";

const relationType: Record<string, string> = {
  recipe: "Product recipe", prep_input: "Prep ingredient", prep_output: "Prep output", modifier: "Modifier",
};
const stockStatus = { ok: "OK", low: "Low", out: "Out", uninitialized: "Awaiting stock" };

const quantityFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });

function IngredientStockSummary({ data }: { data: IngredientWorkspace }) {
  const initialized = data.stock.filter(row => row.version > 0);
  const stores = initialized.filter(row => row.location_kind === "outlet");
  const depots = initialized.filter(row => row.location_kind === "warehouse");
  const unit = stockUnitLabel(data.ingredient.unit);
  const balanceLabel = (rows: IngredientStock[]) =>
    rows.length ? `${quantityFormat.format(rows.reduce((total, row) => total + row.on_hand, 0))} ${unit}` : "N/A";
  const usageRows = stores.filter(row => row.use_per_day != null);
  const usage = usageRows.reduce((total, row) => total + (row.use_per_day ?? 0), 0);
  const metrics = [
    ["Store stock", balanceLabel(stores)],
    ["Warehouse stock", balanceLabel(depots)],
    ["Use / day · 7-day average", usageRows.length ? `${quantityFormat.format(usage)} ${unit}` : "N/A"],
    ["Stores below PAR", `${stores.filter(row => row.on_hand < (row.par_level ?? row.reorder_level)).length} of ${stores.length} recorded`],
  ];

  return (
    <Card className="rounded-[16px] p-5 shadow-none">
      <dl aria-label="Stock summary" className="grid grid-cols-2 gap-x-6 gap-y-5 xl:grid-cols-4">
        {metrics.map(([label, metric]) => (
          <div key={label} className="min-w-0">
            <dt className="text-caption text-text-secondary">{label}</dt>
            <dd className="mt-1 break-words font-display text-[20px] font-extrabold leading-[28px] text-text tnum">{metric}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function IngredientStockPanel({ data, store, onRule }: { data: IngredientWorkspace; store?: string; onRule: (stock: IngredientStock) => void }) {
  const showRules = data.permissions.rules && data.ingredient.is_active;
  const maxUsage = Math.max(...data.usage14d.map(d => d.units), 1);
  return (
    <div className="flex flex-col gap-5">
      <IngredientStockSummary data={data} />
      <IngredientTable title="Stock and reorder rules" columns={["Location", "On hand", "PAR", "Reorder", "Use / day", "Cover", "Status", "Alerts", ...(showRules ? ["Actions"] : [])]}
        empty={!data.stock.length ? "No stock locations available" : undefined}>
        {data.stock.map(row => (
          <tr key={row.location_id} className={row.location_id === store ? "bg-surface-brand/60" : undefined}>
            <td><span className="text-label">{row.location_name}</span><p className="text-caption text-text-muted">{row.location_kind === "outlet" ? "Store" : "Warehouse"}</p></td>
            <td className="tnum">{row.version > 0 ? row.on_hand : "N/A"}</td>
            <td className="tnum">{row.par_level}</td><td className="tnum">{row.reorder_level}</td>
            <td className="tnum">{row.use_per_day ?? "N/A"}</td>
            <td className="tnum">{row.cover_days == null ? "N/A" : `${row.cover_days} d`}</td>
            <td><Badge variant={row.status === "ok" ? "success" : row.status === "low" ? "warning" : row.status === "out" ? "destructive" : "outline"}>{stockStatus[row.status]}</Badge></td>
            <td>{row.alerts_enabled ? "On" : "Off"}</td>
            {showRules && (
              <td><Button size="compact" variant="ghost" aria-label={`Edit stock rule for ${row.location_name}`} onClick={() => onRule(row)}>Edit rule</Button></td>
            )}
          </tr>
        ))}
      </IngredientTable>
      {data.usage14d.length > 0 && (
        <FormCard title="Recorded usage · last 14 days" description={`Posted recipe consumption in ${stockUnitLabel(data.ingredient.unit)} across accessible stores.`}>
          <ul aria-label="Daily ingredient usage" className="flex gap-2 overflow-x-auto">
            {data.usage14d.map(day => (
              <li key={day.dayLabel} className="flex min-w-12 flex-1 flex-col justify-end gap-1 text-center text-caption text-text-secondary" title={`${day.dayLabel} · ${day.units}`}>
                <span className="tnum">{day.units}</span>
                <span aria-hidden className="mx-auto w-full rounded-t-[4px] bg-primary/20" style={{ height: Math.max(2, day.units / maxUsage * 60) }} />
                <span className="whitespace-nowrap">{day.dayLabel}</span>
              </li>
            ))}
          </ul>
        </FormCard>
      )}
    </div>
  );
}

export function IngredientUsagePanel({ rows }: { rows: IngredientWorkspace["usedIn"] }) {
  return (
    <IngredientTable title="Ingredient usage" columns={["Recipe or modifier", "Relationship", "Version", "Size", "Quantity"]}
      empty={!rows.length ? "No linked recipes or modifiers" : undefined}>
      {rows.map((row, index) => (
        <tr key={`${row.kind}:${row.href}:${row.size}:${index}`}>
          <td><Link className="text-label hover:text-primary hover:underline" href={row.href}>{row.title}</Link></td>
          <td>{relationType[row.kind] ?? row.kind}</td>
          <td>{row.version_number ? `v${row.version_number} · ${row.status}` : row.status ?? "—"}</td>
          <td>{row.size ?? "—"}</td>
          <td className="tnum">{row.quantity != null ? `${row.quantity} ${row.unit ?? ""}` : "—"}</td>
        </tr>
      ))}
    </IngredientTable>
  );
}

export function IngredientSupplyPanel({ data }: { data: IngredientWorkspace }) {
  return (
    <div className="flex flex-col gap-5">
      <IngredientTable title="Supplier items" columns={["Supplier", "Purchase unit", "Units per pack", "Minimum", "Pack price", "Lead time", "Status"]}
        empty={!data.suppliers.length ? "No supplier items available" : undefined}>
        {data.suppliers.map(supplier => (
          <tr key={supplier.id}>
            <td>
              {supplier.location_id ? (
                <Link className="text-label hover:text-primary hover:underline"
                  href={`/warehouse/suppliers/${supplier.supplier_id}?location_id=${supplier.location_id}`}>{supplier.name}</Link>
              ) : <span className="text-label">{supplier.name}</span>}
              <p className="text-caption text-text-muted">{supplier.sku}</p>
            </td>
            <td>{supplier.purchase_unit}</td><td>{supplier.base_units} {data.ingredient.unit}</td><td>{supplier.minimum ?? "—"}</td>
            <td>{supplier.price_minor == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: supplier.currency }).format(supplier.price_minor / 100)}</td>
            <td>{supplier.lead_days == null ? "—" : `${supplier.lead_days} d`}</td>
            <td><Badge variant={supplier.active ? "success" : "outline"}>{supplier.active ? "Active" : "Inactive"}</Badge></td>
          </tr>
        ))}
      </IngredientTable>
      <IngredientTable title="Warehouse lots" columns={["Lot", "Depot", "Bin", "Expiry", "On hand", "Available", "Status"]}
        empty={!data.lots.length ? "No warehouse lots with stock" : undefined}>
        {data.lots.map(lot => (
          <tr key={`${lot.id}:${lot.bin_id}`}>
            <td><Link className="text-label hover:text-primary hover:underline" href={`/warehouse/stock?location_id=${lot.location_id}`}>{lot.code}</Link></td>
            <td>{lot.location}</td><td>{lot.bin}</td><td>{lot.expires ?? "—"}</td>
            <td className="tnum">{lot.on_hand}</td><td className="tnum">{lot.available}</td><td className="capitalize">{lot.status}</td>
          </tr>
        ))}
      </IngredientTable>
    </div>
  );
}

const sourceLabels: Record<string, string> = { baseline: "Opening record", admin: "Admin", prep_recipe: "Prep recipe", system: "System" };

export function IngredientHistoryPanel({ rows }: { rows: IngredientWorkspace["history"] }) {
  const costRows = rows.filter(row => "cost_paise" in row.after_data && row.after_data.cost_paise !== row.before_data?.cost_paise);
  const otherRows = rows.filter(row => row.location || (row.before_data && Object.keys(row.after_data).some(key =>
    !["cost_paise", "updated_at", "revision"].includes(key) && row.after_data[key] !== row.before_data?.[key])));
  return (
    <div className="flex flex-col gap-5">
      <IngredientTable title="Standard cost history" columns={["Date", "Previous cost", "New cost", "Source", "Changed by", "Reason"]}
        empty={!costRows.length ? "No standard cost history" : undefined}>
        {costRows.map(row => (
          <tr key={row.id}>
            <td className="whitespace-nowrap">{formatDateTime(row.occurred_at)}</td>
            <td>{typeof row.before_data?.cost_paise === "number" ? formatIngredientCost(row.before_data.cost_paise) : "—"}</td>
            <td className="text-label">{formatIngredientCost(Number(row.after_data.cost_paise))}</td>
            <td>{sourceLabels[row.source] ?? row.source}</td><td>{row.actor ?? "—"}</td><td>{row.reason ?? "—"}</td>
          </tr>
        ))}
      </IngredientTable>
      <IngredientTable title="Ingredient and stock rule changes" columns={["Date", "Location", "Changed by", "Change"]}
        empty={!otherRows.length ? "No ingredient or stock rule changes" : undefined}>
        {otherRows.map(row => (
          <tr key={row.id}>
            <td className="whitespace-nowrap">{formatDateTime(row.occurred_at)}</td>
            <td>{row.location ?? "All locations"}</td><td>{row.actor ?? "—"}</td>
            <td>{Object.keys(row.after_data).filter(key =>
              !["cost_paise", "updated_at", "revision"].includes(key) && row.after_data[key] !== row.before_data?.[key]
            ).map(key => key.replaceAll("_", " ")).join(", ")}</td>
          </tr>
        ))}
      </IngredientTable>
    </div>
  );
}
