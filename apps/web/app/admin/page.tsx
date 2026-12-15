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
    <main className="mx-auto w-full max-w-[1180px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <header className="mb-7">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/dashboard">{messages.brand.name}</Link>
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
        <div className="flex items-end justify-between gap-6 max-md:flex-col max-md:items-start">
          <div>
            <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{copy.title}</h1>
            <p className="text-text-muted">Panel de control y configuración global de la plataforma Rumbo.</p>
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/dashboard">Volver al estudio</Link>
        </div>
      </header>

      <section className="mt-7 grid gap-[18px] [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
        <Card className="grid gap-3 p-[22px]" style={{ borderTopWidth: 5, borderTopColor: "#7565d8" }}>
          <h2>{copy.settings}</h2>
          <p className="text-text-muted">Modifica los límites globales, nota mínima de aprobación y parámetros de IA.</p>
          <Link className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong" href="/admin/settings">Gestionar ajustes</Link>
        </Card>
        <Card className="grid gap-3 p-[22px]" style={{ borderTopWidth: 5, borderTopColor: "#3d82d7" }}>
          <h2>{copy.users}</h2>
          <p className="text-text-muted">Supervisa cuentas de usuarios y gestiona su estado activo o suspendido.</p>
          <Link className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong" href="/admin/users">Ver usuarios</Link>
        </Card>
        <Card className="grid gap-3 p-[22px]" style={{ borderTopWidth: 5, borderTopColor: "#3d9b73" }}>
          <h2>{copy.auditLogs}</h2>
          <p className="text-text-muted">Consulta el historial de acciones y cambios realizados por administradores.</p>
          <Link className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong" href="/admin/audit-logs">Ver auditoría</Link>
        </Card>
      </section>
    </main>
  );
}
