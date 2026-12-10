import { NoticeImport } from "./notice-import";

import { connection } from "next/server";
import { getAuth } from "@/lib/auth/server";

export const metadata = { title: "Import a public notice · CivicLint" };

export default async function ImportPage() {
  await connection();
  return (
    <main id="content" className="wrap max-w-3xl! py-12 sm:py-16">
      <h1>Import a public notice</h1>
      <p className="intro">
        Inspect the text of an internship or scholarship notice, page by page.
        Your PDF stays in this browser tab.
      </p>
      <NoticeImport accountsEnabled={!!getAuth()} />
    </main>
  );
}
