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
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="register-title">
        <Link className="brand" href="/">
          {messages.brand.name}
        </Link>
        <h1 id="register-title">{copy.title}</h1>
        <p className="muted">{copy.description}</p>
        <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextField id="name" label={copy.name} autoComplete="name" error={errors.name?.message} {...register("name")} />
          <TextField id="email" label={copy.email} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <TextField id="password" label={copy.password} type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? messages.auth.common.loading : copy.submit}
          </Button>
        </form>
        <p className="auth-footer">
          {copy.loginPrompt} <Link href="/login">{copy.loginLink}</Link>
        </p>
      </section>
    </main>
  );
}
