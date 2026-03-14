export type ResumeFormat = "pdf" | "docx";

export interface ResumeSections {
  header: string[];
  summary: string;
  experience: string[];
  skills: string[];
  education: string[];
  certifications: string[];
  other: string[];
  rawSections: Record<string, string[]>;
}

export interface ParseResumeResponse {
  fileName: string;
  detectedFormat: ResumeFormat;
  text: string;
  sections: ResumeSections;
  warnings: string[];
}

export interface ExperienceRewrite {
  original: string;
  rewritten: string;
}

export interface CustomizationResult {
  matchScore: number;
  jobKeywords: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  summaryRewrite: string;
  experienceRewrites: ExperienceRewrite[];
  skillsSuggestions: string[];
  tailoredResume: string;
  warnings: string[];
}

export interface CustomizeResumeRequest {
  resumeText: string;
  jobDescription: string;
  sections: ResumeSections;
}

export type AnthropicCustomizationResult = CustomizationResult;
