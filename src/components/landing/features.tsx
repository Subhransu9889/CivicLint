"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenText,
  ListChecks,
  SlidersHorizontal,
} from "lucide-react";
import { animate } from "motion/mini";
import rules from "@fixtures/expected-rules/riverbend.json";

const features = [
  {
    title: "Source evidence",
    icon: BookOpenText,
    heading: "Read the exact clause.",
    description:
      "Follow a requirement to its numbered page and see the original wording.",
    detail: rules[0].evidence.quote,
    reference: "ELG-001 · Page 1",
    href: "/sample#page-1",
    action: "Read the source",
  },
  {
    title: "Eligibility checks",
    icon: SlidersHorizontal,
    heading: "See what changes the result.",
    description:
      "Change the score in the fictional fellowship application and rerun its academic check.",
    detail: "69% falls below the minimum. At 70%, the academic check passes.",
    reference: "ELG-001 · Undergraduate route",
    href: "/sample/preflight",
    action: "Try the check",
  },
  {
    title: "Document checklist",
    icon: ListChecks,
    heading: "Know what’s due when.",
    description:
      "Keep joining documents separate from the checks due at application time.",
    detail: rules[2].evidence.quote,
    reference: "DOC-001 · Page 2",
    href: "/sample#page-2",
    action: "Read the joining requirements",
  },
];

export default function Features() {
  const [selected, setSelected] = useState(0);
  const preview = useRef<HTMLDivElement>(null);
  const feature = features[selected];
  useEffect(() => {
    const node = preview.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!node || preference.matches) return;
    const entry = animate(
      node,
      { opacity: [0.75, 1], transform: ["translateY(8px)", "translateY(0px)"] },
      { duration: 0.3, ease: "easeOut" },
    );
    function onPreference() {
      if (preference.matches) entry.complete();
    }
    preference.addEventListener("change", onPreference);
    return () => {
      preference.removeEventListener("change", onPreference);
      entry.cancel();
    };
  }, [selected]);

  return (
    <section id="guide" className="guide">
      <div className="wrap">
        <p className="eyebrow">
          <span className="line" /> Field guide
        </p>
        <h2>Explore the sample application.</h2>
        <div className="feature-grid">
          <fieldset className="feature-picker">
            <legend className="sr-only">Choose a feature to explore</legend>
            {features.map(({ title, icon: Icon }, i) => (
              <label key={title} className="feature-choice">
                <input
                  className="sr-only"
                  type="radio"
                  name="feature"
                  checked={i === selected}
                  onChange={() => setSelected(i)}
                  aria-controls="feature-preview"
                />
                <Icon aria-hidden="true" size={21} />
                <span>{title}</span>
                <span aria-hidden="true" className="choice-indicator">
                  →
                </span>
              </label>
            ))}
          </fieldset>
          <div className="feature-panel" id="feature-preview">
            <div key={feature.title} ref={preview}>
              <p className="micro">{feature.reference}</p>
              <h3>{feature.heading}</h3>
              <p>{feature.description}</p>
              <blockquote>{feature.detail}</blockquote>
              <Link href={feature.href}>
                {feature.action}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
