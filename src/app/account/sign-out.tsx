"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <>
      <button
        className="cta"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(false);
          try {
            const result = await authClient.signOut();
            if (!result.error) {
              window.location.replace("/sign-in");
              return;
            }
          } catch {
            /* Keep the account visible so the user can retry. */
          }
          setBusy(false);
          setError(true);
        }}
      >
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {error && <p role="alert">Sign-out failed. Please try again.</p>}
    </>
  );
}
