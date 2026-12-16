"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CampaignDetailHeader } from "@/components/marketing/detail/campaign-detail-header";
import { CampaignActions } from "@/components/marketing/detail/campaign-actions";
import { CampaignMessageEditor } from "@/components/marketing/detail/campaign-message-editor";
import { CampaignLivePreview } from "@/components/marketing/detail/campaign-live-preview";
import { useSendingCampaign } from "@/components/marketing/use-sending-campaign";
import { MarketingApi, type MarketingCampaignDetail } from "@/lib/api/marketing";

interface CampaignDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function CampaignDetailPage({ params }: CampaignDetailPageProps) {
  const unwrappedParams = React.use(params);
  const campaignId = unwrappedParams.id;
  const router = useRouter();

  const [campaignName, setCampaignName] = React.useState("Campaign");
  const [campaignCode, setCampaignCode] = React.useState("CMP");
  const [campaign, setCampaign] = React.useState<MarketingCampaignDetail | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Form State
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [deepLink, setDeepLink] = React.useState("/menu");
  const [imageUrl, setImageUrl] = React.useState("");

  // Feedback notifications
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    MarketingApi.getCampaign(campaignId)
      .then((c) => {
        if (cancelled) return;
        setCampaign(c);
        setCampaignName(c.name);
        setCampaignCode(c.code);
        setTitle(c.title);
        setBody(c.body);
        setDeepLink(c.link || "/menu");
        setImageUrl(c.imageUrl || "");
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback(err instanceof Error ? err.message : "Failed to load campaign");
        }
      })

    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  useSendingCampaign(campaign, setCampaign);

  const edits = () => ({
    title: title.trim() || campaignName,
    body: body.trim() || campaignName,
    link: deepLink.trim() || null,
    imageUrl: imageUrl.trim() || null,
  });

  const showFeedback = (message: string) => {
    setFeedback(message);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      setCampaign(await MarketingApi.updateCampaign(campaignId, edits()));
      showFeedback("Changes saved.");
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  // Saving and sending is one request, so a retry cannot send twice
  const handleSend = async () => {
    const sent = await MarketingApi.updateCampaign(campaignId, { ...edits(), sendNow: true });
    setCampaign(sent);
    showFeedback(sent.isAlwaysOn ? "Campaign started." : "Sending has started. This page shows the result when it is done.");
  };

  const handleInsertToken = (token: string) => {
    setBody((prev) => `${prev} ${token}`);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12 font-manrope">
      {/* Feedback Banner */}
      {feedback && (
        <div className="w-full bg-[#dcfce7] border border-[#15803d]/20 text-[#15803d] px-4 py-2.5 rounded-[12px] text-[14px] font-bold flex items-center justify-between shadow-2xs animate-in fade-in">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Page Header (Figma 474:242157, 1136x115px) */}
      <CampaignDetailHeader
        campaignName={campaignName}
        campaignCode={campaignCode}
        statusBadge={campaign?.tableStatus}
        actions={
          campaign && (
            <CampaignActions
              campaign={campaign}
              saving={saving}
              onSave={handleSave}
              onSend={handleSend}
              onChanged={setCampaign}
              onDeleted={() => router.push("/marketing")}
            />
          )
        }
      />

      {campaign?.failureReason && (
        <div role="alert" className="w-full bg-[#fce8e6] text-[#c0352b] px-4 py-2.5 rounded-[12px] text-[14px] font-bold">
          This campaign did not go out: {campaign.failureReason}
        </div>
      )}

      {campaign?.status === "SENDING" && (
        <div role="status" className="w-full bg-[#e8f5fd] text-[#1c3a66] px-4 py-2.5 rounded-[12px] text-[14px] font-bold">
          Sending now · {campaign.metrics.sent.toLocaleString("en-IN")} reached so far
        </div>
      )}

      {/* 2. Main 2-Column Authoring Layout (Figma 474:242212, 1136x575px, gap: 24px) */}
      <div className="w-full flex flex-col lg:flex-row items-start gap-6">
        {/* Left Column: Form & Details Entering (Figma 474:242213, 712px width) */}
        <CampaignMessageEditor
          audienceLabel={campaign?.audienceLabel}
          audienceCount={campaign?.metrics.targeted}
          title={title}
          onTitleChange={setTitle}
          body={body}
          onBodyChange={setBody}
          deepLink={deepLink}
          onDeepLinkChange={setDeepLink}
          imageUrl={imageUrl}
          onImageUrlChange={setImageUrl}
          onInsertToken={handleInsertToken}
        />

        {/* Right Column: Live Phone Preview Mock (Figma 474:242277, 400px width) */}
        <CampaignLivePreview title={title} body={body} link={deepLink} imageUrl={imageUrl} />
      </div>
    </div>
  );
}

