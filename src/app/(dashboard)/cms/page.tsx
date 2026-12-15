import type { Metadata } from "next";
import { CmsStudio } from "@/components/cms/cms-studio";

export const metadata: Metadata = {
  title: "App CMS · BRUVI HQ",
  description:
    "Drag-and-drop mobile home screen builder, banners, categories, Bruvi Lab spotlight, and 1:1 mobile preview.",
};

export default function CmsPage() {
  return <CmsStudio />;
}
