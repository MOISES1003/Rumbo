"use client";

import { RouteError } from "@/components/route-error";

interface DashboardErrorProps {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}

export default function DashboardError({ reset }: DashboardErrorProps) {
  return <RouteError reset={reset} />;
}
