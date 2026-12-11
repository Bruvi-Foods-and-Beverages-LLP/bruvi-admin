"use client";

import * as React from "react";
import Link from "next/link";
import { Archive, CheckCircle2, Pencil, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { inr, storageLabel, unitWord, type PrepRecipeDetail } from "./types";

interface PrepDetailViewProps {
  data: PrepRecipeDetail;
  isBusy?: boolean;
  onOpenReview: (decision: "PUBLISH" | "REJECT") => void;
  onDiscardDraft: () => void;
  onArchive: () => void;
}

const fmtDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(
        new Date(iso)
      )
    : "";

const STATUS_STYLES: Record<string, string> = {
  LIVE: "bg-success-surface text-success",
  DRAFT_PENDING: "bg-warning-surface text-warning",
  REJECTED: "bg-error-surface text-error",
  ARCHIVED: "bg-background-subtle text-text-secondary border border-border",
};

const STATUS_TEXT: Record<string, string> = {
  LIVE: "Live",
  DRAFT_PENDING: "Draft · waiting for approval",
  REJECTED: "Changes requested",
  ARCHIVED: "Retired",
};

/**
 * A034.1 Prep Recipe Detail (Figma node 813:41183)
 */
export function PrepDetailView({ data, isBusy = false, onOpenReview, onDiscardDraft, onArchive }: PrepDetailViewProps) {
  const v = data.version;
  const unit = unitWord(v.batchUnit);
  const isDraft = v.status === "DRAFT_PENDING" || v.status === "REJECTED";
  const liveQty = new Map((data.live?.items ?? []).map((i) => [i.ingredientId, i.quantity]));
  const baseUnitWord = v.batchUnit === "KG" ? "g" : "ml";
  const costPerBase = v.batchQuantity > 0 ? v.costPerBatchPaise / (v.batchQuantity * 1000) : 0;

  return (
    <div className="w-full flex flex-col gap-6 pb-14 select-none">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-body-s text-text-secondary">
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <Link href="/recipes/prep" className="hover:text-text transition-colors">
              Prep recipes
            </Link>
            <span aria-hidden>/</span>
            <span className="truncate">{data.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text truncate">{data.name}</h1>
            <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-caption-bold", STATUS_STYLES[v.status])}>
              v{v.versionNumber} · {v.status === "LIVE" ? `Live in ${data.liveStoresCount} stores` : STATUS_TEXT[v.status]}
            </span>
            <span className="text-caption text-text-muted">
              {data.code} · {data.station}
              {data.ownerName ? ` · ${data.ownerName}` : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isDraft ? (
            <>
              <Button type="button" variant="workspace" size="compact" onClick={onDiscardDraft} disabled={isBusy}>
                Discard draft
              </Button>
              <Button variant="workspace" size="compact" asChild className="gap-1.5">
                <Link href={`/recipes/prep/${data.id}/edit`}>
                  <Pencil className="h-3.5 w-3.5 text-text-secondary" />
                  <span>Edit draft</span>
                </Link>
              </Button>
              {v.status === "DRAFT_PENDING" && (
                <>
                  <Button
                    type="button"
                    variant="workspace"
                    size="compact"
                    onClick={() => onOpenReview("REJECT")}
                    disabled={isBusy}
                    className="gap-1.5"
                  >
                    <XCircle className="h-4 w-4 text-text-secondary" />
                    <span>Request changes</span>
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="compact"
                    onClick={() => onOpenReview("PUBLISH")}
                    disabled={isBusy}
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Approve &amp; publish v{v.versionNumber}</span>
                  </Button>
                </>
              )}
            </>
          ) : (
            <>
              {v.status === "LIVE" && (
                <Button type="button" variant="workspace" size="compact" onClick={onArchive} disabled={isBusy} className="gap-1.5">
                  <Archive className="h-4 w-4 text-text-secondary" />
                  <span>Archive</span>
                </Button>
              )}
              <Button variant="default" size="compact" asChild className="gap-1.5">
                <Link href={data.draftVersionId ? `/recipes/prep/${data.id}?version=${data.draftVersionId}` : `/recipes/prep/${data.id}/edit`}>
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{data.draftVersionId ? `Open v${data.draftVersionNumber} draft` : "Edit recipe"}</span>
                </Link>
              </Button>
            </>
          )}
        </div>
      </header>

      {v.status === "REJECTED" && v.reviewComment && (
        <div className="rounded-[16px] bg-error-surface border border-error/20 px-5 py-4 flex flex-col">
          <span className="text-label text-text">Changes requested{data.version.reviewedByName ? ` by ${data.version.reviewedByName}` : ""}</span>
          <span className="text-caption text-text-secondary whitespace-pre-line">{v.reviewComment}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h2 className="text-title text-text tnum">
                One batch · {v.batchQuantity} {unit}
              </h2>
              <p className="text-caption text-text-muted mt-0.5 tnum">
                {data.items.length} ingredient{data.items.length === 1 ? "" : "s"}
                {data.live ? ` · highlighted rows differ from v${data.live.versionNumber} live` : ""}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">Ingredient</th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">Qty</th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">Unit</th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((row) => {
                    const before = liveQty.get(row.ingredientId);
                    const changed = data.live !== null && before !== row.quantity;
                    return (
                      <tr key={row.id} className={cn("h-14", changed && "bg-warning-surface/55")}>
                        <td className="px-6 py-2">
                          <div className="flex flex-col">
                            <span className="text-label text-text">{row.name}</span>
                            <span className="text-caption text-text-muted">
                              {changed
                                ? before === undefined
                                  ? `Added in v${v.versionNumber}`
                                  : `Was ${before} ${row.unit} in v${data.live?.versionNumber}`
                                : row.sku}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 text-right text-label text-text tnum">{row.quantity}</td>
                        <td className="px-3 text-body-s text-text-secondary">{row.unit}</td>
                        <td className="px-6 text-right text-price-xs text-text tnum">{inr(row.costPaise)}</td>
                      </tr>
                    );
                  })}
                  {(data.live?.items ?? [])
                    .filter((li) => !data.items.some((i) => i.ingredientId === li.ingredientId))
                    .map((li) => (
                      <tr key={`removed-${li.id}`} className="h-14 bg-error-surface/40">
                        <td className="px-6 py-2">
                          <div className="flex flex-col">
                            <span className="text-label text-text-muted line-through">{li.name}</span>
                            <span className="text-caption text-text-muted">Removed in v{v.versionNumber}</span>
                          </div>
                        </td>
                        <td className="px-3 text-right text-label text-text-muted tnum">{li.quantity}</td>
                        <td className="px-3 text-body-s text-text-muted">{li.unit}</td>
                        <td className="px-6" />
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between gap-4">
              <span className="text-label text-text">Cost per batch</span>
              <div className="flex items-center gap-4">
                {data.live && (
                  <span className="text-caption text-text-muted tnum">
                    v{data.live.versionNumber} {inr(data.live.costPerBatchPaise)}
                  </span>
                )}
                <span className="text-price-s text-text tnum">{inr(v.costPerBatchPaise)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title text-text">Method</h2>
              <span className="text-caption text-text-muted">
                {data.steps.length} step{data.steps.length === 1 ? "" : "s"}
              </span>
            </div>
            {data.steps.length === 0 ? (
              <p className="text-body-s text-text-muted">No method steps saved.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {data.steps.map((st) => (
                  <li key={st.id ?? st.stepNumber} className="flex items-start gap-3">
                    <span className="h-7 w-7 rounded-full bg-surface-brand text-primary text-caption-bold flex items-center justify-center shrink-0 tnum">
                      {st.stepNumber}
                    </span>
                    <div className="flex flex-col">
                      <span className="text-label text-text">{st.title}</span>
                      {st.instruction && <span className="text-caption text-text-secondary whitespace-pre-line">{st.instruction}</span>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] bg-surface-inverse text-white p-6 shadow-raised flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-body-s text-white/80">Cost per {unit === "kg" ? "kilo" : "litre"}</span>
              <span className="text-price-l text-white tnum">{inr(v.costPerUnitPaise)}</span>
            </div>
            <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Batch</span>
                <span className="text-price-s text-white tnum">{inr(v.costPerBatchPaise)}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Per 100 {baseUnitWord}</span>
                <span className="text-price-s text-white tnum">{inr(costPerBase * 100)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <h3 className="text-title text-text">Storage and shelf life</h3>
            <dl className="flex flex-col divide-y divide-border">
              {[
                ["Keeps", `${v.keepsDays} day${v.keepsDays === 1 ? "" : "s"} from making`],
                ["Storage", storageLabel(v.storageType, v.storageNote)],
                ["Throw away if", v.discardIf || "—"],
                ["Make a batch", v.remindRule || "—"],
              ].map(([k, val]) => (
                <div key={k} className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="text-body-s text-text-secondary">{k}</dt>
                  <dd className="text-label text-text text-right">{val}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h3 className="text-title text-text">Used in</h3>
              <p className="text-caption text-text-muted mt-0.5">
                {data.outputIngredient
                  ? `Live drinks using ${data.outputIngredient.name} (${data.outputIngredient.sku})`
                  : "Not linked to a stocked item, so drink usage can't be tracked"}
              </p>
            </div>
            <div className="border-t border-border divide-y divide-border">
              {data.usedIn.map((drink) => (
                <Link
                  key={drink.recipeId}
                  href={`/recipes/${drink.recipeId}`}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-background-subtle/60 transition-colors"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-label text-text truncate">{drink.name}</span>
                    <span className="text-caption text-text-muted truncate">{drink.meta}</span>
                  </div>
                  <span className="text-caption text-text-secondary tnum text-right shrink-0">
                    {drink.perServe.map((p) => `${p.sizeLabel} ${p.quantity}`).join(" · ")}
                  </span>
                </Link>
              ))}
              {data.outputIngredient && data.usedIn.length === 0 && (
                <p className="px-6 py-4 text-caption text-text-muted">No live drink uses it yet.</p>
              )}
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <h3 className="text-title text-text">Versions</h3>
            <div className="flex flex-col divide-y divide-border">
              {data.versions.map((ver) => (
                <Link
                  key={ver.id}
                  href={`/recipes/prep/${data.id}?version=${ver.id}`}
                  className={cn(
                    "py-2.5 flex items-start justify-between gap-3 hover:text-primary transition-colors",
                    ver.id === v.id && "text-primary"
                  )}
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-label">v{ver.versionNumber}</span>
                    <span className="text-caption text-text-muted truncate">{ver.changeReason || "No reason recorded"}</span>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-caption-bold", STATUS_STYLES[ver.status])}>
                      {STATUS_TEXT[ver.status].split(" · ")[0]}
                    </span>
                    <span className="text-caption text-text-muted tnum">{fmtDate(ver.publishedAt ?? ver.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
