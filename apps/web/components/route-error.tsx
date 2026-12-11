"use client";

import { useTranslations } from "next-intl";

interface RouteErrorProps {
  readonly reset: () => void;
}

export function RouteError({ reset }: RouteErrorProps) {
  const t = useTranslations("Common");

  return (
    <section className="form-card" role="alert">
      <p className="form-error">{t("loadFailed")}</p>
      <button className="button button-secondary" onClick={reset} type="button">
        {t("retry")}
      </button>
    </section>
  );
}
