"use client";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { BookOpen, ClipboardCheck, X } from "lucide-react";
import notice from "@fixtures/public-notices/riverbend.json";
import {
  initialFacts,
  runSample,
  type SampleRun,
} from "@/features/preflight-engine/riverbend";
import { factsSchema, type Requirement } from "@/schemas/requirement";
import "./preflight.css";

const titles = {
  eligibility: "Academic threshold",
  deadline: "Submission deadline",
  document: "Original transcript",
  submission: "Submission instructions",
  exception: "Exception",
};
const fields = {
  eligibility: "route",
  deadline: "submission",
  document: "transcript",
  submission: "submission",
  exception: "route",
};
const statuses = {
  PASS: "Passed",
  FAIL: "Failed",
  UNKNOWN: "Unknown",
  NOT_APPLICABLE: "Not applicable",
};
type Draft = {
  route: string;
  percent: string;
  submission: string;
  transcript: string;
};

function explanation(
  { rule, outcome, reason }: SampleRun["results"][number],
  facts: SampleRun["facts"],
) {
  if (rule.category === "eligibility") {
    if (outcome === "NOT_APPLICABLE")
      return "The 70% threshold applies only to the undergraduate route.";
    if (outcome === "UNKNOWN")
      return "Enter the academic route and, for an undergraduate, the aggregate percentage.";
    return `The sample undergraduate has ${facts.marksPercent}%. The minimum is 70%.`;
  }
  if (rule.category === "deadline") {
    if (!facts.submittedAt)
      return "Enter a fictional submission time to check the 15 March cutoff.";
    return `The sample submission at ${facts.submittedAt} falls ${outcome === "PASS" ? "before" : "at or after"} the cutoff.`;
  }
  return reason;
}

function Evidence({ rule }: { rule: Requirement }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const page = notice.pages.find((page) => page.number === rule.evidence.page);
  return (
    <>
      <button
        type="button"
        className="text-action"
        onClick={() => dialog.current?.showModal()}
      >
        <BookOpen size={16} />
        Source · page {rule.evidence.page}
        <span className="sr-only"> for {titles[rule.category]}</span>
      </button>
      <dialog ref={dialog} aria-labelledby={`source-${rule.id}`}>
        <div className="evidence-head">
          <p className="micro">{rule.id} · Confirmed sample rule</p>
          <button
            type="button"
            aria-label="Close evidence"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id={`source-${rule.id}`}>{notice.title}</h2>
        <p>
          Page {page?.number} · {page?.heading}
        </p>
        {page?.paragraphs.map((text) => (
          <p key={text}>
            {text === rule.evidence.quote ? <mark>{text}</mark> : text}
          </p>
        ))}
        <small>{rule.noticeVersion}</small>
      </dialog>
    </>
  );
}

