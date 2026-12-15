"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, TextField } from "@rumbo/ui";
import messages from "../../../messages/es.json";
import { authClient } from "../../../lib/auth-client";
import { registerSchema, type RegisterFormValues } from "../schemas/auth.schema";

/** M1 registration screen: email/password account, then onboarding. */
export function RegisterScreen() {
  const copy = messages.auth.register;
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterFormValues) {
    setError(undefined);
    const result = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      callbackURL: "/onboarding",
    });
    if (result.error) {
      setError(result.error.message ?? copy.error);
      return;
    }
    window.location.assign("/onboarding");
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-[440px] rounded-panel border border-border bg-surface p-9 shadow-[0_18px_50px_rgb(27,30,43,0.08)] max-md:p-[28px_22px]" aria-labelledby="register-title">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/">
          {messages.brand.name}
        </Link>
        <h1 id="register-title" className="mt-3 mb-2 text-[clamp(1.75rem,4vw,2.25rem)]">{copy.title}</h1>
        <p className="text-text-muted">{copy.description}</p>
        <form className="mt-7 grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextField id="name" label={copy.name} autoComplete="name" error={errors.name?.message} {...register("name")} />
          <TextField id="email" label={copy.email} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <TextField id="password" label={copy.password} type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
          {error ? (
            <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? messages.auth.common.loading : copy.submit}
          </Button>
        </form>
        <p className="mt-6 text-center text-[0.9rem] text-text-muted [&>a]:font-bold [&>a]:text-primary-strong">
          {copy.loginPrompt} <Link href="/login">{copy.loginLink}</Link>
        </p>
      </section>
    </main>
  );
}
