"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  StoreBasicsCard,
  StoreLocationFormCard,
  StoreContactCard,
  StoreTaxCard,
} from "@/components/stores/store-form-sections";
import { FormActionBar } from "@/components/ui/form-action-bar";
import { isValidStorePhone } from "@/lib/utils/phone";
import { AddCityModal, CityMetadata } from "@/components/stores/add-city-modal";
import {
  InteractiveLocationPickerModal,
  LocationPickerResult,
} from "@/components/maps/interactive-location-picker-modal";
import {
  ActionStatusModal,
  useActionStatusModal,
} from "@/components/feedback";
import { StoreAtAGlanceCard } from "@/components/stores/edit/store-at-a-glance-card";
import { StoreDangerZoneCard } from "@/components/stores/edit/store-danger-zone-card";
import {
  StorePublicProfileCard,
  storePublicProfileFromMetadata,
  storePublicProfileToMetadata,
  type StorePublicProfile,
} from "@/components/stores/edit/store-public-profile-card";
import { StoreDetailSkeleton } from "@/components/stores/detail/store-detail-skeleton";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchStoreForEdit,
  updateStoreThunk,
  deleteStoreThunk,
} from "@/store/slices/stores-slice";
import { fetchCities, createCityThunk } from "@/store/slices/cities-slice";
import { ParsedAddress } from "@/types/maps";

interface EditStorePageProps {
  params: Promise<{ id: string }>;
}

