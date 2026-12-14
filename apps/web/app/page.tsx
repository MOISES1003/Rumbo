import Link from "next/link";
import messages from "../messages/es.json";

export default function HomePage() {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="home-title">
        <span className="brand">{messages.brand.name}</span>
        <h1 id="home-title">{messages.brand.tagline}</h1>
        <p className="muted">Un espacio de estudio guiado para avanzar con claridad y a tu propio ritmo.</p>
        <div className="form">
          <Link className="button" href="/login">{messages.auth.login.submit}</Link>
          <Link className="button secondary" href="/register">{messages.auth.register.submit}</Link>
        </div>
      </section>
    </main>
  );
}
