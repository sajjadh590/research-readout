// Canonical lab parameters with Persian + English aliases.
export type LabParamDef = {
  name: string;
  unit?: string;
  aliases: string[]; // lowercase strings to match
};

export const DEFAULT_LAB_PARAMS: LabParamDef[] = [
  { name: "Creatinine", unit: "mg/dL", aliases: ["creatinine", "cr", "کراتینین"] },
  { name: "BUN", unit: "mg/dL", aliases: ["bun", "blood urea nitrogen", "اوره خون"] },
  { name: "Urea", unit: "mg/dL", aliases: ["urea", "اوره"] },
  { name: "Sodium", unit: "mEq/L", aliases: ["na", "sodium", "سدیم"] },
  { name: "Potassium", unit: "mEq/L", aliases: ["k", "potassium", "پتاسیم"] },
  { name: "Calcium", unit: "mg/dL", aliases: ["ca", "calcium", "کلسیم"] },
  { name: "Magnesium", unit: "mg/dL", aliases: ["mg", "magnesium", "منیزیم"] },
  { name: "Phosphorus", unit: "mg/dL", aliases: ["p", "phos", "phosphorus", "فسفر"] },
  { name: "AST", unit: "U/L", aliases: ["ast", "sgot"] },
  { name: "ALT", unit: "U/L", aliases: ["alt", "sgpt"] },
  { name: "ALP", unit: "U/L", aliases: ["alp", "alkaline phosphatase"] },
  { name: "Albumin", unit: "g/dL", aliases: ["alb", "albumin", "آلبومین"] },
  { name: "CRP", unit: "mg/L", aliases: ["crp", "c-reactive protein"] },
  { name: "ESR", unit: "mm/h", aliases: ["esr"] },
  { name: "WBC", unit: "10^3/µL", aliases: ["wbc", "white blood cell", "گلبول سفید"] },
  { name: "RBC", unit: "10^6/µL", aliases: ["rbc", "red blood cell"] },
  { name: "Hb", unit: "g/dL", aliases: ["hb", "hgb", "hemoglobin", "هموگلوبین"] },
  { name: "Platelet", unit: "10^3/µL", aliases: ["plt", "platelet", "پلاکت"] },
  { name: "INR", aliases: ["inr"] },
  { name: "PT", unit: "s", aliases: ["pt", "prothrombin"] },
  { name: "PTT", unit: "s", aliases: ["ptt"] },
  { name: "Glucose", unit: "mg/dL", aliases: ["glu", "glucose", "bs", "fbs", "قند"] },
];
