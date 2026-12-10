import "server-only";
import { headers } from "next/headers";
import { getAuth } from "./auth/server";

export async function workspaceOwner() {
  const auth = getAuth();
  const session = await auth?.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  return session?.user.id;
}
