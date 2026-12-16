import { useEffect, useRef } from "react";
import { MarketingApi, type MarketingCampaignDetail } from "@/lib/api/marketing";

const POLL_MS = 4000;

/** Campaigns go out in the background; this keeps one that is being sent up to date. */
export function useSendingCampaign(
  campaign: MarketingCampaignDetail | null,
  onUpdate: (campaign: MarketingCampaignDetail) => void,
) {
  const update = useRef(onUpdate);
  useEffect(() => {
    update.current = onUpdate;
  });
  const id = campaign?.status === "SENDING" ? campaign.id : null;
  useEffect(() => {
    if (!id) return;
    let active = true;
    const timer = setInterval(() => {
      MarketingApi.getCampaign(id)
        .then((c) => {
          if (active) update.current(c);
        })
        // The next try may work; the last known state stays on screen
        .catch(() => undefined);
    }, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);
}
