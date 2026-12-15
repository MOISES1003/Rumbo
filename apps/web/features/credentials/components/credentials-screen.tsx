"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Skeleton } from "@rumbo/ui";
import messages from "../../../messages/es.json";
import type { PublicCredential } from "../api/credentials-api";
import { useAddCredential, useCredentials, useDeleteCredential } from "../hooks/use-credentials";

/** Container for the M3 key vault screen: query/mutation state over TanStack cache. */
export function CredentialsScreen({ initialCredentials }: { initialCredentials?: PublicCredential[] }) {
  const copy = messages.credentials;
  const { data: credentials = [], isLoading, error: queryError } = useCredentials(initialCredentials);
  const addCredentialMutation = useAddCredential();
  const deleteCredentialMutation = useDeleteCredential();
  const [key, setKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (queryError?.message === "UNAUTHENTICATED") window.location.assign("/login");
  }, [queryError]);

  function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    addCredentialMutation.mutate(key, {
      onSuccess: () => setKey(""),
      onError: (mutationError) => {
        if (mutationError.message === "UNAUTHENTICATED") window.location.assign("/login");
        else setError(copy.addError);
      },
    });
  }

  function handleRemove(id: string) {
    if (!window.confirm(copy.removeConfirmation)) return;
    setError("");
    deleteCredentialMutation.mutate(id, {
      onError: (mutationError) => {
        if (mutationError.message === "UNAUTHENTICATED") window.location.assign("/login");
        else setError(copy.removeError);
      },
    });
  }

  const guide = copy.guides.google;

  return (
    <main className="auth-shell">
      <section className="auth-card wide-card">
        <a className="text-link" href="/dashboard">
          ← {copy.back}
        </a>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="muted">{copy.description}</p>
        <div style={{ padding: "12px 16px", background: "var(--surface-muted)", borderRadius: "8px", margin: "16px 0", fontSize: "0.875rem" }} className="muted">
          {copy.disclaimer}
        </div>
        <form className="stack-form" onSubmit={handleAdd}>
          <label>
            {copy.key}
            <input value={key} onChange={(event) => setKey(event.target.value)} type="password" required autoComplete="off" />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={addCredentialMutation.isPending}>
            {addCredentialMutation.isPending ? copy.adding : copy.add}
          </Button>
        </form>

        <div style={{ marginTop: "20px", padding: "16px", background: "var(--surface-muted)", borderRadius: "12px", border: "1px solid var(--border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <strong>{guide.title}</strong>
            <a href={guide.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary-strong)", fontWeight: 700 }}>
              {copy.openConsole} ↗
            </a>
          </div>
          <ol style={{ margin: "0", paddingLeft: "20px", fontSize: "0.875rem", lineHeight: "1.5" }} className="muted">
            {guide.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="credential-list" aria-live="polite">
          {isLoading ? (
            <Skeleton label={copy.adding} height={72} />
          ) : credentials.length === 0 ? (
            <p className="muted">{copy.empty}</p>
          ) : (
            credentials.map((item) => (
              <article className="credential-item" key={item.id}>
                <div>
                  <strong>{copy.providers.google}</strong>
                  <p className="muted">
                    {copy.last4} •••• {item.last4}
                  </p>
                </div>
                <div>
                  <Badge>{copy[item.status]}</Badge>
                  <button className="secondary-button" onClick={() => handleRemove(item.id)} type="button">
                    {copy.remove}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
        <div style={{ marginTop: "24px", borderTop: "1px solid var(--border)", paddingTop: "16px" }}>
          <a className="secondary-button" style={{ display: "inline-block", padding: "10px 16px", borderRadius: "8px", border: "1px solid var(--border)", textAlign: "center" }} href="/api/account/export">
            {copy.exportData}
          </a>
        </div>
      </section>
    </main>
  );
}
