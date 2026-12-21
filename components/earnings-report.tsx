"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconLoader,
  IconReportMoney,
} from "@tabler/icons-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  downloadEarningsCsv,
  downloadEarningsPdf,
  earningsKeys,
  fetchEarnings,
  formatGhs,
  formatGhsCompact,
  formatPct,
  MONTH_NAMES,
} from "@/lib/earnings";
import type { EarningsMonth } from "@/lib/api";

function MonthTooltip({
  active,
  payload,
  year,
}: {
  active?: boolean;
  payload?: Array<{ payload: EarningsMonth }>;
  year: number;
}) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-md">
      <div className="font-medium">
        {MONTH_NAMES[m.month - 1]} {year}
      </div>
      <div className="tabular-nums">{formatGhs(m.earnings)}</div>
      <div className="text-muted-foreground">
        {m.orders} paid orders · {formatPct(m.changePct)} vs {year - 1}
      </div>
    </div>
  );
}

/** Reports page: pick a year, see monthly earnings, download CSV or PDF. */
export function EarningsReport() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [downloading, setDownloading] = useState<"csv" | "pdf" | null>(null);

  const { data, isPending, isError, error } = useQuery({
    queryKey: earningsKeys.year(year),
    queryFn: () => fetchEarnings(year),
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });

  // Years with orders, plus the current year, newest first.
  const years = Array.from(
    new Set([currentYear, ...(data?.yearly.map((y) => y.year) ?? [])])
  ).sort((a, b) => b - a);

  const download = async (kind: "csv" | "pdf") => {
    if (!data) return;
    setDownloading(kind);
    try {
      if (kind === "csv") downloadEarningsCsv(data);
      else await downloadEarningsPdf(data);
      toast.success(`JOANTEE ANNUAL SALES REPORT ${data.report.year} downloaded`);
    } catch (err) {
      toast.error(
        `Couldn't create the report: ${err instanceof Error ? err.message : "unknown error"}`
      );
    } finally {
      setDownloading(null);
    }
  };

  const report = data?.report;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <IconReportMoney className="h-5 w-5" />
          JOANTEE ANNUAL SALES REPORT {year}
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-[110px]" aria-label="Report year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void download("csv")}
            disabled={!data || downloading !== null}
          >
            {downloading === "csv" ? (
              <IconLoader className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <IconFileSpreadsheet className="h-4 w-4 mr-2" />
            )}
            Download CSV
          </Button>
          <Button
            size="sm"
            onClick={() => void download("pdf")}
            disabled={!data || downloading !== null}
          >
            {downloading === "pdf" ? (
              <IconLoader className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <IconFileTypePdf className="h-4 w-4 mr-2" />
            )}
            Download PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {isPending ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <IconLoader className="h-4 w-4 animate-spin" /> Loading earnings…
          </div>
        ) : isError || !report ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load earnings: {(error as Error)?.message ?? "unknown error"}
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <div className="text-sm text-muted-foreground">Earnings {report.year}</div>
                <div className="text-2xl font-semibold tabular-nums" title={formatGhs(report.total.earnings)}>
                  {formatGhsCompact(report.total.earnings)}
                </div>
                <div className="text-sm text-muted-foreground">
                  {formatPct(report.total.changePct)} vs {report.year - 1} ({formatGhs(report.total.previousYearEarnings)})
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Paid orders</div>
                <div className="text-2xl font-semibold tabular-nums">{report.total.orders}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Average order</div>
                <div className="text-2xl font-semibold tabular-nums">
                  {formatGhs(report.total.averageOrderValue)}
                </div>
              </div>
            </div>

            {/* One series, so no legend; the table below is the table view. */}
            <div
              className="h-64 [--bar:#B8860B] dark:[--bar:#BF9000]"
              role="img"
              aria-label={`Monthly earnings for ${report.year}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.monthly} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barCategoryGap={4}>
                  <CartesianGrid vertical={false} strokeOpacity={0.15} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    width={70}
                    tickFormatter={(v: number) => formatGhsCompact(v)}
                  />
                  <Tooltip
                    cursor={{ fillOpacity: 0.08 }}
                    content={<MonthTooltip year={report.year} />}
                  />
                  <Bar dataKey="earnings" fill="var(--bar)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2 text-left font-medium">Month</th>
                    <th className="py-2 text-right font-medium">Earnings</th>
                    <th className="py-2 text-right font-medium">Paid orders</th>
                    <th className="py-2 text-right font-medium">Avg order</th>
                    <th className="py-2 text-right font-medium">{report.year - 1}</th>
                    <th className="py-2 text-right font-medium">Change</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {report.monthly.map((m) => (
                    <tr key={m.month} className="border-b last:border-0">
                      <td className="py-2">{MONTH_NAMES[m.month - 1]}</td>
                      <td className="py-2 text-right">{formatGhs(m.earnings)}</td>
                      <td className="py-2 text-right">{m.orders}</td>
                      <td className="py-2 text-right">{formatGhs(m.averageOrderValue)}</td>
                      <td className="py-2 text-right text-muted-foreground">
                        {formatGhs(m.previousYearEarnings)}
                      </td>
                      <td className="py-2 text-right">{formatPct(m.changePct)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t font-semibold tabular-nums">
                    <td className="py-2">Total</td>
                    <td className="py-2 text-right">{formatGhs(report.total.earnings)}</td>
                    <td className="py-2 text-right">{report.total.orders}</td>
                    <td className="py-2 text-right">{formatGhs(report.total.averageOrderValue)}</td>
                    <td className="py-2 text-right">{formatGhs(report.total.previousYearEarnings)}</td>
                    <td className="py-2 text-right">{formatPct(report.total.changePct)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              Earnings count paid orders (part-paid orders count the amount paid so far). Cancelled and refunded orders are excluded.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
