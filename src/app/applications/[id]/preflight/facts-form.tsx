"use client";

import { SavedExports } from "./saved-exports";
import { DocumentPreparation, useDocumentPreparation } from "@/components/workspace/document-preparation";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { factsSchema, type Facts } from "@/schemas/requirement";
import {
  fieldsForBlocker,
  requestedFacts,
  savedEngineVersion,
  type ReviewedRule,
  type SavedRun,
} from "@/features/preflight-engine/saved";

type Draft = {
  route: string;
  marksPercent: string;
  submittedAt: string;
  hasTranscript: string;
};
function parseDraft(draft: Partial<Draft>): Facts {
  return {
    route: factsSchema.shape.route.safeParse(draft.route).data,
    marksPercent: draft.marksPercent ? Number(draft.marksPercent) : undefined,
    submittedAt: draft.submittedAt?.trim() || undefined,
    hasTranscript: draft.hasTranscript
      ? draft.hasTranscript === "present"
      : undefined,
  };
}
const inputStyle = "block w-full rounded-md border border-border bg-white p-2";

const factLabels: Record<keyof Facts, string> = {
  route: "academic route",
  marksPercent: "aggregate percentage",
  submittedAt: "submission time",
  hasTranscript: "transcript answer",
};

function BlockerLinks({ id, entry, facts }: { id: string; entry: ReviewedRule; facts: Facts }) {
  const fields = fieldsForBlocker(entry, facts);
  if (!fields.size) {
    return <a className="source-link" href={`/applications/${id}#requirement-${entry.current.id}`}>Review requirement {entry.current.id}</a>;
  }
  return (
    <div className="flex flex-wrap gap-3">
      {[...fields].map((field) => (
        <a key={field} className="source-link" href={`#fact-${field}`}>
          {facts[field] === undefined ? "Enter" : "Review"} {factLabels[field]}
        </a>
      ))}
    </div>
  );
}

type FactsFormProps = {
  id: string;
  title: string;
  revision: number;
  entries: ReviewedRule[];
  run: SavedRun | null;
};

export function FactsForm(props: FactsFormProps) {
  const preparation = useDocumentPreparation(props.entries.filter((entry) => entry.matched).map((entry) => entry.current));
  return (
    <>
      <DocumentPreparation preparation={preparation} source={(page) => `/applications/${props.id}#source-page-${page}`} />
      <RevisionForm key={props.revision} {...props} checklist={preparation.checklist} />
    </>
  );
}

