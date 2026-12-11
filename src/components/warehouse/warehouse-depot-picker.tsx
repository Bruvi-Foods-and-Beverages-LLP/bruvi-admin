"use client";

import { useRouter } from "next/navigation";
import {
  warehouseHref,
  type WarehouseSite,
} from "@/lib/warehouse/use-warehouse";

export function WarehouseDepotPicker({
  sites,
  site,
  path,
  unavailable,
}: {
  sites: WarehouseSite[];
  site: WarehouseSite | undefined;
  path: string;
  unavailable: boolean;
}) {
  const router = useRouter();
  if (sites.length <= 1 && !unavailable) return null;

  return (
    <select
      aria-label="Warehouse depot"
      value={site?.id ?? ""}
      onChange={(event) =>
        router.replace(warehouseHref(path, event.target.value))
      }
      className="h-9 px-3 rounded-[12px] border border-border-input bg-white text-[13px] font-bold text-text"
    >
      {!site && <option value="">Select a warehouse</option>}
      {sites.map((entry) => (
        <option key={entry.id} value={entry.id}>
          {entry.code} · {entry.name}
        </option>
      ))}
    </select>
  );
}
