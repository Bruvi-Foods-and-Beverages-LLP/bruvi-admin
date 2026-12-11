"use client";

import * as React from "react";
import { ProductEditor } from "@/components/catalog/product-editor/product-editor";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default function EditProductDetailsPage({ params, searchParams }: PageProps) {
  const { id } = React.use(params);
  const { returnTo } = React.use(searchParams);
  const safeReturnTo =
    typeof returnTo === "string" && returnTo.startsWith("/") ? returnTo : `/catalog/${id}/edit`;

  return (
    <ProductEditor
      mode="edit"
      productId={id}
      returnTo={safeReturnTo}
      hideTabs
    />
  );
}
