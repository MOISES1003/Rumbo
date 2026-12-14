import mammoth from "mammoth";
import { extractText } from "unpdf";

export const MAX_SYLLABUS_BYTES = 5 * 1024 * 1024;
export const MAX_EXTRACTED_CHARACTERS = 60_000;
const supportedExtensions = new Set([".pdf", ".docx", ".txt", ".md"]);

function extension(name: string): string { return name.slice(name.lastIndexOf(".")).toLowerCase(); }

export async function extractSyllabusText(file: File): Promise<string> {
  if (file.size > MAX_SYLLABUS_BYTES) throw new Error("FILE_TOO_LARGE");
  const fileExtension = extension(file.name);
  if (!supportedExtensions.has(fileExtension)) throw new Error("FILE_TYPE_UNSUPPORTED");
  const buffer = Buffer.from(await file.arrayBuffer());
  let text: string;
  if (fileExtension === ".pdf") {
    const extracted = await extractText(buffer, { mergePages: true });
    text = extracted.text;
  } else if (fileExtension === ".docx") {
    text = (await mammoth.extractRawText({ buffer })).value;
  } else {
    text = buffer.toString("utf8");
  }
  const normalized = text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
  if (!normalized) throw new Error("TEXT_EMPTY");
  if (normalized.length > MAX_EXTRACTED_CHARACTERS) throw new Error("TEXT_TOO_LARGE");
  return normalized;
}

export function proposalItemsFromText(text: string, title: string, mode: "full" | "quick" | "syllabus"): string[] {
  const headings = text.split("\n").map((line) => line.replace(/^\s*(?:#{1,6}|[-*•]|\d+[.)])\s*/, "").trim()).filter((line) => line.length >= 3 && line.length <= 200);
  const unique = [...new Set(headings)].slice(0, mode === "quick" ? 3 : 12);
  if (mode === "quick") return unique.length ? unique : [`Conceptos esenciales de ${title}`];
  const fallback = [`Fundamentos de ${title}`, `Conceptos clave de ${title}`, `Aplicación práctica de ${title}`];
  return [...unique, ...fallback].slice(0, 12);
}
