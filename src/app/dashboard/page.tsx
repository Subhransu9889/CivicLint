import Link from "next/link";
import { redirect } from "next/navigation";
import { workspaceOwner } from "@/lib/session";
import { listWorkspaces } from "@/server/repositories/workspaces";

export const metadata = { title: "Saved reviews · CivicLint" };
export default async function Dashboard() {
  const owner = await workspaceOwner();
  if (!owner) redirect("/sign-in");
  const rows = await listWorkspaces(owner);
  return (
    <main id="content" className="wrap max-w-3xl! py-12">
      <h1>Saved reviews</h1>
      <Link className="source-link" href="/import">
        Import a public notice
      </Link>
      {rows.length ? (
        <ul className="my-6 space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-lg border border-border bg-white p-5"
            >
              <Link
                className="break-all font-semibold underline"
                href={`/applications/${row.id}`}
              >
                {row.title}
              </Link>
              <p>Saved {row.updatedAt.toISOString().slice(0, 10)} (UTC)</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="my-6">
          Import a public notice and save its requirement review to return to it
          here.
        </p>
      )}
    </main>
  );
}
