import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { workspaceOwner } from "@/lib/session";
import { loadPreflight } from "@/server/repositories/workspaces";
import { FactsForm } from "./facts-form";

export const metadata = { title: "Applicant preflight · CivicLint" };

export default async function PreflightPage({
  params,
}: PageProps<"/applications/[id]/preflight">) {
  const owner = await workspaceOwner();
  if (!owner) redirect("/sign-in");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const saved = await loadPreflight(owner, id);
  if (!saved) notFound();
  const { entries, concerns, unreadablePages } = saved.batch;
  return (
    <main id="content" className="wrap max-w-3xl! space-y-5 py-12">
      <a className="source-link" href={`/applications/${id}`}>
        Back to saved review
      </a>
      <h1>Application preflight</h1>
      <p className="break-words">
        {saved.title} · Saved revision {saved.revision}
      </p>
      {!!unreadablePages.length && (
        <p>
          Manual source review required for pages {unreadablePages.join(", ")}.
        </p>
      )}
      {concerns.map((text, i) => (
        <p key={i}>{text}</p>
      ))}
      <FactsForm
        key={id}
        title={saved.title}
        id={id}
        revision={saved.revision}
        run={saved.run}
        entries={entries.map(({ matched, current }) => ({ matched, current }))}
      />
      <p>The issuing authority makes final decisions.</p>
    </main>
  );
}
