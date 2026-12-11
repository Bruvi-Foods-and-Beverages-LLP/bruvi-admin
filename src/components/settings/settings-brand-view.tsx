"use client";

import * as React from "react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { ModuleQueryBody } from "@/components/feedback/module-state";
import { apiClient } from "@/lib/api/client";
import { useWorkspaceSettingsForm } from "@/lib/settings/use-workspace-settings";
import { WordmarkIcon } from "@/components/icons";

const TYPE_SAMPLE_CLASS = {
  display: "text-price-m text-text",
  body: "text-body-s text-text",
  overline: "text-overline-l text-text",
} as const;

/** Light swatches (Ice, Cream) need a hairline so they read against the white card. */
function isLight(hex: string) {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  if (Number.isNaN(n)) return false;
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 200;
}

/**
 * A151 Settings — Brand (Figma node 829:313743)
 */
export function SettingsBrandView() {
  const settings = useWorkspaceSettingsForm("brand", {
    receiptFooter: "",
    navyLogo: null as string | null,
    whiteLogo: null as string | null,
  });
  const { value, query, draft, save } = settings;
  const [uploaded, setUploaded] = React.useState<
    Partial<Record<"navy" | "white", string>>
  >({});
  const [notice, setNotice] = React.useState("");
  const navyInputRef = React.useRef<HTMLInputElement | null>(null);
  const whiteInputRef = React.useRef<HTMLInputElement | null>(null);
  const previewRef = React.useRef<HTMLElement | null>(null);
  const upload = useMutation({
    mutationFn: ({ slot, file }: { slot: "navy" | "white"; file: File }) => {
      const body = new FormData();
      body.append("file", file);
      return apiClient.upload<{ path: string; url: string }>(
        `/admin/settings/brand/assets/${slot}`,
        body,
      );
    },
    onSuccess(asset, { slot }) {
      settings.change((previous) => ({
        ...previous,
        [slot === "navy" ? "navyLogo" : "whiteLogo"]: asset.path,
      }));
      setUploaded((previous) => ({ ...previous, [slot]: asset.url }));
      setNotice("Logo uploaded. Publish brand to save the change.");
    },
  });
  const navyLogoUrl = uploaded.navy ?? query.data?.assets?.navy;
  const whiteLogoUrl = uploaded.white ?? query.data?.assets?.white;
  const receiptFooter = value.receiptFooter;
  const tokens = query.data?.tokens;
  const busy = !query.data || upload.isPending || save.isPending;

  return (
    <SettingsShell
      active="brand"
      overline="SETTINGS · WORKSPACE"
      title="Brand"
      actions={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => {
              previewRef.current?.scrollIntoView({ block: "nearest" });
              previewRef.current?.focus();
            }}
          >
            Preview app
          </Button>
          {draft && (
            <Button
              size="compact"
              variant="workspace"
              disabled={busy}
              onClick={() => {
                settings.discard();
                setUploaded({});
                setNotice("");
              }}
            >
              Discard
            </Button>
          )}
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={!draft || busy}
            onClick={() => {
              if (draft)
                save.mutate(draft, {
                  onSuccess() {
                    setUploaded({});
                    setNotice("Workspace brand saved.");
                  },
                });
            }}
          >
            {save.isPending ? "Publishing…" : "Publish brand"}
          </Button>
        </>
      }
    >
      {(query.isPending || query.error) && (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
          label="Loading brand settings"
        />
      )}
      {notice && (
        <p role="status" className="mb-4 text-sm text-text">
          {notice}
        </p>
      )}
      {(save.error || upload.error) && (
        <p role="alert" className="mb-4 text-sm text-error">
          {(save.error ?? upload.error)?.message}
        </p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Logo Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Logo</h2>
              <span className="text-caption text-text-muted">
                PNG · min 1200 px wide
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-border overflow-hidden">
                <div className="h-24 bg-background-subtle flex items-center justify-center p-4">
                  {navyLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={navyLogoUrl}
                      alt="Navy logo"
                      className="max-h-12 object-contain"
                    />
                  ) : (
                    <WordmarkIcon size={32} className="text-primary" />
                  )}
                </div>
                <div className="px-3.5 py-2.5 bg-surface border-t border-border flex items-center justify-between">
                  <span className="text-label text-text">Navy</span>
                  <input
                    ref={navyInputRef}
                    type="file"
                    accept="image/png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) upload.mutate({ slot: "navy", file: f });
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => navyInputRef.current?.click()}
                    className="text-label text-primary hover:underline cursor-pointer"
                  >
                    Replace
                  </button>
                </div>
              </div>

              <div className="rounded-[12px] border border-border overflow-hidden">
                <div className="h-24 bg-surface-inverse flex items-center justify-center p-4 text-white">
                  {whiteLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={whiteLogoUrl}
                      alt="White logo"
                      className="max-h-12 object-contain"
                    />
                  ) : (
                    <WordmarkIcon size={32} className="text-white" />
                  )}
                </div>
                <div className="px-3.5 py-2.5 bg-surface border-t border-border flex items-center justify-between">
                  <span className="text-label text-text">White</span>
                  <input
                    ref={whiteInputRef}
                    type="file"
                    accept="image/png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) upload.mutate({ slot: "white", file: f });
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => whiteInputRef.current?.click()}
                    className="text-label text-primary hover:underline cursor-pointer"
                  >
                    Replace
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Brand colours Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Brand colours</h2>
              <span className="text-caption text-text-muted">
                Synced from {tokens?.source ?? "design tokens"} · read-only
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {(tokens?.palette ?? []).map((sw) => (
                <div key={sw.name} className="flex flex-col items-start gap-1.5">
                  <div
                    title={sw.hex}
                    style={{ backgroundColor: sw.hex }}
                    className={`w-full h-14 rounded-[10px] ${isLight(sw.hex) ? "border border-border" : ""}`}
                  />
                  <span className="text-label text-text">{sw.name}</span>
                </div>
              ))}
              {!tokens &&
                Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="h-14 rounded-[10px] bg-background-subtle animate-pulse" />
                ))}
            </div>
          </section>

          {/* Typography Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Typography</h2>
              <span className="text-caption text-text-muted">
                {tokens ? `${tokens.typography.length} families` : "\u00a0"}
              </span>
            </div>

            <div className="divide-y divide-border">
              {(tokens?.typography ?? []).map((font) => (
                <div
                  key={font.family}
                  className="py-3.5 last:pb-0 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6"
                >
                  <div className="w-28 shrink-0 flex flex-col">
                    <span className="text-label text-text">{font.family}</span>
                    <span className="text-caption text-text-muted">{font.role}</span>
                  </div>
                  <span className={TYPE_SAMPLE_CLASS[font.style] ?? TYPE_SAMPLE_CLASS.body}>
                    {font.sample}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* App icon & splash Card */}
          <section
            ref={previewRef}
            tabIndex={-1}
            className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">App icon &amp; splash</h2>
              <span
                className="text-label text-text-muted"
                title="The app icon and splash ship with an app release"
              >
                Replace
              </span>
            </div>

            {/* Figma 829:314059 — splash 120×160 and icon 120×120, bottom-aligned, 20px apart */}
            <div className="flex items-end gap-5">
              <div className="flex h-40 w-[120px] shrink-0 flex-col items-center justify-between rounded-[12px] bg-primary px-2 pt-14 pb-3">
                {whiteLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={whiteLogoUrl}
                    alt="Splash wordmark"
                    className="h-[23px] w-24 object-contain"
                  />
                ) : (
                  <WordmarkIcon size={20} className="text-white" />
                )}
                <span className="font-caslon text-[11px] leading-[14px] font-bold tracking-[0.44px] text-brand-sky uppercase">
                  {tokens?.app.splashTagline ?? ""}
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <div className="flex size-[120px] items-center justify-center overflow-hidden rounded-[16px] bg-primary shadow-raised">
                  {tokens?.app.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tokens.app.iconUrl}
                      alt={`${tokens.app.name} app icon`}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-caption-bold text-text-inverse-secondary">N/A</span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-label text-text">{tokens?.app.name ?? ""}</span>
                  <span className="text-caption text-text-secondary">
                    {tokens?.app.iconSpec ?? ""}
                  </span>
                </div>
                <p className="text-caption text-text-secondary">
                  {tokens?.app.splashNote ?? ""}
                </p>
              </div>
            </div>
          </section>

          {/* Receipt footer Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <h2 className="text-title text-text">Receipt footer</h2>
            <textarea
              maxLength={140}
              value={receiptFooter}
              disabled={busy}
              onChange={(e) =>
                settings.change((previous) => ({
                  ...previous,
                  receiptFooter: e.target.value,
                }))
              }
              aria-label="Receipt footer"
              className="w-full min-h-24 rounded-[12px] border border-border-input bg-surface px-3.5 py-2.5 text-body-s text-text outline-none resize-none focus:border-2 focus:border-primary"
            />
            <div className="flex items-center justify-between text-caption text-text-muted">
              <span>Saved as the workspace receipt footer</span>
              <span className="tnum">{receiptFooter.length} / 140</span>
            </div>
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}
