"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { EditPrepView } from "@/components/recipes/prep/edit-prep-view";
import { getPrepDetailById } from "@/components/recipes/prep/types";

export default function EditPrepRecipePage() {
  const params = useParams();
  const id = (params?.id as string) || "prep-salted-cream";
  const data = React.useMemo(() => getPrepDetailById(id), [id]);

  return <EditPrepView initialData={data} />;
}
