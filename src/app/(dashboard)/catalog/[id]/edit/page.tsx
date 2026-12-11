"use client";

import * as React from "react";
import { ProductReviewEditor } from "@/components/catalog/edit-product/product-review-editor";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EditProductPage({ params }: PageProps) {
  const { id } = React.use(params);

  return <ProductReviewEditor productId={id} />;
}
