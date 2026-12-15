import { redirect } from "next/navigation";
import { Card } from "@rumbo/ui";
import Link from "next/link";
import messages from "../../../messages/es.json";
import { getCurrentSession } from "../../../lib/session";
import { createSettingsRepository } from "../../../lib/settings";

export default async function AdminAuditLogsPage() {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") redirect("/dashboard");

  const repo = createSettingsRepository();
  const logs = await repo.getAuditLogs();
  const copy = messages.admin;

  return (
    <main className="mx-auto w-full max-w-[1180px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <header className="mb-7">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/dashboard">{messages.brand.name}</Link>
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
        <div className="flex items-end justify-between gap-6 max-md:flex-col max-md:items-start">
          <div>
            <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{copy.auditLogs}</h1>
            <p className="text-text-muted">Historial de cambios y acciones realizadas en la administración.</p>
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/admin">← Volver al panel</Link>
        </div>
      </header>

      <Card style={{ marginTop: "24px" }}>
        {logs.length === 0 ? (
          <p className="text-text-muted">No hay registros de auditoría todavía.</p>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {logs.map((log) => (
              <div key={log.id} style={{ padding: "16px", background: "var(--surface-muted)", borderRadius: "10px", display: "grid", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{log.action} — <span style={{ color: "var(--primary)" }}>{log.target}</span></strong>
                  <span className="text-text-muted" style={{ fontSize: "0.85rem" }}>{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-text-muted" style={{ fontSize: "0.9rem", margin: 0 }}>Administrador: {log.admin.name} ({log.admin.email})</p>
                <div style={{ fontSize: "0.85rem", display: "flex", gap: "16px", marginTop: "4px" }}>
                  <span><strong>Anterior:</strong> {JSON.stringify(log.oldValue)}</span>
                  <span><strong>Nuevo:</strong> {JSON.stringify(log.newValue)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}
