"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { CampaignTableItem, CampaignTableStatus } from "@/types/marketing";
import { MarketingApi, type CampaignsQuery } from "@/lib/api/marketing";
import { istToday } from "@/lib/utils/ist-today";
import { downloadCampaignReport } from "./campaign-report";
import { useAppSelector } from "@/store";
import { Search, ChevronDown, Calendar, Check } from "lucide-react";

const PAGE_SIZE = 8;

type Option = { label: string; query: CampaignsQuery };
const ALL: Option = { label: "All", query: {} };
const ANY_MONTH: Option = { label: "Any month", query: {} };

const STATUSES: Option[] = [
  ALL,
  ...(["Live", "Scheduled", "Always-on", "Draft", "Ended", "Failed", "Cancelled"] as const).map((status) => ({ label: status, query: { status } })),
];

const TYPES: Option[] = [
  ALL,
  { label: "Push + In-app", query: { channels: "push,in_app" } },
  { label: "WhatsApp", query: { channels: "whatsapp" } },
  { label: "WhatsApp + Push", query: { channels: "whatsapp,push" } },
  { label: "Push", query: { channels: "push" } },
  { label: "Coupon", query: { coupon: "true" } },
  { label: "In-app", query: { channels: "in_app" } },
  { label: "SMS", query: { channels: "sms" } },
];

/** From two months ahead to a year back. */
function monthOptions(): Option[] {
  const { year, month } = istToday();
  return [
    ANY_MONTH,
    ...Array.from({ length: 15 }, (_, i) => {
      const date = new Date(Date.UTC(year, month + 1 - i, 1));
      return {
        label: date.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
        query: { month: date.toISOString().slice(0, 7) },
      };
    }),
  ];
}

