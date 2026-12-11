"use client";

import { useState } from "react";
import notice from "@fixtures/public-notices/riverbend.json";
import type { SampleRun } from "@/features/preflight-engine/riverbend";
import { sampleFiles } from "@/features/preflight-engine/sample-report";

import { DocumentPreparation, useDocumentPreparation } from "@/components/workspace/document-preparation";
import { downloadText } from "@/lib/download-text";

export function SampleExports({ run, runNumber, stale }: {
  run: SampleRun;
  runNumber: number;
  stale: boolean;
}) {
  const [draft, setDraft] = useState(
    `To: \nSubject: Application enquiry — ${notice.title}\n\nDear selection team,\n\nI am preparing my application for the ${notice.title}. Could you confirm the submission channel?\n\nThank you,\n[Your name]`
  );
  const preparation = useDocumentPreparation(run.results.map(({ rule }) => rule));
  const prefix = `riverbend-sample-run-${runNumber}`;
  return (
    <>
    <DocumentPreparation preparation={preparation} source={(page) => `/sample#page-${page}`} />
    <section className="report sample-exports" aria-labelledby="exports-heading">
      <h2 id="exports-heading">Take your results with you</h2>
      <p>{stale ? "Rerun preflight to download the updated files." : `Download plain-text files for run ${runNumber}, including any checks that still need attention.`}</p>
      <div className="download-actions">
        <button type="button" disabled={stale} onClick={() => downloadText(prefix + "-report.txt", sampleFiles(run, runNumber).report)}>Download report</button>
        <button type="button" disabled={stale} onClick={() => downloadText(prefix + "-checklist.txt", sampleFiles(run, runNumber).checklist + preparation.checklist)}>Download checklist</button>
      </div>
      <label htmlFor="email-draft">Editable email draft</label>
      <p id="draft-help">The sample notice gives no submission address or channel. The draft asks the issuer to confirm where to apply. Downloading it sends nothing.</p>
      <textarea id="email-draft" aria-describedby="draft-help" rows={8} maxLength={16000} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <div className="download-actions">
        <button type="button" disabled={stale || !draft.trim()} onClick={() => downloadText(prefix + "-email-draft.txt", draft)}>Download email draft</button>
      </div>
    </section>
    </>
  );
}
