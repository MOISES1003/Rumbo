import type { LearnerProfile } from "./learner-profile";

export type LearningContextSegment =
  | { readonly source: "profile"; readonly value: LearnerProfile }
  | { readonly source: "module"; readonly value: string }
  | { readonly source: "topic"; readonly value: string };

export interface LearningContextInput {
  readonly profile: LearnerProfile;
  readonly moduleContext?: string;
  readonly topicInstructions?: string;
}

export function buildLearningContext(
  input: LearningContextInput,
): LearningContextSegment[] {
  const segments: LearningContextSegment[] = [
    { source: "profile", value: input.profile },
  ];
  const moduleContext = input.moduleContext?.trim();
  const topicInstructions = input.topicInstructions?.trim();

  if (moduleContext) {
    segments.push({ source: "module", value: moduleContext });
  }
  if (topicInstructions) {
    segments.push({ source: "topic", value: topicInstructions });
  }

  return segments;
}
