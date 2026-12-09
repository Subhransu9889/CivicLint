import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth/server";

async function handle(request: Request) {
  const auth = getAuth();
  if (!auth)
    return Response.json(
      { message: "Accounts are unavailable." },
      { status: 503 },
    );
  return auth.handler(request);
}
export const { GET, POST } = toNextJsHandler(handle);
