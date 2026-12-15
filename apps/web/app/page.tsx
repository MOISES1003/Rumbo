import Link from "next/link";
import messages from "../messages/es.json";

export default function HomePage() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-[440px] rounded-panel border border-border bg-surface p-9 shadow-[0_18px_50px_rgb(27,30,43,0.08)] max-md:p-[28px_22px]" aria-labelledby="home-title">
        <span className="font-bold tracking-[-0.02em] text-primary">{messages.brand.name}</span>
        <h1 id="home-title" className="mt-3 mb-2 text-[clamp(1.75rem,4vw,2.25rem)]">{messages.brand.tagline}</h1>
        <p className="text-text-muted">Un espacio de estudio guiado para avanzar con claridad y a tu propio ritmo.</p>
        <div className="mt-7 grid gap-4">
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong" href="/login">{messages.auth.login.submit}</Link>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/register">{messages.auth.register.submit}</Link>
        </div>
      </section>
    </main>
  );
}
