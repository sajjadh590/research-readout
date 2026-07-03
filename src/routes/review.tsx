import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/store";
import { Trash2, Plus, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LabValue } from "@/lib/types";

export const Route = createFileRoute("/review")({ component: ReviewPage });

function ReviewPage() {
  const patients = Object.values(useApp((s) => s.patients));
  const images = useApp((s) => s.images);
  const updatePatient = useApp((s) => s.updatePatient);
  const removePatient = useApp((s) => s.removePatient);
  const [selected, setSelected] = useState<string | null>(patients[0]?.id ?? null);
  const [q, setQ] = useState("");

  const filtered = useMemo(
    () => patients.filter((p) => p.id.toLowerCase().includes(q.toLowerCase())),
    [patients, q],
  );
  const patient = patients.find((p) => p.id === selected) ?? filtered[0] ?? null;

  if (!patients.length) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Review</h1>
        <Card className="p-8 text-center text-sm text-muted-foreground">
          No patients yet. Upload some reports first.
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Review</h1>
          <p className="mt-1 text-muted-foreground">Edit values, approve patients.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[280px_1fr]">
        {/* Patient list */}
        <Card className="p-3">
          <Input
            placeholder="Search patient ID"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="mb-3"
          />
          <div className="max-h-[70vh] space-y-1 overflow-auto">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={cn(
                  "flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-sm",
                  patient?.id === p.id ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="truncate font-medium">
                    {p.displayName || p.id}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs",
                      patient?.id === p.id
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    {p.values.length}
                  </span>
                </div>
                {p.displayName && (
                  <span
                    className={cn(
                      "truncate text-[11px]",
                      patient?.id === p.id
                        ? "text-primary-foreground/70"
                        : "text-muted-foreground",
                    )}
                  >
                    {p.id}
                  </span>
                )}
              </button>
            ))}
          </div>
        </Card>

        {/* Detail */}
        {patient && (
          <div className="space-y-4">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase text-muted-foreground">Patient</div>
                  <div className="text-xl font-semibold">
                    {patient.displayName || patient.id}
                  </div>
                  {patient.displayName && (
                    <div className="text-xs text-muted-foreground">ID: {patient.id}</div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={patient.reviewed ? "secondary" : "default"}
                    size="sm"
                    onClick={() => updatePatient(patient.id, { reviewed: !patient.reviewed })}
                  >
                    <CheckCircle2 className="mr-1.5 size-4" />
                    {patient.reviewed ? "Reviewed" : "Mark reviewed"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Delete patient ${patient.id}?`)) {
                        removePatient(patient.id);
                        setSelected(null);
                      }
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                <Field label="Name" value={patient.displayName ?? ""}
                  onChange={(v) => updatePatient(patient.id, { displayName: v })} />
                <Field label="Age" value={patient.age?.toString() ?? ""}
                  onChange={(v) => updatePatient(patient.id, { age: v })} />
                <Field label="Sex" value={patient.sex ?? ""}
                  onChange={(v) => updatePatient(patient.id, { sex: v })} />
                <div />
                <Field label="Admission date" value={patient.admissionDate ?? ""}
                  onChange={(v) => updatePatient(patient.id, { admissionDate: v })}
                  placeholder="YYYY-MM-DD" />
                <Field label="Discharge date" value={patient.dischargeDate ?? ""}
                  onChange={(v) => updatePatient(patient.id, { dischargeDate: v })}
                  placeholder="YYYY-MM-DD" />
              </div>
              {(() => {
                const srcImages = Object.values(images).filter((im) => im.patientId === patient.id);
                if (!srcImages.length) return null;
                return (
                  <div className="mt-4 rounded-md border bg-muted/40 p-3">
                    <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                      Source photos ({srcImages.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {srcImages.map((im) => (
                        <a
                          key={im.id}
                          href={im.dataUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-md border bg-background px-2 py-1 text-xs hover:bg-accent"
                          title={im.fileName}
                        >
                          {im.fileName}
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between border-b px-5 py-3">
                <div className="font-medium">Lab values ({patient.values.length})</div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const nv: LabValue = { parameter: "", value: "", confidence: 1 };
                    updatePatient(patient.id, { values: [...patient.values, nv] });
                  }}
                >
                  <Plus className="mr-1 size-4" /> Add
                </Button>
              </div>
              <div className="max-h-[50vh] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left">Parameter</th>
                      <th className="px-3 py-2 text-left">Value</th>
                      <th className="px-3 py-2 text-left">Unit</th>
                      <th className="px-3 py-2 text-left">Date</th>
                      <th className="px-3 py-2 text-left">Conf.</th>
                      <th className="px-3 py-2 text-left">Source</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {patient.values.map((v, i) => {
                      const low = v.confidence < 0.7;
                      return (
                        <tr key={i} className={cn("border-t", low && "bg-[color:var(--warning)]/10")}>
                          {(["parameter", "value", "unit", "date"] as const).map((k) => (
                            <td key={k} className="px-2 py-1">
                              <Input
                                value={String(v[k] ?? "")}
                                onChange={(e) => {
                                  const copy = [...patient.values];
                                  copy[i] = { ...copy[i], [k]: e.target.value };
                                  updatePatient(patient.id, { values: copy });
                                }}
                                className="h-8"
                              />
                            </td>
                          ))}
                          <td className="px-2 py-1">
                            <span className={cn("text-xs", low ? "text-[color:var(--warning-foreground)]" : "text-muted-foreground")}>
                              {Math.round(v.confidence * 100)}%
                            </span>
                          </td>
                          <td className="px-2 py-1">
                            {v.sourceImageId && images[v.sourceImageId] ? (
                              <a
                                href={images[v.sourceImageId].dataUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-primary underline"
                              >
                                view
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-2 py-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const copy = patient.values.filter((_, j) => j !== i);
                                updatePatient(patient.id, { values: copy });
                              }}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-1 h-9" />
    </div>
  );
}
