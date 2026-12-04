"use client";

import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { setFilters, clearFilters, fetchOrders } from "@/store/slices/orders-slice";
import { fetchStores } from "@/store/slices/stores-slice";
import { Search, ChevronDown, Calendar, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ORDER_STATUS_STYLE } from "./order-status-badge";

const CHANNEL_OPTIONS = ["All", "App", "Kiosk", "QR dine-in", "POS"] as const;

const STATUS_OPTIONS = [
  "All",
  "New",
  "Accepted",
  "Preparing",
  "Ready",
  "Out for delivery",
  "Delayed",
  "Completed",
  "Cancelled",
  "Part refund",
  "Refunded",
] as const;

const DATE_PRESETS = ["All", "Today", "Yesterday", "Last 7 days", "Last 30 days"] as const;

function formatDateLabel(dateFilter?: string): string {
  if (!dateFilter || dateFilter === "All") return "All time";
  if (dateFilter === "Today") {
    const label = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    return `Today · ${label}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
    const [y, m, d] = dateFilter.split("-").map(Number);
    const parsed = new Date(y, m - 1, d);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  }
  return dateFilter;
}

export function OrdersFilterToolbar() {
  const dispatch = useAppDispatch();
  const { filters } = useAppSelector((state) => state.orders);
  const { stores } = useAppSelector((state) => state.stores);

  const [searchInput, setSearchInput] = React.useState(filters.search || "");
  const [activeDropdown, setActiveDropdown] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (stores.length === 0) {
      dispatch(fetchStores());
    }
  }, [dispatch, stores.length]);

  // Debounced search
  React.useEffect(() => {
    const handler = setTimeout(() => {
      if (searchInput !== (filters.search || "")) {
        dispatch(setFilters({ search: searchInput }));
        dispatch(fetchOrders({ search: searchInput }));
      }
    }, 250);
    return () => clearTimeout(handler);
  }, [searchInput, dispatch, filters.search]);

  // Click outside listener for dropdowns
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".filter-dropdown-container")) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleClear = () => {
    setSearchInput("");
    dispatch(clearFilters());
    dispatch(fetchOrders({ search: "", store: "All", channel: "All", status: "All", date: "All" }));
  };

  const handleSelectStore = (storeId: string) => {
    dispatch(setFilters({ store: storeId }));
    dispatch(fetchOrders({ store: storeId }));
    setActiveDropdown(null);
  };

  const handleSelectChannel = (channel: string) => {
    dispatch(setFilters({ channel }));
    dispatch(fetchOrders({ channel }));
    setActiveDropdown(null);
  };

  const handleSelectStatus = (status: string) => {
    dispatch(setFilters({ status }));
    dispatch(fetchOrders({ status }));
    setActiveDropdown(null);
  };

  const handleSelectDate = (date: string) => {
    dispatch(setFilters({ date }));
    dispatch(fetchOrders({ date }));
    setActiveDropdown(null);
  };

  const selectedStoreLabel = React.useMemo(() => {
    if (!filters.store || filters.store === "All" || filters.store === "All 12") {
      return stores.length > 0 ? `All (${stores.length})` : "All";
    }
    const found = stores.find((s) => s.id === filters.store);
    return found ? found.name : "Store";
  }, [filters.store, stores]);

  const hasActiveFilters =
    Boolean(searchInput) ||
    (Boolean(filters.store) && filters.store !== "All" && filters.store !== "All 12") ||
    (Boolean(filters.channel) && filters.channel !== "All") ||
    (Boolean(filters.status) && filters.status !== "All") ||
    (Boolean(filters.date) && filters.date !== "All");

  return (
    <div className="w-full min-h-[56px] px-5 py-2.5 flex flex-wrap items-center gap-2 border-b border-[#dce2ea] bg-white">
      {/* 1. Search Input */}
      <div className="relative flex-1 min-w-[260px] max-w-[485px] h-9">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-[#7f8ca0]" />
        </div>
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Order no., customer, phone, UPI ref"
          className="w-full h-9 pl-9 pr-8 rounded-[12px] bg-[#f5f7fa] border border-[#7f8ca0] text-body-s text-[#0f2340] placeholder:text-[#7f8ca0] focus:outline-none focus:border-[#2f5690] focus:ring-2 focus:ring-[#cde9f9] transition-all"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput("")}
            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#7f8ca0] hover:text-[#0f2340]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 2. Store Filter Dropdown (Real Stores) */}
      <div className="relative filter-dropdown-container">
        <button
          type="button"
          onClick={() => setActiveDropdown(activeDropdown === "store" ? null : "store")}
          className={cn(
            "h-9 px-3 rounded-[12px] bg-white border text-body-s text-[#0f2340] hover:bg-[#f5f7fa] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
            filters.store && filters.store !== "All" && filters.store !== "All 12"
              ? "border-[#1c3a66] bg-[#f5f9ff] font-semibold"
              : "border-[#7f8ca0]"
          )}
        >
          <span>Store: {selectedStoreLabel}</span>
          <ChevronDown className="h-4 w-4 text-[#3f4b5e]" />
        </button>

        {activeDropdown === "store" && (
          <div className="absolute left-0 mt-1 w-60 max-h-72 overflow-y-auto rounded-[12px] bg-white border border-[#dce2ea] shadow-floating py-1.5 z-30">
            <button
              type="button"
              onClick={() => handleSelectStore("All")}
              className={cn(
                "w-full px-3.5 py-1.5 text-left text-body-s transition-colors flex items-center justify-between cursor-pointer",
                !filters.store || filters.store === "All" || filters.store === "All 12"
                  ? "bg-[#e8f5fd] text-[#1c3a66] font-bold"
                  : "text-[#0f2340] hover:bg-[#f5f7fa]"
              )}
            >
              <span>{stores.length > 0 ? `All stores (${stores.length})` : "All stores"}</span>
              {(!filters.store || filters.store === "All" || filters.store === "All 12") && (
                <span className="text-[#1c3a66] text-xs">✓</span>
              )}
            </button>
            {stores.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStore(s.id)}
                className={cn(
                  "w-full px-3.5 py-1.5 text-left text-body-s transition-colors flex items-center justify-between gap-2 cursor-pointer",
                  filters.store === s.id
                    ? "bg-[#e8f5fd] text-[#1c3a66] font-bold"
                    : "text-[#0f2340] hover:bg-[#f5f7fa]"
                )}
              >
                <span className="truncate">{s.name}</span>
                {filters.store === s.id && <span className="text-[#1c3a66] text-xs shrink-0">✓</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Channel Filter Dropdown */}
      <div className="relative filter-dropdown-container">
        <button
          type="button"
          onClick={() => setActiveDropdown(activeDropdown === "channel" ? null : "channel")}
          className={cn(
            "h-9 px-3 rounded-[12px] bg-white border text-body-s text-[#0f2340] hover:bg-[#f5f7fa] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
            filters.channel && filters.channel !== "All"
              ? "border-[#1c3a66] bg-[#f5f9ff] font-semibold"
              : "border-[#7f8ca0]"
          )}
        >
          <span>Channel: {filters.channel || "All"}</span>
          <ChevronDown className="h-4 w-4 text-[#3f4b5e]" />
        </button>

        {activeDropdown === "channel" && (
          <div className="absolute left-0 mt-1 w-44 rounded-[12px] bg-white border border-[#dce2ea] shadow-floating py-1.5 z-30">
            {CHANNEL_OPTIONS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => handleSelectChannel(ch)}
                className={cn(
                  "w-full px-3.5 py-1.5 text-left text-body-s transition-colors flex items-center justify-between cursor-pointer",
                  filters.channel === ch
                    ? "bg-[#e8f5fd] text-[#1c3a66] font-bold"
                    : "text-[#0f2340] hover:bg-[#f5f7fa]"
                )}
              >
                <span>{ch}</span>
                {filters.channel === ch && <span className="text-[#1c3a66] text-xs">✓</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Status Filter Dropdown (Color Coded) */}
      <div className="relative filter-dropdown-container">
        <button
          type="button"
          onClick={() => setActiveDropdown(activeDropdown === "status" ? null : "status")}
          className={cn(
            "h-9 px-3 rounded-[12px] bg-white border text-body-s text-[#0f2340] hover:bg-[#f5f7fa] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
            filters.status && filters.status !== "All"
              ? "border-[#1c3a66] bg-[#f5f9ff] font-semibold"
              : "border-[#7f8ca0]"
          )}
        >
          {filters.status && filters.status !== "All" && ORDER_STATUS_STYLE[filters.status] && (
            <span className={cn("h-2 w-2 rounded-full shrink-0", ORDER_STATUS_STYLE[filters.status].dot)} />
          )}
          <span>Status: {filters.status || "All"}</span>
          <ChevronDown className="h-4 w-4 text-[#3f4b5e]" />
        </button>

        {activeDropdown === "status" && (
          <div className="absolute left-0 mt-1 w-48 max-h-72 overflow-y-auto rounded-[12px] bg-white border border-[#dce2ea] shadow-floating py-1.5 z-30">
            {STATUS_OPTIONS.map((st) => {
              const dotClass = ORDER_STATUS_STYLE[st]?.dot;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleSelectStatus(st)}
                  className={cn(
                    "w-full px-3.5 py-1.5 text-left text-body-s transition-colors flex items-center justify-between cursor-pointer",
                    filters.status === st
                      ? "bg-[#e8f5fd] text-[#1c3a66] font-bold"
                      : "text-[#0f2340] hover:bg-[#f5f7fa]"
                  )}
                >
                  <span className="flex items-center gap-2">
                    {dotClass && <span className={cn("h-2 w-2 rounded-full shrink-0", dotClass)} />}
                    <span>{st}</span>
                  </span>
                  {filters.status === st && <span className="text-[#1c3a66] text-xs">✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Date Filter Dropdown */}
      <div className="relative filter-dropdown-container">
        <button
          type="button"
          onClick={() => setActiveDropdown(activeDropdown === "date" ? null : "date")}
          className={cn(
            "h-9 px-3 rounded-[12px] bg-white border text-body-s text-[#0f2340] hover:bg-[#f5f7fa] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap",
            filters.date && filters.date !== "All"
              ? "border-[#1c3a66] bg-[#f5f9ff] font-semibold"
              : "border-[#7f8ca0]"
          )}
        >
          <Calendar className="h-4 w-4 text-[#3f4b5e]" />
          <span>{formatDateLabel(filters.date)}</span>
          <ChevronDown className="h-4 w-4 text-[#3f4b5e]" />
        </button>

        {activeDropdown === "date" && (
          <div className="absolute right-0 sm:left-0 sm:right-auto mt-1 w-56 rounded-[12px] bg-white border border-[#dce2ea] shadow-floating py-1.5 z-30">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectDate(preset)}
                className={cn(
                  "w-full px-3.5 py-1.5 text-left text-body-s transition-colors flex items-center justify-between cursor-pointer",
                  (filters.date || "All") === preset
                    ? "bg-[#e8f5fd] text-[#1c3a66] font-bold"
                    : "text-[#0f2340] hover:bg-[#f5f7fa]"
                )}
              >
                <span>{preset === "All" ? "All time" : preset}</span>
                {(filters.date || "All") === preset && (
                  <span className="text-[#1c3a66] text-xs">✓</span>
                )}
              </button>
            ))}
            <div className="mt-1.5 pt-1.5 px-3.5 pb-1 border-t border-[#dce2ea]">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#55647a] mb-1">
                Specific date
              </label>
              <input
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(filters.date || "") ? filters.date : ""}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => {
                  if (e.target.value) handleSelectDate(e.target.value);
                }}
                className="w-full h-8 px-2 rounded-[8px] border border-[#bcc6d3] text-body-s text-[#0f2340] focus:outline-none focus:border-[#2f5690]"
              />
            </div>
          </div>
        )}
      </div>

      {/* 6. Clear Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={handleClear}
          className="h-9 px-2 text-label text-[#1c3a66] hover:text-[#0f2340] hover:underline transition-all cursor-pointer flex items-center"
        >
          <span>Clear</span>
        </button>
      )}
    </div>
  );
}