/** Toolbar dropdown of the campaign table. */
function FilterMenu({ text, icon, className, options, selected, onSelect, width }: {
  text: string;
  icon: React.ReactNode;
  className: string;
  options: Option[];
  selected: string;
  onSelect: (option: Option) => void;
  width: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`h-9 px-3 rounded-[12px] border flex items-center justify-between gap-1.5 shadow-2xs cursor-pointer font-manrope transition-colors ${className}`}
      >
        <span className="text-[14px] leading-[20px] font-bold text-[#0f2340]">{text}</span>
        {icon}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className={`absolute left-0 top-10 ${width} max-h-80 overflow-y-auto rounded-[12px] border border-[#dce2ea] bg-white p-1 shadow-lg z-50 flex flex-col font-manrope animate-in fade-in zoom-in-95 duration-100`}
          >
            {options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  onSelect(opt);
                  setOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-[14px] rounded-[8px] flex items-center justify-between transition-colors ${
                  selected === opt.label ? "bg-[#e8f5fd] font-bold text-[#1c3a66]" : "text-[#0f2340] hover:bg-gray-50"
                }`}
              >
                <span>{opt.label}</span>
                {selected === opt.label && <Check className="w-3.5 h-3.5 text-[#1c3a66]" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Campaigns List View (Figma Node 474:241757 - A081 All Campaigns Table)
 * - 1136px grid width with strict 4px spacing rhythm
 * - Filter bar (1136x36px):
 *   - Search input (320x36px, border-[#7f8ca0])
 *   - Status: All dropdown (117x36px, border-[#bcc6d3])
 *   - Type: All dropdown (104x36px, border-[#bcc6d3])
 *   - Audience: All dropdown (135x36px, border-[#bcc6d3])
 *   - Month pill (148x36px, bg-[#e8f5fd] border-[#1c3a66])
 *   - Clear filter reset button
 *   - Counter: "8 of 42 campaigns"
 * - Pixel-perfect Flexbox table matching Figma 474:241850 & 474:241859:
 *   - Header row: 36px (h-9) with px-5 and 16px gap
 *   - Data rows: 56px (h-14) with px-5 and 16px gap
 *   - Checkbox (20px), Campaign (194px), Type (120px), Audience (160px), Status (96px), Schedule (120px), Sent (80px, right), Conv (80px, right), Revenue (96px, right)
 *   - Status pills: tight w-fit inline-flex px-2 py-0.5 rounded-[12px] left-aligned under Status column
 * - Pagination footer (1134x48px): "1–8 of 42 · newest first", Previous / Next controls
 * Search, filters and paging run on the server.
 */
export function CampaignsListView() {
  const campaignsVersion = useAppSelector((state) => state.marketing.campaignsVersion);
  const [items, setItems] = useState<CampaignTableItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [audience, setAudience] = useState(ALL);
  const [month, setMonth] = useState(ANY_MONTH);
  const [audiences, setAudiences] = useState<Option[]>([ALL]);
  const [months] = useState(monthOptions);
  const [page, setPage] = useState(1);
  /** Ticked campaigns by id; they stay ticked while paging and filtering. */
  const [selected, setSelected] = useState<Map<string, CampaignTableItem>>(new Map());

  useEffect(() => {
    let active = true;
    // Typing waits a moment, so each word is one request
    const timer = setTimeout(
      async () => {
        setLoading(true);
        try {
          const res = await MarketingApi.getCampaigns({
            ...status.query,
            ...type.query,
            ...audience.query,
            ...month.query,
            ...(search.trim() ? { q: search.trim() } : {}),
            page,
            limit: PAGE_SIZE,
          });
          if (!active) return;
          // The last campaign of the last page was deleted meanwhile
          if (res.items.length === 0 && page > 1) return setPage(1);
          setItems(res.items);
          setTotal(res.total);
          setError(null);
        } catch (err) {
          if (active) setError(err instanceof Error ? err.message : "Campaigns could not be loaded.");
        } finally {
          if (active) setLoading(false);
        }
      },
      search.trim() ? 300 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, status, type, audience, month, page, campaignsVersion, retries]);

  useEffect(() => {
    let active = true;
    MarketingApi.getOptions()
      .then(({ segments }) => {
        if (!active) return;
        setAudiences([
          ALL,
          { label: "All customers", query: { segment: "ALL" } },
          ...segments.map((s) => ({ label: s.name, query: { segment: s.id } })),
        ]);
      })
      // Without the list the other filters still work
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!search.trim() || status !== ALL || type !== ALL || audience !== ALL || month !== ANY_MONTH;

  /** Any new filter starts at the first page. */
  const filterBy = (set: (option: Option) => void) => (option: Option) => {
    set(option);
    setPage(1);
  };

  const allCurrentSelected = items.length > 0 && items.every((item) => selected.has(item.id));

  const toggle = (rows: CampaignTableItem[], on: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      for (const row of rows) {
        if (on) next.set(row.id, row);
        else next.delete(row.id);
      }
      return next;
    });

  const handleClearFilters = () => {
    setSearch("");
    setStatus(ALL);
    setType(ALL);
    setAudience(ALL);
    setMonth(ANY_MONTH);
    setPage(1);
  };

  // Exact Status Badge adhering strictly to Figma tokens (474:241868, 474:273717, 474:241924, 474:241938, 474:241952)
  // Left-aligned, compact w-fit inline-flex, exact px-2, 24px height, 12px rounded
  const renderStatusBadge = (value: CampaignTableStatus) => {
    switch (value) {
      case "Live":
        return (
          <span className="w-fit inline-flex items-center justify-center h-6 px-2 rounded-[12px] bg-[#dcfce7] text-[12px] leading-[16px] font-bold text-[#15803d] font-manrope">
            Live
          </span>
        );
      case "Scheduled":
        return (
          <span className="w-fit inline-flex items-center justify-center h-6 px-2 rounded-[12px] bg-[#e0f2fe] text-[12px] leading-[16px] font-bold text-[#0284c7] font-manrope">
            Scheduled
          </span>
        );
      case "Always-on":
        return (
          <span className="w-fit inline-flex items-center justify-center h-6 px-2 rounded-[12px] bg-[#e8f5fd] text-[12px] leading-[16px] font-bold text-[#1c3a66] font-manrope">
            Always-on
          </span>
        );
      case "Draft":
        return (
          <span className="w-fit inline-flex items-center justify-center h-6 px-2 rounded-[12px] bg-[#f5f7fa] text-[12px] leading-[16px] font-bold text-[#55647a] font-manrope">
            Draft
          </span>
        );
      case "Failed":
        return (
          <span className="w-fit inline-flex items-center justify-center h-6 px-2 rounded-[12px] bg-[#fce8e6] text-[12px] leading-[16px] font-bold text-[#c0352b] font-manrope">
            Failed
          </span>
        );
      case "Ended":
      default:
        return (
          <span className="w-fit inline-flex items-center justify-center h-6 px-2 rounded-[12px] bg-[#f5f7fa] text-[12px] leading-[16px] font-bold text-[#55647a] font-manrope">
            {value}
          </span>
        );
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 
        1. Filter Toolbar (Figma 474:241803, 1136x36px)
        - Search campaigns input (320px x 36px)
        - Status: All dropdown (117px x 36px)
        - Type: All dropdown (104px x 36px)
        - Audience: All dropdown (135px x 36px)
        - Month pill (148px x 36px)
        - Clear button (53px)
        - Spacer (flex-1)
        - Counter: "8 of 42 campaigns"
      */}
      <div className="w-full flex flex-wrap items-center gap-2">
        {/* Search campaigns input (320x36px, Figma 474:241804) */}
        <div className="relative w-full sm:w-[320px] h-9">
          <Search className="w-4 h-4 text-[#7f8ca0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search campaigns"
            className="w-full h-full pl-9 pr-3 rounded-[12px] border border-[#7f8ca0] bg-white text-[14px] leading-[20px] text-[#0f2340] placeholder:text-[#55647a] focus:outline-none focus:border-[#1c3a66] shadow-2xs font-manrope transition-colors"
          />
        </div>

        {/* Status, Type and Audience filters (Figma 474:241807, 474:241810, 474:241813) */}
        {(
          [
            ["Status", STATUSES, status, setStatus, "w-44"],
            ["Type", TYPES, type, setType, "w-48"],
            ["Audience", audiences, audience, setAudience, "w-52"],
          ] as const
        ).map(([name, options, current, set, width]) => (
          <FilterMenu
            key={name}
            text={`${name}: ${current.label}`}
            icon={<ChevronDown className="w-4 h-4 text-[#55647a]" />}
            className="border-[#bcc6d3] bg-white hover:bg-gray-50"
            options={options as Option[]}
            selected={current.label}
            onSelect={filterBy(set)}
            width={width}
          />
        ))}

        {/* Month pill (Figma 474:241845, 148x36px): campaigns that run or start in it */}
        <FilterMenu
          text={month.label}
          icon={<Calendar className="w-4 h-4 text-[#1c3a66]" />}
          className="bg-[#e8f5fd] border-[#1c3a66]"
          options={months}
          selected={month.label}
          onSelect={filterBy(setMonth)}
          width="w-44"
        />

        {/* Clear Filters Button (Figma 474:241847, 53px) */}
        <button
          type="button"
          onClick={handleClearFilters}
          className="h-9 px-2 text-[14px] leading-[20px] font-bold text-[#1c3a66] hover:underline cursor-pointer font-manrope"
        >
          Clear
        </button>

        {/* Right-aligned Counter: "8 of 42 campaigns" (Figma 474:241848) */}
        <div className="ml-auto flex items-center gap-3 text-right">
          {selected.size > 0 && (
            <button
              type="button"
              onClick={() => downloadCampaignReport([...selected.values()])}
              className="text-[14px] leading-[20px] font-bold text-[#1c3a66] hover:underline cursor-pointer font-manrope"
            >
              Export {selected.size} selected
            </button>
          )}
          <span className="text-[14px] leading-[20px] font-normal text-[#3f4b5e] font-manrope">
            {items.length} of {total} campaigns
          </span>
        </div>
      </div>

      {/* 
        2. Campaigns Data Table Container (Figma 474:241849, 1136x534px)
        - Layout: Flexbox rows with exact column widths and 16px gap matching Figma 474:241850 & 474:241859
        - Checkbox: 20px
        - Campaign: 194px
        - Type: 120px
        - Audience: 160px
        - Status: 96px (left-aligned compact pill)
        - Schedule: 120px
        - Sent: 80px (right-aligned)
        - Conv.: 80px (right-aligned)
        - Revenue: 96px (right-aligned)
      */}
      <div className="w-full bg-white border border-[#dce2ea] rounded-[16px] shadow-2xs overflow-hidden">
        <div className="w-full overflow-x-auto">
          <div className="w-full min-w-[1094px]">
            {/* Header Row (Figma 474:241850, 1134x36px, gap: 16px, px-5) */}
            <div className="w-full h-9 bg-[#f5f7fa] border-b border-[#dce2ea] px-5 flex items-center gap-4 select-none">
              {/* Col 0: Checkbox (20x20) */}
              <div className="w-5 shrink-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => toggle(items, !allCurrentSelected)}
                  aria-label="Select all campaigns"
                  className={`w-5 h-5 rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer ${allCurrentSelected
                      ? "bg-[#1c3a66] border-[#1c3a66] text-white"
                      : "bg-white border-[#7f8ca0] hover:border-[#1c3a66]"
                    }`}
                >
                  {allCurrentSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>
              </div>

              {/* Col 1: Campaign (194px) */}
              <div className="w-[194px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] font-manrope">
                Campaign
              </div>

              {/* Col 2: Type (120px) */}
              <div className="w-[120px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] font-manrope">
                Type
              </div>

              {/* Col 3: Audience (160px) */}
              <div className="w-[160px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] font-manrope">
                Audience
              </div>

              {/* Col 4: Status (96px) */}
              <div className="w-[96px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] font-manrope">
                Status
              </div>

              {/* Col 5: Schedule (120px) */}
              <div className="w-[120px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] font-manrope">
                Schedule
              </div>

              {/* Col 6: Sent (80px, right-aligned) */}
              <div className="w-[80px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] text-right font-manrope">
                Sent
              </div>

              {/* Col 7: Conv. (80px, right-aligned) */}
              <div className="w-[80px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] text-right font-manrope">
                Conv.
              </div>

              {/* Col 8: Revenue (96px, right-aligned) */}
              <div className="w-[96px] shrink-0 text-[12px] leading-[16px] font-bold text-[#3f4b5e] text-right font-manrope">
                Revenue
              </div>
            </div>

            {/* Table Data Rows (Figma 474:241859, 1134x56px each, gap: 16px, px-5) */}
            <div className="divide-y divide-[#dce2ea]">
              {error || items.length === 0 ? (
                <div className="py-12 text-center space-y-1">
                  <p className="text-[14px] text-[#0f2340] font-manrope font-bold">
                    {error ? "Campaigns could not be loaded" : loading ? "Loading campaigns…" : filtered ? "No matching campaigns" : "No campaigns yet"}
                  </p>
                  {(error || !loading) && (
                    <p className="text-[13px] text-[#55647a] font-manrope font-medium">
                      {error ?? (filtered ? "No campaigns match the selected filters." : "Create the first one with New campaign.")}
                    </p>
                  )}
                  {(error || (filtered && !loading)) && (
                    <button
                      type="button"
                      onClick={error ? () => setRetries((n) => n + 1) : handleClearFilters}
                      className="mt-2 text-[14px] font-bold text-[#1c3a66] hover:underline cursor-pointer font-manrope"
                    >
                      {error ? "Retry" : "Clear filters"}
                    </button>
                  )}
                </div>
              ) : (
                items.map((item) => {
                  const isSelected = selected.has(item.id);

                  return (
                    <div
                      key={item.id}
                      onClick={() => toggle([item], !isSelected)}
                      className={`w-full h-14 px-5 flex items-center gap-4 transition-colors cursor-pointer select-none ${isSelected ? "bg-[#e8f5fd]/40" : "hover:bg-[#f9fafb]"
                        }`}
                    >
                      {/* Col 0: Checkbox (20x20) */}
                      <div
                        className="w-5 shrink-0 flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => toggle([item], !isSelected)}
                          aria-label={`Select campaign ${item.name}`}
                          className={`w-5 h-5 rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer ${isSelected
                              ? "bg-[#1c3a66] border-[#1c3a66] text-white"
                              : "bg-white border-[#7f8ca0] hover:border-[#1c3a66]"
                            }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>
                      </div>

                      {/* Col 1: Campaign Title & Subtitle (194px) */}
                      <Link
                        href={`/marketing/${item.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="w-[194px] shrink-0 flex flex-col justify-center group/item"
                      >
                        <span className="text-[14px] leading-[20px] font-bold text-[#0f2340] group-hover/item:text-[#1c3a66] group-hover/item:underline font-manrope truncate">
                          {item.name}
                        </span>
                        <span className="text-[12px] leading-[16px] font-medium text-[#55647a] font-manrope truncate">
                          {item.subtitle}
                        </span>
                      </Link>

                      {/* Col 2: Type (120px) */}
                      <div className="w-[120px] shrink-0 text-[14px] leading-[20px] font-normal text-[#0f2340] font-manrope truncate">
                        {item.type}
                      </div>

                      {/* Col 3: Audience (160px) */}
                      <div className="w-[160px] shrink-0 text-[14px] leading-[20px] font-normal text-[#3f4b5e] font-manrope truncate">
                        {item.audience}
                      </div>

                      {/* Col 4: Status (96px, left-aligned compact pill) */}
                      <div className="w-[96px] shrink-0 flex items-center justify-start">
                        {renderStatusBadge(item.status)}
                      </div>

                      {/* Col 5: Schedule (120px) */}
                      <div className="w-[120px] shrink-0 text-[14px] leading-[20px] font-normal text-[#0f2340] font-manrope truncate">
                        {item.schedule}
                      </div>

                      {/* Col 6: Sent (80px, right-aligned) */}
                      <div
                        className={`w-[80px] shrink-0 text-[14px] leading-[20px] text-right font-manrope ${item.sent === "—"
                            ? "text-[#7f8ca0] font-normal"
                            : "text-[#0f2340] font-semibold"
                          }`}
                      >
                        {item.sent}
                      </div>

                      {/* Col 7: Conv. (80px, right-aligned) */}
                      <div
                        className={`w-[80px] shrink-0 text-[14px] leading-[20px] text-right font-manrope ${item.conv === "—"
                            ? "text-[#7f8ca0] font-normal"
                            : "text-[#0f2340] font-semibold"
                          }`}
                      >
                        {item.conv}
                      </div>

                      {/* Col 8: Revenue (96px, right-aligned) */}
                      <div
                        className={`w-[96px] shrink-0 text-[14px] leading-[20px] text-right ${item.revenue === "—"
                            ? "text-[#7f8ca0] font-normal font-manrope"
                            : "text-[#0f2340] font-extrabold font-archivo tracking-[-0.42px]"
                          }`}
                      >
                        {item.revenue}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* 
          3. Pagination Footer Row (Figma 474:241973, 1134x48px)
          - Left: "1–8 of 42 · newest first"
          - Right: "Previous" (32px h) and "Next" (32px h) buttons
        */}
        <div className="w-full h-12 px-5 border-t border-[#dce2ea] flex items-center justify-between bg-white select-none">
          {/* Summary Text */}
          <span className="text-[14px] leading-[20px] font-normal text-[#3f4b5e] font-manrope">
            {total === 0
              ? "0 campaigns"
              : `${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + items.length} of ${total} · newest first`}
          </span>

          {/* Previous / Next Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`h-8 px-3.5 rounded-[12px] border text-[14px] leading-[20px] font-bold font-manrope transition-colors ${page <= 1
                  ? "border-[#dce2ea] text-[#7f8ca0] cursor-not-allowed bg-transparent"
                  : "border-[#bcc6d3] text-[#0f2340] hover:bg-gray-50 cursor-pointer bg-white"
                }`}
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`h-8 px-3.5 rounded-[12px] border text-[14px] leading-[20px] font-bold font-manrope transition-colors ${page >= totalPages
                  ? "border-[#dce2ea] text-[#7f8ca0] cursor-not-allowed bg-transparent"
                  : "border-[#bcc6d3] text-[#0f2340] hover:bg-gray-50 cursor-pointer bg-white"
                }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
