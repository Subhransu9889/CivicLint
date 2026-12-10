import Link from "next/link";
import { ArrowRight, Bookmark, ScanLine, CornerDownRight, FileSearch, TextSelect, PencilLine, Plus } from "lucide-react";
import Features from "@/components/landing/features";
import notice from "@fixtures/public-notices/riverbend.json";
import rules from "@fixtures/expected-rules/riverbend.json";

export default function Home() {
  const clause = rules[1];
  return (
    <main id="content">
      <section className="hero wrap">
        <div>
          <p className="eyebrow">
            <span className="line" /> A field guide for every applicant
          </p>
          <h1>
            Less guesswork.
            <br />
            <em>More clarity.</em>
          </h1>
          <p className="intro">
            Applying for yourself or helping someone else? Bring a public notice.
            Find the deadline, see which documents are due, and trace each
            requirement back to the words that matter.
          </p>
          <div className="hero-actions">
            <Link className="cta" href="/import">
              Import a notice <ArrowRight size={18} />
            </Link>
            <Link className="source-link" href="/sample/preflight">
              Try guest preflight
            </Link>
          </div>
        </div>
        <figure className="desk">
          <div className="desk-label">
            <ScanLine size={16} /> Evidence preview
          </div>
          <div className="paper">
            <Bookmark
              className="bookmark"
              size={42}
              fill="currentColor"
              aria-hidden="true"
            />
            <p className="micro">Fictional notice · Page 01</p>
            <h2>{notice.title}</h2>
            <div className="rule" />
            <p className="paper-label">Application requirements</p>
            <blockquote>
              <mark>{clause.evidence.quote}</mark>
            </blockquote>
            <div aria-hidden="true" className="strokes">
              <i />
              <i />
              <i />
            </div>
          </div>
          <figcaption>
            <CornerDownRight size={20} />
            <div>
              <span className="micro">{clause.id} / Deadline</span>
              <strong>Submit before 5 pm IST · 15 March 2027</strong>
            </div>
          </figcaption>
        </figure>
      </section>
      <section className="workflow" aria-labelledby="workflow-heading">
        <div className="wrap">
          <h2 id="workflow-heading">How to review your notice</h2>
          <ol className="workflow-steps">
            <li><FileSearch aria-hidden="true" /><h3>Open the PDF</h3>
              <p>Choose a text-based public notice and inspect its numbered pages in your browser.</p></li>
            <li><TextSelect aria-hidden="true" /><h3>Follow the evidence</h3>
              <p>Open a suggested clause to compare its interpretation with the original passage.</p></li>
            <li><PencilLine aria-hidden="true" /><h3>Make corrections</h3>
              <p>Edit a reading, add a missing requirement, or leave a tricky clause open for review.</p></li>
          </ol>
        </div>
      </section>
      <Features />
      <section className="wrap landing-questions" aria-labelledby="questions-heading">
        <h2 id="questions-heading">Before you begin</h2>
        <div>
          {[
            ["Which files can I use?", "Choose a public notice in PDF format, up to 8 MiB and 80 pages. Pages need selectable text. Image-only pages are flagged for manual review."],
            ["Where does my information go?", "Your PDF stays in your browser. If you choose to save a review to your account, CivicLint stores the extracted public text, filename and review history. Use public notices here and keep personal documents on your device."],
            ["Can I try it without an account?", "Yes. Open the guest preflight to change a fictional applicant’s facts, rerun the checks and read the resulting report. Reload the page to reset the sample."],
            ["Who decides whether I qualify?", "The issuing authority makes the final decision. Use the cited page to check a condition and contact the issuer if an exception or deadline is unclear."],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<Plus size={18} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
