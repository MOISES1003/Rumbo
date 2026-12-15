import { redirect } from "next/navigation";
import { Button, Card } from "@rumbo/ui";
import Link from "next/link";
import messages from "../../../messages/es.json";
import { getCurrentSession } from "../../../lib/session";
import { createSettingsRepository } from "../../../lib/settings";

export default async function AdminUsersPage() {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") redirect("/dashboard");

  const repo = createSettingsRepository();
  const users = await repo.getUsers();
  const copy = messages.admin;

  async function toggleUserStatusAction(formData: FormData) {
    "use server";
    const currentSession = await getCurrentSession();
    if (!currentSession || currentSession.user.role !== "admin") throw new Error("Unauthorized");

    const userId = String(formData.get("userId"));
    const currentStatus = String(formData.get("currentStatus"));
    const newStatus = currentStatus === "active" ? "suspended" : "active";

    const repository = createSettingsRepository();
    await repository.setUserStatus(userId, newStatus, currentSession.user.id);
    redirect("/admin/users");
  }

  return (
    <main className="mx-auto w-full max-w-[1180px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <header className="mb-7">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/dashboard">{messages.brand.name}</Link>
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
        <div className="flex items-end justify-between gap-6 max-md:flex-col max-md:items-start">
          <div>
            <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{copy.users}</h1>
            <p className="text-text-muted">Supervisa y administra el estado de las cuentas de usuario.</p>
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/admin">← Volver al panel</Link>
        </div>
      </header>

      <Card style={{ marginTop: "24px" }}>
        {users.length === 0 ? (
          <p className="text-text-muted">No hay usuarios registrados.</p>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {users.map((u) => (
              <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px", background: "var(--surface-muted)", borderRadius: "10px", gap: "16px" }}>
                <div style={{ display: "grid", gap: "4px" }}>
                  <strong>{u.name} ({u.email})</strong>
                  <span className="text-text-muted" style={{ fontSize: "0.85rem" }}>Rol: {u.role} | Estado: <span style={{ color: u.status === "active" ? "var(--success)" : "var(--danger)" }}>{u.status}</span> | Creado: {new Date(u.createdAt).toLocaleDateString()}</span>
                </div>
                {u.role !== "admin" && (
                  <form action={toggleUserStatusAction}>
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="currentStatus" value={u.status} />
                    <Button variant={u.status === "active" ? "danger" : "primary"} type="submit">
                      {u.status === "active" ? copy.suspend : copy.activate}
                    </Button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}
