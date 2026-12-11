"use client";

import * as React from "react";
import { ProductEditor } from "@/components/catalog/product-editor/product-editor";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default function NewProductPage({ searchParams }: PageProps) {
  const { duplicate, draft } = React.use(searchParams);
  const duplicateFromId = typeof duplicate === "string" ? duplicate : undefined;
  const draftId = typeof draft === "string" ? draft : undefined;

  return (
    <ProductEditor
      mode={draftId ? "edit" : "create"}
      productId={draftId}
      duplicateFromId={duplicateFromId}
      isDraftResume={Boolean(draftId)}
    />
  );
}
