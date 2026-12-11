"use client";

import * as React from "react";
import { CampaignDetailHeader } from "@/components/marketing/detail/campaign-detail-header";
import {
  CampaignProgressStepper,
  type CampaignStep,
} from "@/components/marketing/detail/campaign-progress-stepper";
import { CampaignMessageEditor } from "@/components/marketing/detail/campaign-message-editor";
import { CampaignLivePreview } from "@/components/marketing/detail/campaign-live-preview";
import {
  MarketingApi,
  type CreateMarketingCampaignPayload,
  type MarketingCampaignDetail,
  type MarketingOptionsResponse,
} from "@/lib/api/marketing";
import type { CampaignTableItem } from "@/types/marketing";
import { ActionStatusModal, type ActionStatusType } from "@/components/feedback/action-status-modal";
import {
  GOAL_OPTIONS,
  STEP_ORDER,
  nextStepLabel,
  type NewCampaignDraft,
} from "@/components/marketing/new-campaign/types";
import { StepGoal } from "@/components/marketing/new-campaign/step-goal";
import { StepAudience } from "@/components/marketing/new-campaign/step-audience";
import { StepOffer } from "@/components/marketing/new-campaign/step-offer";
import { StepSchedule } from "@/components/marketing/new-campaign/step-schedule";
import { StepReview } from "@/components/marketing/new-campaign/step-review";
import { ScheduleConfirmModal } from "@/components/marketing/new-campaign/schedule-confirm-modal";
import { CampaignScheduledView } from "@/components/marketing/new-campaign/campaign-scheduled-view";

function createInitialDraft(): NewCampaignDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    code: "AUTO",
    name: "",
    goal: "launch_product",
    successMetric: "First-week orders",
    owner: "HQ Marketing",
    tags: [],
    channels: ["push", "in_app"],
    holdoutPct: 0,
    segmentId: "ALL",
    audienceLabel: "All Active Customers",
    audienceCount: 0,
    excludeStaff: true,
    excludeRecentBuyers: true,
    excludeActiveCampaigns: true,
    activeMessageChannel: "push",
    title: "",
    body: "",
    deepLink: "/menu",
    imageUrl: "",
    offerMode: "none",
    couponId: "",
    budget: "",
    pointsMultiplier: "2x",
    scheduleMode: "now",
    startDate: today,
    startTime: "10:00",
    endDate: "",
    sendTimeOptimized: true,
    quietHours: true,
    frequencyCapHours: 24,
    notes: "",
    idempotencyKey: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  };
}

