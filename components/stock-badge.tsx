import Link from "next/link";
import { Badge } from "@/components/ui/badge";

// At or below this, a product is flagged as running low.
export const LOW_STOCK = 5;

/**
 * Total stock across a product's sizes/colours (what the website shows),
 * linking to the page where it is edited.
 */
export function StockBadge({
  productId,
  totalStock,
  variantCount,
}: {
  productId: string | number;
  totalStock?: number;
  variantCount?: number;
}) {
  // Older backend that doesn't send stock: show nothing rather than a wrong 0.
  if (totalStock === undefined) return null;

  const [label, tone] =
    variantCount === 0
      ? ["No sizes added", "bg-gray-100 text-gray-700 border-gray-300"]
      : totalStock === 0
        ? ["Out of stock", "bg-red-50 text-red-700 border-red-200"]
        : totalStock <= LOW_STOCK
          ? [`Low stock: ${totalStock}`, "bg-amber-50 text-amber-800 border-amber-200"]
          : [`In stock: ${totalStock}`, "bg-green-50 text-green-700 border-green-200"];

  return (
    <Link
      href={`/products/${productId}/variants`}
      title="Edit stock & sizes"
    >
      <Badge variant="outline" className={`text-xs hover:opacity-80 ${tone}`}>
        {label}
      </Badge>
    </Link>
  );
}
