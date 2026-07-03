import { createFileRoute, Link } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, ClipboardList, FileSpreadsheet, Activity } from "lucide-react";

export const Route = createFileRoute("/")({ component: Dashboard });

function Dashboard() {
  const patientsMap = useApp((s) => s.patients);
  const exportHistory = useApp((s) => s.exportHistory);
  const patients = Object.values(patientsMap);
  const totalValues = patients.reduce((a, p) => a + p.values.length, 0);
  const reviewed = patients.filter((p) => p.reviewed).length;
  const avgConf =
    totalValues === 0
      ? 0
      : patients.reduce((a, p) => a + p.values.reduce((x, v) => x + v.confidence, 0), 0) /
        totalValues;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Extract lab values from report screenshots into publication-ready Excel.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Patients" value={patients.length} icon={<Activity className="size-4" />} />
        <Stat label="Lab values" value={totalValues} />
        <Stat label="Reviewed" value={`${reviewed}/${patients.length}`} />
        <Stat label="Avg confidence" value={`${Math.round(avgConf * 100)}%`} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ActionCard
          to="/upload"
          icon={<Upload className="size-5" />}
          title="Upload reports"
          desc="Drag & drop images or PDFs. Group by patient ID."
        />
        <ActionCard
          to="/review"
          icon={<ClipboardList className="size-5" />}
          title="Review extractions"
          desc="Edit low-confidence values side-by-side with source images."
        />
        <ActionCard
          to="/export"
          icon={<FileSpreadsheet className="size-5" />}
          title="Export dataset"
          desc="One row per patient. Excel, CSV, or JSON."
        />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Recent patients</h2>
        {patients.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No patients yet. <Link to="/upload" className="text-primary underline">Upload your first report</Link>.
          </Card>
        ) : (
          <Card className="divide-y">
            {patients.slice(0, 8).map((p) => (
              <Link
                key={p.id}
                to="/review"
                className="flex items-center justify-between px-4 py-3 hover:bg-accent/40"
              >
                <div>
                  <div className="font-medium">{p.id}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.values.length} values • {p.reviewed ? "Reviewed" : "Pending"}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.admissionDate ?? "—"}
                </div>
              </Link>
            ))}
          </Card>
        )}
      </div>

      {exportHistory.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Export history</h2>
          <Card className="divide-y">
            {exportHistory.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>{e.fileName}</span>
                <span className="text-muted-foreground">
                  {e.patientCount} patients • {new Date(e.ts).toLocaleString()}
                </span>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </Card>
  );
}

function ActionCard({ to, icon, title, desc }: { to: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Card className="p-5">
      <div className="mb-3 grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground">{icon}</div>
      <div className="font-semibold">{title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      <Button asChild variant="outline" size="sm" className="mt-4">
        <Link to={to}>Open</Link>
      </Button>
    </Card>
  );
}
