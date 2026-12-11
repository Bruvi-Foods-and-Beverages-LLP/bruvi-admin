"use client";

import * as React from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { StoreFormCard } from "@/components/stores/store-form-card";
import { FormField, FormInput, formControlClass } from "@/components/ui/form-field";
import { PhoneInput } from "@/components/ui/phone-input";
import { PlaceAutocompleteInput } from "@/components/maps/place-autocomplete-input";
import { GeofenceMapPreview } from "@/components/stores/geofence-map-preview";
import type { ParsedAddress } from "@/types/maps";
import { cn } from "@/lib/utils/cn";

export interface StoreCityOption {
  id?: string;
  name: string;
  code?: string;
}

export interface StoreBasicsCardProps {
  storeName: string;
  onStoreNameChange: (val: string) => void;
  onStoreNameBlur: () => void;
  storeNameError?: string;
  storeNamePlaceholder?: string;

  storeCode: string;
  onStoreCodeChange: (val: string) => void;
  onStoreCodeBlur: () => void;
  storeCodeError?: string;
  storeCodeHint?: string;

  city: string;
  cities: StoreCityOption[];
  isNewCity?: boolean;
  onSelectCity: (city: StoreCityOption) => void;
  onOpenAddCity: () => void;
  cityError?: string;

  format: "Flagship" | "Express" | "Kiosk" | "";
  onFormatChange: (fmt: "Flagship" | "Express" | "Kiosk") => void;
  formatError?: string;
}

