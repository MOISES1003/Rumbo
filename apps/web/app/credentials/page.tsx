"use client";

import { useEffect, useState } from "react";
import messages from "../../messages/es.json";

type Provider = "google" | "anthropic" | "openai" | "groq" | "openrouter";
type Credential = { id: string; provider: Provider; last4: string; status: "active" | "revoked" | "expired" };

export default function CredentialsPage() {
  const copy = messages.credentials;
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [provider, setProvider] = useState<Provider>("google");
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch("/api/credentials");
    if (response.ok) setCredentials(await response.json() as Credential[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  async function add(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    const response = await fetch("/api/credentials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, key }) });
    if (!response.ok) setError(copy.addError); else { setKey(""); await load(); }
    setSaving(false);
  }

  async function remove(id: string) {
    if (!window.confirm(copy.removeConfirmation)) return;
    const response = await fetch(`/api/credentials/${id}`, { method: "DELETE" });
    if (response.ok) setCredentials((items) => items.filter((item) => item.id !== id)); else setError(copy.removeError);
  }

  return <main className="auth-shell"><section className="auth-card wide-card">
    <a className="text-link" href="/dashboard">← {copy.back}</a>
    <p className="eyebrow">{copy.eyebrow}</p><h1>{copy.title}</h1><p className="muted">{copy.description}</p>
    <form className="stack-form" onSubmit={add}>
      <label>{copy.provider}<select value={provider} onChange={(event) => setProvider(event.target.value as Provider)}>{Object.entries(copy.providers).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>{copy.key}<input value={key} onChange={(event) => setKey(event.target.value)} type="password" required autoComplete="off" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}<button disabled={saving} type="submit">{saving ? copy.adding : copy.add}</button>
    </form>
    <div className="credential-list" aria-live="polite">{loading ? <p className="muted">{copy.adding}</p> : credentials.length === 0 ? <p className="muted">{copy.empty}</p> : credentials.map((item) => <article className="credential-item" key={item.id}><div><strong>{copy.providers[item.provider]}</strong><p className="muted">{copy.last4} •••• {item.last4}</p></div><div><span className="status-pill">{copy[item.status]}</span><button className="secondary-button" onClick={() => remove(item.id)} type="button">{copy.remove}</button></div></article>)}</div>
  </section></main>;
}
