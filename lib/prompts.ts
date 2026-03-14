import type { ResumeSections } from "@/lib/types";

export function buildCustomizationPrompt(input: {
  resumeText: string;
  jobDescription: string;
  sections: ResumeSections;
}): string {
  const compactSections = {
    header: input.sections.header,
    summary: input.sections.summary,
    experience: input.sections.experience,
    skills: input.sections.skills,
    education: input.sections.education,
    certifications: input.sections.certifications,
    other: input.sections.other
  };

  const schema = {
    matchScore: 0,
    jobKeywords: ["keyword"],
    matchedKeywords: ["keyword"],
    missingKeywords: ["keyword"],
    summaryRewrite: "One short paragraph",
    experienceRewrites: [
      {
        original: "Original bullet",
        rewritten: "Rewritten bullet"
      }
    ],
    skillsSuggestions: ["Suggestion only if accurate"],
    tailoredResume: "Full tailored resume in plain text",
    warnings: ["Any truthfulness or ambiguity warning"]
  };

  return `
You are an expert resume strategist.

Your job is to tailor the candidate's resume to the job description while preserving truthfulness.

Non-negotiable rules:
- Never invent experience, metrics, dates, tools, certifications, education, employers, titles, or skills.
- Only rewrite using information present in the resume text.
- You may reorder, clarify, condense, and emphasize existing facts.
- If the job description mentions a skill that does not appear in the resume, it can be listed as missing but must not be inserted into rewritten experience as though the candidate has it.
- If a requested enhancement cannot be supported by the resume, add a warning.
- Respond with strict JSON only and no markdown fences.

Return this exact shape:
${JSON.stringify(schema, null, 2)}

Candidate resume text:
"""
${input.resumeText}
"""

Parsed resume sections:
${JSON.stringify(compactSections, null, 2)}

Job description:
"""
${input.jobDescription}
"""
`.trim();
}
