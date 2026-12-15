"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, TextField } from "@rumbo/ui";
import messages from "../../../messages/es.json";
import { authClient } from "../../../lib/auth-client";
import { loginSchema, type LoginFormValues } from "../schemas/auth.schema";

/** M1 login screen: email/password primary, Google secondary (spec §15). */
export function LoginScreen() {
  const copy = messages.auth.login;
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginFormValues) {
    setError(undefined);
    const result = await authClient.signIn.email({
      email: values.email,
      password: values.password,
      callbackURL: "/dashboard",
    });
    if (result.error) {
      setError(result.error.message ?? copy.error);
      return;
    }
    window.location.assign("/dashboard");
  }

  async function handleGoogle() {
    setError(undefined);
    const result = await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
    if (result.error) setError(result.error.message ?? copy.error);
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <Link className="brand" href="/">
          {messages.brand.name}
        </Link>
        <h1 id="login-title">{copy.title}</h1>
        <p className="muted">{copy.description}</p>
        <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextField id="email" label={copy.email} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <TextField id="password" label={copy.password} type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? messages.auth.common.loading : copy.submit}
          </Button>
          <div className="divider">o</div>
          <Button variant="secondary" onClick={handleGoogle}>
            {copy.google}
          </Button>
        </form>
        <p className="auth-footer">
          {copy.registerPrompt} <Link href="/register">{copy.registerLink}</Link>
        </p>
      </section>
    </main>
  );
}