export default function EditStorePage({ params }: EditStorePageProps) {
  const unwrappedParams = React.use(params);
  const storeId = unwrappedParams.id;
  const router = useRouter();
  const dispatch = useAppDispatch();

  // Action status modal feedback (Loading -> Success Tick -> Error)
  const actionStatus = useActionStatusModal();

  // Redux state
  const store = useAppSelector((state) => state.stores.editStore);
  const isStoreLoading = useAppSelector((state) => state.stores.isEditLoading);
  const loadError = useAppSelector((state) => state.stores.editError);
  const citiesFromRedux = useAppSelector((state) => state.cities.cities);

  // Form State
  const [storeName, setStoreName] = React.useState("");
  const [storeCode, setStoreCode] = React.useState("");
  const [format, setFormat] = React.useState<"Flagship" | "Express" | "Kiosk" | "">("Flagship");
  const [city, setCity] = React.useState("");
  const [cityId, setCityId] = React.useState<string | undefined>(undefined);
  const [isNewCity, setIsNewCity] = React.useState(false);
  const [isAddCityModalOpen, setIsAddCityModalOpen] = React.useState(false);
  const [isLocationPickerOpen, setIsLocationPickerOpen] = React.useState(false);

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
  const [publicProfile, setPublicProfile] = React.useState<StorePublicProfile>(() =>
    storePublicProfileFromMetadata(undefined)
  );

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = React.useState(false);
  const [isArchiving, setIsArchiving] = React.useState(false);
  const [submitAttempted, setSubmitAttempted] = React.useState(false);

  // Touched state for validation
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const markTouched = (field: string) => setTouched((p) => ({ ...p, [field]: true }));
  const [prevStoreId, setPrevStoreId] = React.useState<string | undefined>(undefined);

  // Load the store record and the city list on mount
  React.useEffect(() => {
    if (storeId) {
      dispatch(fetchStoreForEdit(storeId));
      dispatch(fetchCities());
    }
  }, [dispatch, storeId]);

  // Fill the form once, when this store's record arrives
  if (store && store.id !== prevStoreId) {
    setPrevStoreId(store.id);
    const s = store;
    setStoreName(s.name || "");
    setStoreCode(s.code || "");
    setFormat(s.type === "Flagship" || s.type === "Express" || s.type === "Kiosk" ? s.type : "Flagship");
    setCity(s.city || s.cityName || "");
    setCityId(s.cityId || undefined);
    setAddress(s.addressLine1 || "");
    setLatitude(s.latitude ?? null);
    setLongitude(s.longitude ?? null);
    setPostalCode(s.postalCode || "");
    setStateName(s.state || "");
    setGeofenceRadius(s.geofenceRadiusMeters || 50);
    setPhone(s.phone || "");
    setEmail(s.email || "");
    setManager(s.manager || "");
    setGstin(s.gstin || "");
    setFssai(s.fssaiLicenceNo || "");
    setPublicProfile(storePublicProfileFromMetadata(s.metadata));
  }

  // Handle location picking from interactive map modal
  const handleLocationPicked = (result: LocationPickerResult) => {
    setAddress(result.address);
    setLatitude(result.latitude);
    setLongitude(result.longitude);
    if (result.postalCode) setPostalCode(result.postalCode);
    if (result.state) setStateName(result.state);
    if (result.city && !city) setCity(result.city);
    setIsLocationPickerOpen(false);
  };

  // Handle place autocomplete selection
  const handlePlaceSelect = (parsed: ParsedAddress) => {
    if (parsed.formattedAddress) setAddress(parsed.formattedAddress);
    if (parsed.latitude) setLatitude(parsed.latitude);
    if (parsed.longitude) setLongitude(parsed.longitude);
    if (parsed.pincode) setPostalCode(parsed.pincode);
    if (parsed.state) setStateName(parsed.state);
    if (parsed.city && !city) setCity(parsed.city);
  };

  // Add City callback: saves the city to the network before using it
  const handleAddCity = async (newCity: CityMetadata) => {
    setIsAddCityModalOpen(false);
    const res = await dispatch(
      createCityThunk({
        name: newCity.name,
        code: newCity.code || newCity.name.slice(0, 3).toUpperCase(),
        state: newCity.state,
        country: newCity.country || "IN",
        timezone: newCity.timezone || "Asia/Kolkata",
        latitude: newCity.latitude,
        longitude: newCity.longitude,
        defaultGeofenceRadiusMeters: newCity.defaultGeofenceRadiusMeters,
      })
    );
    if (!createCityThunk.fulfilled.match(res)) {
      const reason = res.payload as { message?: string } | string | undefined;
      actionStatus.showError({
        title: "Could not add city",
        description:
          (typeof reason === "string" ? reason : reason?.message) ||
          "The city was not saved. Please try again.",
        primaryActionLabel: "Dismiss",
        onPrimaryAction: actionStatus.closeModal,
      });
      return;
    }
    const created = res.payload;
    setCity(created.name);
    setCityId(created.id);
    setIsNewCity(true);
    if (created.latitude != null && created.longitude != null) {
      setLatitude(created.latitude);
      setLongitude(created.longitude);
    }
    if (created.state) setStateName(created.state);
  };

  // Validations
  const isNameValid = storeName.trim().length >= 3;
  const isCodeValid = /^[A-Z0-9_-]{3,32}$/i.test(storeCode.trim());
  const isFormatValid = format !== "";
  const isCityValid = city.trim().length > 0;
  const isAddressValid = address.trim().length >= 5;
  const isPhoneValid = isValidStorePhone(phone);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isGstinValid = !gstin || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(gstin.trim());
  const isFssaiValid = !fssai || /^\d{14}$/.test(fssai.trim());

  const postalChanged = postalCode.trim() !== (store?.postalCode ?? "");
  const isPostalValid = !postalChanged || /^\d{6}$/.test(postalCode.trim());

  const attentionFields: string[] = [];
  if (!isNameValid) attentionFields.push("Store name");
  if (!isCodeValid) attentionFields.push("Store code");
  if (!isFormatValid) attentionFields.push("Format");
  if (!isCityValid) attentionFields.push("City");
  if (!isAddressValid) attentionFields.push("Address");
  if (!isPhoneValid) attentionFields.push("Phone");
  if (!isEmailValid) attentionFields.push("Email");
  if (!isGstinValid) attentionFields.push("GSTIN");
  if (!isFssaiValid) attentionFields.push("FSSAI");
  if (!isPostalValid) attentionFields.push("Postal code (6 digits)");

  // Save changes handler
  const handleSaveChanges = async () => {
    setSubmitAttempted(true);

    if (attentionFields.length > 0) {
      actionStatus.showError({
        title: "Please complete required fields",
        description: `The following fields need attention: ${attentionFields.join(", ")}.`,
        primaryActionLabel: "Review Fields",
        onPrimaryAction: actionStatus.closeModal,
      });
      return;
    }

    // Send only what changed, so a save never rewrites untouched fields
    const payload: Record<string, unknown> = {};
    const current = store;
    const diff = (key: string, next: unknown, prev: unknown) => {
      if (next !== prev) payload[key] = next;
    };
    const sameCoord = (a: number | null, b?: number) =>
      a !== null && b !== undefined && Math.abs(a - b) < 1e-7;
    if (current) {
      diff("name", storeName.trim(), current.name);
      diff("code", storeCode.trim().toUpperCase(), current.code);
      diff("format", format, current.type);
      diff("city", city.trim(), current.city);
      if (cityId && cityId !== current.cityId) payload.cityId = cityId;
      diff("addressLine1", address.trim(), current.addressLine1 ?? "");
      if (latitude !== null && !sameCoord(latitude, current.latitude)) payload.latitude = latitude;
      if (longitude !== null && !sameCoord(longitude, current.longitude)) payload.longitude = longitude;
      diff("geofenceRadiusMeters", geofenceRadius, current.geofenceRadiusMeters ?? 50);
      if (postalChanged && postalCode.trim()) payload.postalCode = postalCode.trim();
      if (stateName && stateName !== current.state) payload.state = stateName;
      diff("phone", phone.trim(), current.phone ?? "");
      diff("email", email.trim(), current.email ?? "");
      diff("managerName", manager.trim(), current.manager ?? "");
      diff("gstin", gstin.trim(), current.gstin ?? "");
      if (fssai.trim() && fssai.trim() !== (current.fssaiLicenceNo ?? "")) {
        payload.fssaiLicenceNo = fssai.trim();
      }
      const nextMeta = storePublicProfileToMetadata(publicProfile);
      const prevMeta = storePublicProfileToMetadata(storePublicProfileFromMetadata(current.metadata));
      // Merged into the existing outlets.metadata by the API
      if (JSON.stringify(nextMeta) !== JSON.stringify(prevMeta)) payload.metadata = nextMeta;
    }

    if (Object.keys(payload).length === 0) {
      actionStatus.showSuccess({
        title: "No changes to save",
        description: "Everything is already up to date.",
        autoDismissMs: 1500,
      });
      return;
    }

    setIsSubmitting(true);
    actionStatus.showLoading(
      "Saving store changes...",
      "Updating store configuration, geofence, and contact details across Bruvi services."
    );

    try {
      const resultAction = await dispatch(
        updateStoreThunk({ id: store?.id || storeId, payload })
      );

      if (updateStoreThunk.fulfilled.match(resultAction)) {
        actionStatus.showSuccess({
          title: "Store changes saved successfully!",
          description: `Store "${storeName.trim()}" (${storeCode.trim().toUpperCase()}) has been updated.`,
          autoDismissMs: 1800,
          primaryActionLabel: "View Store",
          onPrimaryAction: () => {
            actionStatus.closeModal();
            router.push(`/stores/${store?.id || storeId}`);
          },
        });

        setTimeout(() => {
          router.push(`/stores/${store?.id || storeId}`);
        }, 1800);
      } else {
        const payloadObj = typeof resultAction.payload === "object" && resultAction.payload !== null ? (resultAction.payload as Record<string, unknown>) : null;
        const errorMsg =
          typeof resultAction.payload === "string"
            ? resultAction.payload
            : (payloadObj?.message as string) ||
              "Could not update store details. Please verify inputs.";

        actionStatus.showError({
          title: "Update failed",
          description: errorMsg,
          primaryActionLabel: "Try Again",
          onPrimaryAction: actionStatus.closeModal,
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unable to reach server. Please try again.";
      actionStatus.showError({
        title: "Network error",
        description: message,
        primaryActionLabel: "Dismiss",
        onPrimaryAction: actionStatus.closeModal,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle store status (Open vs Closed)
  const handleToggleStoreStatus = async () => {
    if (!store) return;
    const newStatus = store.isOpen ? "CLOSED" : "OPEN";

    setIsTogglingStatus(true);
    actionStatus.showLoading(
      `${newStatus === "CLOSED" ? "Closing" : "Reopening"} store...`,
      `Updating live dispatch channels and visibility for ${store.name}.`
    );

    try {
      const res = await dispatch(
        updateStoreThunk({
          id: store.id,
          payload: { status: newStatus },
        })
      );

      if (updateStoreThunk.fulfilled.match(res)) {
        actionStatus.showSuccess({
          title: `Store ${newStatus === "CLOSED" ? "closed" : "reopened"} successfully`,
          description: `Store visibility and channels have been updated.`,
          autoDismissMs: 1500,
        });
      } else {
        actionStatus.showError({
          title: "Status change failed",
          description: "Unable to update store operational status.",
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update status";
      actionStatus.showError({
        title: "Error",
        description: message,
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  // Archive store handler
  const handleArchiveStore = async () => {
    if (!store) return;

    setIsArchiving(true);
    actionStatus.showLoading(
      "Archiving store...",
      `Removing ${store.name} from customer channels and unpairing devices.`
    );

    try {
      const res = await dispatch(deleteStoreThunk(store.id));

      if (deleteStoreThunk.fulfilled.match(res)) {
        actionStatus.showSuccess({
          title: "Store archived successfully",
          description: `Store "${store.name}" has been safely archived. Sales history is retained.`,
          autoDismissMs: 1500,
        });

        setTimeout(() => {
          router.push("/stores");
        }, 1500);
      } else {
        actionStatus.showError({
          title: "Archive failed",
          description: (res.payload as string) || "Could not archive store.",
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to archive store";
      actionStatus.showError({
        title: "Error",
        description: message,
      });
    } finally {
      setIsArchiving(false);
    }
  };

  if (isStoreLoading && !store) {
    return <StoreDetailSkeleton />;
  }

  if (!store) {
    return (
      <div className="w-full flex flex-col gap-3 py-12 items-start">
        <h1 className="text-display-s text-text tracking-tight">Store not found</h1>
        <p className="text-body-s text-text-muted">
          {loadError || "This store could not be loaded."}
        </p>
        <Link
          href="/stores"
          className="flex h-9 px-4 items-center justify-center rounded-[12px] border-[1.5px] border-border-input bg-surface text-label text-text hover:bg-gray-50 transition-all font-bold"
        >
          Back to stores
        </Link>
      </div>
    );
  }

  const lastEditedDateFormatted = store.updatedAt
    ? new Date(store.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    : null;

  return (
    <div className="relative min-h-full flex flex-col justify-between w-full">
      <div className="w-full flex flex-col gap-6 pb-8 flex-1">
      {/* 1. Top Architecture: Header (Figma Node 225:87361) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        {/* Left: Breadcrumbs + Title + Subtitle */}
        <div className="flex flex-col gap-1">
          {/* Breadcrumb Navigation (Figma Node 225:87363) */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-s text-text-muted">
            <Link
              href="/stores"
              className="hover:text-text transition-colors cursor-pointer"
            >
              Stores
            </Link>
            <span className="text-border-strong select-none">/</span>
            <Link
              href={`/stores/${store?.id || storeId}`}
              className="hover:text-text transition-colors cursor-pointer"
            >
              {store?.city || store?.name || "Store"}
            </Link>
            <span className="text-border-strong select-none">/</span>
            <span className="text-text font-medium">Edit</span>
          </nav>

          {/* Title (Figma Node 225:87364) */}
          <h1 className="text-display-s text-text tracking-tight">
            Edit store
          </h1>

          {/* Subtitle Meta (Figma Node 225:87365) */}
          <p className="text-body-s text-text-muted">
            {store?.name || storeName || "BRUVI Store"} · {store?.code || storeCode || "CODE"} · {lastEditedDateFormatted ? `last edited ${lastEditedDateFormatted}` : "not edited yet"}
          </p>
        </div>

        {/* Right: View store button (Figma Node 225:87366) */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/stores/${store?.id || storeId}`}
            className="flex h-9 px-4 items-center justify-center rounded-[12px] border-[1.5px] border-border-input bg-surface text-label text-text hover:bg-gray-50 hover:border-text transition-all cursor-pointer shadow-2xs font-bold"
          >
            View store
          </Link>
        </div>
      </div>

      {/* 2. Main Two-Column Layout (matching Create Store) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start w-full">
        {/* Left Form Area */}
        <div className="min-w-0 flex flex-col gap-6">
          <StoreBasicsCard
            storeName={storeName}
            onStoreNameChange={setStoreName}
            onStoreNameBlur={() => markTouched("name")}
            storeNameError={
              (touched.name || submitAttempted) && !isNameValid
                ? "At least 3 characters required"
                : undefined
            }
            storeNamePlaceholder="e.g. Indiranagar Flagship"
            storeCode={storeCode}
            onStoreCodeChange={setStoreCode}
            onStoreCodeBlur={() => markTouched("code")}
            storeCodeError={
              (touched.code || submitAttempted) && !isCodeValid
                ? "Uppercase alphanumeric code (3-32 chars)"
                : undefined
            }
            storeCodeHint="Unique store identifier"
            city={city}
            cities={citiesFromRedux}
            isNewCity={isNewCity}
            onSelectCity={(c) => {
              const matched = citiesFromRedux.find((item) => item.id === c.id || item.name === c.name);
              setCity(c.name);
              setCityId(matched?.id);
              setIsNewCity(false);
              if (matched?.latitude && matched?.longitude) {
                setLatitude(matched.latitude);
                setLongitude(matched.longitude);
              }
              if (matched?.state) setStateName(matched.state);
              markTouched("city");
            }}
            onOpenAddCity={() => setIsAddCityModalOpen(true)}
            cityError={
              (touched.city || submitAttempted) && !isCityValid
                ? "Please select or add a city"
                : undefined
            }
            format={format}
            onFormatChange={(fmt) => setFormat(fmt)}
          />

          <StoreLocationFormCard
            address={address}
            onAddressChange={(val) => setAddress(val)}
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
            isGstinValid={Boolean(gstin.trim()) && isGstinValid}
            fssai={fssai}
            onFssaiChange={(val) => setFssai(val.replace(/\D/g, "").slice(0, 14))}
            onFssaiBlur={() => markTouched("fssai")}
            isFssaiValid={/^\d{14}$/.test(fssai.trim())}
            fssaiError={
              (touched.fssai || submitAttempted) && !isFssaiValid
                ? "Must be exactly 14 digits"
                : undefined
            }
          />

          {/* Customer app profile (Edit Store only) */}
          <StorePublicProfileCard value={publicProfile} onChange={setPublicProfile} />
        </div>

        {/* Right Sidebar Area (400px - Store at a glance + Danger zone) */}
        <div className="w-full shrink-0 flex flex-col gap-5">
          <StoreAtAGlanceCard store={store} />

          {store && (
            <StoreDangerZoneCard
              store={store}
              onToggleStatus={handleToggleStoreStatus}
              onArchiveStore={handleArchiveStore}
              isTogglingStatus={isTogglingStatus}
              isArchiving={isArchiving}
            />
          )}
        </div>
      </div>
      </div>

      {/* Bottom Action Bar (Figma 474:223219) */}
      <FormActionBar
        attentionFields={attentionFields}
        onCancel={() => router.push(`/stores/${store?.id || storeId}`)}
        onSubmit={handleSaveChanges}
        submitLabel="Save changes"
        submittingLabel="Saving changes..."
        isSubmitting={isSubmitting}
      />

      {/* Add City Modal */}
      <AddCityModal
        isOpen={isAddCityModalOpen}
        onClose={() => setIsAddCityModalOpen(false)}
        onAddCity={handleAddCity}
        initialCity={city}
      />

      {/* Interactive Location Picker Modal */}
      <InteractiveLocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        onConfirm={handleLocationPicked}
        initialLatitude={latitude ?? store.latitude ?? 20.5937}
        initialLongitude={longitude ?? store.longitude ?? 78.9629}
        initialAddress={address}
        initialRadius={geofenceRadius}
        cityName={city}
      />

      {/* Reusable Action Status Feedback Modal */}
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
