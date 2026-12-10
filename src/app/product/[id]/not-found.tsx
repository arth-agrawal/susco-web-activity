import { EmptyState } from "@/components/experience/shared";
export default function ProductNotFound() {
  return (
    <div className="wrap page-section">
      <EmptyState
        title="This product isn’t in our collection yet."
        description="It may have been renamed or removed from the catalogue. Search for it, or browse a category you’re curious about."
      />
    </div>
  );
}
