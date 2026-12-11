import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { OnboardingForm } from "@/components/onboarding-form";
import { PageLoading } from "@/components/page-loading";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";

export default function OnboardingPage() {
  return (
    <main className="rumbo-page">
      <div className="rumbo-container">
        <header className="brand">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span>Rumbo</span>
        </header>
        <Suspense fallback={<PageLoading />}>
          <OnboardingContent />
        </Suspense>
      </div>
    </main>
  );
}

async function OnboardingContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.onboardingComplete) redirect("/dashboard");

  const [settings, t] = await Promise.all([
    loadAppSettings(),
    getTranslations("Onboarding"),
  ]);

  return settings.ok ? (
    <OnboardingForm enabledProviders={settings.value.enabledAIProviders} />
  ) : (
    <p className="form-error" role="alert">
      {t("settingsUnavailable")}
    </p>
  );
}