function RevisionForm({ id, title, revision, entries, run, checklist }: FactsFormProps & { checklist: string }) {
  const router = useRouter();
  const entriesById = new Map(entries.map((entry) => [entry.current.id, entry]));
  const [refreshing, startTransition] = useTransition();
  const facts = run?.facts;
  const { register, control, handleSubmit, formState } = useForm<Draft>({
    defaultValues: {
      route: facts?.route ?? "",
      marksPercent: facts?.marksPercent?.toString() ?? "",
      submittedAt: facts?.submittedAt ?? "",
      hasTranscript:
        facts?.hasTranscript === undefined
          ? ""
          : facts.hasTranscript
            ? "present"
            : "absent",
    },
  });
  const fields = requestedFacts(entries, parseDraft(useWatch({ control })));
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const stale =
    run &&
    (conflict ||
      formState.isDirty ||
      run.revision !== revision ||
      run.engine !== savedEngineVersion);
  async function save(values: Draft) {
    const input = Object.fromEntries(
      Object.entries(parseDraft(values)).filter(([key]) =>
        fields.has(key as keyof Facts),
      ),
    );
    const parsed = factsSchema.safeParse(input);
    if (!parsed.success) {
      setMessage(
        "Check the percentage and include a valid date, time and UTC offset for the submission.",
      );
      return;
    }
    try {
      const response = await fetch(`/api/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, facts: parsed.data }),
      });
      if (response.ok) {
        startTransition(() => router.refresh());
        return;
      }
      if (response.status === 409) {
        setConflict(true);
        setMessage(
          "Another change was saved. Reload the latest revision before running again.",
        );
      } else {
        setMessage(
          response.status === 401
            ? "Your session expired. Sign in again before saving."
            : "Could not save this run. Your edits are still in this tab.",
        );
      }
    } catch {
      setMessage("Could not reach the workspace. Retry to save your edits.");
    }
  }

  return (
    <>
      <form
        onSubmit={handleSubmit(save)}
        className="space-y-4 rounded-xl border border-border bg-white p-5"
      >
        <h2 className="text-2xl font-semibold">Applicant facts</h2>
        <p>
          Saving records these answers and the check results in your account.
          Leave unknown answers blank.
        </p>
        <fieldset disabled={formState.isSubmitting || refreshing} className="space-y-3">
          {fields.has("route") && (
            <label className="block">
              Academic route
              <select className={inputStyle} id="fact-route" {...register("route")}>
                <option value="">Unknown</option>
                <option value="graduate">Graduate</option>
                <option value="undergraduate">Undergraduate</option>
              </select>
            </label>
          )}
          {fields.has("marksPercent") && (
            <label className="block">
              Aggregate percentage
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                className={inputStyle}
                id="fact-marksPercent" {...register("marksPercent")}
              />
            </label>
          )}
          {fields.has("submittedAt") && (
            <label className="block">
              Submission time with timezone
              <input
                className={inputStyle}
                aria-describedby="zone-help"
                id="fact-submittedAt" {...register("submittedAt")}
              />
              <small id="zone-help">
                Use an explicit offset, for example 2027-03-15T16:59:00+05:30.
              </small>
            </label>
          )}
          {fields.has("hasTranscript") && (
            <label className="block">
              Original transcript (self-reported)
              <select className={inputStyle} id="fact-hasTranscript" {...register("hasTranscript")}>
                <option value="">Unknown</option>
                <option value="present">Reported present</option>
                <option value="absent">Reported absent</option>
              </select>
            </label>
          )}
          {!fields.size && (
            <p>
              The confirmed application rules currently request no applicant
              facts.
            </p>
          )}
          <button disabled={conflict} className="cta">
            Save facts and run preflight
          </button>
        </fieldset>
        <p role="status">{message}</p>
        {conflict && (
          <a className="source-link" href={`/applications/${id}/preflight`}>
            Reload latest revision
          </a>
        )}
      </form>
      <section className="space-y-3" aria-labelledby="results-heading">
        <h2 id="results-heading" className="text-2xl font-semibold">
          Saved application checks
        </h2>
        {!run ? (
          <p>No preflight run saved yet.</p>
        ) : stale ? (
          <p role="status">
            Previous results are stale. Run preflight on the latest saved review
            and answers.
          </p>
        ) : (
          <>
            <p>
              Evaluated {run.evaluatedAt} · Revision {run.revision}
            </p>
            {!run.results.length && (
              <p>
                No requirements available. Review the source pages before
                assessing readiness.
              </p>
            )}
            {run.results.map((result) => {
              const entry = entriesById.get(result.id);
              return (
                <article
                  key={result.id}
                  className="space-y-2 rounded-xl border border-border bg-white p-4"
                >
                  <h3 className="font-semibold">
                    {result.id} · {result.outcome.replaceAll("_", " ")} ·{" "}
                    {result.severity}
                  </h3>
                  <p>{result.reason}</p>
                  {entry && (result.outcome === "FAIL" || result.outcome === "UNKNOWN") && (
                    <BlockerLinks id={id} entry={entry} facts={run.facts} />
                  )}
                  <blockquote>{result.quote}</blockquote>
                  <a
                    className="source-link"
                    href={`/applications/${id}#source-page-${result.page}`}
                  >
                    Source page {result.page}
                  </a>
                </article>
              );
            })}
          </>
        )}
      </section>
      {run && (
        <SavedExports
          id={id}
          revision={revision}
          title={title}
          entries={entries}
          checklist={checklist}
          stale={!!stale || formState.isSubmitting || refreshing}
        />
      )}
    </>
  );
}
