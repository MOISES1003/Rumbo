"use client";

import { useEffect, useState } from "react";
import type { LearnerProfile, LearnerProfileRecord } from "@rumbo/core/client";
import messages from "../../../messages/es.json";
import { useProfile, useSaveProfile } from "../hooks/use-profile";
import { ProfileForm, type ProfileFormValues } from "./profile-form";

const emptyForm: ProfileFormValues = {
  goal: "",
  workContext: "",
  level: "beginner",
  language: "es",
  detailLevel: "detailed",
  examples: true,
  tone: "friendly",
  customRules: "",
  practiceCount: 5,
};

function toFormValues(profile: LearnerProfileRecord): ProfileFormValues {
  return {
    goal: profile.goal,
    workContext: profile.workContext,
    level: profile.level,
    language: profile.language,
    detailLevel: profile.style.detailLevel,
    examples: profile.style.examples,
    tone: profile.style.tone,
    customRules: profile.customRules.join("\n"),
    practiceCount: profile.practiceCount,
  };
}

function toProfileInput(form: ProfileFormValues): LearnerProfile {
  return {
    goal: form.goal,
    workContext: form.workContext,
    level: form.level,
    language: form.language,
    style: { detailLevel: form.detailLevel, examples: form.examples, tone: form.tone },
    customRules: form.customRules.split("\n").map((rule) => rule.trim()).filter(Boolean),
    practiceCount: form.practiceCount,
  };
}

/** Container for M2: profile query/mutation state; the form stays presentational. */
export function ProfileScreen({ initialProfile }: { initialProfile?: LearnerProfileRecord }) {
  const { data: profile, isLoading, error: queryError } = useProfile(initialProfile);
  const saveProfile = useSaveProfile();
  const [feedback, setFeedback] = useState<string>();
  const [saveError, setSaveError] = useState<string>();

  useEffect(() => {
    if (queryError?.message === "UNAUTHENTICATED") window.location.assign("/login");
  }, [queryError]);

  if (isLoading && !profile) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <p className="text-text-muted">{messages.auth.common.loading}</p>
      </main>
    );
  }

  return (
    <ProfileForm
      key={profile ? String(profile.updatedAt) : "new"}
      initialValues={profile ? toFormValues(profile) : emptyForm}
      isSaving={saveProfile.isPending}
      errorText={saveError ?? (queryError && queryError.message !== "UNAUTHENTICATED" ? messages.profile.loadError : undefined)}
      feedbackText={feedback}
      onSubmit={(values) => {
        setFeedback(undefined);
        setSaveError(undefined);
        saveProfile.mutate(toProfileInput(values), {
          onSuccess: () => setFeedback(messages.profile.saved),
          onError: (error) => {
            if (error.message === "UNAUTHENTICATED") window.location.assign("/login");
            else setSaveError(messages.profile.saveError);
          },
        });
      }}
    />
  );
}
