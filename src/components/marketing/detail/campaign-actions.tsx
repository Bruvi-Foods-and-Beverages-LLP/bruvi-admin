"use client";

import React, { useState } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { MarketingApi, type MarketingCampaignDetail } from "@/lib/api/marketing";

interface CampaignActionsProps {
  campaign: MarketingCampaignDetail;
  saving: boolean;
  onSave: () => void;
  /** Saves the open edits and sends; rejects with the reason when it did not go out. */
  onSend: () => Promise<void>;
  onChanged: (campaign: MarketingCampaignDetail) => void;
  onDeleted: () => void;
}

type Action = "send" | "cancel" | "delete";

const secondary =
  "h-9 px-4 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] leading-[20px] font-bold hover:bg-gray-50 flex items-center justify-center transition-colors shadow-2xs cursor-pointer font-manrope disabled:opacity-50";

/** What can still be done with a campaign, by status. Sending, cancelling and deleting ask first. */
export function CampaignActions({ campaign, saving, onSave, onSend, onChanged, onDeleted }: CampaignActionsProps) {
  const [confirming, setConfirming] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { status, isAlwaysOn } = campaign;
  const unsent = status === "DRAFT" || status === "SCHEDULED" || status === "FAILED";
  const sending = status === "SENDING";
  const stops = isAlwaysOn || sending;
  const canCancel = status === "SCHEDULED" || sending;
  const canDelete = status === "DRAFT" || status === "FAILED" || status === "CANCELLED";
  const canSend = unsent && !(isAlwaysOn && status === "SCHEDULED");

  const dialogs: Record<Action, { title: string; description: string; confirm: string; busy: string; run: () => Promise<void> }> = {
    send: {
      title: isAlwaysOn ? "Start this campaign?" : "Send this campaign now?",
      description: `Audience: ${campaign.audienceLabel} · ${campaign.metrics.targeted.toLocaleString("en-IN")} customers. Messages cannot be called back.${
        isAlwaysOn ? " Customers who qualify later get it too, once each, until you stop it." : ""
      }`,
      confirm: isAlwaysOn ? "Yes, start it" : "Yes, send it",
      busy: isAlwaysOn ? "Starting…" : "Sending…",
      run: onSend,
    },
    cancel: {
      title: stops ? "Stop this campaign?" : "Cancel this campaign?",
      description: stops
        ? "No more customers will be messaged. Messages already sent stay with customers."
        : "It will not be sent. This cannot be undone.",
      confirm: stops ? "Yes, stop it" : "Yes, cancel it",
      busy: stops ? "Stopping…" : "Cancelling…",
      run: async () => onChanged(await MarketingApi.cancelCampaign(campaign.id)),
    },
    delete: {
      title: `Delete "${campaign.name}"?`,
      description: "The campaign is removed for everyone. This cannot be undone.",
      confirm: "Yes, delete it",
      busy: "Deleting…",
      run: async () => {
        await MarketingApi.deleteCampaign(campaign.id);
        onDeleted();
      },
    },
  };
  const dialog = confirming && dialogs[confirming];

  const ask = (action: Action) => {
    setError(null);
    setConfirming(action);
  };

  const confirm = async () => {
    if (!dialog) return;
    setBusy(true);
    setError(null);
    try {
      await dialog.run();
      setConfirming(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {canDelete && (
        <button type="button" disabled={saving} onClick={() => ask("delete")} className={`${secondary} text-[#c0352b]`}>
          Delete
        </button>
      )}
      {canCancel && (
        <button type="button" disabled={saving} onClick={() => ask("cancel")} className={`${secondary} text-[#c0352b]`}>
          {isAlwaysOn ? "Stop campaign" : sending ? "Stop sending" : "Cancel campaign"}
        </button>
      )}
      {unsent && (
        <button type="button" disabled={saving} onClick={onSave} className={`${secondary} text-[#0f2340]`}>
          {saving ? "Saving..." : "Save changes"}
        </button>
      )}
      {canSend && (
        <button
          type="button"
          disabled={saving}
          onClick={() => ask("send")}
          className="h-9 px-4 rounded-[12px] bg-[#1c3a66] hover:bg-[#0f2340] text-white text-[14px] leading-[20px] font-bold flex items-center justify-center transition-colors shadow-2xs cursor-pointer font-manrope disabled:opacity-50"
        >
          {isAlwaysOn ? "Start campaign" : "Send now"}
        </button>
      )}

      {dialog && (
        <ConfirmationDialog
          title={dialog.title}
          description={dialog.description}
          confirmLabel={dialog.confirm}
          busyLabel={dialog.busy}
          busy={busy}
          error={error}
          onConfirm={() => void confirm()}
          onCancel={() => setConfirming(null)}
        />
      )}
    </div>
  );
}
