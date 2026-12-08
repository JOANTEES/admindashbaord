// Monthly sales export for the Reports page. The backend has no export
// endpoint, so this pages through GET /orders/admin for the month and builds
// a CSV in the browser.

import { apiClient } from "@/lib/api";
import { downloadCsv, type CsvCell } from "@/lib/csv";

interface AdminOrder {
  orderNumber: string;
  createdAt: string;
  status: string;
  paymentMethod: string | null;
  paymentStatus: string | null;
  deliveryMethod: string | null;
  deliveryZoneName: string | null;
  pickupLocationName: string | null;
  itemsCount: number | null;
  customerEmail: string | null;
  totals: {
    subtotal: number;
    taxAmount: number;
    shippingFee: number;
    totalAmount: number;
  };
}

const PAGE_SIZE = 200;
const MAX_PAGES = 50; // 10,000 orders: far above a month's volume

// `count` in the response is the number of orders on this page, not the
// total, so keep going until a page comes back short.
async function fetchOrders(startDate: string, endDate: string) {
  const orders: AdminOrder[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const params = new URLSearchParams({
      startDate,
      endDate,
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    const response = await apiClient.get<{ orders?: AdminOrder[] }>(
      `/orders/admin?${params}`
    );
    if (response.error) throw new Error(response.error);
    const batch = response.data?.orders ?? [];
    orders.push(...batch);
    if (batch.length < PAGE_SIZE) return orders;
  }
  throw new Error("Too many orders to export in one file. Try a shorter range.");
}

const money = (value: unknown) => Math.round(Number(value || 0) * 100) / 100;
const label = (value: string | null | undefined) =>
  value ? value.replace(/_/g, " ") : "";

/**
 * Downloads all orders placed in the given month ("YYYY-MM") as a CSV.
 * Returns how many orders were exported.
 */
export async function exportMonthlySales(month: string): Promise<number> {
  const [year, monthIndex] = month.split("-").map(Number);
  const start = new Date(year, monthIndex - 1, 1);
  const end = new Date(year, monthIndex, 1); // first moment of next month
  end.setMilliseconds(-1);

  const orders = await fetchOrders(start.toISOString(), end.toISOString());
  orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const header: CsvCell[] = [
    "Order Number",
    "Date",
    "Status",
    "Payment Method",
    "Payment Status",
    "Delivery Method",
    "Delivery Zone / Pickup",
    "Items",
    "Subtotal",
    "Tax",
    "Shipping",
    "Total",
    "Customer Email",
  ];
  const sum = { subtotal: 0, tax: 0, shipping: 0, total: 0, items: 0 };
  const rows: CsvCell[][] = orders.map((order) => {
    const t = order.totals ?? ({} as AdminOrder["totals"]);
    sum.subtotal += money(t.subtotal);
    sum.tax += money(t.taxAmount);
    sum.shipping += money(t.shippingFee);
    sum.total += money(t.totalAmount);
    sum.items += Number(order.itemsCount || 0);
    return [
      order.orderNumber,
      new Date(order.createdAt).toLocaleString("en-GB"),
      label(order.status),
      label(order.paymentMethod),
      label(order.paymentStatus),
      label(order.deliveryMethod),
      order.deliveryZoneName || order.pickupLocationName || "",
      order.itemsCount ?? "",
      money(t.subtotal),
      money(t.taxAmount),
      money(t.shippingFee),
      money(t.totalAmount),
      order.customerEmail ?? "",
    ];
  });

  const monthName = start.toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
  });
  downloadCsv(`sales-${month}.csv`, [
    [`Sales report: ${monthName}`],
    [`${orders.length} order${orders.length === 1 ? "" : "s"}`],
    [],
    header,
    ...rows,
    [],
    [
      "TOTAL",
      "",
      "",
      "",
      "",
      "",
      "",
      sum.items,
      money(sum.subtotal),
      money(sum.tax),
      money(sum.shipping),
      money(sum.total),
      "",
    ],
  ]);
  return orders.length;
}
