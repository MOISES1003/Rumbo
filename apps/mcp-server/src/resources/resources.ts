import { mcpContainer } from "../container";

export async function listResources(userId: string) {
  const result = await mcpContainer.studyModules().listByUserId(userId, false);
  if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
  const resources = result.value.flatMap((module) => [
    { uri: `rumbo://modules/${module.id}/syllabus`, name: `Temario: ${module.title}`, mimeType: "text/markdown" },
    { uri: `rumbo://modules/${module.id}/notes`, name: `Apuntes: ${module.title}`, mimeType: "text/markdown" },
  ]);
  resources.push({ uri: "rumbo://profile", name: "Perfil de aprendizaje de Rumbo", mimeType: "application/json" });
  return { resources };
}

export async function readResource(uri: string, userId: string) {
  if (uri === "rumbo://profile") {
    const result = await mcpContainer.profile().getByUserId(userId);
    const profile = result.ok ? result.value : null;
    return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(profile ?? {}, null, 2) }] };
  }

  const syllabusMatch = uri.match(/^rumbo:\/\/modules\/(.+)\/syllabus$/);
  if (syllabusMatch) {
    const moduleId = syllabusMatch[1]!;
    const result = await mcpContainer.topics().getTopicTreeForUser(userId, moduleId);
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
    let md = "# Temario del Módulo\n\n";
    for (const root of result.value) {
      md += `### ${root.title} (${root.status})\n`;
      for (const child of root.children) {
        md += `- ${child.title} [${child.status}]\n`;
      }
      md += "\n";
    }
    return { contents: [{ uri, mimeType: "text/markdown", text: md }] };
  }

  const notesMatch = uri.match(/^rumbo:\/\/modules\/(.+)\/notes$/);
  if (notesMatch) {
    const moduleId = notesMatch[1]!;
    const treeResult = await mcpContainer.topics().getTopicTreeForUser(userId, moduleId);
    if (!treeResult.ok) throw new Error(`${treeResult.error.code}: ${treeResult.error.message}`);
    let md = "# Apuntes Acumulados del Módulo\n\n";
    const topics = treeResult.value.flatMap((root) => [root, ...root.children]);
    for (const topic of topics) {
      const stageResult = await mcpContainer.lessons().getStageForUser(userId, topic.id, "notes");
      const content = stageResult.ok ? stageResult.value?.latestVersion?.content : null;
      if (content && "summary" in content) {
        md += `## ${topic.title}\n${content.summary || ""}\n\n`;
      }
    }
    return { contents: [{ uri, mimeType: "text/markdown", text: md }] };
  }

  throw new Error(`Resource not found: ${uri}`);
}
