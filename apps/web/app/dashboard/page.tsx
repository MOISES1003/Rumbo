import { learnerProfileSchema } from "@rumbo/core";
import { db } from "@rumbo/db";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CredentialManager } from "@/components/credential-manager";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { LearnerProfileForm } from "@/components/learner-profile-form";
import { PageLoading } from "@/components/page-loading";
import { SignOutButton } from "@/components/sign-out-button";
import { StudyModuleWorkspace } from "@/components/study-module-workspace";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";

export default function DashboardPage() {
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
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (!user.onboardingComplete) redirect("/onboarding");

  const [t, settings, profileRecord] = await Promise.all([
    getTranslations("Dashboard"),
    loadAppSettings(),
    db.learnerProfile.findUnique({
      where: { userId: user.id },
      select: {
        goal: true,
        workContext: true,
        level: true,
        language: true,
        style: true,
        customRules: true,
        practiceExerciseCount: true,
      },
    }),
  ]);
  const profile = profileRecord
    ? learnerProfileSchema.safeParse(profileRecord)
    : null;

  return (
    <>
      <section className="form-card" aria-labelledby="dashboard-title">
        <p className="eyebrow">{t("welcome")}</p>
        <h1 className="form-title" id="dashboard-title">
          {t("title", { name: user.name })}
        </h1>
        <p className="form-description">
          {user.aiEnabled ? t("aiEnabled") : t("exploreMode")}
        </p>
        <div className="form-actions">
          <SignOutButton />
          <DeleteAccountButton />
        </div>
      </section>
      {profile?.success ? (
        <LearnerProfileForm initialProfile={profile.data} />
      ) : (
        <p className="form-error" role="alert">
          {t("profileLoadFailed")}
        </p>
      )}
      {settings.ok ? (
        <StudyModuleWorkspace
          enabledProviders={settings.value.enabledAIProviders}
          enabledTopicModes={settings.value.enabledTopicModes}
          maximumActiveModules={settings.value.activeModulesPerUser}
        />
      ) : (
        <p className="form-error" role="alert">
          {t("settingsUnavailable")}
        </p>
      )}
      {settings.ok ? (
        <CredentialManager
          enabledProviders={settings.value.enabledAIProviders}
        />
      ) : (
        <p className="form-error" role="alert">
          {t("settingsUnavailable")}
        </p>
      )}
    </>
  );
}
