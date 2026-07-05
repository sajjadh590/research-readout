import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/settings")({ component: SettingsPage });

function SettingsPage() {
  const providers = useApp((s) => s.providers);
  const setProviders = useApp((s) => s.setProviders);
  const reset = useApp((s) => s.reset);
  const fallbackGeminiKey = useApp((s) => s.fallbackGeminiKey);
  const fallbackGeminiModel = useApp((s) => s.fallbackGeminiModel);
  const autoFallback = useApp((s) => s.autoFallback);
  const setFallbackGeminiKey = useApp((s) => s.setFallbackGeminiKey);
  const setFallbackGeminiModel = useApp((s) => s.setFallbackGeminiModel);
  const setAutoFallback = useApp((s) => s.setAutoFallback);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-muted-foreground">AI providers, models, and data.</p>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-medium">Automatic fallback</div>
            <p className="text-xs text-muted-foreground">
              When Lovable AI credits run out or rate-limits hit, automatically retry with your own Google Gemini API key.
            </p>
          </div>
          <Switch checked={autoFallback} onCheckedChange={setAutoFallback} />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label className="text-xs">Google Gemini API key</Label>
            <Input
              type="password"
              placeholder="AIza..."
              value={fallbackGeminiKey}
              onChange={(e) => setFallbackGeminiKey(e.target.value)}
              className="mt-1"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Get a free key at aistudio.google.com/apikey. Stored in this browser only.
            </p>
          </div>
          <div>
            <Label className="text-xs">Model</Label>
            <Input
              value={fallbackGeminiModel}
              onChange={(e) => setFallbackGeminiModel(e.target.value)}
              placeholder="gemini-2.5-flash"
              className="mt-1"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Default: gemini-2.5-flash (free tier, vision-capable).
            </p>
          </div>
        </div>
        {fallbackGeminiKey && autoFallback && (
          <div className="mt-3 rounded-md border border-[color:var(--success,#10b981)]/40 bg-[color:var(--success,#10b981)]/10 p-2 text-xs">
            ✓ Fallback active — extractions will automatically switch to Gemini {fallbackGeminiModel} if Lovable AI is unavailable.
          </div>
        )}
      </Card>

      <Card className="p-5">
        <div className="mb-4">
          <div className="font-medium">AI providers</div>
          <p className="text-xs text-muted-foreground">
            Extraction currently uses Lovable AI (Gemini) — no key required. Add keys to enable free fallback providers.
          </p>
        </div>
        <div className="space-y-3">
          {providers
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map((p) => (
              <div key={p.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium">{p.label}</div>
                    <div className="text-xs text-muted-foreground">Priority {p.priority}</div>
                  </div>
                  <Switch
                    checked={p.enabled}
                    disabled={p.id === "lovable"}
                    onCheckedChange={(v) =>
                      setProviders(providers.map((x) => (x.id === p.id ? { ...x, enabled: v } : x)))
                    }
                  />
                </div>
                {p.id !== "lovable" && (
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div>
                      <Label className="text-xs">API key</Label>
                      <Input
                        type="password"
                        placeholder="Paste key"
                        value={p.apiKey ?? ""}
                        onChange={(e) =>
                          setProviders(providers.map((x) => (x.id === p.id ? { ...x, apiKey: e.target.value } : x)))
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Model</Label>
                      <Input
                        value={p.model ?? ""}
                        onChange={(e) =>
                          setProviders(providers.map((x) => (x.id === p.id ? { ...x, model: e.target.value } : x)))
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-md bg-[color:var(--warning)]/15 p-3 text-xs">
          <AlertTriangle className="size-4 text-[color:var(--warning-foreground)]" />
          Additional providers are wired in Settings but not yet routed. Lovable AI (Gemini) handles all extraction in v1.
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 font-medium">Data</div>
        <p className="mb-3 text-sm text-muted-foreground">
          Your data lives in this browser only. Nothing is uploaded to a persistent server.
        </p>
        <Button
          variant="destructive"
          onClick={() => {
            if (confirm("Delete ALL patients, images, and history?")) {
              reset();
              toast.success("All data cleared");
            }
          }}
        >
          Clear all data
        </Button>
      </Card>
    </div>
  );
}
