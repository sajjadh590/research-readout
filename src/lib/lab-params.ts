// Canonical lab parameters with Persian + English aliases.
export type LabParamDef = {
  name: string;
  category: string;
  unit?: string;
  aliases: string[]; // lowercase strings to match
};

export const DEFAULT_LAB_PARAMS: LabParamDef[] = [
  // Renal
  { name: "Creatinine", category: "Renal", unit: "mg/dL", aliases: ["creatinine", "cr", "کراتینین"] },
  { name: "BUN", category: "Renal", unit: "mg/dL", aliases: ["bun", "blood urea nitrogen", "اوره خون"] },
  { name: "Urea", category: "Renal", unit: "mg/dL", aliases: ["urea", "اوره"] },
  { name: "Uric Acid", category: "Renal", unit: "mg/dL", aliases: ["uric acid", "ua", "اسید اوریک"] },
  { name: "eGFR", category: "Renal", unit: "mL/min/1.73m²", aliases: ["egfr", "gfr"] },

  // Electrolytes
  { name: "Sodium", category: "Electrolytes", unit: "mEq/L", aliases: ["na", "sodium", "سدیم"] },
  { name: "Potassium", category: "Electrolytes", unit: "mEq/L", aliases: ["k", "potassium", "پتاسیم"] },
  { name: "Chloride", category: "Electrolytes", unit: "mEq/L", aliases: ["cl", "chloride", "کلر"] },
  { name: "Bicarbonate", category: "Electrolytes", unit: "mEq/L", aliases: ["hco3", "bicarbonate", "بیکربنات"] },
  { name: "Calcium", category: "Electrolytes", unit: "mg/dL", aliases: ["ca", "calcium", "کلسیم"] },
  { name: "Ionized Calcium", category: "Electrolytes", unit: "mmol/L", aliases: ["ionized calcium", "ica"] },
  { name: "Magnesium", category: "Electrolytes", unit: "mg/dL", aliases: ["mg", "magnesium", "منیزیم"] },
  { name: "Phosphorus", category: "Electrolytes", unit: "mg/dL", aliases: ["p", "phos", "phosphorus", "فسفر"] },

  // Liver
  { name: "AST", category: "Liver", unit: "U/L", aliases: ["ast", "sgot"] },
  { name: "ALT", category: "Liver", unit: "U/L", aliases: ["alt", "sgpt"] },
  { name: "ALP", category: "Liver", unit: "U/L", aliases: ["alp", "alkaline phosphatase"] },
  { name: "GGT", category: "Liver", unit: "U/L", aliases: ["ggt", "gamma gt"] },
  { name: "Total Bilirubin", category: "Liver", unit: "mg/dL", aliases: ["total bilirubin", "tbil", "bili total", "بیلی روبین توتال"] },
  { name: "Direct Bilirubin", category: "Liver", unit: "mg/dL", aliases: ["direct bilirubin", "dbil", "بیلی روبین مستقیم"] },
  { name: "Albumin", category: "Liver", unit: "g/dL", aliases: ["alb", "albumin", "آلبومین"] },
  { name: "Total Protein", category: "Liver", unit: "g/dL", aliases: ["total protein", "tp", "پروتئین توتال"] },
  { name: "LDH", category: "Liver", unit: "U/L", aliases: ["ldh", "lactate dehydrogenase"] },

  // Inflammation
  { name: "CRP", category: "Inflammation", unit: "mg/L", aliases: ["crp", "c-reactive protein"] },
  { name: "ESR", category: "Inflammation", unit: "mm/h", aliases: ["esr", "sed rate"] },
  { name: "Procalcitonin", category: "Inflammation", unit: "ng/mL", aliases: ["procalcitonin", "pct"] },
  { name: "Ferritin", category: "Inflammation", unit: "ng/mL", aliases: ["ferritin", "فریتین"] },

  // CBC
  { name: "WBC", category: "CBC", unit: "10^3/µL", aliases: ["wbc", "white blood cell", "گلبول سفید"] },
  { name: "Neutrophil %", category: "CBC", unit: "%", aliases: ["neut", "neutrophil", "poly", "نوتروفیل"] },
  { name: "Lymphocyte %", category: "CBC", unit: "%", aliases: ["lymph", "lymphocyte", "لنفوسیت"] },
  { name: "Monocyte %", category: "CBC", unit: "%", aliases: ["mono", "monocyte"] },
  { name: "Eosinophil %", category: "CBC", unit: "%", aliases: ["eos", "eosinophil"] },
  { name: "Basophil %", category: "CBC", unit: "%", aliases: ["baso", "basophil"] },
  { name: "RBC", category: "CBC", unit: "10^6/µL", aliases: ["rbc", "red blood cell"] },
  { name: "Hb", category: "CBC", unit: "g/dL", aliases: ["hb", "hgb", "hemoglobin", "هموگلوبین"] },
  { name: "Hct", category: "CBC", unit: "%", aliases: ["hct", "hematocrit", "هماتوکریت"] },
  { name: "MCV", category: "CBC", unit: "fL", aliases: ["mcv"] },
  { name: "MCH", category: "CBC", unit: "pg", aliases: ["mch"] },
  { name: "MCHC", category: "CBC", unit: "g/dL", aliases: ["mchc"] },
  { name: "RDW", category: "CBC", unit: "%", aliases: ["rdw"] },
  { name: "Platelet", category: "CBC", unit: "10^3/µL", aliases: ["plt", "platelet", "پلاکت"] },
  { name: "MPV", category: "CBC", unit: "fL", aliases: ["mpv"] },

  // Coagulation
  { name: "INR", category: "Coagulation", aliases: ["inr"] },
  { name: "PT", category: "Coagulation", unit: "s", aliases: ["pt", "prothrombin"] },
  { name: "PTT", category: "Coagulation", unit: "s", aliases: ["ptt", "aptt"] },
  { name: "Fibrinogen", category: "Coagulation", unit: "mg/dL", aliases: ["fibrinogen"] },
  { name: "D-Dimer", category: "Coagulation", unit: "µg/mL", aliases: ["d-dimer", "d dimer", "ddimer"] },

  // Metabolic
  { name: "Glucose", category: "Metabolic", unit: "mg/dL", aliases: ["glu", "glucose", "bs", "fbs", "قند"] },
  { name: "HbA1c", category: "Metabolic", unit: "%", aliases: ["hba1c", "a1c"] },
  { name: "Cholesterol", category: "Lipids", unit: "mg/dL", aliases: ["chol", "cholesterol", "total cholesterol"] },
  { name: "Triglyceride", category: "Lipids", unit: "mg/dL", aliases: ["tg", "triglyceride", "tryglyceride"] },
  { name: "HDL", category: "Lipids", unit: "mg/dL", aliases: ["hdl"] },
  { name: "LDL", category: "Lipids", unit: "mg/dL", aliases: ["ldl"] },

  // Cardiac
  { name: "Troponin I", category: "Cardiac", unit: "ng/mL", aliases: ["troponin i", "trop i", "tni"] },
  { name: "Troponin T", category: "Cardiac", unit: "ng/mL", aliases: ["troponin t", "trop t", "tnt"] },
  { name: "CK", category: "Cardiac", unit: "U/L", aliases: ["ck", "cpk", "creatine kinase"] },
  { name: "CK-MB", category: "Cardiac", unit: "ng/mL", aliases: ["ck-mb", "ckmb"] },
  { name: "BNP", category: "Cardiac", unit: "pg/mL", aliases: ["bnp"] },
  { name: "NT-proBNP", category: "Cardiac", unit: "pg/mL", aliases: ["nt-probnp", "nt probnp"] },

  // ABG
  { name: "pH", category: "ABG", aliases: ["ph"] },
  { name: "pCO2", category: "ABG", unit: "mmHg", aliases: ["pco2"] },
  { name: "pO2", category: "ABG", unit: "mmHg", aliases: ["po2"] },
  { name: "HCO3 (ABG)", category: "ABG", unit: "mmol/L", aliases: ["hco3 abg"] },
  { name: "Base Excess", category: "ABG", unit: "mmol/L", aliases: ["base excess", "be"] },
  { name: "SaO2", category: "ABG", unit: "%", aliases: ["sao2", "o2 sat"] },

  // Thyroid
  { name: "TSH", category: "Thyroid", unit: "mIU/L", aliases: ["tsh"] },
  { name: "Free T4", category: "Thyroid", unit: "ng/dL", aliases: ["ft4", "free t4"] },
  { name: "Free T3", category: "Thyroid", unit: "pg/mL", aliases: ["ft3", "free t3"] },

  // Urinalysis
  { name: "Urine Protein", category: "Urine", aliases: ["urine protein", "u protein"] },
  { name: "Urine Glucose", category: "Urine", aliases: ["urine glucose"] },
  { name: "Urine Blood", category: "Urine", aliases: ["urine blood", "u blood"] },
  { name: "Urine WBC", category: "Urine", aliases: ["urine wbc"] },
  { name: "Urine RBC", category: "Urine", aliases: ["urine rbc"] },
];

export const LAB_CATEGORIES = Array.from(new Set(DEFAULT_LAB_PARAMS.map((p) => p.category)));

export const AGGREGATIONS = [
  { value: "admission", label: "On Admission" },
  { value: "discharge", label: "On Discharge" },
  { value: "first", label: "First" },
  { value: "last", label: "Last" },
  { value: "min", label: "Min / Nadir (lowest)" },
  { value: "max", label: "Max / Peak (highest)" },
  { value: "mean", label: "Mean" },
] as const;
