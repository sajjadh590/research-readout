import * as XLSX from "xlsx";
import type { CustomVariable, Patient, ReportImage } from "./types";
import { computeVariable } from "./derive";

export function buildRows(
  patients: Patient[],
  vars: CustomVariable[],
  images: Record<string, ReportImage> = {},
) {
  return patients.map((p) => {
    const srcNames = Object.values(images)
      .filter((im) => im.patientId === p.id)
      .map((im) => im.fileName);
    const row: Record<string, unknown> = {
      "Patient ID": p.id,
      Name: p.displayName ?? "",
      Age: p.age ?? "",
      Sex: p.sex ?? "",
      "Admission Date": p.admissionDate ?? "",
      "Discharge Date": p.dischargeDate ?? "",
      "# Reports": srcNames.length,
      "Source Photos": srcNames.join(", "),
      Reviewed: p.reviewed ? "Yes" : "No",
    };
    for (const v of vars) {
      const val = computeVariable(p, v);
      row[v.label] = val ?? "";
    }
    return row;
  });
}

export function downloadExcel(
  patients: Patient[],
  vars: CustomVariable[],
  images: Record<string, ReportImage>,
  fileName = "lab-extraction.xlsx",
) {
  const rows = buildRows(patients, vars, images);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Patients");

  // raw values sheet
  const raw = patients.flatMap((p) =>
    p.values.map((v) => ({
      "Patient ID": p.id,
      Name: p.displayName ?? "",
      Parameter: v.parameter,
      Value: v.value,
      Unit: v.unit ?? "",
      Date: v.date ?? "",
      Confidence: v.confidence,
      "Source Photo": v.sourceImageId ? images[v.sourceImageId]?.fileName ?? v.sourceImageId : "",
    })),
  );
  const rws = XLSX.utils.json_to_sheet(raw);
  XLSX.utils.book_append_sheet(wb, rws, "Raw Values");

  XLSX.writeFile(wb, fileName);
}

export function downloadCSV(
  patients: Patient[],
  vars: CustomVariable[],
  images: Record<string, ReportImage>,
  fileName = "lab-extraction.csv",
) {
  const rows = buildRows(patients, vars, images);
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  triggerDownload(csv, fileName, "text/csv");
}

export function downloadJSON(patients: Patient[], fileName = "lab-extraction.json") {
  triggerDownload(JSON.stringify(patients, null, 2), fileName, "application/json");
}

function triggerDownload(content: string, name: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
