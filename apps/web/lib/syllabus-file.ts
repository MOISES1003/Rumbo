import mammoth from "mammoth";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export type SyllabusFileError =
  | "file-too-large"
  | "unsupported-file-type"
  | "invalid-file"
  | "empty-file"
  | "text-too-long";

type SyllabusFileResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: SyllabusFileError };

const DOCX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_EXTRACTED_TEXT_LENGTH = 60_000;

function isAllowedContentType(extension: string, contentType: string): boolean {
  if (!contentType) return true;
  const allowed: Record<string, readonly string[]> = {
    pdf: ["application/pdf"],
    docx: [DOCX_CONTENT_TYPE],
    txt: ["text/plain"],
    md: ["text/markdown", "text/plain", "text/x-markdown"],
  };
  return allowed[extension]?.includes(contentType) ?? false;
}

function isValidSignature(extension: string, bytes: Uint8Array): boolean {
  if (extension === "pdf") {
    return new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-";
  }
  if (extension === "docx") {
    return bytes[0] === 0x50 && bytes[1] === 0x4b;
  }
  return extension === "txt" || extension === "md";
}

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const document = await getDocument({ data: bytes }).promise;
  let text = "";

  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      text += `${content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")}\n`;
      if (text.length > MAX_EXTRACTED_TEXT_LENGTH) break;
    }
  } finally {
    await document.destroy();
  }
  return text;
}

export async function extractSyllabusText(
  file: File,
  maxFileSizeMb: number,
): Promise<SyllabusFileResult> {
  if (!file.name || file.name.length > 200 || file.size === 0) {
    return { ok: false, error: "empty-file" };
  }
  if (file.size > maxFileSizeMb * 1024 * 1024) {
    return { ok: false, error: "file-too-large" };
  }

  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  if (!["pdf", "docx", "txt", "md"].includes(extension)) {
    return { ok: false, error: "unsupported-file-type" };
  }
  if (!isAllowedContentType(extension, file.type)) {
    return { ok: false, error: "unsupported-file-type" };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isValidSignature(extension, bytes)) {
    return { ok: false, error: "invalid-file" };
  }

  try {
    const text =
      extension === "pdf"
        ? await extractPdfText(bytes)
        : extension === "docx"
          ? (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value
          : new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const normalized = text.trim();

    if (!normalized) return { ok: false, error: "empty-file" };
    if (normalized.length > MAX_EXTRACTED_TEXT_LENGTH) {
      return { ok: false, error: "text-too-long" };
    }

    return { ok: true, value: normalized };
  } catch {
    return { ok: false, error: "invalid-file" };
  }
}
