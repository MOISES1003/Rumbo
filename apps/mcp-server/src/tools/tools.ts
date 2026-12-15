import { evaluationKindSchema, moduleInputSchema, type Result } from "@rumbo/core";
import { z } from "zod";
import { mcpContainer } from "../container";
import { assertWritesEnabled } from "../context";

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: { type: "object"; properties: Record<string, unknown>; required: string[] };
  write?: boolean;
}

/** Tool catalog (names and JSON schemas preserved from the original server). */
export const toolDefinitions: ToolDefinition[] = [
  {
    name: "list_modules",
    description: "Lista los módulos de estudio activos del usuario con su progreso general y conteo de temas.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "get_module",
    description: "Obtiene el detalle completo y los temas principales de un módulo de estudio específico por su ID.",
    inputSchema: {
      type: "object",
      properties: { moduleId: { type: "string", description: "ID del módulo de estudio" } },
      required: ["moduleId"],
    },
  },
  {
    name: "get_topic_tree",
    description: "Obtiene el árbol completo de temas y subtemas con sus estados actuales (locked, available, in_progress, completed).",
    inputSchema: {
      type: "object",
      properties: { moduleId: { type: "string", description: "ID del módulo de estudio" } },
      required: ["moduleId"],
    },
  },
  {
    name: "get_lesson",
    description: "Obtiene el contenido guardado de una etapa específica de lección (notes, reading, exercises, review, final_quiz) para un tema.",
    inputSchema: {
      type: "object",
      properties: {
        topicId: { type: "string", description: "ID del tema específico" },
        stage: { type: "string", enum: ["notes", "reading", "exercises", "review", "final_quiz"], description: "Etapa de la lección" },
      },
      required: ["topicId", "stage"],
    },
  },
  {
    name: "get_progress_summary",
    description: "Obtiene un resumen general del avance del estudiante y conceptos débiles registrados en evaluaciones.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "create_study_module",
    description: "(Escritura) Crea un nuevo módulo de estudio para el usuario.",
    write: true,
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Título del módulo" },
        description: { type: "string", description: "Descripción del módulo" },
        objective: { type: "string", description: "Objetivo de aprendizaje" },
        icon: { type: "string", enum: ["book-open", "code", "briefcase", "languages", "calculator", "flask", "palette"] },
        color: { type: "string", enum: ["violet", "blue", "green", "orange", "pink", "slate"] },
      },
      required: ["title", "icon", "color"],
    },
  },
  {
    name: "add_topic_from_outline",
    description: "(Escritura) Agrega un tema y sus subtemas a un módulo a partir de un esquema dado.",
    write: true,
    inputSchema: {
      type: "object",
      properties: {
        moduleId: { type: "string", description: "ID del módulo" },
        title: { type: "string", description: "Título principal del tema" },
        items: { type: "array", items: { type: "string" }, description: "Lista de subtemas" },
        level: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
      },
      required: ["moduleId", "title", "items"],
    },
  },
  {
    name: "record_quiz_result",
    description: "(Escritura) Registra un intento de evaluación o cuestionario para un tema.",
    write: true,
    inputSchema: {
      type: "object",
      properties: {
        topicId: { type: "string", description: "ID del tema" },
        kind: { type: "string", enum: ["practice", "quiz"] },
        score: { type: "number", description: "Puntuación de 0 a 100" },
        passed: { type: "boolean" },
        passScore: { type: "number" },
        failedConcepts: { type: "array", items: { type: "string" } },
      },
      required: ["topicId", "kind", "score", "passed"],
    },
  },
  {
    name: "export_topic_notes",
    description: "Devuelve los apuntes y contenido de un tema en formato Markdown.",
    inputSchema: {
      type: "object",
      properties: { topicId: { type: "string", description: "ID del tema" } },
      required: ["topicId"],
    },
  },
];

/** Unwraps a core Result into a thrown, model-readable error (MCP §13). */
function unwrap<T>(result: Result<T, string>): T {
  if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
  return result.value;
}

