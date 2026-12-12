"use client";

import { buildLearningContext, type LearnerProfile } from "@rumbo/core";
import { useTranslations } from "next-intl";

interface LearnerProfilePreviewProps {
  readonly profile: LearnerProfile;
}

export function LearnerProfilePreview({ profile }: LearnerProfilePreviewProps) {
  const t = useTranslations("Onboarding");
  const context = buildLearningContext({ profile });

  return (
    <fieldset className="form-fieldset">
      <legend className="form-legend">{t("profilePreview")}</legend>
      {context.map((segment) => {
        if (segment.source !== "profile") return null;

        const level =
          segment.value.level === "beginner"
            ? t("levels.beginner")
            : segment.value.level === "intermediate"
              ? t("levels.intermediate")
              : segment.value.level === "advanced"
                ? t("levels.advanced")
                : segment.value.level;
        const language =
          segment.value.language === "es"
            ? t("languages.es")
            : segment.value.language === "en"
              ? t("languages.en")
              : segment.value.language;

        return (
          <dl key={segment.source}>
            <dt>{t("goal")}</dt>
            <dd>{segment.value.goal || t("notProvided")}</dd>
            <dt>{t("workContext")}</dt>
            <dd>{segment.value.workContext || t("notProvided")}</dd>
            <dt>{t("level")}</dt>
            <dd>{level}</dd>
            <dt>{t("language")}</dt>
            <dd>{language}</dd>
            <dt>{t("detail")}</dt>
            <dd>
              {segment.value.style.detail === "concise"
                ? t("concise")
                : t("detailed")}
            </dd>
            <dt>{t("manyExamples")}</dt>
            <dd>
              {segment.value.style.manyExamples ? t("enabled") : t("disabled")}
            </dd>
            <dt>{t("tone")}</dt>
            <dd>{segment.value.style.tone || t("notProvided")}</dd>
            <dt>{t("customRules")}</dt>
            <dd>
              {segment.value.customRules.length > 0
                ? segment.value.customRules.join("; ")
                : t("notProvided")}
            </dd>
            <dt>{t("exerciseCount")}</dt>
            <dd>{segment.value.practiceExerciseCount}</dd>
          </dl>
        );
      })}
    </fieldset>
  );
}
