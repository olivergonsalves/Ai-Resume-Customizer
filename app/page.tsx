"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { KeywordBadges } from "@/components/keyword-badges";
import { LoadingSpinner } from "@/components/loading-spinner";
import { ResumePane } from "@/components/resume-pane";
import { StatCard } from "@/components/stat-card";
import type { CustomizationResult, ParseResumeResponse } from "@/lib/types";
import { downloadTextFile } from "@/lib/utils";

function getErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }

  return fallback;
}

async function copyToClipboard(content: string): Promise<void> {
  await navigator.clipboard.writeText(content);
}

export default function HomePage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [parsedResume, setParsedResume] = useState<ParseResumeResponse | null>(null);
  const [customized, setCustomized] = useState<CustomizationResult | null>(null);
  const [parseError, setParseError] = useState("");
  const [customizeError, setCustomizeError] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isCustomizing, setIsCustomizing] = useState(false);

  const combinedWarnings = useMemo(() => {
    return [...(parsedResume?.warnings ?? []), ...(customized?.warnings ?? [])];
  }, [customized?.warnings, parsedResume?.warnings]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setResumeFile(file);
    setParsedResume(null);
    setCustomized(null);
    setParseError("");
    setCustomizeError("");

    if (!file) {
      return;
    }

    setIsParsing(true);

    try {
      const formData = new FormData();
      formData.append("resume", file);

      const response = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData
      });
      const data = (await response.json()) as ParseResumeResponse | { error: string };

      if (!response.ok || "error" in data) {
        throw new Error(getErrorMessage(data, "Unable to parse resume."));
      }

      setParsedResume(data);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "Unable to parse resume.");
    } finally {
      setIsParsing(false);
    }
  }

  async function handleCustomize() {
    if (!parsedResume || !jobDescription.trim()) {
      setCustomizeError("Upload a resume and paste a job description to continue.");
      return;
    }

    setCustomizeError("");
    setIsCustomizing(true);

    try {
      const response = await fetch("/api/customize-resume", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          resumeText: parsedResume.text,
          jobDescription,
          sections: parsedResume.sections
        })
      });
      const data = (await response.json()) as CustomizationResult | { error: string };

      if (!response.ok || "error" in data) {
        throw new Error(getErrorMessage(data, "Unable to customize resume."));
      }

      setCustomized(data);
    } catch (error) {
      setCustomizeError(error instanceof Error ? error.message : "Unable to customize resume.");
    } finally {
      setIsCustomizing(false);
    }
  }

  return (
    <main className="min-h-screen bg-hero px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="glass-panel overflow-hidden rounded-[2rem] border border-white/70 px-6 py-8 shadow-soft sm:px-10">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-blue-700">
                AI Resume Customizer
              </span>
              <h1 className="mt-6 max-w-3xl font-serif text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
                Tailor your resume to each role without stretching the truth.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                Upload a PDF or DOCX resume, paste the job description, and generate an ATS-aware tailored version
                with side-by-side comparison, keyword analysis, and truthfulness safeguards.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <StatCard label="File Types" value="PDF / DOCX" />
                <StatCard label="AI Guardrail" value="Truth First" tone="success" />
                <StatCard label="Export" value="Copy + TXT" tone="warn" />
              </div>
            </div>

            <div className="rounded-[2rem] bg-slate-950 p-6 text-slate-100">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-200">Workflow</p>
              <ol className="mt-5 space-y-4 text-sm leading-7 text-slate-300">
                <li>1. Upload your existing resume.</li>
                <li>2. Paste the target job description.</li>
                <li>3. Review keyword gaps, ATS score, and safe rewrites.</li>
                <li>4. Copy or download the tailored text version.</li>
              </ol>
              <div className="mt-8 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">
                  Rewrites are server-generated only. The app validates risky tools, numbers, and unsupported terms
                  before showing the tailored version.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="glass-panel rounded-[2rem] border border-white/70 p-6 shadow-soft">
            <h2 className="text-2xl font-semibold text-slate-950">Input</h2>
            <p className="mt-2 text-sm text-slate-500">Start with your source resume and a job description.</p>

            <div className="mt-6 space-y-5">
              <label className="block rounded-[1.5rem] border border-dashed border-slate-300 bg-white p-5 transition hover:border-blue-400">
                <span className="block text-sm font-medium text-slate-700">Resume Upload</span>
                <span className="mt-1 block text-sm text-slate-500">PDF or DOCX, up to 5MB</span>
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileChange}
                  className="mt-4 block w-full text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-800"
                />
              </label>

              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Parsed Resume</p>
                    <p className="text-sm text-slate-500">
                      {parsedResume ? `${parsedResume.fileName} parsed successfully.` : "No resume parsed yet."}
                    </p>
                  </div>
                  {isParsing ? <LoadingSpinner /> : null}
                </div>
                {resumeFile ? (
                  <p className="mt-4 text-sm text-slate-500">Selected file: {resumeFile.name}</p>
                ) : null}
                {parseError ? <p className="mt-4 text-sm text-red-600">{parseError}</p> : null}
              </div>

              <label className="block">
                <span className="block text-sm font-medium text-slate-700">Job Description</span>
                <textarea
                  value={jobDescription}
                  onChange={(event) => setJobDescription(event.target.value)}
                  placeholder="Paste the job description here..."
                  className="mt-2 min-h-64 w-full rounded-[1.5rem] border border-slate-200 bg-white px-4 py-4 text-sm text-slate-800 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                />
              </label>

              <button
                type="button"
                onClick={handleCustomize}
                disabled={!parsedResume || !jobDescription.trim() || isCustomizing}
                className="inline-flex w-full items-center justify-center rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isCustomizing ? "Customizing..." : "Analyze & Customize Resume"}
              </button>

              {customizeError ? <p className="text-sm text-red-600">{customizeError}</p> : null}
            </div>
          </div>

          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Estimated ATS Match"
                value={customized ? `${customized.matchScore}%` : "--"}
                tone={customized && customized.matchScore >= 70 ? "success" : "default"}
              />
              <StatCard label="Matched Keywords" value={String(customized?.matchedKeywords.length ?? 0)} />
              <StatCard
                label="Missing Keywords"
                value={String(customized?.missingKeywords.length ?? 0)}
                tone={customized && customized.missingKeywords.length > 0 ? "warn" : "default"}
              />
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
              <KeywordBadges title="Job Keywords" items={customized?.jobKeywords ?? []} />
              <KeywordBadges title="Matched" items={customized?.matchedKeywords ?? []} tone="green" />
              <KeywordBadges title="Missing" items={customized?.missingKeywords ?? []} tone="amber" />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Summary Rewrite</h3>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  {customized?.summaryRewrite || "Your tailored summary will appear here after analysis."}
                </p>
              </div>

              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Skills Suggestions</h3>
                <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
                  {customized?.skillsSuggestions.length ? (
                    customized.skillsSuggestions.map((suggestion) => <li key={suggestion}>• {suggestion}</li>)
                  ) : (
                    <li>No suggestions yet.</li>
                  )}
                </ul>
              </div>
            </div>

            {combinedWarnings.length > 0 ? (
              <div className="rounded-[2rem] border border-amber-200 bg-amber-50 p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-amber-900">Warnings</h3>
                <ul className="mt-4 space-y-3 text-sm leading-7 text-amber-800">
                  {combinedWarnings.map((warning) => (
                    <li key={warning}>• {warning}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>

        <section className="mt-8 grid gap-8 xl:grid-cols-2">
          <ResumePane
            title="Original Resume"
            subtitle="Extracted plain-text view from your uploaded resume."
            content={parsedResume?.text ?? ""}
            onCopy={parsedResume ? () => copyToClipboard(parsedResume.text) : undefined}
            onDownload={
              parsedResume ? () => downloadTextFile(parsedResume.text, "original-resume.txt") : undefined
            }
          />
          <ResumePane
            title="Tailored Resume"
            subtitle="Truth-preserving tailored text aligned to the job description."
            content={customized?.tailoredResume ?? ""}
            onCopy={customized ? () => copyToClipboard(customized.tailoredResume) : undefined}
            onDownload={
              customized ? () => downloadTextFile(customized.tailoredResume, "tailored-resume.txt") : undefined
            }
          />
        </section>

        <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Experience Bullet Rewrites</h2>
          <div className="mt-6 grid gap-4">
            {customized?.experienceRewrites.length ? (
              customized.experienceRewrites.map((entry, index) => (
                <div key={`${entry.original}-${index}`} className="grid gap-4 rounded-[1.5rem] border border-slate-200 p-5 lg:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Original</p>
                    <p className="mt-3 text-sm leading-7 text-slate-700">{entry.original}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">Tailored</p>
                    <p className="mt-3 text-sm leading-7 text-slate-900">{entry.rewritten}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Tailored experience bullets will show up here after customization.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
