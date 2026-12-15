import { mcpContainer } from "../container";

export const promptDefinitions = [
  {
    name: "study_session",
    description: "Guíame en una sesión de estudio basada en mi perfil de aprendizaje.",
    arguments: [{ name: "moduleId", description: "ID del módulo a estudiar", required: true }],
  },
  {
    name: "weekly_review",
    description: "Resume lo que avancé y dónde fallé recientemente.",
    arguments: [],
  },
];

function textMessage(text: string) {
  return { messages: [{ role: "user" as const, content: { type: "text" as const, text } }] };
}

export async function getPrompt(name: string, args: Record<string, string> | undefined, userId: string) {
  if (name === "study_session") {
    const moduleId = args?.moduleId ?? "";
    const profileResult = await mcpContainer.profile().getByUserId(userId);
    const moduleResult = await mcpContainer.studyModules().getForUser(userId, moduleId);
    const profile = profileResult.ok ? profileResult.value : null;
    const moduleTitle = moduleResult.ok ? moduleResult.value.title : moduleId;
    return textMessage(
      `Actúa como tutor experto en Rumbo. Mi perfil de aprendizaje es: ${JSON.stringify(profile)}. Ayúdame a estudiar el módulo "${moduleTitle}" guiándome paso a paso por sus temas pendientes.`,
    );
  }

  if (name === "weekly_review") {
    const profileResult = await mcpContainer.profile().getByUserId(userId);
    const attemptsResult = await mcpContainer.evaluations().recentForUser(userId, 10);
    const profile = profileResult.ok ? profileResult.value : null;
    const attempts = attemptsResult.ok ? attemptsResult.value : [];
    return textMessage(
      `Revisa mi progreso de estudio reciente. Mi perfil es: ${JSON.stringify(profile)}. Mis últimos intentos de evaluación son: ${JSON.stringify(attempts)}. Dame un resumen motivador de mis avances y refuerza los conceptos débiles.`,
    );
  }

  throw new Error(`Prompt not found: ${name}`);
}
