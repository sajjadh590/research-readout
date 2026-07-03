import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { UploadCloud, Loader2, CheckCircle2, XCircle, FileImage } from "lucide-react";
import { useApp } from "@/lib/store";
import { fileToDataUrl, pdfToImages } from "@/lib/pdf-to-images";
import { extractFromImage } from "@/lib/extract.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { LabValue, ReportImage } from "@/lib/types";

export const Route = createFileRoute("/upload")({ component: UploadPage });

type Item = {
  id: string;
  fileName: string;
  dataUrl: string;
  mimeType: string;
  status: "queued" | "processing" | "done" | "error";
  patientId?: string;
  error?: string;
};

function UploadPage() {
  const extract = useServerFn(extractFromImage);
  const [items, setItems] = useState<Item[]>([]);
  const [patientHint, setPatientHint] = useState("");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const addImage = useApp((s) => s.addImage);
  const mergeExtraction = useApp((s) => s.mergeExtraction);
  const log = useApp((s) => s.log);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files);
    const newItems: Item[] = [];
    for (const f of arr) {
      if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
        try {
          const pages = await pdfToImages(f);
          pages.forEach((p, i) =>
            newItems.push({
              id: crypto.randomUUID(),
              fileName: `${f.name} — page ${i + 1}`,
              dataUrl: p.dataUrl,
              mimeType: p.mimeType,
              status: "queued",
            }),
          );
        } catch (e) {
          toast.error(`Failed to read PDF ${f.name}`);
        }
      } else if (f.type.startsWith("image/")) {
        const dataUrl = await fileToDataUrl(f);
        newItems.push({
          id: crypto.randomUUID(),
          fileName: f.name,
          dataUrl,
          mimeType: f.type,
          status: "queued",
        });
      }
    }
    setItems((prev) => [...prev, ...newItems]);
  }, []);

  const process = async () => {
    if (!items.some((i) => i.status === "queued")) return;
    setProcessing(true);
    const queue = items.filter((i) => i.status === "queued");
    let done = 0;
    for (const it of queue) {
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: "processing" } : x)));
      try {
        log("info", `Extracting ${it.fileName}`);
        const result = (await extract({
          data: {
            imageDataUrl: it.dataUrl,
            mimeType: it.mimeType,
            hint: patientHint || undefined,
          },
        })) as {
          patientId?: string;
          age?: string;
          sex?: string;
          admissionDate?: string;
          dischargeDate?: string;
          reportDate?: string;
          values?: Array<Omit<LabValue, "confidence" | "sourceImageId"> & { confidence?: number }>;
          ocrText?: string;
        };

        const patientId =
          patientHint?.trim() ||
          result.patientId?.toString().trim() ||
          `Unknown-${new Date().toISOString().slice(0, 10)}`;

        const img: ReportImage = {
          id: it.id,
          patientId,
          fileName: it.fileName,
          dataUrl: it.dataUrl,
          mimeType: it.mimeType,
          createdAt: Date.now(),
          processed: true,
          reportDate: result.reportDate,
          ocrText: result.ocrText,
        };
        addImage(img);

        const values: LabValue[] = (result.values ?? []).map((v) => ({
          parameter: String(v.parameter),
          value: v.value,
          unit: v.unit ?? undefined,
          date: v.date ?? result.reportDate,
          confidence: typeof v.confidence === "number" ? v.confidence : 0.7,
          sourceImageId: it.id,
        }));

        mergeExtraction(patientId, {
          age: result.age,
          sex: result.sex,
          admissionDate: result.admissionDate,
          dischargeDate: result.dischargeDate,
          values,
        });

        setItems((prev) =>
          prev.map((x) => (x.id === it.id ? { ...x, status: "done", patientId } : x)),
        );
        log("info", `✓ ${it.fileName} → ${patientId} (${values.length} values)`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        log("error", `Failed ${it.fileName}: ${msg}`);
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: "error", error: msg } : x)));
        toast.error(`Extraction failed: ${msg.slice(0, 120)}`);
      }
      done++;
      setProgress(Math.round((done / queue.length) * 100));
    }
    setProcessing(false);
    toast.success(`Processed ${queue.length} image(s)`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Upload reports</h1>
        <p className="mt-1 text-muted-foreground">
          Drop lab report screenshots or PDFs. Values are grouped by patient.
        </p>
      </div>

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Label htmlFor="pid">Patient ID for this batch (optional)</Label>
            <Input
              id="pid"
              value={patientHint}
              onChange={(e) => setPatientHint(e.target.value)}
              placeholder="e.g. hospital # 123456"
              className="mt-1.5"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Overrides the auto-detected ID. Use when the report doesn't show one clearly.
            </p>
          </div>
        </div>
      </Card>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className="cursor-pointer rounded-xl border-2 border-dashed border-border bg-card p-10 text-center transition hover:border-primary hover:bg-accent/30"
      >
        <UploadCloud className="mx-auto size-10 text-muted-foreground" />
        <div className="mt-3 font-medium">Drop images or PDFs here</div>
        <div className="text-sm text-muted-foreground">PNG, JPG, JPEG, PDF • Multiple files supported</div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,.pdf"
          hidden
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
      </div>

      {items.length > 0 && (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {items.length} file(s) • {items.filter((i) => i.status === "done").length} done
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setItems([])} disabled={processing}>
                Clear
              </Button>
              <Button onClick={process} disabled={processing || !items.some((i) => i.status === "queued")}>
                {processing ? <><Loader2 className="mr-2 size-4 animate-spin" />Processing…</> : "Start extraction"}
              </Button>
            </div>
          </div>
          {processing && <Progress value={progress} className="mb-4" />}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => (
              <div key={it.id} className="overflow-hidden rounded-lg border bg-background">
                <img src={it.dataUrl} alt="" className="h-32 w-full object-cover" />
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{it.fileName}</div>
                      {it.patientId && (
                        <div className="mt-0.5 text-xs text-muted-foreground">→ {it.patientId}</div>
                      )}
                    </div>
                    <StatusIcon status={it.status} />
                  </div>
                  {it.error && (
                    <div className="mt-2 text-xs text-destructive">{it.error.slice(0, 100)}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: Item["status"] }) {
  if (status === "processing") return <Loader2 className="size-4 shrink-0 animate-spin text-primary" />;
  if (status === "done") return <CheckCircle2 className="size-4 shrink-0 text-[color:var(--success)]" />;
  if (status === "error") return <XCircle className="size-4 shrink-0 text-destructive" />;
  return <FileImage className="size-4 shrink-0 text-muted-foreground" />;
}
