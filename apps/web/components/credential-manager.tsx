"use client";

import type { AIProviderId } from "@rumbo/core/provider";
import { aiProviderSchema } from "@rumbo/core/provider";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { z } from "zod";

interface CredentialManagerProps {
  readonly enabledProviders: readonly AIProviderId[];
}

const credentialSchema = z.object({
  id: z.string().uuid(),
  provider: aiProviderSchema,
  last4: z.string().length(4),
  status: z.string(),
  createdAt: z.string(),
});

const credentialsResponseSchema = z.object({
  credentials: z.array(credentialSchema),
});

type CredentialView = z.infer<typeof credentialSchema>;

export function CredentialManager({
  enabledProviders,
}: CredentialManagerProps) {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const [credentials, setCredentials] = useState<CredentialView[]>([]);
  const [provider, setProvider] = useState<AIProviderId>(
    enabledProviders[0] ?? "google",
  );
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingFailed, setLoadingFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadCredentials = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setLoadingFailed(false);

    try {
      const response = await fetch("/api/credentials");
      if (!response.ok) {
        setLoadingFailed(true);
        return;
      }

      const parsed = credentialsResponseSchema.safeParse(await response.json());
      if (!parsed.success) {
        setLoadingFailed(true);
        return;
      }
      setCredentials(parsed.data.credentials);
    } catch {
      setLoadingFailed(true);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCredentials();
  }, [loadCredentials]);

  useEffect(() => {
    const firstProvider = enabledProviders[0];
    if (firstProvider && !enabledProviders.includes(provider)) {
      setProvider(firstProvider);
    }
  }, [enabledProviders, provider]);

  async function addKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/credentials", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, key }),
      });

      if (!response.ok) {
        setError(
          response.status === 422
            ? t("invalidKey")
            : response.status === 503
              ? t("providerUnavailable")
              : response.status === 409
                ? t("keyLimitReached")
                : t("keySaveFailed"),
        );
        return;
      }

      setKey("");
      await loadCredentials(false);
      router.refresh();
    } catch {
      setError(t("requestFailed"));
    } finally {
      setPending(false);
    }
  }

  async function deleteKey(credential: CredentialView) {
    if (!window.confirm(t("confirmKeyDeletion"))) return;
    setDeletingId(credential.id);
    setError("");

    try {
      const response = await fetch(
        `/api/credentials/${encodeURIComponent(credential.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError(t("deleteKeyFailed"));
        return;
      }

      setCredentials((current) =>
        current.filter((item) => item.id !== credential.id),
      );
      router.refresh();
    } catch {
      setError(t("deleteKeyFailed"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section
      className="form-card credential-manager"
      aria-labelledby="credential-manager-title"
    >
      <h2 className="form-title" id="credential-manager-title">
        {t("keysTitle")}
      </h2>
      <p className="form-description">{t("keysDescription")}</p>
      {loading ? (
        <p className="form-description" role="status">
          {t("loadingCredentials")}
        </p>
      ) : loadingFailed ? (
        <div className="auth-action">
          <p className="form-error" role="alert">
            {t("keysLoadFailed")}
          </p>
          <button
            className="button button-secondary"
            onClick={() => void loadCredentials()}
            type="button"
          >
            {t("retry")}
          </button>
        </div>
      ) : credentials.length === 0 ? (
        <p className="form-description">{t("noKeys")}</p>
      ) : (
        <ul className="credential-list" aria-label={t("keysList")}>
          {credentials.map((credential) => (
            <li className="credential-item" key={credential.id}>
              <span>
                {t(`providers.${credential.provider}`)} ···· {credential.last4}
              </span>
              <button
                aria-label={t("deleteKeyFor", {
                  provider: t(`providers.${credential.provider}`),
                })}
                className="button button-danger"
                disabled={deletingId === credential.id}
                onClick={() => void deleteKey(credential)}
                type="button"
              >
                {deletingId === credential.id ? t("deleting") : t("deleteKey")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {enabledProviders.length > 0 ? (
        <form className="credential-form" onSubmit={addKey}>
          <label className="form-label">
            {t("provider")}
            <select
              className="form-control"
              onChange={(event) => {
                const selected = enabledProviders.find(
                  (item) => item === event.target.value,
                );
                if (selected) setProvider(selected);
              }}
              value={provider}
            >
              {enabledProviders.map((item) => (
                <option key={item} value={item}>
                  {t(`providers.${item}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="form-label">
            {t("key")}
            <input
              autoComplete="off"
              className="form-control"
              onChange={(event) => setKey(event.target.value)}
              required
              type="password"
              value={key}
            />
          </label>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <button
            className="button button-primary"
            disabled={pending || key.trim().length < 8}
            type="submit"
          >
            {pending ? t("saving") : t("addKey")}
          </button>
        </form>
      ) : (
        <p className="form-description">{t("noProvidersEnabled")}</p>
      )}
    </section>
  );
}
