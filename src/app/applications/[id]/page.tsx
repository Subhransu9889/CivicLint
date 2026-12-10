import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { workspaceOwner } from "@/lib/session";
import { loadWorkspace } from "@/server/repositories/workspaces";
import { RequirementReview } from "@/app/import/requirement-review";
import { SourcePages } from "@/app/import/source-pages";

export const metadata = { title: "Saved notice review · CivicLint" };
export default async function SavedReview({
  params,
}: PageProps<"/applications/[id]">) {
  const owner = await workspaceOwner();
  if (!owner) redirect("/sign-in");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const saved = await loadWorkspace(owner, id);
  if (!saved) notFound();
  return (
    <main id="content" className="wrap max-w-3xl! space-y-5 py-12">
      <Link className="source-link" href="/dashboard">
        Saved reviews
      </Link>
      <h1 className="break-all">{saved.title}</h1>
      <a className="source-link" href={`/applications/${id}/preflight`}>
        Applicant facts and preflight
      </a>
      <p>
        Preflight uses your saved review. Save any requirement edits before
        running checks.
      </p>
      <RequirementReview
        key={id}
        notice={saved.notice}
        title={saved.title}
        accountsEnabled
        initial={{ id, revision: saved.revision, batch: saved.batch }}
      />
      <h2 className="text-2xl font-semibold">Source pages</h2>
      <SourcePages notice={saved.notice} />
    </main>
  );
}
