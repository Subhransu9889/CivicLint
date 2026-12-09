import "server-only";
import { Pool } from "pg";
import { createAuth } from "./options";

let auth: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  if (auth) return auth;
  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
  if (
    !DATABASE_URL ||
    !BETTER_AUTH_URL ||
    !BETTER_AUTH_SECRET ||
    BETTER_AUTH_SECRET.length < 32
  )
    return null;
  const url = new URL(BETTER_AUTH_URL);
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
  ) {
    throw new Error(
      "Use an HTTPS account origin or a loopback development address.",
    );
  }
  auth = createAuth(
    new Pool({ connectionString: DATABASE_URL, max: 5 }),
    url.origin,
    BETTER_AUTH_SECRET,
  );
  return auth;
}
