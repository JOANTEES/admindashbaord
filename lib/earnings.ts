// Earnings: fetching, formatting and downloadable reports (CSV + PDF).
// "Earnings" = money received: fully paid orders count their total, part-paid
// orders count what has been paid; cancelled/refunded orders are excluded.

import { apiClient, type EarningsData } from "@/lib/api";
import { downloadCsv, type CsvCell } from "@/lib/csv";

export const earningsKeys = {
  all: ["earnings"] as const,
  year: (year: number) => [...earningsKeys.all, year] as const,
};

export async function fetchEarnings(year: number): Promise<EarningsData> {
  const response = await apiClient.getEarnings(year);
  if (response.error) throw new Error(response.error);
  if (!response.data?.data) {
    throw new Error(response.data?.message || "Failed to load earnings");
  }
  return response.data.data;
}

const ghs = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  minimumFractionDigits: 2,
});
export const formatGhs = (value: number) => ghs.format(value || 0);

const compactGhs = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  notation: "compact",
  maximumFractionDigits: 1,
});
/** ₵1,284.00 below 10k, ₵12.9K / ₵4.2M above, so tiles never overflow. */
export const formatGhsCompact = (value: number) =>
  Math.abs(value) >= 10_000 ? compactGhs.format(value) : formatGhs(value);

export const formatPct = (value: number | null | undefined) =>
  value === null || value === undefined
    ? "—"
    : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const money = (v: number) => Math.round((v || 0) * 100) / 100;

// ---- CSV -------------------------------------------------------------------

export function downloadEarningsCsv(data: EarningsData): void {
  const { report, yearly } = data;
  const y = report.year;
  const rows: CsvCell[][] = [
    [`JOANTEE ANNUAL SALES REPORT ${y}`],
    [`Generated ${new Date(data.generatedAt).toLocaleString("en-GH")}`],
    ["Earnings = paid orders (part-paid orders count the amount paid); cancelled and refunded orders excluded. Amounts in GHS."],
    [],
    ["Month", `Earnings ${y}`, "Paid orders", "Average order", `Earnings ${y - 1}`, "Change vs last year (%)"],
    ...report.monthly.map((m) => [
      MONTH_NAMES[m.month - 1],
      money(m.earnings),
      m.orders,
      money(m.averageOrderValue),
      money(m.previousYearEarnings),
      m.changePct ?? "",
    ]),
    [
      "Total",
      money(report.total.earnings),
      report.total.orders,
      money(report.total.averageOrderValue),
      money(report.total.previousYearEarnings),
      report.total.changePct ?? "",
    ],
    [],
    ["Year", "Earnings", "Paid orders", "Average order", "Change vs previous year (%)"],
    ...yearly.map((r) => [
      r.year,
      money(r.earnings),
      r.orders,
      money(r.averageOrderValue),
      r.changePct ?? "",
    ]),
    [],
    [`Top products ${y}`, "Units sold", "Orders", "Revenue"],
    ...(report.topProducts ?? []).map((p) => [p.name, p.units, p.orders, money(p.revenue)]),
  ];
  downloadCsv(`JOANTEE-ANNUAL-SALES-REPORT-${y}.csv`, rows);
}

// ---- PDF -------------------------------------------------------------------

// jsPDF's built-in fonts have no "₵" glyph, so the PDF writes "GHS 1,234.00".
const pdfMoney = (v: number) =>
  `GHS ${(v || 0).toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export async function downloadEarningsPdf(data: EarningsData): Promise<void> {
  // Loaded on demand so the PDF library isn't in every page's bundle.
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const { report, yearly, kpis } = data;
  const y = report.year;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const left = 40;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(`JOANTEE ANNUAL SALES REPORT ${y}`, left, 50);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(
    `Generated ${new Date(data.generatedAt).toLocaleString("en-GH")}. Earnings = paid orders (part-paid count the amount paid); cancelled/refunded excluded.`,
    left,
    66,
    { maxWidth: 515 }
  );
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 88,
    head: [["Summary", "Earnings", "Paid orders", "Change"]],
    body: [
      [`Year ${y}`, pdfMoney(report.total.earnings), String(report.total.orders), `${formatPct(report.total.changePct)} vs ${y - 1}`],
      [`This month (${MONTH_NAMES[kpis.currentMonth - 1]} ${kpis.currentYear})`, pdfMoney(kpis.thisMonth.earnings), String(kpis.thisMonth.orders), `${formatPct(kpis.thisMonth.changePct)} vs last month`],
      [`Year to date ${kpis.currentYear}`, pdfMoney(kpis.yearToDate.earnings), String(kpis.yearToDate.orders), `${formatPct(kpis.yearToDate.changePct)} vs same period ${kpis.currentYear - 1}`],
      ["All time", pdfMoney(kpis.allTime.earnings), String(kpis.allTime.orders), ""],
    ],
    theme: "grid",
    headStyles: { fillColor: [33, 33, 33] },
    styles: { fontSize: 9 },
  });

  autoTable(doc, {
    head: [["Month", `Earnings ${y}`, "Orders", "Avg order", `Earnings ${y - 1}`, "Change"]],
    body: report.monthly.map((m) => [
      MONTH_NAMES[m.month - 1],
      pdfMoney(m.earnings),
      String(m.orders),
      pdfMoney(m.averageOrderValue),
      pdfMoney(m.previousYearEarnings),
      formatPct(m.changePct),
    ]),
    foot: [[
      "Total",
      pdfMoney(report.total.earnings),
      String(report.total.orders),
      pdfMoney(report.total.averageOrderValue),
      pdfMoney(report.total.previousYearEarnings),
      formatPct(report.total.changePct),
    ]],
    theme: "striped",
    headStyles: { fillColor: [33, 33, 33] },
    footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: "bold" },
    styles: { fontSize: 9, halign: "right" },
    columnStyles: { 0: { halign: "left" } },
  });

  if (report.topProducts?.length) {
    autoTable(doc, {
      head: [[`Top products ${y}`, "Units sold", "Orders", "Revenue"]],
      body: report.topProducts.map((p, i) => [
        `${i + 1}. ${p.name}`,
        String(p.units),
        String(p.orders),
        pdfMoney(p.revenue),
      ]),
      theme: "striped",
      headStyles: { fillColor: [33, 33, 33] },
      styles: { fontSize: 9, halign: "right" },
      columnStyles: { 0: { halign: "left" } },
    });
  }

  if (yearly.length > 0) {
    autoTable(doc, {
      head: [["Year", "Earnings", "Orders", "Avg order", "Change vs previous year"]],
      body: yearly.map((r) => [
        String(r.year),
        pdfMoney(r.earnings),
        String(r.orders),
        pdfMoney(r.averageOrderValue),
        formatPct(r.changePct),
      ]),
      theme: "striped",
      headStyles: { fillColor: [33, 33, 33] },
      styles: { fontSize: 9, halign: "right" },
      columnStyles: { 0: { halign: "left" } },
    });
  }

  doc.save(`JOANTEE-ANNUAL-SALES-REPORT-${y}.pdf`);
}
