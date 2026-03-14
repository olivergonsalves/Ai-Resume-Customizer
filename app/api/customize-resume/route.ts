import { NextResponse } from "next/server";
import { requestCustomization } from "@/lib/anthropic";
import type { CustomizeResumeRequest } from "@/lib/types";
import { validateAndNormalizeCustomization } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CustomizeResumeRequest>;

    if (!body.resumeText || !body.jobDescription || !body.sections) {
      return NextResponse.json(
        { error: "resumeText, jobDescription, and sections are required." },
        { status: 400 }
      );
    }

    const aiResult = await requestCustomization({
      resumeText: body.resumeText,
      jobDescription: body.jobDescription,
      sections: body.sections
    });

    const normalized = validateAndNormalizeCustomization({
      resumeText: body.resumeText,
      jobDescription: body.jobDescription,
      sections: body.sections,
      result: aiResult
    });

    return NextResponse.json(normalized);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to customize resume.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