export function StoreBasicsCard({
  storeName,
  onStoreNameChange,
  onStoreNameBlur,
  storeNameError,
  storeNamePlaceholder = "e.g. BRUVI Indiranagar",
  storeCode,
  onStoreCodeChange,
  onStoreCodeBlur,
  storeCodeError,
  storeCodeHint = "Auto-generated · editable",
  city,
  cities,
  isNewCity = false,
  onSelectCity,
  onOpenAddCity,
  cityError,
  format,
  onFormatChange,
  formatError,
}: StoreBasicsCardProps) {
  const [isCityDropdownOpen, setIsCityDropdownOpen] = React.useState(false);
  const cityDropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(event.target as Node)) {
        setIsCityDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <StoreFormCard
      title="Basics"
      description="How the store appears in the app, receipts and reports."
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Store name" htmlFor="store-name" required error={storeNameError}>
            <FormInput
              id="store-name"
              type="text"
              value={storeName}
              onChange={(e) => onStoreNameChange(e.target.value)}
              onBlur={onStoreNameBlur}
              placeholder={storeNamePlaceholder}
              invalid={Boolean(storeNameError)}
            />
          </FormField>

          <FormField
            label="Store code"
            htmlFor="store-code"
            required
            hint={storeCodeHint}
            error={storeCodeError}
          >
            <FormInput
              id="store-code"
              type="text"
              value={storeCode}
              onChange={(e) => onStoreCodeChange(e.target.value.toUpperCase())}
              onBlur={onStoreCodeBlur}
              placeholder="e.g. BLR-IND"
              className="uppercase"
              invalid={Boolean(storeCodeError)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="relative" ref={cityDropdownRef}>
            <FormField label="City" required error={cityError}>
              <button
                type="button"
                onClick={() => setIsCityDropdownOpen((prev) => !prev)}
                className={cn(
                  formControlClass(Boolean(cityError)),
                  "flex items-center justify-between cursor-pointer text-left",
                )}
              >
                {city ? (
                  <span className="truncate text-text">{city}</span>
                ) : (
                  <span className="text-text-muted">Select a city</span>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  {city && isNewCity && (
                    <span className="h-6 px-2 rounded-[12px] bg-info-surface text-info text-caption-bold inline-flex items-center">
                      New city
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 text-text-secondary shrink-0 transition-transform duration-200",
                      isCityDropdownOpen && "rotate-180",
                    )}
                  />
                </div>
              </button>
            </FormField>

            {isCityDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-surface rounded-[12px] border border-border shadow-floating p-1.5 z-40">
                {cities.length === 0 ? (
                  <div className="p-3 text-center">
                    <p className="text-caption font-medium text-text-muted">No cities added yet</p>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      Click below to configure a new city hub.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-48 overflow-y-auto flex flex-col gap-0.5">
                    {cities.map((c) => {
                      const selected = city.trim().toLowerCase() === c.name.trim().toLowerCase();
                      return (
                        <button
                          key={c.id || c.name}
                          type="button"
                          onClick={() => {
                            onSelectCity(c);
                            setIsCityDropdownOpen(false);
                          }}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-[8px] text-caption-bold flex items-center justify-between transition-colors cursor-pointer",
                            selected
                              ? "bg-primary text-on-primary"
                              : "text-text hover:bg-background-subtle",
                          )}
                        >
                          <span>{c.name}</span>
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="border-t border-border my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setIsCityDropdownOpen(false);
                    onOpenAddCity();
                  }}
                  className="w-full p-2 flex items-center justify-center gap-1.5 text-caption-bold text-primary hover:bg-surface-brand rounded-[8px] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Add a city</span>
                </button>
              </div>
            )}
          </div>

          <FormField label="Format" required error={formatError}>
            <div
              className={cn(
                "w-full h-12 rounded-[12px] p-1 flex items-center bg-surface justify-between transition-all",
                formatError
                  ? "border-2 border-error shadow-[0px_0px_0px_3px_rgba(252,232,230,1)]"
                  : "border border-border-input",
              )}
            >
              {(
                [
                  { id: "Flagship", label: "Flagship" },
                  { id: "Express", label: "Express" },
                  { id: "Kiosk", label: "Kiosk-only" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFormatChange(opt.id)}
                  className={cn(
                    "flex-1 h-full rounded-[8px] text-caption font-semibold transition-colors cursor-pointer text-center",
                    format === opt.id
                      ? "bg-primary text-on-primary font-bold"
                      : "text-text-muted hover:bg-background-subtle",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </FormField>
        </div>
      </div>
    </StoreFormCard>
  );
}

export interface StoreLocationFormCardProps {
  address: string;
  onAddressChange: (val: string) => void;
  onPlaceSelect: (place: ParsedAddress) => void;
  addressError?: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  geofenceRadius: number;
  onRadiusChange: (r: number) => void;
  onOpenInteractivePicker: () => void;
}

export function StoreLocationFormCard({
  address,
  onAddressChange,
  onPlaceSelect,
  addressError,
  city,
  latitude,
  longitude,
  geofenceRadius,
  onRadiusChange,
  onOpenInteractivePicker,
}: StoreLocationFormCardProps) {
  return (
    <StoreFormCard
      title="Location"
      description="Used for pickup directions and the app’s “near me” list."
    >
      <div className="flex flex-col gap-4">
        <FormField label="Address" required>
          <PlaceAutocompleteInput
            value={address}
            onChange={onAddressChange}
            onPlaceSelect={onPlaceSelect}
            placeholder={
              city
                ? `Search street, area or landmark in ${city}...`
                : "Search or enter location, street address, building, or area..."
            }
            latitude={latitude ?? undefined}
            longitude={longitude ?? undefined}
            radius={20000}
            error={addressError}
          />
        </FormField>

        <GeofenceMapPreview
          radius={geofenceRadius}
          onRadiusChange={onRadiusChange}
          latitude={latitude ?? undefined}
          longitude={longitude ?? undefined}
          cityName={city}
          onOpenInteractivePicker={onOpenInteractivePicker}
        />
      </div>
    </StoreFormCard>
  );
}

export interface StoreContactCardProps {
  phone: string;
  onPhoneChange: (val: string) => void;
  onPhoneBlur: () => void;
  phoneError?: string;

  email: string;
  onEmailChange: (val: string) => void;
  onEmailBlur: () => void;
  emailError?: string;

  manager: string;
  onManagerChange: (val: string) => void;
}

export function StoreContactCard({
  phone,
  onPhoneChange,
  onPhoneBlur,
  phoneError,
  email,
  onEmailChange,
  onEmailBlur,
  emailError,
  manager,
  onManagerChange,
}: StoreContactCardProps) {
  return (
    <StoreFormCard
      title="Contact"
      description="Shown to customers on the store page and order receipts."
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField label="Phone" htmlFor="store-phone" error={phoneError}>
          <PhoneInput
            id="store-phone"
            value={phone}
            onChange={onPhoneChange}
            onBlur={onPhoneBlur}
            placeholder="+91 9876543210"
            invalid={Boolean(phoneError)}
          />
        </FormField>

        <FormField label="Store email" htmlFor="store-email" error={emailError}>
          <FormInput
            id="store-email"
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            onBlur={onEmailBlur}
            placeholder="e.g. store@bruvi.in"
            invalid={Boolean(emailError)}
          />
        </FormField>

        <FormField label="Store manager" htmlFor="store-manager">
          <FormInput
            id="store-manager"
            type="text"
            value={manager}
            onChange={(e) => onManagerChange(e.target.value)}
            placeholder="Assign manager (optional)"
          />
        </FormField>
      </div>
    </StoreFormCard>
  );
}

export interface StoreTaxCardProps {
  gstin: string;
  onGstinChange: (val: string) => void;
  onGstinBlur: () => void;
  isGstinValid: boolean;

  fssai: string;
  onFssaiChange: (val: string) => void;
  onFssaiBlur: () => void;
  isFssaiValid: boolean;
  fssaiError?: string;
}

export function StoreTaxCard({
  gstin,
  onGstinChange,
  onGstinBlur,
  isGstinValid,
  fssai,
  onFssaiChange,
  onFssaiBlur,
  isFssaiValid,
  fssaiError,
}: StoreTaxCardProps) {
  return (
    <StoreFormCard
      title="Tax & licences"
      description="Printed on GST invoices. Local commercial registration required."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="GSTIN"
          htmlFor="store-gstin"
          error={
            gstin.trim() && !isGstinValid ? "Must be a valid 15-character GSTIN" : undefined
          }
          hint={
            gstin.trim() && isGstinValid ? (
              <span className="text-success font-medium">Verified · BRUVI Coffee Pvt Ltd</span>
            ) : (
              "Optional for draft setup"
            )
          }
        >
          <FormInput
            id="store-gstin"
            type="text"
            value={gstin}
            onChange={(e) => onGstinChange(e.target.value.toUpperCase())}
            onBlur={onGstinBlur}
            placeholder="15-character GSTIN (optional)"
            className="font-mono uppercase"
            invalid={Boolean(gstin.trim() && !isGstinValid)}
            suffix={
              gstin.trim() && isGstinValid ? (
                <Check className="h-4 w-4 text-success stroke-[2.5]" />
              ) : undefined
            }
          />
        </FormField>

        <FormField
          label="FSSAI licence no."
          htmlFor="store-fssai"
          required
          error={fssaiError}
          hint={
            isFssaiValid ? (
              <span className="text-success font-medium">Valid 14-digit FSSAI licence</span>
            ) : (
              "Mandatory 14-digit food safety registration"
            )
          }
        >
          <FormInput
            id="store-fssai"
            type="text"
            value={fssai}
            onChange={(e) => onFssaiChange(e.target.value)}
            onBlur={onFssaiBlur}
            placeholder="14-digit FSSAI licence"
            className="font-mono"
            invalid={Boolean(fssaiError)}
            suffix={
              isFssaiValid ? <Check className="h-4 w-4 text-success stroke-[2.5]" /> : undefined
            }
          />
        </FormField>
      </div>
    </StoreFormCard>
  );
}
