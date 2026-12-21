"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconLoader, IconTrophy } from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { earningsKeys, fetchEarnings, formatGhs, MONTH_NAMES } from "@/lib/earnings";
import type { TopProduct } from "@/lib/api";

/** Best-selling products (units sold on paid orders), this month or this year. */
export function TopProducts() {
  const year = new Date().getFullYear();
  const [range, setRange] = useState<"month" | "year">("month");
  const { data, isPending, isError, error } = useQuery({
    queryKey: earningsKeys.year(year),
    queryFn: () => fetchEarnings(year),
    staleTime: 60_000,
  });

  const items: TopProduct[] =
    (range === "month" ? data?.topProductsThisMonth : data?.report.topProducts) ?? [];
  const max = Math.max(1, ...items.map((p) => p.units));
  const label =
    range === "month" && data ? `${MONTH_NAMES[data.kpis.currentMonth - 1]} ${year}` : String(year);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <IconTrophy className="h-5 w-5" />
          Top products · {label}
        </CardTitle>
        <div className="flex gap-1" role="group" aria-label="Time range">
          <Button size="sm" variant={range === "month" ? "default" : "outline"} onClick={() => setRange("month")}>
            This month
          </Button>
          <Button size="sm" variant={range === "year" ? "default" : "outline"} onClick={() => setRange("year")}>
            This year
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <IconLoader className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load top products: {(error as Error)?.message ?? "unknown error"}
          </p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No paid sales {range === "month" ? "this month" : "this year"} yet.
          </p>
        ) : (
          <ol className="space-y-3 [--bar:#B8860B] dark:[--bar:#BF9000]">
            {items.map((p, i) => (
              <li key={`${p.productId ?? "x"}-${p.name}`} className="flex items-center gap-3">
                <span className="w-6 text-right text-sm font-semibold tabular-nums text-muted-foreground">
                  {i + 1}
                </span>
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="h-10 w-10 rounded object-cover border" loading="lazy" />
                ) : (
                  <div className="h-10 w-10 rounded border bg-muted" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-medium" title={p.name}>{p.name}</span>
                    <span className="whitespace-nowrap text-sm tabular-nums">
                      <span className="font-semibold">{p.units}</span> sold
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-2 flex-1 rounded-full bg-muted">
                      <div
                        className="h-2 rounded-full bg-[var(--bar)]"
                        style={{ width: `${(p.units / max) * 100}%` }}
                      />
                    </div>
                    <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">
                      {formatGhs(p.revenue)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Units sold on paid orders. Cancelled, refunded and unpaid orders are not counted.
        </p>
      </CardContent>
    </Card>
  );
}
