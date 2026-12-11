"use client";

import { useTranslations } from "next-intl";

export function PageLoading() {
  const t = useTranslations("Common");

  return (
    <div className="form-card" aria-busy="true">
      <p className="form-description" role="status">
        {t("loading")}
      </p>
    </div>
  );
}
