import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/store";
import { downloadCSV, downloadExcel, downloadJSON, buildRows } from "@/lib/excel";
import { DEFAULT_LAB_PARAMS } from "@/lib/lab-params";
import { FileSpreadsheet, FileJson, FileText, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/export")({ component: ExportPage });

function ExportPage() {
  const patients = Object.values(useApp((s) => s.patients));
  const images = useApp((s) => s.images);
  const vars = useApp((s) => s.customVariables);
  const setVars = useApp((s) => s.setCustomVariables);
  const addExport = useApp((s) => s.addExport);
  const [fileName, setFileName] = useState("lab-extraction");

  const rows = buildRows(patients, vars, images);

  const doExport = (fmt: "xlsx" | "csv" | "json") => {
    if (!patients.length) return toast.error("No patients to export");
    const name = `${fileName || "lab-extraction"}.${fmt}`;
    if (fmt === "xlsx") downloadExcel(patients, vars, images, name);
    if (fmt === "csv") downloadCSV(patients, vars, images, name);
    if (fmt === "json") downloadJSON(patients, name);
    addExport(name, patients.length);
    toast.success(`Exported ${name}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Export</h1>
        <p className="mt-1 text-muted-foreground">One row per patient with your calculated variables.</p>
      </div>

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div>
            <Label htmlFor="fn">File name</Label>
            <Input id="fn" value={fileName} onChange={(e) => setFileName(e.target.value)} className="mt-1.5" />
          </div>
          <div className="flex items-end gap-2">
            <Button onClick={() => doExport("xlsx")}><FileSpreadsheet className="mr-2 size-4" />Excel</Button>
            <Button variant="outline" onClick={() => doExport("csv")}><FileText className="mr-2 size-4" />CSV</Button>
            <Button variant="outline" onClick={() => doExport("json")}><FileJson className="mr-2 size-4" />JSON</Button>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-medium">Custom variables ({vars.length})</div>
            <div className="text-xs text-muted-foreground">Each becomes one column in the export.</div>
          </div>
          <Button size="sm" variant="outline" onClick={() =>
            setVars([...vars, { id: crypto.randomUUID(), label: "New variable", parameter: "Creatinine", aggregation: "max" }])
          }>
            <Plus className="mr-1 size-4" /> Add
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Column label</th>
                <th className="px-3 py-2 text-left">Parameter</th>
                <th className="px-3 py-2 text-left">Aggregation</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {vars.map((v, i) => (
                <tr key={v.id} className="border-t">
                  <td className="px-2 py-1">
                    <Input value={v.label} onChange={(e) => {
                      const c = [...vars]; c[i] = { ...v, label: e.target.value }; setVars(c);
                    }} className="h-8" />
                  </td>
                  <td className="px-2 py-1">
                    <select
                      value={v.parameter}
                      onChange={(e) => { const c = [...vars]; c[i] = { ...v, parameter: e.target.value }; setVars(c); }}
                      className="h-8 w-full rounded-md border bg-background px-2 text-sm"
                    >
                      {DEFAULT_LAB_PARAMS.map((p) => <option key={p.name}>{p.name}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-1">
                    <select
                      value={v.aggregation}
                      onChange={(e) => { const c = [...vars]; c[i] = { ...v, aggregation: e.target.value as any }; setVars(c); }}
                      className="h-8 rounded-md border bg-background px-2 text-sm"
                    >
                      <option value="first">First</option>
                      <option value="last">Last</option>
                      <option value="min">Min</option>
                      <option value="max">Max</option>
                      <option value="admission">On Admission</option>
                      <option value="discharge">On Discharge</option>
                      <option value="mean">Mean</option>
                    </select>
                  </td>
                  <td className="px-2 py-1">
                    <Button size="sm" variant="ghost" onClick={() => setVars(vars.filter((_, j) => j !== i))}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 font-medium">Preview ({rows.length} rows)</div>
        <div className="max-h-[50vh] overflow-auto rounded-md border">
          <table className="w-full text-xs">
            <thead className="bg-muted">
              <tr>
                {rows[0] && Object.keys(rows[0]).map((k) => (
                  <th key={k} className="whitespace-nowrap px-3 py-2 text-left font-medium">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t">
                  {Object.values(r).map((v, j) => (
                    <td key={j} className="whitespace-nowrap px-3 py-1.5">{String(v ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
