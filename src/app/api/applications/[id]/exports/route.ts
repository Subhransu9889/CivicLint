import { z } from "zod";
import { workspaceOwner } from "@/lib/session";
import { loadPreflight } from "@/server/repositories/workspaces";
import { savedEngineVersion } from "@/features/preflight-engine/saved";
import { renderSavedExport } from "@/features/preflight-engine/saved-export";

const kindSchema = z.enum(["report", "checklist", "email-draft"]);
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
function failure(status: number) {
  return new Response(null, { status, headers });
}

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/applications/[id]/exports">,
) {
  try {
    const owner = await workspaceOwner();
    if (!owner) return failure(401);
    const { id } = await params;
    if (!z.uuid().safeParse(id).success) return failure(404);
    const query = new URL(request.url).searchParams;
    const kind = kindSchema.safeParse(query.get("kind"));
    const revision = query.get("revision");
    if (!kind.success || !revision || !/^[1-9]\d*$/.test(revision))
      return failure(400);
    const saved = await loadPreflight(owner, id);
    if (!saved) return failure(404);
    const { run, batch } = saved;
    if (
      !run ||
      saved.revision !== Number(revision) ||
      run.revision !== saved.revision ||
      run.engine !== savedEngineVersion ||
      run.noticeVersion !== batch.noticeVersion
    )
      return failure(409);
    return new Response(renderSavedExport(kind.data, saved.title, batch, run), {
      headers: {
        ...headers,
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="civiclint-r${run.revision}-${kind.data}.txt"`,
      },
    });
  } catch {
    return failure(503);
  }
}
