import Link from "next/link";
import type { Metadata } from "next";
import notice from "@fixtures/public-notices/riverbend.json";
export const metadata: Metadata = {
  title: "Riverbend sample notice · CivicLint",
};

export default function Sample() {
  return (
    <main id="content" className="sample wrap">
      <p className="eyebrow">Fictional sample notice</p>
      <h1>{notice.title}</h1>
      <p className="intro">
        An original two-page example for exploring application rules. All dates
        and requirements belong to this fictional fellowship.
      </p>
      <Link className="cta" href="/sample/preflight">
        Try guest preflight
      </Link>
      {notice.pages.map((page) => (
        <section
          key={page.number}
          id={`page-${page.number}`}
          className="source"
        >
          <p className="micro">
            Page {page.number} of {notice.pages.length}
          </p>
          <h2>{page.heading}</h2>
          {page.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </section>
      ))}
      <p className="privacy">
        This read-only sample asks for no personal information or attachments.
      </p>
    </main>
  );
}
