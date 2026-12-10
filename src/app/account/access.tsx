import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuth } from "@/lib/auth/server";
import { AuthForm } from "./auth-form";
import { SignOut } from "./sign-out";
import "./account.css";

export async function Access({
  mode,
}: {
  mode: "sign-in" | "sign-up" | "account";
}) {
  const requestHeaders = await headers();
  const auth = getAuth();
  if (!auth)
    return (
      <main className="account-shell wrap" id="content">
        <h1>Accounts are unavailable</h1>
        <p>
          You can still explore the fictional application without signing in.
        </p>
        <Link className="cta" href="/sample/preflight">
          Open guest preflight
        </Link>
      </main>
    );
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (mode === "account") {
    if (!session) redirect("/sign-in");
    return (
      <main className="account-shell wrap" id="content">
        <h1>Your account</h1>
        <p>
          Signed in as <strong>{session.user.name}</strong>
        </p>
        <p>{session.user.email}</p>
        <Link className="source-link" href="/dashboard">
          Saved reviews
        </Link>
        <SignOut />
      </main>
    );
  }
  if (session) redirect("/account");
  return (
    <main className="account-shell wrap" id="content">
      <h1>{mode === "sign-in" ? "Sign in" : "Create account"}</h1>
      <AuthForm mode={mode} />
    </main>
  );
}
