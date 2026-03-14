import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import type { ParseResumeResponse, ResumeFormat, ResumeSections } from "@/lib/types";
import { normalizeWhitespace } from "@/lib/utils";

const SUMMARY_HEADINGS = ["summary", "professional summary", "profile", "objective"];
const EXPERIENCE_HEADINGS = ["experience", "work experience", "professional experience", "employment history"];
const SKILLS_HEADINGS = ["skills", "technical skills", "core competencies", "competencies"];
const EDUCATION_HEADINGS = ["education", "academic background"];
const CERTIFICATION_HEADINGS = ["certifications", "licenses", "certificates"];

function detectFormat(fileName: string, mimeType: string): ResumeFormat | null {
  const lowerName = fileName.toLowerCase();

  if (mimeType.includes("pdf") || lowerName.endsWith(".pdf")) {
    return "pdf";
  }

  if (
    mimeType.includes("wordprocessingml") ||
    mimeType.includes("msword") ||
    lowerName.endsWith(".docx")
  ) {
    return "docx";
  }

  return null;
}

function isHeading(line: string): boolean {
  const normalized = line.trim();
  const alphaOnly = normalized.replace(/[^A-Za-z ]/g, "");

  if (!alphaOnly) {
    return false;
  }

  const isShort = alphaOnly.length <= 32;
  const mostlyUppercase = alphaOnly === alphaOnly.toUpperCase();
  const titleLike = /^[A-Z][A-Za-z/& ]+$/.test(alphaOnly);

  return isShort && (mostlyUppercase || titleLike);
}

function resolveSectionKey(heading: string): keyof Omit<ResumeSections, "rawSections"> | "other" {
  const normalized = heading.toLowerCase().replace(/[^a-z ]/g, "").trim();

  if (SUMMARY_HEADINGS.includes(normalized)) {
    return "summary";
  }

  if (EXPERIENCE_HEADINGS.includes(normalized)) {
    return "experience";
  }

  if (SKILLS_HEADINGS.includes(normalized)) {
    return "skills";
  }

  if (EDUCATION_HEADINGS.includes(normalized)) {
    return "education";
  }

  if (CERTIFICATION_HEADINGS.includes(normalized)) {
    return "certifications";
  }

  return "other";
}

function parseSections(text: string): ResumeSections {
  const lines = normalizeWhitespace(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const rawSections: Record<string, string[]> = {};
  let currentSection = "header";
  rawSections[currentSection] = [];

  for (const line of lines) {
    if (isHeading(line)) {
      currentSection = line;
      rawSections[currentSection] = rawSections[currentSection] ?? [];
      continue;
    }

    rawSections[currentSection] = rawSections[currentSection] ?? [];
    rawSections[currentSection].push(line);
  }

  const sections: ResumeSections = {
    header: rawSections.header ?? [],
    summary: "",
    experience: [],
    skills: [],
    education: [],
    certifications: [],
    other: [],
    rawSections
  };

  for (const [heading, values] of Object.entries(rawSections)) {
    if (heading === "header") {
      continue;
    }

    const key = resolveSectionKey(heading);

    if (key === "summary") {
      sections.summary = values.join(" ");
      continue;
    }

    if (key === "experience") {
      sections.experience.push(...values);
      continue;
    }

    if (key === "skills") {
      sections.skills.push(...values.join(" ").split(/[•|,]/).map((item) => item.trim()).filter(Boolean));
      continue;
    }

    if (key === "education") {
      sections.education.push(...values);
      continue;
    }

    if (key === "certifications") {
      sections.certifications.push(...values);
      continue;
    }

    sections.other.push(...values);
  }

  if (!sections.summary) {
    const firstParagraph = sections.header.slice(2).join(" ");
    sections.summary = firstParagraph;
  }

  return sections;
}

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const parsed = await pdfParse(buffer);
  return normalizeWhitespace(parsed.text ?? "");
}

async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const { value } = await mammoth.extractRawText({ buffer });
  return normalizeWhitespace(value ?? "");
}

export async function parseResumeFile(file: File): Promise<ParseResumeResponse> {
  const format = detectFormat(file.name, file.type);

  if (!format) {
    throw new Error("Unsupported file type. Upload a PDF or DOCX resume.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const text = format === "pdf" ? await extractTextFromPdf(buffer) : await extractTextFromDocx(buffer);

  if (!text) {
    throw new Error("Unable to extract text from the uploaded resume.");
  }

  const warnings: string[] = [];

  if (text.length < 200) {
    warnings.push("Very little text was extracted. Double-check that the file is text-selectable and not image-only.");
  }

  return {
    fileName: file.name,
    detectedFormat: format,
    text,
    sections: parseSections(text),
    warnings
  };
}