function textContent(value: unknown) {
  return { content: [{ type: "text" as const, text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] };
}

export async function callTool(name: string, args: Record<string, unknown> | undefined, userId: string) {
  const services = mcpContainer;

  if (name === "list_modules") {
    return textContent(unwrap(await services.studyModules().listByUserId(userId, false)));
  }

  if (name === "get_module") {
    const parsed = z.object({ moduleId: z.string() }).parse(args);
    const module = unwrap(await services.studyModules().getForUser(userId, parsed.moduleId));
    const topics = unwrap(await services.topics().getTopicTreeForUser(userId, parsed.moduleId));
    return textContent({ module, topics });
  }

  if (name === "get_topic_tree") {
    const parsed = z.object({ moduleId: z.string() }).parse(args);
    return textContent(unwrap(await services.topics().getTopicTreeForUser(userId, parsed.moduleId)));
  }

  if (name === "get_lesson") {
    const parsed = z.object({ topicId: z.string(), stage: z.string() }).parse(args);
    const result = await services.lessons().getStageForUser(userId, parsed.topicId, parsed.stage);
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
    return textContent(result.value);
  }

  if (name === "get_progress_summary") {
    const modules = unwrap(await services.studyModules().listByUserId(userId, false));
    const recentAttempts = unwrap(await services.evaluations().recentForUser(userId, 20));
    const weakConcepts = Array.from(new Set(recentAttempts.flatMap((attempt) => attempt.failedConcepts)));
    return textContent({ activeModulesCount: modules.length, recentAttempts, weakConcepts });
  }

  if (name === "create_study_module") {
    assertWritesEnabled();
    const parsed = moduleInputSchema.parse(args);
    return textContent(unwrap(await services.studyModules().createForUser(userId, parsed)));
  }

  if (name === "add_topic_from_outline") {
    assertWritesEnabled();
    const parsed = z
      .object({
        moduleId: z.string(),
        title: z.string(),
        items: z.array(z.string()),
        level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
      })
      .parse(args);
    const draft = unwrap(
      await services.topics().createDraftForUser(userId, {
        moduleId: parsed.moduleId,
        mode: "full",
        level: parsed.level,
        title: parsed.title,
        items: parsed.items,
      }),
    );
    return textContent(unwrap(await services.topics().confirmDraftForUser(userId, draft.id, draft.proposal)));
  }

  if (name === "record_quiz_result") {
    assertWritesEnabled();
    const parsed = z
      .object({
        topicId: z.string(),
        kind: evaluationKindSchema,
        score: z.number(),
        passed: z.boolean(),
        passScore: z.number().optional().default(70),
        failedConcepts: z.array(z.string()).optional().default([]),
      })
      .parse(args);
    return textContent(unwrap(await services.evaluations().recordAttemptForUser(userId, parsed)));
  }

  if (name === "export_topic_notes") {
    const parsed = z.object({ topicId: z.string() }).parse(args);
    const topic = unwrap(await services.topics().getForUser(userId, parsed.topicId));
    const notesResult = await services.lessons().getStageForUser(userId, parsed.topicId, "notes");
    if (!notesResult.ok) throw new Error(`${notesResult.error.code}: ${notesResult.error.message}`);
    const readingResult = await services.lessons().getStageForUser(userId, parsed.topicId, "reading");
    if (!readingResult.ok) throw new Error(`${readingResult.error.code}: ${readingResult.error.message}`);

    let md = `# ${topic.title}\n\n`;
    const notes = notesResult.value?.latestVersion?.content;
    if (notes && "summary" in notes) {
      md += `## Apuntes\n${notes.summary || ""}\n\n`;
      md += `### Puntos clave\n${notes.keyPoints.map((point) => `- ${point}`).join("\n")}\n\n`;
    }
    const reading = readingResult.value?.latestVersion?.content;
    if (reading && "markdown" in reading) {
      md += `## Lectura\n${reading.markdown}\n\n`;
    }
    return textContent(md);
  }

  throw new Error(`Unknown tool: ${name}`);
}
