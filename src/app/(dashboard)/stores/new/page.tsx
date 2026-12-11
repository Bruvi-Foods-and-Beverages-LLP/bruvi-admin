"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStoresStore } from "@/stores/use-stores-store";
import { StoreFormCard } from "@/components/stores/store-form-card";
import {
  StoreBasicsCard,
  StoreLocationFormCard,
  StoreContactCard,
  StoreTaxCard,
} from "@/components/stores/store-form-sections";
import { FormField, formControlClass } from "@/components/ui/form-field";
import { FormActionBar } from "@/components/ui/form-action-bar";
import { isValidStorePhone } from "@/lib/utils/phone";
import { StoreSetupChecklist } from "@/components/stores/store-setup-checklist";
import { AddCityModal } from "@/components/stores/add-city-modal";
import { CityModel } from "@/stores/use-cities-store";
import { CatalogApi } from "@/lib/api/catalog";
import type { CategoryItem } from "@/types/catalog";
import {
  HoursSetupModal,
  summariseWeek,
  type SetupDayHours,
} from "@/components/stores/new/hours-setup-modal";
import { MenuSetupModal } from "@/components/stores/new/menu-setup-modal";
import {
  InteractiveLocationPickerModal,
  LocationPickerResult,
} from "@/components/maps/interactive-location-picker-modal";
import {
  ActionStatusModal,
  useActionStatusModal,
} from "@/components/feedback";
import { useAppDispatch } from "@/store";
import { addStoreLocally, fetchStores } from "@/store/slices/stores-slice";
import { addCityLocally, fetchCities } from "@/store/slices/cities-slice";
import { ParsedAddress } from "@/types/maps";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export default function CreateStorePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const addStore = useStoresStore((s) => s.addStore);

  // Reusable Action Status Modal for async API actions
  const actionStatus = useActionStatusModal();

  // Form State - Starts completely empty (no dummy data)
  const [storeName, setStoreName] = React.useState("");
  const [storeCode, setStoreCode] = React.useState("");
  const [isCodeManuallyEdited, setIsCodeManuallyEdited] = React.useState(false);

  // Centralized City List sourced directly from unified backend City API
  const [cities, setCities] = React.useState<CityModel[]>([]);

  const [city, setCity] = React.useState("");
  const [isNewCity, setIsNewCity] = React.useState(false);
  const [isAddCityModalOpen, setIsAddCityModalOpen] = React.useState(false);
  const [isLocationPickerOpen, setIsLocationPickerOpen] = React.useState(false);
  const [format, setFormat] = React.useState<"Flagship" | "Express" | "Kiosk" | "">("Express");
  const [address, setAddress] = React.useState("");
  const [latitude, setLatitude] = React.useState<number | null>(null);
  const [longitude, setLongitude] = React.useState<number | null>(null);
  const [postalCode, setPostalCode] = React.useState("");
  const [stateName, setStateName] = React.useState("");
  const [geofenceRadius, setGeofenceRadius] = React.useState(50);
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [manager, setManager] = React.useState("");
  const [gstin, setGstin] = React.useState("");
  const [fssai, setFssai] = React.useState("");
  const [openDate, setOpenDate] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Menu and hours chosen before the store exists; they are saved right after it is created
  const [hoursDraft, setHoursDraft] = React.useState<SetupDayHours[] | null>(null);
  const [isHoursModalOpen, setIsHoursModalOpen] = React.useState(false);
  const [hiddenCategoryIds, setHiddenCategoryIds] = React.useState<string[] | null>(null);
  const [isMenuModalOpen, setIsMenuModalOpen] = React.useState(false);
  const [catalogCategories, setCatalogCategories] = React.useState<CategoryItem[]>([]);
  const [categoriesLoading, setCategoriesLoading] = React.useState(false);
  const [categoriesError, setCategoriesError] = React.useState<string | null>(null);

  const loadCategories = React.useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const all = await CatalogApi.getCategories();
      setCatalogCategories(all.filter((c) => c.isActive !== false));
    } catch (err) {
      setCategoriesError(err instanceof Error ? err.message : "Could not load categories");
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const openMenuSetup = () => {
    setIsMenuModalOpen(true);
    if (catalogCategories.length === 0) void loadCategories();
  };

  const menuSummary =
    hiddenCategoryIds === null
      ? null
      : hiddenCategoryIds.length === 0
      ? "Every catalogue category on the menu"
      : `${hiddenCategoryIds.length} categor${hiddenCategoryIds.length === 1 ? "y" : "ies"} hidden at this store`;

  // Fallback coordinates for common operational cities
  const KNOWN_CITY_COORDINATES: Record<string, { lat: number; lng: number; state: string }> = React.useMemo(
    () => ({
      bengaluru: { lat: 12.9716, lng: 77.5946, state: "Karnataka" },
      bangalore: { lat: 12.9716, lng: 77.5946, state: "Karnataka" },
      mumbai: { lat: 19.076, lng: 72.8777, state: "Maharashtra" },
      "delhi ncr": { lat: 28.6139, lng: 77.209, state: "Delhi" },
      delhi: { lat: 28.6139, lng: 77.209, state: "Delhi" },
      pune: { lat: 18.5204, lng: 73.8567, state: "Maharashtra" },
      hyderabad: { lat: 17.385, lng: 78.4867, state: "Telangana" },
      chennai: { lat: 13.0827, lng: 80.2707, state: "Tamil Nadu" },
      edappal: { lat: 10.7601, lng: 75.9898, state: "Kerala" },
      kochi: { lat: 9.9312, lng: 76.2673, state: "Kerala" },
      naduvattom: { lat: 10.7732, lng: 76.0129, state: "Kerala" },
    }),
    []
  );

  // Apply coordinates from selected city for continuous map positioning
  const applyCityCoordinates = React.useCallback(
    (cityName: string) => {
      const cleanName = cityName.trim().toLowerCase();
      if (!cleanName) return;

      const matched = cities.find(
        (c) => c.name.trim().toLowerCase() === cleanName
      );

      if (
        matched &&
        typeof matched.latitude === "number" &&
        typeof matched.longitude === "number"
      ) {
        setLatitude(matched.latitude);
        setLongitude(matched.longitude);
        if (matched.state) setStateName(matched.state);
        return;
      }

      const fallback = KNOWN_CITY_COORDINATES[cleanName];
      if (fallback) {
        setLatitude(fallback.lat);
        setLongitude(fallback.lng);
        setStateName(fallback.state);
      }
    },
    [cities, KNOWN_CITY_COORDINATES]
  );

  // Handle City Selection from dropdown
  const handleSelectCity = (cityName: string) => {
    setCity(cityName);
    setIsNewCity(false);
    markTouched("city");

    // Seamless continuity: If no specific street address is selected yet, center coordinates on selected city
    if (!address.trim()) {
      applyCityCoordinates(cityName);
    }
  };

  // Field Touched / Interaction State for Validation
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = React.useState(false);

  // Synchronize Cities from unified City API (Single Source of Truth)
  React.useEffect(() => {
    let isCancelled = false;

    async function loadCities() {
      try {
        if (typeof window !== "undefined") {
          // Purge legacy split-brain local storage cache
          localStorage.removeItem("bruvi-manual-cities");
        }

        const res = await fetch("/api/proxy/cities?limit=100&isActive=true");
        if (res.ok) {
          const json = await res.json();
          const remoteList: CityModel[] = json?.data?.data || json?.data || [];
          if (Array.isArray(remoteList) && !isCancelled) {
            const sorted = [...remoteList].sort((a, b) =>
              a.name.localeCompare(b.name)
            );
            setCities(sorted);
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote cities from City API:", err);
      }
    }

    loadCities();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Auto-generate a store code suggestion if user hasn't typed one manually
  const handleStoreNameChange = (val: string) => {
    setStoreName(val);
    if (!isCodeManuallyEdited) {
      if (!val.trim()) {
        setStoreCode("");
      } else {
        const parts = val.trim().toUpperCase().split(/\s+/);
        if (parts.length === 1) {
          setStoreCode(parts[0].substring(0, 4));
        } else {
          const prefix = parts[0].substring(0, 3);
          const suffix = parts[1].substring(0, 3);
          setStoreCode(`${prefix}-${suffix}`);
        }
      }
    }
  };

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Validation Rules
  const isNameValid = storeName.trim().length > 0;
  const isCodeValid = storeCode.trim().length > 0;
  const isCityValid = city.trim().length > 0;
  const isFormatValid = format.length > 0;
  const isAddressValid = address.trim().length > 0;
  const isPhoneValid = isValidStorePhone(phone);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isGstinValid =
    !gstin.trim() ||
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(gstin.trim());
  const isFssaiValid = fssai.trim().length === 14 && /^\d+$/.test(fssai.trim());

  // Determine which fields need attention
  const attentionFields: string[] = [];
  if (!isNameValid) attentionFields.push("Store name");
  if (!isCodeValid) attentionFields.push("Store code");
  if (!isCityValid) attentionFields.push("City");
  if (!isFormatValid) attentionFields.push("Store format");
  if (!isAddressValid) attentionFields.push("Store address");
  if (isAddressValid && (latitude === null || longitude === null)) {
    attentionFields.push("Store location (pick the address from suggestions or the map)");
  }
  if (!isPhoneValid) attentionFields.push("Phone");
  if (!isEmailValid) attentionFields.push("Email");
  if (gstin.trim() && !isGstinValid) attentionFields.push("GSTIN");
  if (!isFssaiValid) attentionFields.push("FSSAI licence no.");

  const isFormValid = attentionFields.length === 0;

  // Handle Google Maps Place Selection
  const handlePlaceSelect = (place: ParsedAddress) => {
    setAddress(place.formattedAddress);
    markTouched("address");

    if (typeof place.latitude === "number" && typeof place.longitude === "number") {
      setLatitude(place.latitude);
      setLongitude(place.longitude);
    }

    if (place.pincode) {
      setPostalCode(place.pincode);
    }

    if (place.state) {
      setStateName(place.state);
    }
    // Note: City is a master entity explicitly chosen in the City selector or Add City modal.
    // Address autocomplete should NEVER overwrite the user's selected administrative city.
  };

  // Handle Location Picked from Interactive Google Map Picker Modal
  const handleLocationPicked = (result: LocationPickerResult) => {
    if (result.address) {
      setAddress(result.address);
    }
    setLatitude(result.latitude);
    setLongitude(result.longitude);

    if (result.postalCode) {
      setPostalCode(result.postalCode);
    }
    if (result.state) {
      setStateName(result.state);
    }
    // City remains governed strictly by the relational City entity
    markTouched("address");
  };

  // Add City Handler (syncs directly with central City API)
  const handleAddCity = async (
    cityInput: CityModel | string,
    metadata?: CityModel
  ) => {
    const cityName = typeof cityInput === "string" ? cityInput : cityInput.name;
    const model: CityModel =
      typeof cityInput === "object"
        ? cityInput
        : metadata || {
            name: cityName,
            state: stateName || "Maharashtra",
            country: "IN",
          };

    // 1. Immediately present the high-craft Bruvi loading state
    setIsAddCityModalOpen(false);
    actionStatus.showLoading(
      "Adding City to Network...",
      `Registering ${cityName} and synchronizing regional fulfillment routes...`
    );

    try {
      const res = await fetch("/api/proxy/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cityName,
          code: model.code || cityName.substring(0, 3).toUpperCase(),
          state: model.state || stateName || "Maharashtra",
          country: model.country || "IN",
          timezone: model.timezone || "Asia/Kolkata",
          latitude: model.latitude ?? undefined,
          longitude: model.longitude ?? undefined,
          defaultGeofenceRadiusMeters: model.defaultGeofenceRadiusMeters || 5000,
          isActive: true,
        }),
      });

      const responseJson = await res.json().catch(() => null);

      if (!res.ok) {
        actionStatus.showError(responseJson || `Could not register ${cityName}`, {
          title: "Unable to Add City",
          primaryActionLabel: "Try again",
          onPrimaryAction: () => {
            actionStatus.closeModal();
            setIsAddCityModalOpen(true);
          },
          secondaryActionLabel: "Cancel",
          onSecondaryAction: () => {
            actionStatus.closeModal();
          },
        });
        return;
      }

      // Success! Update centralized city list
      const createdCity: CityModel = responseJson?.data || model;
      setCities((prev) => {
        const filtered = prev.filter(
          (c) => c.name.toLowerCase() !== cityName.toLowerCase()
        );
        return [...filtered, createdCity].sort((a, b) =>
          a.name.localeCompare(b.name)
        );
      });

      // Synchronize Redux cities slice
      dispatch(
        addCityLocally({
          id: createdCity.id || `city-${createdCity.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
          name: createdCity.name,
          code: createdCity.code || createdCity.name.substring(0, 3).toUpperCase(),
          state: createdCity.state || "",
          country: createdCity.country || "IN",
          timezone: createdCity.timezone || "Asia/Kolkata",
          latitude: createdCity.latitude ?? null,
          longitude: createdCity.longitude ?? null,
          defaultGeofenceRadiusMeters: createdCity.defaultGeofenceRadiusMeters || 5000,
          isActive: true,
        })
      );
      dispatch(fetchCities());

      // Select this city and update form coordinates
      setCity(cityName);
      setIsNewCity(true);
      markTouched("city");

      if (model.state) {
        setStateName(model.state);
      }
      if (typeof model.latitude === "number" && typeof model.longitude === "number") {
        setLatitude(model.latitude);
        setLongitude(model.longitude);
      }

      // Affirmative Celebratory Success Feedback with Animated Tick
      // User must explicitly click "Continue with Store Setup" (no surprising auto-dismiss)
      actionStatus.showSuccess({
        title: "City Added Successfully",
        description: `${cityName} has been registered and is now active across your operational network.`,
        primaryActionLabel: "Continue with Store Setup",
        onPrimaryAction: () => {
          actionStatus.closeModal();
        },
      });
    } catch (err) {
      actionStatus.showError(err, {
        title: "Network Connection Issue",
        primaryActionLabel: "Try again",
        onPrimaryAction: () => {
          actionStatus.closeModal();
          setIsAddCityModalOpen(true);
        },
        secondaryActionLabel: "Cancel",
        onSecondaryAction: () => {
          actionStatus.closeModal();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Create Store Submission
  const handleCreateStore = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitAttempted(true);

    if (!isFormValid) {
      setTouched({
        storeName: true,
        storeCode: true,
        city: true,
        format: true,
        address: true,
        phone: true,
        email: true,
        gstin: true,
        fssai: true,
      });
      return;
    }

    // 1. Immediately present the high-craft Bruvi loading state
    setIsSubmitting(true);
    actionStatus.showLoading(
      "Creating Store...",
      `Publishing ${storeName.trim()} in ${city.trim()} to the live network...`
    );

    const matchedCity = cities.find(
      (c) => c.name.trim().toLowerCase() === city.trim().toLowerCase()
    );

    const storePayload = {
      name: storeName.trim(),
      code: storeCode.trim().toUpperCase(),
      cityId: matchedCity?.id,
      cityName: matchedCity?.name || city.trim(),
      format: (format || "Express") as "Flagship" | "Express" | "Kiosk",
      addressLine1: address.trim(),
      state: matchedCity?.state || stateName,
      postalCode: postalCode.trim() || undefined,
      latitude: latitude as number,
      longitude: longitude as number,
      geofenceRadiusMeters: geofenceRadius,
      phone: phone.trim(),
      email: email.trim(),
      managerName: manager.trim() || undefined,
      gstin: gstin.trim() || undefined,
      fssaiLicenceNo: fssai.trim(),
      openDate: openDate || new Date().toISOString().split("T")[0],
      status: "OPEN" as const,
      statusDetail: "Open",
      isActive: true,
    };

    try {
      const res = await fetch("/api/proxy/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(storePayload),
      });

      const responseJson = await res.json().catch(() => null);

      if (!res.ok) {
        actionStatus.showError(responseJson || "Failed to create store", {
          title: "Unable to Create Store",
          primaryActionLabel: "Review details & retry",
          onPrimaryAction: () => {
            actionStatus.closeModal();
          },
          secondaryActionLabel: "Close",
          onSecondaryAction: () => {
            actionStatus.closeModal();
          },
        });
        return;
      }

      const createdStore = responseJson?.data || responseJson;

      // Save the menu and hours chosen in the setup steps; a failure here must not hide that the store exists
      const followUps: string[] = [];
      const newId = createdStore?.id as string | undefined;
      if (newId && hoursDraft) {
        const r = await fetch(`/api/proxy/stores/${encodeURIComponent(newId)}/hours`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ weeklyHours: hoursDraft }),
        }).catch(() => null);
        if (!r?.ok) followUps.push("opening hours");
      }
      if (newId && hiddenCategoryIds && hiddenCategoryIds.length > 0) {
        const results = await Promise.all(
          hiddenCategoryIds.map((categoryId) =>
            fetch(`/api/proxy/stores/${encodeURIComponent(newId)}/menu-categories/${encodeURIComponent(categoryId)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ isVisible: false }),
            }).then((r) => r.ok).catch(() => false)
          )
        );
        if (results.some((ok) => !ok)) followUps.push("menu categories");
      }

      // Update both Redux enterprise store and local stores store
      const newStoreEntity = {
        id: createdStore?.id || `store-${Date.now()}`,
        name: storePayload.name,
        code: storePayload.code,
        type: storePayload.format,
        cityId: storePayload.cityId,
        city: storePayload.cityName,
        manager: storePayload.managerName ?? "",
        hours: hoursDraft ? summariseWeek(hoursDraft) : "Hours not set",
        status: "Open" as const,
        statusDetail: "Open",
        salesToday: 0,
        rating: 0,
      };

      dispatch(addStoreLocally(newStoreEntity));
      dispatch(fetchStores());

      addStore(newStoreEntity);

      // Celebratory Success Feedback with Animated Tick
      // User must explicitly click "View Stores Network" to navigate (no surprise redirects)
      actionStatus.showSuccess({
        title: "Store Created Successfully",
        description:
          followUps.length > 0
            ? `${storePayload.name} was created, but its ${followUps.join(" and ")} could not be saved. Set them from the store's Hours and Menu tabs.`
            : `${storePayload.name} has been published to the Bruvi network and is ready for operations.`,
        primaryActionLabel: "View Stores Network",
        onPrimaryAction: () => {
          actionStatus.closeModal();
          router.push("/stores");
        },
      });
    } catch (err) {
      actionStatus.showError(err, {
        title: "Network Connection Issue",
        primaryActionLabel: "Try again",
        onPrimaryAction: () => {
          actionStatus.closeModal();
        },
        secondaryActionLabel: "Cancel",
        onSecondaryAction: () => {
          actionStatus.closeModal();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-full flex flex-col justify-between w-full">
      {/* Main Content Area (Figma: 1136px width, 24px gap) */}
      <div className="w-full pb-8 flex-1">
        {/* 1. Page Header (Figma 225:86976) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div className="flex flex-col gap-1">
            <div className="text-[14px] text-[#55647A] flex items-center gap-1.5 font-medium">
              <Link href="/stores" className="hover:text-[#0F2340] hover:underline">
                Stores
              </Link>
              <span>/</span>
              <span className="text-[#0F2340]">New store</span>
            </div>

            <h1 className="text-display-s text-[#0F2340]">
              Create store
            </h1>

            <p className="text-body-s text-[#55647A]">
              {city
                ? `New store location in ${city}`
                : "Configure location details and publish to the network"}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => {
                alert("Store draft saved locally.");
              }}
              className="h-9 px-4.5 rounded-[12px] border-[1.5px] border-[#bcc6d3] bg-white text-label text-[#0F2340] hover:bg-[#f5f7fa] transition-colors shadow-2xs cursor-pointer flex items-center justify-center"
            >
              Save draft
            </button>
          </div>
        </div>

        {/* 2. Main Two-Column Layout (Figma 474:223028: Form + 400px Checklist) */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start w-full">
          {/* Left Column: Form Cards */}
          <div className="min-w-0 flex flex-col gap-6">
            <StoreBasicsCard
              storeName={storeName}
              onStoreNameChange={handleStoreNameChange}
              onStoreNameBlur={() => markTouched("storeName")}
              storeNameError={
                (touched.storeName || submitAttempted) && !isNameValid
                  ? "Store name is required"
                  : undefined
              }
              storeCode={storeCode}
              onStoreCodeChange={(val) => {
                setStoreCode(val);
                setIsCodeManuallyEdited(true);
              }}
              onStoreCodeBlur={() => markTouched("storeCode")}
              storeCodeError={
                (touched.storeCode || submitAttempted) && !isCodeValid
                  ? "Store code is required"
                  : undefined
              }
              city={city}
              cities={cities}
              isNewCity={isNewCity}
              onSelectCity={(c) => handleSelectCity(c.name)}
              onOpenAddCity={() => setIsAddCityModalOpen(true)}
              cityError={
                (touched.city || submitAttempted) && !isCityValid
                  ? "Please select or add a city"
                  : undefined
              }
              format={format}
              onFormatChange={(fmt) => {
                setFormat(fmt);
                markTouched("format");
              }}
              formatError={
                (touched.format || submitAttempted) && !isFormatValid
                  ? "Select store format"
                  : undefined
              }
            />

            <StoreLocationFormCard
              address={address}
              onAddressChange={(val) => {
                setAddress(val);
                if (!val.trim()) {
                  if (city) {
                    applyCityCoordinates(city);
                  } else {
                    setLatitude(null);
                    setLongitude(null);
                  }
                }
              }}
              onPlaceSelect={handlePlaceSelect}
              addressError={
                (touched.address || submitAttempted) && !isAddressValid
                  ? "Store address is required"
                  : undefined
              }
              city={city}
              latitude={latitude}
              longitude={longitude}
              geofenceRadius={geofenceRadius}
              onRadiusChange={setGeofenceRadius}
              onOpenInteractivePicker={() => setIsLocationPickerOpen(true)}
            />

            <StoreContactCard
              phone={phone}
              onPhoneChange={setPhone}
              onPhoneBlur={() => markTouched("phone")}
              phoneError={
                (touched.phone || submitAttempted) && !isPhoneValid
                  ? "Enter 10 digits after country code (e.g. +91 9876543210)"
                  : undefined
              }
              email={email}
              onEmailChange={setEmail}
              onEmailBlur={() => markTouched("email")}
              emailError={
                (touched.email || submitAttempted) && !isEmailValid
                  ? "Valid email required"
                  : undefined
              }
              manager={manager}
              onManagerChange={setManager}
            />

            <StoreTaxCard
              gstin={gstin}
              onGstinChange={setGstin}
              onGstinBlur={() => markTouched("gstin")}
              isGstinValid={isGstinValid}
              fssai={fssai}
              onFssaiChange={setFssai}
              onFssaiBlur={() => markTouched("fssai")}
              isFssaiValid={isFssaiValid}
              fssaiError={
                (touched.fssai || submitAttempted) && !isFssaiValid
                  ? "Must be exactly 14 digits"
                  : undefined
              }
            />

            {/* Card 5: Launch (Simplified without Copy Menu) */}
            <StoreFormCard
              title="Launch"
              description="The store stays hidden in the app until the scheduled open date."
            >
              <div className="flex flex-col gap-3">
                <FormField label="Open date" htmlFor="store-open-date" className="max-w-xs">
                  <div className={cn(formControlClass(), "flex items-center justify-between")}>
                    <input
                      id="store-open-date"
                      type="date"
                      value={openDate}
                      onChange={(e) => setOpenDate(e.target.value)}
                      className="w-full bg-transparent text-body text-text focus:outline-none cursor-pointer"
                    />
                    <Calendar className="h-4 w-4 text-text-muted shrink-0 pointer-events-none" />
                  </div>
                </FormField>

                <p className="text-[12px] text-[#55647A] leading-relaxed">
                  The store profile will remain in pre-launch staging mode. Kitchen Display Systems (KDS) and POS hardware pairing will activate automatically upon publishing.
                </p>
              </div>
            </StoreFormCard>
          </div>

          {/* Right Column: Setup Checklist Sidebar (400px) */}
          <div className="w-full shrink-0">
            <StoreSetupChecklist
              city={city}
              menuSummary={menuSummary}
              onSetupMenu={openMenuSetup}
              hoursSummary={hoursDraft ? summariseWeek(hoursDraft) : null}
              onSetupHours={() => setIsHoursModalOpen(true)}
              managerName={manager.trim() || undefined}
            />
          </div>
        </div>

      </div>

      {/* 3. Bottom Action Bar (Figma 474:223219) */}
      <FormActionBar
        attentionFields={attentionFields}
        onCancel={() => router.push("/stores")}
        onSubmit={() => handleCreateStore()}
        submitLabel="Create store"
        submittingLabel="Creating store..."
        isSubmitting={isSubmitting}
      />

      <HoursSetupModal
        isOpen={isHoursModalOpen}
        value={hoursDraft}
        onClose={() => setIsHoursModalOpen(false)}
        onSave={setHoursDraft}
      />
      <MenuSetupModal
        isOpen={isMenuModalOpen}
        categories={catalogCategories}
        isLoading={categoriesLoading}
        error={categoriesError}
        hiddenIds={hiddenCategoryIds ?? []}
        onRetry={loadCategories}
        onClose={() => setIsMenuModalOpen(false)}
        onSave={setHiddenCategoryIds}
      />

      {/* Add City Modal */}
      <AddCityModal
        isOpen={isAddCityModalOpen}
        onClose={() => setIsAddCityModalOpen(false)}
        onAddCity={handleAddCity}
        initialCity={city}
      />

      {/* Interactive Click-to-Pinpoint Location Picker Modal */}
      <InteractiveLocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        onConfirm={handleLocationPicked}
        initialLatitude={latitude ?? 20.5937}
        initialLongitude={longitude ?? 78.9629}
        initialAddress={address}
        initialRadius={geofenceRadius}
        cityName={city}
      />

      {/* Reusable Action Status Feedback Modal (Loading, Animated Tick Success, Friendly Error) */}
      <ActionStatusModal
        isOpen={actionStatus.state.isOpen}
        status={actionStatus.state.status}
        title={actionStatus.state.title}
        description={actionStatus.state.description}
        primaryActionLabel={actionStatus.state.primaryActionLabel}
        onPrimaryAction={actionStatus.state.onPrimaryAction}
        secondaryActionLabel={actionStatus.state.secondaryActionLabel}
        onSecondaryAction={actionStatus.state.onSecondaryAction}
        onClose={actionStatus.closeModal}
        autoDismissMs={actionStatus.state.autoDismissMs}
      />
    </div>
  );
}
