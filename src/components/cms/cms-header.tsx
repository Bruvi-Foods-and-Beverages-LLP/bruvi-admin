"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TabBar, type TabBarItem } from "@/components/ui/tab-bar";
import type { CmsTab } from "@/types/cms";
import { RotateCcw, Rocket, Check } from "lucide-react";

interface CmsHeaderProps {
  activeTab: CmsTab;
  onTabChange: (tab: CmsTab) => void;
  status: "draft" | "published";
  lastPublishedAt: string;
  justPublished: boolean;
  onReset: () => void;
  onPublish: () => void;
}

const CMS_TABS: readonly TabBarItem<CmsTab>[] = [
  { id: "layout", label: "Home Layout" },
  { id: "banners", label: "Banners" },
  { id: "categories", label: "Categories" },
  { id: "featured", label: "Popular & Usual" },
];

export function CmsHeader({
  activeTab,
  onTabChange,
  status,
  lastPublishedAt,
  justPublished,
  onReset,
  onPublish,
}: CmsHeaderProps) {
  return (
    <div className="w-full flex flex-col gap-4">
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
              Growth / CMS · Home Screen
            </span>
            <Badge variant={status === "published" ? "success" : "warning"}>
              {status === "published" ? "Live Synced" : "Unsaved Draft"}
            </Badge>
          </div>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
            App CMS Studio
          </h1>
          <p className="text-body-s text-text-secondary">
            Reorder home screen sections, customize banners, and preview 1:1 with Bruvi Mobile. Last published: {lastPublishedAt}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onReset}
          >
            <RotateCcw className="w-4 h-4 text-text-muted" />
            <span>Reset</span>
          </Button>

          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onPublish}
          >
            {justPublished ? (
              <>
                <Check className="w-4 h-4" />
                <span>Published</span>
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4" />
                <span>Publish layout</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <TabBar
        items={CMS_TABS}
        activeId={activeTab}
        onChange={onTabChange}
        ariaLabel="CMS sections"
      />
    </div>
  );
}
