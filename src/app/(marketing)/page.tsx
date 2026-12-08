import Link from "next/link";
import { ArrowRight, Bookmark, ScanLine, CornerDownRight } from "lucide-react";
import Features from "@/components/landing/features";
import notice from "@fixtures/public-notices/riverbend.json";
import rules from "@fixtures/expected-rules/riverbend.json";

export default function Home() {
  const clause = rules[0];
  return (
    <main id="content">
      <section className="hero wrap">
        <div>
          <p className="eyebrow">
            <span className="line" /> Application field guide
          </p>
          <h1>
            Your notice,
            <br />
            <em>line by line.</em>
          </h1>
          <p className="intro">
            Turn the fine print of an internship or scholarship notice into
            eligibility checks, deadlines, and a document checklist.
          </p>
          <div className="hero-actions">
            <Link className="cta" href="/sample/preflight">
              Try guest preflight <ArrowRight size={18} />
            </Link>
            <Link className="source-link" href="/sample">
              Read the sample notice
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
              <span className="micro">{clause.id} / Eligibility</span>
              <strong>Minimum aggregate · 70%</strong>
            </div>
          </figcaption>
        </figure>
      </section>
      <Features />
    </main>
  );
}
