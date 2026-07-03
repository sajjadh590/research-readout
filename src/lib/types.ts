export type LabValue = {
  parameter: string; // canonical name e.g. "Creatinine"
  value: number | string;
  unit?: string;
  date?: string; // ISO date
  confidence: number; // 0-1
  sourceImageId?: string;
  ocrText?: string;
};

export type ReportImage = {
  id: string;
  patientId: string;
  fileName: string;
  dataUrl: string; // base64 data URL for preview + AI
  mimeType: string;
  createdAt: number;
  processed: boolean;
  reportDate?: string;
  ocrText?: string;
  error?: string;
};

export type Patient = {
  id: string; // user-visible id (Patient / Hospital / Admission #)
  displayName?: string;
  age?: number | string;
  sex?: "M" | "F" | string;
  admissionDate?: string;
  dischargeDate?: string;
  values: LabValue[]; // all extracted values from all reports
  reviewed: boolean;
  notes?: string;
  createdAt: number;
};

export type CustomVariable = {
  id: string;
  label: string; // e.g. "Cr Admission"
  parameter: string; // e.g. "Creatinine"
  aggregation:
    | "first"
    | "last"
    | "min"
    | "max"
    | "admission"
    | "discharge"
    | "mean";
};

export type ProviderConfig = {
  id: "lovable" | "gemini" | "groq" | "openrouter" | "huggingface" | "cloudflare";
  label: string;
  enabled: boolean;
  priority: number;
  apiKey?: string;
  model?: string;
};

export type ExtractionResult = {
  patientId?: string;
  patientName?: string;
  age?: number | string;
  sex?: string;
  admissionDate?: string;
  dischargeDate?: string;
  reportDate?: string;
  values: LabValue[];
  ocrText?: string;
};

export type UploadMode = "single" | "auto";
