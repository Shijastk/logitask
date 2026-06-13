import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from "@/shared/ui";
import { cn } from "@/shared/lib/utils";

interface ChartCardProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  /** Fixed plotting height so loading/loaded states don't shift layout. */
  height?: number;
  className?: string;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  description,
  action,
  isLoading,
  isError,
  isEmpty,
  emptyMessage = "No data for this period yet.",
  onRetry,
  height = 288,
  className,
  children,
}: ChartCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex-1">
        <div style={{ height }}>
          {isLoading ? (
            <Skeleton className="size-full rounded-lg" />
          ) : isError ? (
            <ErrorState
              className="h-full"
              description="We couldn't load this chart."
              onRetry={onRetry}
            />
          ) : isEmpty ? (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
              {emptyMessage}
            </div>
          ) : (
            children
          )}
        </div>
      </CardContent>
    </Card>
  );
}
