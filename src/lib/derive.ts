import type { CustomVariable, LabValue, Patient } from "./types";

function toNum(v: string | number): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const n = parseFloat(String(v).replace(/[^\d.\-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function forParam(p: Patient, param: string): LabValue[] {
  return p.values
    .filter((v) => v.parameter.toLowerCase() === param.toLowerCase())
    .filter((v) => toNum(v.value) !== null)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

export function computeVariable(p: Patient, v: CustomVariable): number | string | null {
  const list = forParam(p, v.parameter);
  if (!list.length) return null;
  switch (v.aggregation) {
    case "first":
      return list[0].value;
    case "last":
      return list[list.length - 1].value;
    case "min":
      return list.reduce((m, x) => (toNum(x.value)! < toNum(m.value)! ? x : m)).value;
    case "max":
      return list.reduce((m, x) => (toNum(x.value)! > toNum(m.value)! ? x : m)).value;
    case "admission": {
      if (!p.admissionDate) return list[0].value;
      const on = list.filter((x) => x.date && x.date <= p.admissionDate!);
      return (on[on.length - 1] ?? list[0]).value;
    }
    case "discharge": {
      if (!p.dischargeDate) return list[list.length - 1].value;
      const on = list.filter((x) => x.date && x.date <= p.dischargeDate!);
      return (on[on.length - 1] ?? list[list.length - 1]).value;
    }
    case "mean": {
      const nums = list.map((x) => toNum(x.value)!).filter((n) => n !== null);
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    }
  }
}
