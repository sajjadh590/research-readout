# Lab Report Extractor

A browser-based research assistant that turns lab report screenshots and PDFs into structured, publication-ready datasets. Upload images, let a multimodal AI extract values, review the results, and export to Excel/CSV/JSON.

Built for medical researchers who need to extract hundreds of lab values from hospital reports without manual transcription.

---

## Features

- **Upload** PNG/JPG images and PDFs (multi-page PDFs are split into individual pages).
- **Two batch modes**
  - *Single patient batch* — all uploads belong to one patient.
  - *Auto-detect multiple patients* — groups images by the patient name, ID, and dates detected inside each report.
- **Configurable extraction** — pick which lab tests to extract and which aggregations to export:
  - Admission, Discharge, First, Last, Min/Nadir, Max/Peak, Mean.
- **60+ lab tests** supported out of the box, including Renal, Electrolytes, Liver, CBC, Coagulation, Cardiac, ABG, Lipids, Thyroid, Urinalysis, and inflammation markers.
  - Persian and English aliases are understood by the AI.
- **Review & edit** — inspect every extracted value, fix low-confidence entries, and see the source photo per value.
- **Export** — one row per patient to `.xlsx`, `.csv`, or `.json` with a Summary sheet and a Raw Values sheet.
- **Fallback AI provider** — automatically switch to your own Google Gemini API key when the primary Lovable AI gateway is unavailable (rate limits, credits, etc.).
- **Local-only data** — all data stays in the browser (Zustand store with localStorage persistence). No server-side database is required.
- **Logs** — full session activity log for debugging extraction issues.

---

## Tech Stack

- **Framework** — [TanStack Start](https://tanstack.com/start) (React 19 + Vite 7)
- **Styling** — Tailwind CSS v4 + shadcn/ui components
- **State** — Zustand (persistent via `localStorage`)
- **AI** — Lovable AI Gateway (`google/gemini-3-flash-preview`) with optional direct Google Gemini fallback
- **Export** — SheetJS (`xlsx`) for Excel/CSV/JSON generation
- **PDF parsing** — `pdfjs-dist` in the browser
- **Language** — TypeScript (strict)

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) or Node.js 20+
- A Lovable AI API key (set via `LOVABLE_API_KEY`)
- *(Optional)* A Google Gemini API key for fallback mode (`aistudio.google.com/apikey`)

### Install

```bash
bun install
```

### Run locally

```bash
# required
export LOVABLE_API_KEY="your-lovable-api-key"

bun dev
```

Open `http://localhost:8080`.

### Build

```bash
bun run build
```

---

## How to Use

1. **Upload** — go to the Upload tab, choose batch mode, optionally configure the lab tests and aggregations, then drag & drop images or PDFs.
2. **Extract** — click *Start extraction*. Each image is sent to the AI and values are grouped into patients.
3. **Review** — open the Review tab, select a patient, edit any incorrect values, mark the patient as reviewed, and cross-check with source photos.
4. **Export** — go to the Export tab, configure the final column layout, and download Excel/CSV/JSON.
5. **Settings** — enable the Gemini fallback, set your own key, or clear all data.

---

## Project Structure

```
src/
├── components/ui/        # shadcn/ui components
├── lib/
│   ├── extract.functions.ts   # Server function: AI extraction + Gemini fallback
│   ├── lab-params.ts          # Catalog of supported lab tests
│   ├── store.ts               # Zustand store + persistence
│   ├── types.ts               # Shared TypeScript types
│   ├── excel.ts               # Export logic (CSV/Excel/JSON)
│   ├── pdf-to-images.ts       # Browser PDF to image conversion
│   └── derive.ts              # Aggregation helpers
├── routes/
│   ├── __root.tsx        # Root layout
│   ├── index.tsx         # Dashboard
│   ├── upload.tsx        # Upload + extraction
│   ├── review.tsx        # Patient review editor
│   ├── export.tsx        # Export config & preview
│   ├── settings.tsx      # AI providers + fallback + data
│   └── logs.tsx          # Session logs
└── router.tsx            # TanStack Router setup
```

---

## Supported Lab Test Categories

- Renal (Creatinine, BUN, Urea, eGFR, Uric Acid, ...)
- Electrolytes (Sodium, Potassium, Chloride, Calcium, Magnesium, ...)
- Liver (AST, ALT, ALP, Bilirubin, Albumin, ...)
- Inflammation (CRP, ESR, Procalcitonin, Ferritin)
- CBC (WBC, RBC, Hb, Hct, Platelet, differentials, ...)
- Coagulation (INR, PT, PTT, Fibrinogen, D-Dimer)
- Metabolic & Lipids (Glucose, HbA1c, Cholesterol, TG, HDL, LDL)
- Cardiac (Troponin I/T, CK, CK-MB, BNP, NT-proBNP)
- ABG (pH, pCO2, pO2, HCO3, SaO2, Base Excess)
- Thyroid (TSH, Free T4, Free T3)
- Urinalysis (Urine Protein, Glucose, Blood, WBC, RBC)

The AI is instructed to use canonical English parameter names and convert Persian/Jalali dates and digits to ISO format.

---

## Fallback AI Provider

In Settings, enable *Automatic fallback* and paste a Google Gemini API key. If the primary Lovable AI Gateway returns a credit, rate-limit, or auth error (HTTP 402/429/401/403), the app will automatically retry the extraction with the configured Gemini model (default `gemini-2.5-flash`).

The API key is stored only in the browser's localStorage and is never sent anywhere except directly to Google's API.

---

## Privacy & Data

- No authentication required (single-user, v1).
- All images and extracted data are stored in the browser's localStorage.
- Images are sent to the configured AI provider(s) for extraction. No images or data are stored on a backend server.

---

## Scripts

| Script | Description |
|--------|-------------|
| `bun dev` | Start the dev server |
| `bun run build` | Production build |
| `bun run build:dev` | Development build |
| `bun run preview` | Preview the production build |
| `bun run lint` | Run ESLint |
| `bun run format` | Run Prettier |

---

## License

This is a research prototype. Use it for local data extraction and clinical research workflows at your own discretion. Always verify extracted values against the original report before publication or clinical use.
