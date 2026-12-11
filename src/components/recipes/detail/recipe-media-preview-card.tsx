"use client";

import * as React from "react";
import Image from "next/image";
import { Play, Images, ImageOff } from "lucide-react";

interface RecipeMediaPreviewCardProps {
  imageUrl: string | null;
  videoDuration?: string | null;
  photosCount?: number;
}

/**
 * Recipe Media & Training Video Card (Figma Frame 474:230114)
 * High-definition beverage visual with interactive overlay triggers
 * for barista training SOP videos and plating photography.
 */
export function RecipeMediaPreviewCard({
  imageUrl,
  videoDuration,
  photosCount = 0,
}: RecipeMediaPreviewCardProps) {
  if (!imageUrl) {
    return (
      <div className="w-full h-40 rounded-[16px] bg-surface-warm border border-border flex flex-col items-center justify-center gap-2 text-text-secondary select-none shadow-2xs">
        <ImageOff className="w-6 h-6" />
        <span className="text-caption">No photo for this recipe yet</span>
      </div>
    );
  }

  return (
    <div className="w-full h-40 rounded-[16px] relative overflow-hidden bg-surface-warm border border-border group select-none shadow-2xs">
      {/* Background Image */}
      <Image
        src={imageUrl}
        alt="Recipe preview"
        fill
        className="object-cover group-hover:scale-102 transition-transform duration-300"
        priority
      />

      {/* Subtle bottom gradient scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      {/* Overlay Action Buttons (Figma Frame 474:230115) */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
        {videoDuration ? (
          <span className="h-8 px-3 rounded-full bg-black/60 backdrop-blur-xs text-white text-caption-bold inline-flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Training video · {videoDuration}</span>
          </span>
        ) : (
          <span />
        )}

        {photosCount > 0 && (
          <span className="h-8 px-3 rounded-full bg-black/60 backdrop-blur-xs text-white text-caption-bold inline-flex items-center gap-1.5">
            <Images className="w-3.5 h-3.5" />
            <span>
              {photosCount} photo{photosCount === 1 ? "" : "s"}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
