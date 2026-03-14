import Anthropic from "@anthropic-ai/sdk";
import type { AnthropicCustomizationResult, CustomizeResumeRequest } from "@/lib/types";
import { buildCustomizationPrompt } from "@/lib/prompts";

function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error("Missing ANTHROPIC_API_KEY. Add it to your .env.local file.");
  }

  return new Anthropic({ apiKey });
}

function extractTextContent(content: Anthropic.Messages.Message["content"]): string {
  return content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

function extractJsonObject(payload: string): string {
  const trimmed = payload.trim().replace(/^```json\s*|```$/g, "");
  const start = trimmed.indexOf("{");

  if (start === -1) {
    return trimmed;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < trimmed.length; index += 1) {
    const char = trimmed[index];

    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }

      if (char === "\\") {
        escaped = true;
        continue;
      }

      if (char === "\"") {
        inString = false;
      }

      continue;
    }

    if (char === "\"") {
      inString = true;
      continue;
    }

    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;

      if (depth === 0) {
        return trimmed.slice(start, index + 1);
      }
    }
  }

  return trimmed.slice(start);
}

function repairJson(candidate: string): string {
  const normalized = candidate.replace(/[“”]/g, "\"").replace(/[‘’]/g, "'");
  let result = "";
  let inString = false;
  let escaped = false;

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index];

    if (inString) {
      if (escaped) {
        result += char;
        escaped = false;
        continue;
      }

      if (char === "\\") {
        result += char;
        escaped = true;
        continue;
      }

      if (char === "\n") {
        result += "\\n";
        continue;
      }

      if (char === "\r") {
        result += "\\r";
        continue;
      }

      if (char === "\t") {
        result += "\\t";
        continue;
      }

      if (char === "\"") {
        const remainder = normalized.slice(index + 1);
        const nextNonWhitespace = remainder.match(/\S/)?.[0];

        if (nextNonWhitespace && ![",", ":", "}", "]"].includes(nextNonWhitespace)) {
          result += "\\\"";
          continue;
        }

        inString = false;
        result += char;
        continue;
      }

      result += char;
      continue;
    }

    if (char === "\"") {
      inString = true;
    }

    result += char;
  }

  return result.replace(/,\s*([}\]])/g, "$1");
}

function parseStrictJson(payload: string): AnthropicCustomizationResult {
  const extracted = extractJsonObject(payload);

  try {
    return JSON.parse(extracted) as AnthropicCustomizationResult;
  } catch {
    return JSON.parse(repairJson(extracted)) as AnthropicCustomizationResult;
  }
}

export async function requestCustomization(
  input: CustomizeResumeRequest
): Promise<AnthropicCustomizationResult> {
  const client = getAnthropicClient();
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";
  const prompt = buildCustomizationPrompt(input);

  const response = await client.messages.create({
    model,
    temperature: 0.2,
    max_tokens: 4096,
    system:
      "You tailor resumes with extreme caution. Truthfulness is more important than optimization. Output strict JSON only.",
    messages: [
      {
        role: "user",
        content: prompt
      }
    ]
  });

  if (response.stop_reason === "max_tokens") {
    throw new Error(
      "The AI response was truncated before it finished. Try again, or shorten the pasted job description if it is unusually long."
    );
  }

  const text = extractTextContent(response.content);
  return parseStrictJson(text);
}
