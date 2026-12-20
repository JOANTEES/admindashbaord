"use client";

import { useQuery } from "@tanstack/react-query";
import {
  IconMinus,
  IconTrendingDown,
  IconTrendingUp,
} from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  earningsKeys,
  fetchEarnings,
  formatGhs,
  formatGhsCompact,
  formatPct,
  MONTH_NAMES,
} from "@/lib/earnings";

function Delta({
  value,
  period,
}: {
  value: number | null | undefined;
  period: string;
}) {
  if (value === null || value === undefined) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        <IconMinus />
        No {period} data
      </Badge>
    );
  }
  const up = value >= 0;
  const Icon = up ? IconTrendingUp : IconTrendingDown;
  return (
    <Badge
      variant="outline"
      className={
        up
          ? "text-green-700 dark:text-green-400"
          : "text-red-700 dark:text-red-400"
      }
      aria-label={`${formatPct(value)} versus ${period}`}
    >
      <Icon />
      {formatPct(value)}
    </Badge>
  );
}

function Tile({
  label,
  value,
  delta,
  period,
  footnote,
}: {
  label: string;
  value: number;
  delta?: number | null;
  period?: string;
  footnote: string;
}) {
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle
          className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl"
          title={formatGhs(value)}
        >
          {formatGhsCompact(value)}
        </CardTitle>
        {period !== undefined && (
          <CardAction>
            <Delta value={delta} period={period} />
          </CardAction>
        )}
      </CardHeader>
      <CardFooter className="flex-col items-start gap-1.5 text-sm">
        <div className="text-muted-foreground">{footnote}</div>
      </CardFooter>
    </Card>
  );
}

/** Monthly + yearly earnings KPI row (paid orders only). */
export function EarningsKpis() {
  const year = new Date().getFullYear();
  const { data, isPending, isError, error } = useQuery({
    queryKey: earningsKeys.year(year),
    queryFn: () => fetchEarnings(year),
    staleTime: 60_000,
  });

  if (isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[132px] rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        Couldn&apos;t load earnings: {(error as Error)?.message ?? "unknown error"}
      </p>
    );
  }

  const k = data.kpis;
  const monthName = MONTH_NAMES[k.currentMonth - 1];
  const lastMonthName = MONTH_NAMES[(k.currentMonth + 10) % 12];

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Tile
        label={`Earnings this month (${monthName})`}
        value={k.thisMonth.earnings}
        delta={k.thisMonth.changePct}
        period="last month"
        footnote={`${k.thisMonth.orders} paid orders · ${lastMonthName}: ${formatGhs(k.lastMonth.earnings)}`}
      />
      <Tile
        label={`Earnings this year (${k.currentYear})`}
        value={k.yearToDate.earnings}
        delta={k.yearToDate.changePct}
        period={`same period ${k.currentYear - 1}`}
        footnote={`${k.yearToDate.orders} paid orders · Jan–${monthName.slice(0, 3)} ${k.currentYear - 1}: ${formatGhs(k.lastYearToDate.earnings)}`}
      />
      <Tile
        label={`Earnings last year (${k.currentYear - 1})`}
        value={k.lastYearTotal.earnings}
        footnote={`${k.lastYearTotal.orders} paid orders, full year`}
      />
      <Tile
        label="Earnings all time"
        value={k.allTime.earnings}
        footnote={`${k.allTime.orders} paid orders since launch`}
      />
    </div>
  );
}
