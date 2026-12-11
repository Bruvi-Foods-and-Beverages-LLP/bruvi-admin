import { CustomerDetailSkeleton } from "@/components/customers/detail/customer-detail-skeleton";

export default function CustomerDetailLoading() {
  return (
    <div className="w-full flex flex-col gap-6 pb-10">
      <CustomerDetailSkeleton />
    </div>
  );
}

