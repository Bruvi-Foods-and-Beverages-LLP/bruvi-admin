"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CampaignDetailHeader } from "@/components/marketing/detail/campaign-detail-header";
import {
  CampaignProgressStepper,
  CampaignStep,
} from "@/components/marketing/detail/campaign-progress-stepper";
import {
  CampaignMessageEditor,
  CampaignChannelTab,
} from "@/components/marketing/detail/campaign-message-editor";
import { CampaignLivePreview } from "@/components/marketing/detail/campaign-live-preview";
import { MarketingApi } from "@/lib/api/marketing";

interface CampaignDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function CampaignDetailPage({ params }: CampaignDetailPageProps) {
  const unwrappedParams = React.use(params);
  const campaignId = unwrappedParams.id;
  const router = useRouter();

  const [campaignName, setCampaignName] = React.useState("Campaign");
  const [campaignCode, setCampaignCode] = React.useState("CMP");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Form State
  const [currentStep, setCurrentStep] = React.useState<CampaignStep>("message");
  const [channel, setChannel] = React.useState<CampaignChannelTab>("push");
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [deepLink, setDeepLink] = React.useState("/menu");
  const [imageFileName, setImageFileName] = React.useState("");

  // Feedback notifications
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    MarketingApi.getCampaign(campaignId)
      .then((c) => {
        if (cancelled) return;
        setCampaignName(c.name);
        setCampaignCode(c.code);
        setTitle(c.title);
        setBody(c.body);
        setDeepLink(c.link || "/menu");
        setImageFileName(c.imageUrl || "");
        if (c.channels.includes("in_app") && !c.channels.includes("push")) setChannel("in-app");
        else if (c.channels.includes("whatsapp")) setChannel("whatsapp");
        else setChannel("push");
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback(err instanceof Error ? err.message : "Failed to load campaign");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await MarketingApi.updateCampaign(campaignId, {
        title: title.trim() || campaignName,
        body: body.trim() || campaignName,
        link: deepLink.trim() || null,
        imageUrl: imageFileName.trim() || null,
      });
      setFeedback("Campaign draft saved to database.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setSaving(false);
      setTimeout(() => setFeedback(null), 3500);
    }
  };

  const handleContinue = async () => {
    if (currentStep === "message") setCurrentStep("offer");
    else if (currentStep === "offer") setCurrentStep("schedule");
    else if (currentStep === "schedule") setCurrentStep("review");
    else {
      setSaving(true);
      try {
        await MarketingApi.updateCampaign(campaignId, {
          title: title.trim() || campaignName,
          body: body.trim() || campaignName,
          link: deepLink.trim() || null,
          imageUrl: imageFileName.trim() || null,
        });
        await MarketingApi.launchCampaign(campaignId);
        setFeedback("Campaign launched with anti-duplication & frequency capping.");
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Failed to launch campaign.");
      } finally {
        setSaving(false);
        setTimeout(() => setFeedback(null), 4000);
      }
    }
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
        onSaveDraft={handleSaveDraft}
        onContinue={handleContinue}
      />

      {/* 2. Visual 6-Step Progress Tracker (Figma 474:242178, 1136x50px) */}
      <CampaignProgressStepper
        currentStep={currentStep}
        onStepClick={(step) => setCurrentStep(step)}
      />

      {/* 3. Main 2-Column Authoring Layout (Figma 474:242212, 1136x575px, gap: 24px) */}
      <div className="w-full flex flex-col lg:flex-row items-start gap-6">
        {/* Left Column: Form & Details Entering (Figma 474:242213, 712px width) */}
        <CampaignMessageEditor
          channel={channel}
          onChannelChange={setChannel}
          title={title}
          onTitleChange={setTitle}
          body={body}
          onBodyChange={setBody}
          deepLink={deepLink}
          onDeepLinkChange={setDeepLink}
          imageFileName={imageFileName}
          onReplaceImage={() => {
            const newName = prompt("Enter replacement image filename:", imageFileName);
            if (newName) setImageFileName(newName);
          }}
          onInsertToken={handleInsertToken}
        />

        {/* Right Column: Live Phone Preview Mock (Figma 474:242277, 400px width) */}
        <CampaignLivePreview
          title={title}
          body={body}
          imageFileName={imageFileName}
          sampleCustomerName="Saisubbireddy"
        />
      </div>
    </div>
  );
}

