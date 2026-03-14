# AI Resume Customizer

A polished full-stack MVP for tailoring resumes to job descriptions with Next.js App Router, TypeScript, Tailwind CSS, and the Anthropic API.

## Features

- Upload a resume in PDF or DOCX format
- Extract and parse resume text server-side
- Paste a job description and analyze fit
- Estimate ATS keyword match score
- Show matched and missing keywords
- Generate a truth-preserving summary rewrite
- Rewrite experience bullets to better align with the role
- Render side-by-side original and tailored resume views
- Copy results to clipboard or download as `.txt`
- Keep Anthropic calls server-side only

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Anthropic SDK
- `pdf-parse` for PDF extraction
- `mammoth` for DOCX extraction

## Project Structure

```text
.
├── app
│   ├── api
│   │   ├── customize-resume/route.ts
│   │   └── parse-resume/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components
│   ├── keyword-badges.tsx
│   ├── loading-spinner.tsx
│   ├── resume-pane.tsx
│   └── stat-card.tsx
├── lib
│   ├── anthropic.ts
│   ├── prompts.ts
│   ├── scoring.ts
│   ├── types.ts
│   ├── utils.ts
│   ├── validation.ts
│   └── parsers
│       └── resume.ts
├── .env.example
├── next.config.ts
├── package.json
├── postcss.config.js
├── tailwind.config.ts
└── tsconfig.json
```

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Set:

```bash
ANTHROPIC_API_KEY=your_anthropic_api_key
ANTHROPIC_MODEL=claude-sonnet-4-20250514
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npm run dev
```

3. Open `http://localhost:3000`

## API Endpoints

### `POST /api/parse-resume`

Multipart form upload with a `resume` file field.

Returns parsed resume data:

```json
{
  "fileName": "resume.pdf",
  "detectedFormat": "pdf",
  "text": "Extracted resume text...",
  "sections": {
    "header": [],
    "summary": "",
    "experience": [],
    "skills": [],
    "education": [],
    "certifications": [],
    "other": [],
    "rawSections": {}
  },
  "warnings": []
}
```

### `POST /api/customize-resume`

JSON body:

```json
{
  "resumeText": "Extracted resume text...",
  "jobDescription": "Job description text...",
  "sections": {
    "header": [],
    "summary": "",
    "experience": [],
    "skills": [],
    "education": [],
    "certifications": [],
    "other": [],
    "rawSections": {}
  }
}
```

Returns strict JSON:

```json
{
  "matchScore": 78,
  "jobKeywords": ["sql", "stakeholder management"],
  "matchedKeywords": ["sql"],
  "missingKeywords": ["stakeholder management"],
  "summaryRewrite": "Results-oriented ...",
  "experienceRewrites": [
    {
      "original": "Built dashboards",
      "rewritten": "Built dashboards to support cross-functional decision-making"
    }
  ],
  "skillsSuggestions": [
    "Add stakeholder management only if you can substantiate it from real experience."
  ],
  "tailoredResume": "SUMMARY\n...\nEXPERIENCE\n...",
  "warnings": []
}
```

## Truthfulness Guardrails

- The prompt explicitly forbids invented tools, metrics, dates, certifications, education, and experience.
- The server validates rewrites for suspicious unsupported terms such as tools, versions, and numbers.
- Unsafe summary or bullet rewrites are reverted before the response is sent to the client.
- Missing skills can be surfaced as gaps, but they are not inserted into rewritten experience unless already supported by the resume.

## Notes

- This MVP uses plain-text resume rendering instead of editable DOCX/PDF export.
- For scanned image PDFs, extraction quality depends on whether the file contains selectable text.
- No database is required. All processing is stateless per request.
