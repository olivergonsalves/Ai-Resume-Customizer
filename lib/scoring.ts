import { clamp, uniqueCaseInsensitive } from "@/lib/utils";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "with",
  "you",
  "your",
  "will",
  "this",
  "our",
  "we",
  "are",
  "have",
  "has",
  "using",
  "used",
  "into",
  "their",
  "they",
  "them",
  "can",
  "ability",
  "about",
  "within",
  "across"
]);

const TECH_PRIORITY = [
  "sql",
  "python",
  "javascript",
  "typescript",
  "react",
  "next.js",
  "node.js",
  "aws",
  "azure",
  "gcp",
  "docker",
  "kubernetes",
  "salesforce",
  "tableau",
  "power bi",
  "jira",
  "figma",
  "git",
  "graphql",
  "rest api",
  "machine learning",
  "ai",
  "product management",
  "agile",
  "scrum"
];

function normalizeToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/^[^a-z0-9+#./-]+|[^a-z0-9+#./-]+$/g, "")
    .trim();
}

function buildNgrams(tokens: string[]): string[] {
  const ngrams: string[] = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const unigram = tokens[index];
    const bigram = `${tokens[index] ?? ""} ${tokens[index + 1] ?? ""}`.trim();
    const trigram = `${tokens[index] ?? ""} ${tokens[index + 1] ?? ""} ${tokens[index + 2] ?? ""}`.trim();

    if (unigram) {
      ngrams.push(unigram);
    }

    if (bigram.split(" ").length === 2) {
      ngrams.push(bigram);
    }

    if (trigram.split(" ").length === 3) {
      ngrams.push(trigram);
    }
  }

  return ngrams;
}

export function extractKeywords(text: string, limit = 24): string[] {
  const tokens = text
    .split(/[\s,;:()|/]+/)
    .map(normalizeToken)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

  const frequencies = new Map<string, number>();
  const ngrams = buildNgrams(tokens);

  for (const phrase of ngrams) {
    const words = phrase.split(" ");

    if (words.some((word) => STOP_WORDS.has(word)) || phrase.length < 3) {
      continue;
    }

    frequencies.set(phrase, (frequencies.get(phrase) ?? 0) + 1);
  }

  for (const phrase of TECH_PRIORITY) {
    if (text.toLowerCase().includes(phrase)) {
      frequencies.set(phrase, (frequencies.get(phrase) ?? 0) + 3);
    }
  }

  return uniqueCaseInsensitive(
    [...frequencies.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].length - right[0].length)
      .map(([keyword]) => keyword)
      .filter((keyword) => keyword.length > 2)
      .slice(0, limit)
  );
}

export function computeAtsScore(jobKeywords: string[], resumeText: string): {
  matchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
} {
  const normalizedResume = resumeText.toLowerCase();
  const matchedKeywords = uniqueCaseInsensitive(
    jobKeywords.filter((keyword) => normalizedResume.includes(keyword.toLowerCase()))
  );
  const missingKeywords = uniqueCaseInsensitive(
    jobKeywords.filter((keyword) => !normalizedResume.includes(keyword.toLowerCase()))
  );

  const rawScore = jobKeywords.length === 0 ? 0 : (matchedKeywords.length / jobKeywords.length) * 100;

  return {
    matchScore: Math.round(clamp(rawScore, 0, 100)),
    matchedKeywords,
    missingKeywords
  };
}
