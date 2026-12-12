import { describe, expect, it } from "vitest";
import { extractSyllabusText } from "./syllabus-file";

function createPdfFixture(): string {
  const content = "BT /F1 12 Tf 10 100 Td (Topic extracted from PDF) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

describe("extractSyllabusText", () => {
  it("extracts UTF-8 text files without interpreting their contents", async () => {
    const file = new File(["Tema 1\nSubtema 1.1"], "temario.txt", {
      type: "text/plain",
    });

    await expect(extractSyllabusText(file, 5)).resolves.toEqual({
      ok: true,
      value: "Tema 1\nSubtema 1.1",
    });
  });

  it("rejects oversized files before extracting them", async () => {
    const file = new File(["12345"], "temario.txt", {
      type: "text/plain",
    });

    await expect(extractSyllabusText(file, 0)).resolves.toEqual({
      ok: false,
      error: "file-too-large",
    });
  });

  it("checks PDF signatures rather than trusting only the extension", async () => {
    const file = new File(["not a PDF"], "temario.pdf", {
      type: "application/pdf",
    });
    await expect(extractSyllabusText(file, 5)).resolves.toEqual({
      ok: false,
      error: "invalid-file",
    });
  });

  it("extracts text from a valid PDF without returning HTML", async () => {
    const file = new File([createPdfFixture()], "temario.pdf", {
      type: "application/pdf",
    });

    await expect(extractSyllabusText(file, 5)).resolves.toEqual({
      ok: true,
      value: "Topic extracted from PDF",
    });
  });

  it("rejects unsupported extensions", async () => {
    const file = new File(["content"], "temario.html", {
      type: "text/html",
    });

    await expect(extractSyllabusText(file, 5)).resolves.toEqual({
      ok: false,
      error: "unsupported-file-type",
    });
  });

  it("rejects extracted text over the configured safety limit", async () => {
    const file = new File(["x".repeat(60_001)], "temario.txt", {
      type: "text/plain",
    });

    await expect(extractSyllabusText(file, 5)).resolves.toEqual({
      ok: false,
      error: "text-too-long",
    });
  });
});
