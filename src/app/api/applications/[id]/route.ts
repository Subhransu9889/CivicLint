import { z } from "zod";
import { workspaceOwner } from "@/lib/session";
import {
  deleteWorkspace,
  saveWorkspace,
  savePreflight,
} from "@/server/repositories/workspaces";
import { revisionSchema, saveSchema } from "@/schemas/workspace";

import { factsSchema } from "@/schemas/requirement";

const preflightBody = revisionSchema.extend({ facts: factsSchema });
const maxBytes = 3 * 1024 * 1024;
async function mutate(
  request: Request,
  { params }: RouteContext<"/api/applications/[id]">,
) {
  const owner = await workspaceOwner();
  if (!owner) return new Response(null, { status: 401 });
  if (
    request.headers.get("origin") !==
    new URL(process.env.BETTER_AUTH_URL!).origin
  )
    return new Response(null, { status: 403 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return new Response(null, { status: 415 });
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  let value: unknown;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > maxBytes) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      chunks.push(part.value);
    }
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (request.method === "PATCH") {
    const body = preflightBody.safeParse(value);
    if (!body.success) return new Response(null, { status: 422 });
    return new Response(null, {
      status: await savePreflight(
        owner,
        id,
        body.data.revision,
        body.data.facts,
      ),
    });
  }
  if (request.method === "DELETE") {
    const body = revisionSchema.safeParse(value);
    if (!body.success) return new Response(null, { status: 422 });
    return new Response(null, {
      status: await deleteWorkspace(owner, id, body.data.revision),
    });
  }
  const body = saveSchema.safeParse(value);
  if (!body.success) return new Response(null, { status: 422 });
  return new Response(null, {
    status: await saveWorkspace(owner, id, body.data),
  });
}
async function handle(
  request: Request,
  context: RouteContext<"/api/applications/[id]">,
) {
  try {
    return await mutate(request, context);
  } catch {
    // ORM errors can contain bound review text. Expose only a recoverable service error.
    return new Response(null, { status: 503 });
  }
}
export const PUT = handle;
export const DELETE = handle;
export const PATCH = handle;
