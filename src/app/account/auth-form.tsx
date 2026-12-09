"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const creating = mode === "sign-up";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    setBusy(true);
    setError("");
    try {
      const result = creating
        ? await authClient.signUp.email({
            name: String(data.get("name") || "").trim(),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
      if (!result.error) {
        window.location.replace("/account");
        return;
      }
      if (result.error.status === 429)
        setError("Too many attempts. Please try again later.");
      else
        setError(
          creating
            ? "Could not create that account. Check your details or sign in if you already have an account."
            : "Could not sign in. Check your email and password and try again.",
        );
    } catch {
      setError("Could not reach the account service. Please try again.");
    }
    setBusy(false);
  }
  return (
    <form className="account-form" onSubmit={submit}>
      {creating && (
        <label>
          Display name
          <input required name="name" autoComplete="nickname" maxLength={100} />
        </label>
      )}
      <label>
        Email address
        <input
          type="email"
          required
          name="email"
          autoComplete="email"
          maxLength={254}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          required
          name="password"
          autoComplete={creating ? "new-password" : "current-password"}
          minLength={creating ? 12 : undefined}
          maxLength={128}
          aria-describedby={creating ? "password-help" : undefined}
        />
      </label>
      {creating && (
        <small id="password-help">Use at least 12 characters.</small>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="cta" disabled={busy}>
        {busy ? "Please wait…" : creating ? "Create account" : "Sign in"}
      </button>
      <Link href={creating ? "/sign-in" : "/sign-up"}>
        {creating ? "Already registered? Sign in" : "Create an account"}
      </Link>
    </form>
  );
}
