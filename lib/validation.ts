import type { CustomizationResult, ExperienceRewrite, ResumeSections } from "@/lib/types";
import { computeAtsScore, extractKeywords } from "@/lib/scoring";
import { normalizeWhitespace, uniqueCaseInsensitive } from "@/lib/utils";

const IGNORED_TERMS = new Set([
  "led",
  "built",
  "created",
  "improved",
  "managed",
  "delivered",
  "supported",
  "collaborated",
  "team",
  "teams",
  "customer",
  "customers",
  "business",
  "product",
  "products",
  "operations",
  "strategy",
  "process",
  "processes",
  "stakeholders",
  "cross-functional",
  "analysis",
  "analytics",
  "reporting"
]);

const KNOWN_TECH_TERMS = new Set([
  "aws",
  "azure",
  "gcp",
  "sql",
  "python",
  "java",
  "javascript",
  "typescript",
  "react",
  "next.js",
  "node.js",
  "docker",
  "kubernetes",
  "tableau",
  "power bi",
  "excel",
  "salesforce",
  "hubspot",
  "figma",
  "photoshop",
  "graphql",
  "rest",
  "rest api",
  "jira",
  "confluence",
  "snowflake"
]);

function collectSourceTerms(sourceText: string): Set<string> {
  const matches = sourceText.match(/[A-Za-z0-9+#./-]{2,}/g) ?? [];
  return new Set(matches.map((term) => term.toLowerCase()));
}

function collectRiskyTerms(candidateText: string): string[] {
  const terms = candidateText.match(/[A-Za-z0-9+#./-]{2,}/g) ?? [];

  return uniqueCaseInsensitive(
    terms
      .map((term) => term.toLowerCase())
      .filter((term) => {
        if (IGNORED_TERMS.has(term)) {
          return false;
        }

        const hasNumber = /\d/.test(term);
        const isAllCaps = /^[A-Z0-9]{2,}$/.test(term);
        const isKnownTool = KNOWN_TECH_TERMS.has(term);
        const hasSymbol = /[+#./-]/.test(term);

        return hasNumber || isAllCaps || isKnownTool || hasSymbol;
      })
  );
}

function findUnsupportedTerms(sourceText: string, candidateText: string): string[] {
  const sourceTerms = collectSourceTerms(sourceText);
  const riskyTerms = collectRiskyTerms(candidateText);

  return riskyTerms.filter((term) => !sourceTerms.has(term.toLowerCase()));
}

function sanitizeExperienceRewrites(
  sourceText: string,
  rewrites: ExperienceRewrite[],
  warnings: string[]
): ExperienceRewrite[] {
  return rewrites.map((entry) => {
    const unsupported = findUnsupportedTerms(sourceText, entry.rewritten);

    if (unsupported.length > 0) {
      warnings.push(
        `Reverted one experience rewrite because it introduced unsupported terms: ${unsupported.join(", ")}.`
      );

      return {
        original: entry.original,
        rewritten: entry.original
      };
    }

    return entry;
  });
}

function buildTailoredResume(
  sections: ResumeSections,
  summaryRewrite: string,
  experienceRewrites: ExperienceRewrite[],
  skillsSuggestions: string[]
): string {
  const lines: string[] = [];

  if (sections.header.length > 0) {
    lines.push(...sections.header, "");
  }

  if (summaryRewrite) {
    lines.push("SUMMARY", summaryRewrite, "");
  }

  if (experienceRewrites.length > 0) {
    lines.push("EXPERIENCE", ...experienceRewrites.map((entry) => `- ${entry.rewritten}`), "");
  } else if (sections.experience.length > 0) {
    lines.push("EXPERIENCE", ...sections.experience.map((item) => `- ${item}`), "");
  }

  if (sections.skills.length > 0 || skillsSuggestions.length > 0) {
    lines.push("SKILLS");
    const mergedSkills = uniqueCaseInsensitive([
      ...sections.skills,
      ...skillsSuggestions.filter((skill) => /^add /i.test(skill) === false)
    ]);
    lines.push(mergedSkills.join(", "), "");
  }

  if (sections.education.length > 0) {
    lines.push("EDUCATION", ...sections.education, "");
  }

  if (sections.certifications.length > 0) {
    lines.push("CERTIFICATIONS", ...sections.certifications, "");
  }

  if (sections.other.length > 0) {
    lines.push(...sections.other, "");
  }

  return normalizeWhitespace(lines.join("\n"));
}

export function validateAndNormalizeCustomization(input: {
  resumeText: string;
  jobDescription: string;
  sections: ResumeSections;
  result: CustomizationResult;
}): CustomizationResult {
  const warnings = [...(input.result.warnings ?? [])];
  const jobKeywords =
    input.result.jobKeywords.length > 0 ? uniqueCaseInsensitive(input.result.jobKeywords) : extractKeywords(input.jobDescription);
  const localScore = computeAtsScore(jobKeywords, input.resumeText);

  let summaryRewrite = normalizeWhitespace(input.result.summaryRewrite ?? "");
  const summaryUnsupported = findUnsupportedTerms(input.resumeText, summaryRewrite);

  if (summaryUnsupported.length > 0) {
    warnings.push(
      `Reverted summary rewrite because it introduced unsupported terms: ${summaryUnsupported.join(", ")}.`
    );
    summaryRewrite = input.sections.summary || "";
  }

  const experienceRewrites = sanitizeExperienceRewrites(
    input.resumeText,
    input.result.experienceRewrites ?? [],
    warnings
  );

  const matchedKeywords = uniqueCaseInsensitive(
    input.result.matchedKeywords.length > 0 ? input.result.matchedKeywords : localScore.matchedKeywords
  );
  const missingKeywords = uniqueCaseInsensitive(
    input.result.missingKeywords.length > 0 ? input.result.missingKeywords : localScore.missingKeywords
  );
  const skillsSuggestions = uniqueCaseInsensitive(input.result.skillsSuggestions ?? []).map((suggestion) =>
    normalizeWhitespace(suggestion)
  );
  const tailoredResume = buildTailoredResume(input.sections, summaryRewrite, experienceRewrites, skillsSuggestions);

  return {
    matchScore: input.result.matchScore > 0 ? input.result.matchScore : localScore.matchScore,
    jobKeywords,
    matchedKeywords,
    missingKeywords,
    summaryRewrite,
    experienceRewrites,
    skillsSuggestions,
    tailoredResume,
    warnings: uniqueCaseInsensitive(warnings)
  };
}
