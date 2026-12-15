import type { LessonStage } from "@rumbo/core";

export const LESSON_PROMPT_VERSION = "v1";

export const STAGE_INSTRUCTIONS: Record<LessonStage, string> = {
  notes: "Genera los apuntes del tema: título, puntos clave, secciones con Markdown por subtema y un resumen final.",
  reading: "Genera una lectura de profundización en Markdown, con glosario de términos y temas sugeridos para seguir.",
  exercises: "Genera ejercicios variados con enunciado, opciones cuando apliquen, respuesta esperada, pista, explicación, dificultad y concepto.",
  review: "Genera preguntas de repaso con respuesta y explicación breve.",
  final_quiz: "Genera el cuestionario final del tema con preguntas, opciones cuando apliquen, respuesta esperada, explicación y concepto.",
};

export interface LessonPromptInput {
  stage: LessonStage;
  topicTitle: string;
  moduleTitle: string | null;
  profileJson: string;
  language: string;
  focus?: string[];
}

export interface BuiltLessonPrompt {
  system: string;
  prompt: string;
  promptVersion: string;
}

/**
 * Lesson prompt v1. Order is contractual (spec M6 / AGENTS §8):
 * base rules -> learner profile -> module context -> stage instructions.
 */
export function buildLessonPromptV1(input: LessonPromptInput): BuiltLessonPrompt {
  const focusText = input.focus?.length ? ` Enfoca el refuerzo en estos conceptos fallados: ${input.focus.join(", ")}.` : "";
  const system = [
    `Reglas base: devuelve únicamente JSON válido, sin texto adicional, respetando exactamente el esquema pedido. Idioma de salida: ${input.language}.`,
    `Perfil de aprendizaje del usuario: ${input.profileJson}.`,
    `Contexto del módulo: ${input.moduleTitle ?? ""}.`,
    `Instrucciones de la etapa ${input.stage}: ${STAGE_INSTRUCTIONS[input.stage]}`,
  ].join("\n");
  const prompt = `Genera el contenido de la etapa "${input.stage}" para el tema "${input.topicTitle}"${input.moduleTitle ? ` del módulo "${input.moduleTitle}"` : ""}.${focusText}`;
  return { system, prompt, promptVersion: LESSON_PROMPT_VERSION };
}
