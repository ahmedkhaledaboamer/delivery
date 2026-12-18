import { lazy, Suspense, type ComponentProps } from "react";
import { Skeleton } from "@/components/ui/feedback";
import type * as Charts from "./TrendChart";

/**
 * TrendChart / ColumnChart without making the page wait for Recharts (the biggest library, ~125 KB gzip).
 * The download starts as soon as a page that imports this file loads, in parallel with the page itself,
 * so headers, KPIs and tables show first and each chart replaces a skeleton of its own height.
 * Pages import charts from here, not from ./TrendChart.
 */
const charts = import("./TrendChart");
charts.catch(() => {}); // a failed download surfaces where a chart renders (route error state)

const LazyTrendChart = lazy(() => charts.then((m) => ({ default: m.TrendChart })));
const LazyColumnChart = lazy(() => charts.then((m) => ({ default: m.ColumnChart })));

// Default heights below match ./TrendChart's (importing them from there would load Recharts up front).
function ChartSkeleton({ height }: { height: number }) {
  return (
    <div style={{ height }}>
      <Skeleton className="h-full w-full" />
    </div>
  );
}

export function TrendChart(props: ComponentProps<typeof Charts.TrendChart>) {
  return (
    <Suspense fallback={<ChartSkeleton height={props.height ?? 260} />}>
      <LazyTrendChart {...props} />
    </Suspense>
  );
}

export function ColumnChart(props: ComponentProps<typeof Charts.ColumnChart>) {
  return (
    <Suspense fallback={<ChartSkeleton height={props.height ?? 220} />}>
      <LazyColumnChart {...props} />
    </Suspense>
  );
}
