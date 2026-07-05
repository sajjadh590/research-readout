import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  CustomVariable,
  Patient,
  ProviderConfig,
  ReportImage,
} from "./types";

type LogEntry = {
  id: string;
  ts: number;
  level: "info" | "warn" | "error";
  message: string;
};

type State = {
  patients: Record<string, Patient>;
  images: Record<string, ReportImage>;
  customVariables: CustomVariable[];
  providers: ProviderConfig[];
  logs: LogEntry[];
  exportHistory: { id: string; ts: number; fileName: string; patientCount: number }[];
  uploadMode: "single" | "auto";
  focusParams: string[]; // params to extract; empty = all defaults
  fallbackGeminiKey: string;
  fallbackGeminiModel: string;
  autoFallback: boolean;

  addImage: (img: ReportImage) => void;
  updateImage: (id: string, patch: Partial<ReportImage>) => void;
  removeImage: (id: string) => void;

  upsertPatient: (p: Patient) => void;
  updatePatient: (id: string, patch: Partial<Patient>) => void;
  removePatient: (id: string) => void;
  mergeExtraction: (patientId: string, data: Partial<Patient>) => void;

  setCustomVariables: (v: CustomVariable[]) => void;
  setProviders: (p: ProviderConfig[]) => void;
  setUploadMode: (m: "single" | "auto") => void;
  setFocusParams: (p: string[]) => void;
  setFallbackGeminiKey: (k: string) => void;
  setFallbackGeminiModel: (m: string) => void;
  setAutoFallback: (v: boolean) => void;

  log: (level: LogEntry["level"], message: string) => void;
  clearLogs: () => void;

  addExport: (fileName: string, patientCount: number) => void;
  reset: () => void;
};

const DEFAULT_CUSTOM: CustomVariable[] = [
  { id: "cr_adm", label: "Cr Admission", parameter: "Creatinine", aggregation: "admission" },
  { id: "cr_max", label: "Cr Max", parameter: "Creatinine", aggregation: "max" },
  { id: "cr_disch", label: "Cr Discharge", parameter: "Creatinine", aggregation: "discharge" },
  { id: "na_adm", label: "Na Admission", parameter: "Sodium", aggregation: "admission" },
  { id: "na_min", label: "Na Min", parameter: "Sodium", aggregation: "min" },
  { id: "k_last", label: "K Last", parameter: "Potassium", aggregation: "last" },
  { id: "hb_adm", label: "Hb Admission", parameter: "Hb", aggregation: "admission" },
  { id: "hb_min", label: "Hb Min", parameter: "Hb", aggregation: "min" },
  { id: "plt_min", label: "Platelet Min", parameter: "Platelet", aggregation: "min" },
  { id: "wbc_max", label: "WBC Max", parameter: "WBC", aggregation: "max" },
];

const DEFAULT_PROVIDERS: ProviderConfig[] = [
  { id: "lovable", label: "Lovable AI (Gemini)", enabled: true, priority: 1, model: "google/gemini-3-flash-preview" },
  { id: "gemini", label: "Google Gemini (own key)", enabled: false, priority: 2, model: "gemini-2.5-flash" },
  { id: "groq", label: "Groq", enabled: false, priority: 3, model: "llama-3.2-90b-vision-preview" },
  { id: "openrouter", label: "OpenRouter (free)", enabled: false, priority: 4 },
  { id: "huggingface", label: "HuggingFace", enabled: false, priority: 5 },
  { id: "cloudflare", label: "Cloudflare AI", enabled: false, priority: 6 },
];

export const useApp = create<State>()(
  persist(
    (set, get) => ({
      patients: {},
      images: {},
      customVariables: DEFAULT_CUSTOM,
      providers: DEFAULT_PROVIDERS,
      logs: [],
      exportHistory: [],
      uploadMode: "single",
      focusParams: [],
      fallbackGeminiKey: "",
      fallbackGeminiModel: "gemini-2.5-flash",
      autoFallback: true,

      addImage: (img) => set((s) => ({ images: { ...s.images, [img.id]: img } })),
      updateImage: (id, patch) =>
        set((s) => ({ images: { ...s.images, [id]: { ...s.images[id], ...patch } } })),
      removeImage: (id) =>
        set((s) => {
          const { [id]: _, ...rest } = s.images;
          return { images: rest };
        }),

      upsertPatient: (p) =>
        set((s) => ({ patients: { ...s.patients, [p.id]: { ...s.patients[p.id], ...p } } })),
      updatePatient: (id, patch) =>
        set((s) => {
          const cur = s.patients[id];
          if (!cur) return s;
          return { patients: { ...s.patients, [id]: { ...cur, ...patch } } };
        }),
      removePatient: (id) =>
        set((s) => {
          const { [id]: _, ...rest } = s.patients;
          return { patients: rest };
        }),

      mergeExtraction: (patientId, data) =>
        set((s) => {
          const existing: Patient = s.patients[patientId] ?? {
            id: patientId,
            values: [],
            reviewed: false,
            createdAt: Date.now(),
          };
          const merged: Patient = {
            ...existing,
            displayName: existing.displayName ?? data.displayName,
            age: existing.age ?? data.age,
            sex: existing.sex ?? data.sex,
            admissionDate: existing.admissionDate ?? data.admissionDate,
            dischargeDate: existing.dischargeDate ?? data.dischargeDate,
            values: [...existing.values, ...(data.values ?? [])],
          };
          return { patients: { ...s.patients, [patientId]: merged } };
        }),

      setCustomVariables: (v) => set({ customVariables: v }),
      setProviders: (p) => set({ providers: p }),
      setUploadMode: (m) => set({ uploadMode: m }),
      setFocusParams: (p) => set({ focusParams: p }),
      setFallbackGeminiKey: (k) => set({ fallbackGeminiKey: k }),
      setFallbackGeminiModel: (m) => set({ fallbackGeminiModel: m }),
      setAutoFallback: (v) => set({ autoFallback: v }),

      log: (level, message) =>
        set((s) => ({
          logs: [
            { id: crypto.randomUUID(), ts: Date.now(), level, message },
            ...s.logs,
          ].slice(0, 500),
        })),
      clearLogs: () => set({ logs: [] }),

      addExport: (fileName, patientCount) =>
        set((s) => ({
          exportHistory: [
            { id: crypto.randomUUID(), ts: Date.now(), fileName, patientCount },
            ...s.exportHistory,
          ].slice(0, 50),
        })),

      reset: () =>
        set({
          patients: {},
          images: {},
          logs: [],
          exportHistory: [],
        }),
    }),
    {
      name: "labextract-v1",
      partialize: (s) => ({
        patients: s.patients,
        customVariables: s.customVariables,
        providers: s.providers,
        exportHistory: s.exportHistory,
        uploadMode: s.uploadMode,
        focusParams: s.focusParams,
        fallbackGeminiKey: s.fallbackGeminiKey,
        fallbackGeminiModel: s.fallbackGeminiModel,
        autoFallback: s.autoFallback,
        // do not persist images (base64 too heavy) or logs
      }),
    },
  ),
);
