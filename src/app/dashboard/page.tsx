import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, ClipboardList } from "lucide-react";
import { workspaceOwner } from "@/lib/session";
import { listWorkspaces } from "@/server/repositories/workspaces";

export const metadata = { title: "Saved reviews · CivicLint" };

type ReviewSummary = Awaited<ReturnType<typeof listWorkspaces>>[number];

function checkSummary(row: ReviewSummary) {
  if (row.runState === "missing") return "Preflight has not been run";
  if (row.runState === "stale")
    return "Previous results are stale. Rerun preflight.";
  if (!row.checks) return "No checks recorded in the latest run";
  return `Mandatory checks · ${row.failed} failed · ${row.unknown} unresolved`;
}

export default async function Dashboard() {
  const owner = await workspaceOwner();
  if (!owner) redirect("/sign-in");
  const rows = await listWorkspaces(owner);
  return (
    <main id="content" className="wrap max-w-4xl! py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Saved reviews</h1>
        <Link className="cta mt-0!" href="/import">
          Import a public notice
        </Link>
      </div>
      {rows.length ? (
        <ul className="my-6 space-y-4">
          {rows.map((row) => {
            const review = `/applications/${row.id}`;
            return (
              <li
                key={row.id}
                className="space-y-3 rounded-xl border border-border bg-white p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="min-w-0 text-xl font-semibold">
                    <Link className="break-all underline" href={review}>
                      {row.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-emerald">
                    Saved {row.updatedAt.toISOString().slice(0, 10)} (UTC)
                  </p>
                </div>
                <p className="flex items-start gap-2">
                  <CalendarClock
                    size={20}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  {row.deadline}
                </p>
                <p className="flex items-start gap-2">
                  <ClipboardList
                    size={20}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  {checkSummary(row)}
                </p>
                <Link
                  className="source-link"
                  href={review + "/preflight"}
                  aria-label={`Open preflight for ${row.title}`}
                >
                  Open preflight
                </Link>
              </li>
            );
          })}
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