export default function GuestPreflight() {
  const [run, setRun] = useState(() => runSample(initialFacts));
  const [stale, setStale] = useState(false);
  const [runNumber, setRunNumber] = useState(1);
  const [error, setError] = useState("");
  const { register, control, handleSubmit } = useForm<Draft>({
    defaultValues: {
      route: initialFacts.route,
      percent: String(initialFacts.marksPercent),
      submission: "",
      transcript: "",
    },
  });
  const route = useWatch({ control, name: "route" });
  const heading = useRef<HTMLHeadingElement>(null);
  function rerun(draft: Draft) {
    const facts = factsSchema.safeParse({
      route: draft.route || undefined,
      marksPercent:
        draft.route !== "graduate" && draft.percent !== ""
          ? Number(draft.percent)
          : undefined,
      submittedAt: draft.submission
        ? draft.submission +
          (draft.submission.length === 16 ? ":00" : "") +
          "+05:30"
        : undefined,
      hasTranscript:
        draft.transcript === "" ? undefined : draft.transcript === "present",
    });
    if (!facts.success) {
      setError(
        "Check the percentage and enter a valid date and time in India Standard Time.",
      );
      return;
    }
    setRun(runSample(facts.data));
    setRunNumber((n) => n + 1);
    setStale(false);
    setError("");
    heading.current?.focus();
  }
  const summary = run.unresolved
    ? `${run.unresolved} application ${run.unresolved === 1 ? "check needs" : "checks need"} attention`
    : "All applicable sample checks passed";
  return (
    <main className="workspace wrap" id="content">
      <p className="eyebrow">Fictional workspace · Guest preflight</p>
      <h1>{notice.title}</h1>
      <p>
        Try a fictional applicant. Edits stay in this page and reset on reload.
      </p>
      <div className="work-grid">
        <section className="checks" aria-labelledby="checks-heading">
          <h2 id="checks-heading" ref={heading} tabIndex={-1}>
            <ClipboardCheck aria-hidden="true" /> Application checks
          </h2>
          <p role="status" className="run-status">
            {stale
              ? "Inputs changed. Previous results are stale. Rerun preflight to update them."
              : `Run ${runNumber} · ${summary}.`}
          </p>
          {run.results.map((result) => (
            <article className="check" key={result.rule.id}>
              <div className="check-head">
                <span className="micro">{result.rule.id}</span>
                <span className={`outcome ${result.outcome}`}>
                  {statuses[result.outcome]}
                </span>
              </div>
              <h3>{titles[result.rule.category]}</h3>
              <p>{explanation(result, run.facts)}</p>
              <div className="actions">
                <Evidence rule={result.rule} />
                <a href={`#${fields[result.rule.category]}`}>
                  {result.rule.category === "document"
                    ? "View checklist"
                    : "Edit sample facts"}
                </a>
              </div>
            </article>
          ))}
        </section>
        <form
          className="profile"
          onChange={() => {
            setStale(true);
            setError("");
          }}
          onSubmit={(event) => void handleSubmit(rerun)(event)}
        >
          <h2>Applicant facts</h2>
          <label htmlFor="route">Academic route</label>
          <select id="route" {...register("route")}>
            <option value="">Unknown</option>
            <option value="undergraduate">Undergraduate</option>
            <option value="graduate">Graduate</option>
          </select>
          {route !== "graduate" && (
            <>
              <label htmlFor="percent">Aggregate percentage</label>
              <input
                id="percent"
                type="number"
                min="0"
                max="100"
                step="any"
                aria-describedby="percent-help"
                {...register("percent")}
              />
              <small id="percent-help">
                Undergraduate threshold only. Leave blank if unknown.
              </small>
            </>
          )}
          <label htmlFor="submission">Fictional submission time (IST)</label>
          <input
            id="submission"
            type="datetime-local"
            aria-describedby="time-help"
            {...register("submission")}
          />
          <small id="time-help">
            Use India Standard Time (UTC+05:30). Leave blank if unknown.
          </small>
          <fieldset>
            <legend>Joining checklist</legend>
            <label htmlFor="transcript">Original transcript</label>
            <select id="transcript" {...register("transcript")}>
              <option value="">Unknown</option>
              <option value="present">Reported present</option>
              <option value="absent">Reported absent</option>
            </select>
            <small>
              Required at joining. Presence is self-reported. No file is
              inspected.
            </small>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <button className="cta" type="submit">
            Rerun preflight
          </button>
        </form>
      </div>
      <section className="report">
        <h2>Report preview</h2>
        {stale ? (
          <p>Rerun preflight to preview a current report.</p>
        ) : (
          <details key={runNumber}>
            <summary>View report for run {runNumber}</summary>
            <p>
              <strong>{summary}.</strong> Application stage · {run.version}
            </p>
            <ul>
              {run.results.map(({ rule, outcome }) => (
                <li key={rule.id}>
                  <strong>
                    {titles[rule.category]} · {statuses[outcome]}
                  </strong>
                  <br />
                  {rule.id} · Page {rule.evidence.page} · “{rule.evidence.quote}
                  ”
                </li>
              ))}
            </ul>
            <p>
              Joining checklist · Original transcript:{" "}
              {run.facts.hasTranscript === undefined
                ? "unknown"
                : run.facts.hasTranscript
                  ? "reported present"
                  : "reported absent"}
              .
            </p>
            <p>The issuing authority makes final decisions.</p>
          </details>
        )}
      </section>
    </main>
  );
}
