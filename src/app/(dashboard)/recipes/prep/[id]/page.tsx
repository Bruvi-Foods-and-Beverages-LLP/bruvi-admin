"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { PrepDetailView } from "@/components/recipes/prep/prep-detail-view";
import { getPrepDetailById } from "@/components/recipes/prep/types";

export default function PrepRecipeDetailPage() {
  const params = useParams();
  const id = (params?.id as string) || "prep-salted-cream";
  const data = React.useMemo(() => getPrepDetailById(id), [id]);

  return <PrepDetailView data={data} />;
}
