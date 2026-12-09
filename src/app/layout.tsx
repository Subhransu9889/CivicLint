import type { Metadata } from "next";
import Link from "next/link";
import { Files, ArrowUpRight, Fingerprint } from "lucide-react";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "CivicLint · Application field guide",
  description: "Trace application requirements back to the notice.",
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <a className="skip" href="#content">
          Skip to content
        </a>
        <header className="wrap flex items-center justify-between">
          <Link href="/" className="brand">
            <Files aria-hidden="true" />
            CivicLint
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/account">Account</Link>
            <Link href="/#guide">Field guide</Link>
            <Link className="outline" href="/sample">
              Sample notice <ArrowUpRight size={16} />
            </Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <div className="wrap footer-grid">
            <div className="footer-signature">
              <Link href="/" className="footer-wordmark">
                Civic<span>Lint</span>
              </Link>
              <p>
                An application field guide for students and recent graduates.
              </p>
            </div>
            <aside className="footer-note" aria-labelledby="privacy-heading">
              <h2 id="privacy-heading">
                <Fingerprint aria-hidden="true" size={22} />
                Guest privacy
              </h2>
              <p>
                Sample edits stay in this page’s memory and reset when you
                reload. No account required.
              </p>
            </aside>
            <nav className="footer-links" aria-label="Footer navigation">
              <Link href="/#guide">
                Field guide <ArrowUpRight aria-hidden="true" />
              </Link>
              <Link href="/sample">
                Sample notice <ArrowUpRight aria-hidden="true" />
              </Link>
              <Link href="/sample/preflight">
                Guest preflight <ArrowUpRight aria-hidden="true" />
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