export default function NewCampaignPage() {
  const [step, setStep] = React.useState<CampaignStep>("goal");
  const [draft, setDraft] = React.useState<NewCampaignDraft>(createInitialDraft);
  const [options, setOptions] = React.useState<MarketingOptionsResponse | null>(null);
  const [reachableDevices, setReachableDevices] = React.useState(0);
  const [existingCampaigns, setExistingCampaigns] = React.useState<CampaignTableItem[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [completedCampaign, setCompletedCampaign] =
    React.useState<MarketingCampaignDetail | null>(null);

  const [statusModal, setStatusModal] = React.useState<{
    open: boolean;
    status: ActionStatusType;
    title: string;
    message: string;
  }>({ open: false, status: "idle", title: "", message: "" });

  const loadContext = React.useCallback(async () => {
    const [optsRes, pushRes, tableRes] = await Promise.allSettled([
      MarketingApi.getOptions(),
      MarketingApi.getPushDashboard(),
      MarketingApi.getTableCampaigns({ page: 1, limit: 10 }),
    ]);

    if (optsRes.status === "fulfilled") {
      setOptions(optsRes.value);
      const maxSeg = optsRes.value.segments.reduce(
        (m, s) => Math.max(m, s.memberCount),
        0,
      );
      setDraft((prev) => ({
        ...prev,
        audienceCount: prev.segmentId === "ALL" ? maxSeg : prev.audienceCount,
      }));
    }
    if (pushRes.status === "fulfilled") {
      setReachableDevices(pushRes.value.reachableDevices ?? 0);
    }
    if (tableRes.status === "fulfilled") {
      setExistingCampaigns(Array.isArray(tableRes.value) ? tableRes.value : []);
    }
  }, []);

  React.useEffect(() => {
    void loadContext();
  }, [loadContext]);

  const patchDraft = (patch: Partial<NewCampaignDraft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const buildPayload = (sendNow: boolean): CreateMarketingCampaignPayload => {
    const goalDef = GOAL_OPTIONS.find((g) => g.id === draft.goal);
    const scheduledAt =
      draft.scheduleMode === "schedule" && draft.startDate
        ? new Date(`${draft.startDate}T${draft.startTime || "10:00"}:00+05:30`).toISOString()
        : null;
    const endsAt = draft.endDate
      ? new Date(`${draft.endDate}T23:59:59+05:30`).toISOString()
      : null;

    return {
      name: draft.name.trim() || "Untitled Campaign",
      segmentId: draft.segmentId === "ALL" ? null : draft.segmentId,
      audienceLabel: draft.audienceLabel,
      channels: draft.channels,
      title: (draft.title || draft.name || "BRUVI Update").trim(),
      body: (draft.body || draft.name || "Check out what is brewing at BRUVI.").trim(),
      imageUrl: draft.imageUrl.trim() || null,
      link: draft.deepLink.trim() || null,
      goal: goalDef?.backendGoal ?? "engagement",
      couponId: draft.offerMode !== "none" && draft.couponId ? draft.couponId : null,
      budget: draft.budget ? Number(draft.budget) : null,
      colorTheme: goalDef?.colorTheme ?? "matcha",
      scheduledAt: sendNow ? null : scheduledAt,
      endsAt,
      frequencyCapHours: draft.frequencyCapHours,
      isAlwaysOn: draft.scheduleMode === "always_on",
      notes: draft.notes.trim() || null,
      tags: draft.tags,
      owner: draft.owner,
      successMetric: draft.successMetric,
      holdoutPct: draft.holdoutPct,
      excludeStaff: draft.excludeStaff,
      excludeRecentBuyers: draft.excludeRecentBuyers,
      excludeActiveCampaigns: draft.excludeActiveCampaigns,
      offerMode: draft.offerMode,
      quietHours: draft.quietHours,
      sendTimeOptimized: draft.sendTimeOptimized,
      idempotencyKey: draft.idempotencyKey,
      sendNow,
    };
  };

  const handleSaveDraft = async () => {
    if (!draft.name.trim()) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Campaign name required",
        message: "Enter a campaign name in Step 1 before saving a draft.",
      });
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload(false);
      const saved = draft.id
        ? await MarketingApi.updateCampaign(draft.id, payload)
        : await MarketingApi.createCampaign({ ...payload, scheduledAt: null });
      setDraft((prev) => ({ ...prev, id: saved.id, code: saved.code }));
      setStatusModal({
        open: true,
        status: "success",
        title: "Draft saved",
        message: `${saved.name} (${saved.code}) saved to the database.`,
      });
    } catch (err) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Failed to save draft",
        message: err instanceof Error ? err.message : "Unable to save campaign draft.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleContinue = () => {
    const idx = STEP_ORDER.indexOf(step);
    if (step === "goal" && !draft.name.trim()) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Campaign name required",
        message: "Please enter a campaign name before continuing.",
      });
      return;
    }
    if (step === "message" && (!draft.title.trim() || !draft.body.trim())) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Message required",
        message: "Please enter both a notification title and message body.",
      });
      return;
    }
    if (idx < STEP_ORDER.length - 1) {
      setStep(STEP_ORDER[idx + 1]);
    } else {
      setConfirmOpen(true);
    }
  };

  const handleConfirmLaunch = async () => {
    setSaving(true);
    try {
      const sendNow = draft.scheduleMode === "now";
      const payload = buildPayload(sendNow);
      let result: MarketingCampaignDetail;
      if (draft.id) {
        await MarketingApi.updateCampaign(draft.id, payload);
        result = sendNow
          ? await MarketingApi.launchCampaign(draft.id)
          : await MarketingApi.getCampaign(draft.id);
      } else {
        result = await MarketingApi.createCampaign(payload);
      }
      setConfirmOpen(false);
      setCompletedCampaign(result);
    } catch (err) {
      setConfirmOpen(false);
      setStatusModal({
        open: true,
        status: "error",
        title: "Launch failed",
        message: err instanceof Error ? err.message : "Unable to launch campaign.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (completedCampaign) {
    return <CampaignScheduledView campaign={completedCampaign} />;
  }

  const stepIndex = STEP_ORDER.indexOf(step);

  return (
    <>
      <div className="w-full flex flex-col gap-6 pb-12 font-manrope">
        <CampaignDetailHeader
          campaignName={draft.name.trim() || "New campaign"}
          campaignCode={draft.code}
          breadcrumbTail="New"
          statusBadge={`Step ${stepIndex + 1} of 6 · Draft`}
          primaryLabel={nextStepLabel(step, draft.scheduleMode)}
          saving={saving}
          onSaveDraft={handleSaveDraft}
          onContinue={handleContinue}
        />

        <CampaignProgressStepper
          currentStep={step}
          onStepClick={(s) => setStep(s)}
        />

        {step === "goal" && (
          <StepGoal
            draft={draft}
            onChange={patchDraft}
            options={options}
            reachableDevices={reachableDevices}
          />
        )}

        {step === "audience" && (
          <StepAudience
            draft={draft}
            onChange={patchDraft}
            options={options}
            reachableDevices={reachableDevices}
            onRefreshOptions={() => void loadContext()}
          />
        )}

        {step === "message" && (
          <div className="w-full flex flex-col lg:flex-row items-start gap-4">
            <div className="w-full lg:w-[720px] shrink-0">
              <CampaignMessageEditor
                channel={draft.activeMessageChannel}
                onChannelChange={(activeMessageChannel) => patchDraft({ activeMessageChannel })}
                title={draft.title}
                onTitleChange={(title) => patchDraft({ title })}
                body={draft.body}
                onBodyChange={(body) => patchDraft({ body })}
                deepLink={draft.deepLink}
                onDeepLinkChange={(deepLink) => patchDraft({ deepLink })}
                imageFileName={draft.imageUrl}
                onReplaceImage={() => {
                  const url = prompt("Enter notification image URL:", draft.imageUrl);
                  if (url !== null) patchDraft({ imageUrl: url });
                }}
                onInsertToken={(token) => patchDraft({ body: `${draft.body} ${token}`.trimStart() })}
              />
            </div>

            <div className="w-full lg:w-[400px] shrink-0">
              <CampaignLivePreview
                title={draft.title}
                body={draft.body}
                imageFileName={draft.imageUrl}
                sampleCustomerName="Customer"
              />
            </div>
          </div>
        )}

        {step === "offer" && (
          <StepOffer draft={draft} onChange={patchDraft} options={options} />
        )}

        {step === "schedule" && (
          <StepSchedule
            draft={draft}
            onChange={patchDraft}
            existingCampaigns={existingCampaigns}
          />
        )}

        {step === "review" && (
          <StepReview
            draft={draft}
            onChange={patchDraft}
            onJumpToStep={(s) => setStep(s)}
            options={options}
          />
        )}
      </div>

      <ScheduleConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmLaunch}
        draft={draft}
        submitting={saving}
      />

      <ActionStatusModal
        isOpen={statusModal.open}
        status={statusModal.status}
        title={statusModal.title}
        description={statusModal.message}
        onClose={() => setStatusModal((s) => ({ ...s, open: false }))}
      />
    </>
  );
}
