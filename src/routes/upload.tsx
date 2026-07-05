import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import {
  UploadCloud,
  Loader2,
  CheckCircle2,
  XCircle,
  FileImage,
  Users,
  User,
  ChevronDown,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { fileToDataUrl, pdfToImages } from "@/lib/pdf-to-images";
import { extractFromImage } from "@/lib/extract.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { LabValue, ReportImage } from "@/lib/types";
import { DEFAULT_LAB_PARAMS, LAB_CATEGORIES, AGGREGATIONS } from "@/lib/lab-params";

export const Route = createFileRoute("/upload")({ component: UploadPage });

type Item = {
  id: string;
  fileName: string;
  dataUrl: string;
  mimeType: string;
  status: "queued" | "processing" | "done" | "error";
  patientId?: string;
  patientName?: string;
  error?: string;
};

function normalizeName(s?: string) {
  return (s ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

function UploadPage() {
  const extract = useServerFn(extractFromImage);
  const [items, setItems] = useState<Item[]>([]);
  const [patientHint, setPatientHint] = useState("");
  const [nameHint, setNameHint] = useState("");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showParams, setShowParams] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadMode = useApp((s) => s.uploadMode);
  const setUploadMode = useApp((s) => s.setUploadMode);
  const focusParams = useApp((s) => s.focusParams);
  const setFocusParams = useApp((s) => s.setFocusParams);
  const customVariables = useApp((s) => s.customVariables);
  const setCustomVariables = useApp((s) => s.setCustomVariables);
  const addImage = useApp((s) => s.addImage);
  const mergeExtraction = useApp((s) => s.mergeExtraction);
  const log = useApp((s) => s.log);
  const fallbackGeminiKey = useApp((s) => s.fallbackGeminiKey);
  const fallbackGeminiModel = useApp((s) => s.fallbackGeminiModel);
  const autoFallback = useApp((s) => s.autoFallback);

  const selectedSet = useMemo(() => new Set(focusParams), [focusParams]);
  const toggleParam = (name: string) => {
    const next = selectedSet.has(name)
      ? focusParams.filter((p) => p !== name)
      : [...focusParams, name];
    setFocusParams(next);
  };

  // aggregation map keyed by parameter -> list of aggregations selected
  const aggMap = useMemo(() => {
    const m: Record<string, string[]> = {};
    for (const v of customVariables) {
      m[v.parameter] = m[v.parameter] ? [...m[v.parameter], v.aggregation] : [v.aggregation];
    }
    return m;
  }, [customVariables]);

  const toggleAggregation = (param: string, agg: string) => {
    const existing = customVariables.find(
      (v) => v.parameter === param && v.aggregation === agg,
    );
    if (existing) {
      setCustomVariables(customVariables.filter((v) => v.id !== existing.id));
    } else {
      const aggLabel = AGGREGATIONS.find((a) => a.value === agg)?.label ?? agg;
      setCustomVariables([
        ...customVariables,
        {
          id: crypto.randomUUID(),
          label: `${param} ${aggLabel}`,
          parameter: param,
          aggregation: agg as never,
        },
      ]);
    }
  };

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
        } catch {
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

    // shared batch identity for "single" mode
    const singleBatchId =
      uploadMode === "single"
        ? patientHint.trim() || `Batch-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}`
        : null;
    const singleDisplayName = uploadMode === "single" ? nameHint.trim() || undefined : undefined;

    for (const it of queue) {
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: "processing" } : x)));
      try {
        log("info", `Extracting ${it.fileName}`);
        const result = (await extract({
          data: {
            imageDataUrl: it.dataUrl,
            mimeType: it.mimeType,
            hint:
              uploadMode === "single"
                ? `All uploads in this batch belong to a single patient${
                    singleDisplayName ? ` named ${singleDisplayName}` : ""
                  }${singleBatchId ? ` (id ${singleBatchId})` : ""}.`
                : "Multiple patients may be present across uploads; extract the patient's real name/ID from this specific image.",
            focusParams: focusParams.length ? focusParams : undefined,
            fallbackGeminiKey: autoFallback && fallbackGeminiKey ? fallbackGeminiKey : undefined,
            fallbackGeminiModel: fallbackGeminiModel || undefined,
          },
        })) as {
          patientId?: string;
          patientName?: string;
          age?: string;
          sex?: string;
          admissionDate?: string;
          dischargeDate?: string;
          reportDate?: string;
          values?: Array<Omit<LabValue, "confidence" | "sourceImageId"> & { confidence?: number }>;
          ocrText?: string;
          _provider?: string;
          _fallbackReason?: string;
        };
        if (result._provider === "gemini-direct") {
          log("warn", `⇢ Fallback to your Gemini key for ${it.fileName} (${result._fallbackReason ?? ""})`);
        }

        // Grouping logic
        let patientId: string;
        let displayName: string | undefined;
        if (uploadMode === "single") {
          patientId = singleBatchId!;
          displayName = singleDisplayName ?? result.patientName ?? undefined;
        } else {
          // auto: prefer explicit id, else name-based key, else date+file heuristic
          const rawId = result.patientId?.toString().trim();
          const rawName = result.patientName?.toString().trim();
          if (rawId) {
            patientId = rawId;
          } else if (rawName) {
            patientId = `name:${normalizeName(rawName)}`;
          } else {
            patientId = `Unknown-${new Date().toISOString().slice(0, 10)}`;
          }
          displayName = rawName || undefined;
        }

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
          displayName,
          age: result.age,
          sex: result.sex,
          admissionDate: result.admissionDate,
          dischargeDate: result.dischargeDate,
          values,
        });

        setItems((prev) =>
          prev.map((x) =>
            x.id === it.id
              ? { ...x, status: "done", patientId, patientName: displayName }
              : x,
          ),
        );
        log("info", `✓ ${it.fileName} → ${displayName ?? patientId} (${values.length} values)`);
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
          Drop lab report screenshots or PDFs. Powered by Google Gemini 3 Flash via Lovable AI.
        </p>
      </div>

      {/* Mode toggle */}
      <Card className="p-5">
        <div className="mb-3 font-medium">Batch mode</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ModeCard
            active={uploadMode === "single"}
            onClick={() => setUploadMode("single")}
            icon={<User className="size-4" />}
            title="Single patient batch"
            desc="All uploaded images belong to one patient. Best when reviewing one patient's chart."
          />
          <ModeCard
            active={uploadMode === "auto"}
            onClick={() => setUploadMode("auto")}
            icon={<Users className="size-4" />}
            title="Auto-detect multiple patients"
            desc="Group by patient name / ID / dates detected in each image. Best for mixed uploads."
          />
        </div>

        {uploadMode === "single" ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="pid">Patient ID (optional)</Label>
              <Input id="pid" value={patientHint} onChange={(e) => setPatientHint(e.target.value)}
                placeholder="e.g. 123456" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="pname">Patient name (optional)</Label>
              <Input id="pname" value={nameHint} onChange={(e) => setNameHint(e.target.value)}
                placeholder="e.g. Ali Rezaei" className="mt-1.5" />
            </div>
          </div>
        ) : (
          <p className="mt-4 text-xs text-muted-foreground">
            The AI will read patient name, ID, and dates from each image, then group images
            belonging to the same person automatically.
          </p>
        )}
      </Card>

      {/* Parameter picker */}
      <Card className="p-5">
        <button
          onClick={() => setShowParams(!showParams)}
          className="flex w-full items-center justify-between"
        >
          <div className="text-left">
            <div className="font-medium">Lab tests & aggregations</div>
            <div className="text-xs text-muted-foreground">
              {focusParams.length === 0 ? "Extracting ALL common tests" : `Extracting ${focusParams.length} test(s)`}
              {" • "}{customVariables.length} export columns configured
            </div>
          </div>
          <ChevronDown className={cn("size-4 transition-transform", showParams && "rotate-180")} />
        </button>

        {showParams && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-2 text-xs">
              <Button size="sm" variant="outline" onClick={() => setFocusParams([])}>
                Select all (default)
              </Button>
              <Button size="sm" variant="outline"
                onClick={() => setFocusParams(DEFAULT_LAB_PARAMS.map((p) => p.name))}>
                Explicit all
              </Button>
              <Button size="sm" variant="outline" onClick={() => setFocusParams([])}>
                Clear
              </Button>
              <span className="ml-auto text-muted-foreground">
                Uncheck a test to skip it entirely during extraction.
              </span>
            </div>

            {LAB_CATEGORIES.map((cat) => (
              <div key={cat}>
                <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{cat}</div>
                <div className="space-y-1.5">
                  {DEFAULT_LAB_PARAMS.filter((p) => p.category === cat).map((p) => {
                    const isSelected = selectedSet.has(p.name) || focusParams.length === 0;
                    const aggs = aggMap[p.name] ?? [];
                    return (
                      <div
                        key={p.name}
                        className="flex flex-wrap items-center gap-2 rounded-md border bg-background px-3 py-2"
                      >
                        <label className="flex min-w-[160px] items-center gap-2 text-sm">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleParam(p.name)}
                          />
                          <span className="font-medium">{p.name}</span>
                          {p.unit && (
                            <span className="text-xs text-muted-foreground">({p.unit})</span>
                          )}
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {AGGREGATIONS.map((a) => {
                            const on = aggs.includes(a.value);
                            return (
                              <button
                                key={a.value}
                                onClick={() => toggleAggregation(p.name, a.value)}
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 text-xs transition",
                                  on
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:bg-accent",
                                )}
                              >
                                {a.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Drop zone */}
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
        <div className="text-sm text-muted-foreground">
          PNG, JPG, JPEG, PDF • Multiple files supported
        </div>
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
              <Button
                onClick={process}
                disabled={processing || !items.some((i) => i.status === "queued")}
              >
                {processing ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Processing…
                  </>
                ) : (
                  "Start extraction"
                )}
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
                      {it.patientName && (
                        <div className="mt-0.5 truncate text-xs text-foreground">
                          {it.patientName}
                        </div>
                      )}
                      {it.patientId && (
                        <div className="mt-0.5 truncate text-xs text-muted-foreground">
                          → {it.patientId}
                        </div>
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

function ModeCard({
  active,
  onClick,
  icon,
  title,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-lg border-2 p-4 text-left transition",
        active ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
      )}
    >
      <div className="mb-1.5 flex items-center gap-2">
        <div
          className={cn(
            "grid size-7 place-items-center rounded-md",
            active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {icon}
        </div>
        <div className="font-medium">{title}</div>
      </div>
      <div className="text-xs text-muted-foreground">{desc}</div>
    </button>
  );
}

function StatusIcon({ status }: { status: Item["status"] }) {
  if (status === "processing")
    return <Loader2 className="size-4 shrink-0 animate-spin text-primary" />;
  if (status === "done") return <CheckCircle2 className="size-4 shrink-0 text-[color:var(--success)]" />;
  if (status === "error") return <XCircle className="size-4 shrink-0 text-destructive" />;
  return <FileImage className="size-4 shrink-0 text-muted-foreground" />;
}
