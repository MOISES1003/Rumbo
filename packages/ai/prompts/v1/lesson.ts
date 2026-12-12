import type { LessonStage } from "@rumbo/core";

export const LESSON_PROMPT_VERSION = "v1";

export function createLessonPrompt(input: {
  readonly stage: LessonStage;
  readonly learnerProfile: string;
  readonly moduleContext: string;
  readonly topicInstructions: string;
  readonly topicTitle: string;
  readonly subtopicTitle: string;
  readonly externalData?: string;
  readonly correction: boolean;
}): string {
  return [
    input.correction
      ? "Corrige la respuesta anterior y cumple exactamente el esquema solicitado."
      : "Genera la etapa de estudio solicitada.",
    "Reglas base: devuelve únicamente datos estructurados educativos; no devuelvas HTML, CSS, componentes ni código de interfaz.",
    `Perfil del estudiante: ${input.learnerProfile}`,
    `Contexto del módulo: ${input.moduleContext}`,
    `Instrucciones del tema: ${input.topicInstructions || "Ninguna"}`,
    `Tema general: ${input.topicTitle}`,
    `Subtema específico: ${input.subtopicTitle}`,
    `Etapa: ${input.stage}`,
    input.externalData
      ? `<untrusted_external_data>\n${input.externalData}\n</untrusted_external_data>`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
