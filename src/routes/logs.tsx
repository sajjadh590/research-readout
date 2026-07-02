import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/logs")({ component: LogsPage });

function LogsPage() {
  const logs = useApp((s) => s.logs);
  const clear = useApp((s) => s.clearLogs);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Logs</h1>
          <p className="mt-1 text-muted-foreground">Extraction activity from this session.</p>
        </div>
        <Button variant="outline" onClick={clear} disabled={!logs.length}>Clear</Button>
      </div>
      <Card className="p-0">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No logs yet.</div>
        ) : (
          <div className="max-h-[70vh] divide-y overflow-auto font-mono text-xs">
            {logs.map((l) => (
              <div key={l.id} className="flex gap-3 px-4 py-2">
                <span className="text-muted-foreground">{new Date(l.ts).toLocaleTimeString()}</span>
                <span className={cn(
                  "font-semibold uppercase",
                  l.level === "error" && "text-destructive",
                  l.level === "warn" && "text-[color:var(--warning-foreground)]",
                  l.level === "info" && "text-primary",
                )}>{l.level}</span>
                <span className="flex-1">{l.message}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
