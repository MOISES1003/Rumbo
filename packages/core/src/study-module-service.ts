import type { Result } from "./index";
import type { StudyModuleInput } from "./study-module";

export interface StudyModuleCreationRepository<T> {
  createWithinActiveLimit(
    userId: string,
    input: StudyModuleInput,
    maximumActiveModules: number,
  ): Promise<T | null>;
}

export interface StudyModuleCreationError {
  readonly code: "module-limit-reached";
}

export async function createStudyModule<T>(
  repository: StudyModuleCreationRepository<T>,
  userId: string,
  input: StudyModuleInput,
  maximumActiveModules: number,
): Promise<Result<T, StudyModuleCreationError>> {
  const module = await repository.createWithinActiveLimit(
    userId,
    input,
    maximumActiveModules,
  );
  if (!module) {
    return { ok: false, error: { code: "module-limit-reached" } };
  }
  return { ok: true, value: module };
}
