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
    <main className="grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-[440px] rounded-panel border border-border bg-surface p-9 shadow-[0_18px_50px_rgb(27,30,43,0.08)] max-md:p-[28px_22px]" aria-labelledby="login-title">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/">
          {messages.brand.name}
        </Link>
        <h1 id="login-title" className="mt-3 mb-2 text-[clamp(1.75rem,4vw,2.25rem)]">{copy.title}</h1>
        <p className="text-text-muted">{copy.description}</p>
        <form className="mt-7 grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextField id="email" label={copy.email} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <TextField id="password" label={copy.password} type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
          {error ? (
            <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? messages.auth.common.loading : copy.submit}
          </Button>
          <div className="flex items-center gap-3 text-sm text-text-muted before:h-px before:flex-1 before:bg-border before:content-[''] after:h-px after:flex-1 after:bg-border after:content-['']">o</div>
          <Button variant="secondary" onClick={handleGoogle}>
            {copy.google}
          </Button>
        </form>
        <p className="mt-6 text-center text-[0.9rem] text-text-muted [&>a]:font-bold [&>a]:text-primary-strong">
          {copy.registerPrompt} <Link href="/register">{copy.registerLink}</Link>
        </p>
      </section>
    </main>
  );
}
