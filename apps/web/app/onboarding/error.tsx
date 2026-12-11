"use client";

import { RouteError } from "@/components/route-error";

interface OnboardingErrorProps {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}

export default function OnboardingError({ reset }: OnboardingErrorProps) {
  return <RouteError reset={reset} />;
}
