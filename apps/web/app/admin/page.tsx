import { redirect } from "next/navigation";
import Link from "next/link";
import { Card } from "@rumbo/ui";
import messages from "../../messages/es.json";
import { getCurrentSession } from "../../lib/session";

export default async function AdminOverviewPage() {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") redirect("/dashboard");
  if (session.user.status === "suspended") redirect("/");

  const copy = messages.admin;

  return (
    <main className="modules-page">
      <header className="modules-header">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/dashboard">{messages.brand.name}</Link>
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
        <div className="modules-title-row">
          <div>
            <h1>{copy.title}</h1>
            <p className="muted">Panel de control y configuración global de la plataforma Rumbo.</p>
          </div>
          <Link className="button secondary" href="/dashboard">Volver al estudio</Link>
        </div>
      </header>

      <section className="module-grid" style={{ marginTop: "28px" }}>
        <Card className="module-card module-violet">
          <h2>{copy.settings}</h2>
          <p className="muted">Modifica los límites globales, nota mínima de aprobación y parámetros de IA.</p>
          <Link className="button dashboard-action" href="/admin/settings">Gestionar ajustes</Link>
        </Card>
        <Card className="module-card module-blue">
          <h2>{copy.users}</h2>
          <p className="muted">Supervisa cuentas de usuarios y gestiona su estado activo o suspendido.</p>
          <Link className="button dashboard-action" href="/admin/users">Ver usuarios</Link>
        </Card>
        <Card className="module-card module-green">
          <h2>{copy.auditLogs}</h2>
          <p className="muted">Consulta el historial de acciones y cambios realizados por administradores.</p>
          <Link className="button dashboard-action" href="/admin/audit-logs">Ver auditoría</Link>
        </Card>
      </section>
    </main>
  );
}
