"use client";

import * as React from "react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { WordmarkIcon } from "@/components/icons";

const BRAND_SWATCHES = [
  { name: "Navy", className: "bg-primary" },
  { name: "Sky", className: "bg-accent" },
  { name: "Ice", className: "bg-surface-brand border border-border" },
  { name: "Cream", className: "bg-surface-warm border border-border" },
  { name: "Coffee", className: "bg-category-coffee" },
  { name: "Matcha", className: "bg-category-matcha" },
];

/**
 * A151 Settings — Brand (Figma node 474:258122)
 */
export function SettingsBrandView() {
  const [receiptFooter, setReceiptFooter] = React.useState(
    "Cảm ơn! Thank you for brewing with BRUVI. Rate today's cup in the app and earn 20 points."
  );
  const [navyLogoUrl, setNavyLogoUrl] = React.useState("");
  const [whiteLogoUrl, setWhiteLogoUrl] = React.useState("");
  const [toast, setToast] = React.useState<string | null>(null);

  const navyInputRef = React.useRef<HTMLInputElement | null>(null);
  const whiteInputRef = React.useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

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
            onClick={() => showToast("Customer app brand preview opened")}
          >
            Preview app
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => showToast("Brand assets & receipt footer published")}
          >
            Publish brand
          </Button>
        </>
      }
    >
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Logo Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Logo</h2>
              <span className="text-caption text-text-muted">
                PNG or SVG · min 1200 px wide
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-border overflow-hidden">
                <div className="h-24 bg-background-subtle flex items-center justify-center p-4">
                  {navyLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={navyLogoUrl} alt="Navy logo" className="max-h-12 object-contain" />
                  ) : (
                    <WordmarkIcon size={32} className="text-primary" />
                  )}
                </div>
                <div className="px-3.5 py-2.5 bg-surface border-t border-border flex items-center justify-between">
                  <span className="text-label text-text">Navy</span>
                  <input
                    ref={navyInputRef}
                    type="file"
                    accept="image/png,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setNavyLogoUrl(URL.createObjectURL(f));
                    }}
                  />
                  <button
                    type="button"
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
                    <img src={whiteLogoUrl} alt="White logo" className="max-h-12 object-contain" />
                  ) : (
                    <WordmarkIcon size={32} className="text-white" />
                  )}
                </div>
                <div className="px-3.5 py-2.5 bg-surface border-t border-border flex items-center justify-between">
                  <span className="text-label text-text">White</span>
                  <input
                    ref={whiteInputRef}
                    type="file"
                    accept="image/png,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setWhiteLogoUrl(URL.createObjectURL(f));
                    }}
                  />
                  <button
                    type="button"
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
                Synced from design tokens · read-only
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {BRAND_SWATCHES.map((sw) => (
                <div key={sw.name} className="flex flex-col items-center gap-1.5">
                  <div className={`w-full h-12 rounded-[10px] ${sw.className}`} />
                  <span className="text-caption text-text">{sw.name}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Typography Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Typography</h2>
              <span className="text-caption text-text-muted">3 families</span>
            </div>

            <div className="divide-y divide-border">
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-28 shrink-0 flex flex-col">
                  <span className="text-label text-text">Archivo</span>
                  <span className="text-caption text-text-muted">Display</span>
                </div>
                <span className="text-price-m text-text">Bold cup, ₹240</span>
              </div>

              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-28 shrink-0 flex flex-col">
                  <span className="text-label text-text">Manrope</span>
                  <span className="text-caption text-text-muted">UI · body</span>
                </div>
                <span className="text-body-s text-text">
                  Your cold brew is ready at the counter.
                </span>
              </div>

              <div className="pt-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-28 shrink-0 flex flex-col">
                  <span className="text-label text-text">Libre Caslon</span>
                  <span className="text-caption text-text-muted">Overlines</span>
                </div>
                <span className="text-overline-l text-text">
                  VIETNAMESE COFFEE · BENGALURU
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* App icon & splash Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">App icon &amp; splash</h2>
              <button
                type="button"
                onClick={() => showToast("App icon replacement queued")}
                className="text-label text-primary hover:underline cursor-pointer"
              >
                Replace
              </button>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-28 h-40 rounded-[12px] bg-surface-inverse text-white p-3 flex flex-col items-center justify-between shrink-0">
                <span />
                <WordmarkIcon size={20} className="text-white" />
                <span className="text-overline text-text-inverse-secondary">
                  DAILY DRIP
                </span>
              </div>

              <div className="flex flex-col gap-2 min-w-0">
                <div className="h-20 w-20 rounded-[16px] bg-surface-inverse text-white flex items-center justify-center shadow-raised">
                  <WordmarkIcon size={24} className="text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-label text-text">BRUVI</span>
                  <span className="text-caption text-text-muted">
                    iOS 1024 px · Android adaptive
                  </span>
                </div>
                <p className="text-caption text-text-muted">
                  Splash: navy background, white wordmark, sky tagline. Ships with app v4.12.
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
              onChange={(e) => setReceiptFooter(e.target.value)}
              aria-label="Receipt footer"
              className="w-full min-h-24 rounded-[12px] border border-border-input bg-surface px-3.5 py-2.5 text-body-s text-text outline-none resize-none focus:border-2 focus:border-primary"
            />
            <div className="flex items-center justify-between text-caption text-text-muted">
              <span>Printed on POS and e-receipts</span>
              <span className="tnum">{receiptFooter.length} / 140</span>
            </div>
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}
