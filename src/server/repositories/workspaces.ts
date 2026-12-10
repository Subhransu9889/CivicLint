import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import {
  evaluateSaved,
  savedEngineVersion,
  requestedFacts,
} from "../../features/preflight-engine/saved";
import { dashboardDeadline } from "../../features/preflight-engine/dashboard";
import type { Facts } from "../../schemas/requirement";
import { database } from "../../db";
import { applications, sourcePages } from "../../db/schema/applications";
import { checkReview, saveSchema } from "../../schemas/workspace";

const owned = (owner: string, id: string) =>
  and(eq(applications.ownerId, owner), eq(applications.id, id));
export async function listWorkspaces(owner: string) {
  const rows = await database()
    .select({
      id: applications.id,
      title: applications.title,
      updatedAt: applications.updatedAt,
      runState: sql<"missing" | "stale" | "current">`case
        when ${applications.latestRun} is null then 'missing'
        when ${applications.latestRun}->>'revision' = ${applications.revision}::text
          and ${applications.latestRun}->>'engine' = ${savedEngineVersion}
          and ${applications.latestRun}->>'noticeVersion' = ${applications.noticeVersion}
          then 'current'
        else 'stale' end`,
      failed: sql<number | null>`jsonb_array_length(jsonb_path_query_array(${applications.latestRun},
        '$.results[*] ? (@.severity == "mandatory" && @.outcome == "FAIL")'))`,
      unknown: sql<number | null>`jsonb_array_length(jsonb_path_query_array(${applications.latestRun},
        '$.results[*] ? (@.severity == "mandatory" && @.outcome == "UNKNOWN")'))`,
      checks: sql<number | null>`jsonb_array_length(${applications.latestRun}->'results')`,
      cutoffs: sql<(string | null)[]>`array(
        select case when entry->>'matched' = 'true' and rule->>'review' = 'confirmed'
          and rule->>'severity' = 'mandatory'
          and rule#>>'{interpretation,status}' = 'supported'
          and rule#>>'{interpretation,logic,op}' = 'before'
          then rule#>>'{interpretation,logic,value}' end
        from jsonb_array_elements(${applications.review}->'entries') entry
        cross join lateral (select entry->'current' as rule) current_rule
        where rule->>'category' = 'deadline' and rule->>'stage' = 'application'
      )`,
    })
    .from(applications)
    .where(eq(applications.ownerId, owner))
    .orderBy(desc(applications.updatedAt), asc(applications.id));
  const asOf = Date.now();
  return rows.map(({ cutoffs, ...row }) => ({ ...row, deadline: dashboardDeadline(cutoffs, asOf) }));
}

async function noticePages(owner: string, id: string) {
  const rows = await database()
    .select({
      number: sourcePages.number,
      text: sourcePages.text,
      issue: sourcePages.issue,
    })
    .from(sourcePages)
    .innerJoin(applications, eq(sourcePages.applicationId, applications.id))
    .where(owned(owner, id))
    .orderBy(sourcePages.number);
  return rows.map(({ number, text, issue }) =>
    issue ? { number, text, issue } : { number, text },
  );
}
export async function loadWorkspace(owner: string, id: string) {
  const [row] = await database()
    .select({
      title: applications.title,
      revision: applications.revision,
      noticeVersion: applications.noticeVersion,
      review: applications.review,
    })
    .from(applications)
    .where(owned(owner, id));
  if (!row) return null;
  const pages = await noticePages(owner, id);
  if (!pages.length) return null;
  return {
    id,
    title: row.title,
    revision: row.revision,
    notice: { hash: row.noticeVersion, pages },
    batch: row.review,
  };
}

export async function saveWorkspace(
  owner: string,
  id: string,
  save: z.infer<typeof saveSchema>,
) {
  const db = database();
  if ("notice" in save) {
    const review = checkReview(save.notice, save.batch);
    if (!review) return 422;
    return db.transaction(async (tx) => {
      const created = await tx
        .insert(applications)
        .values({
          id,
          ownerId: owner,
          title: save.title,
          noticeVersion: save.notice.hash,
          review,
        })
        .onConflictDoNothing()
        .returning({ id: applications.id });
      if (!created.length) return 409;
      await tx
        .insert(sourcePages)
        .values(
          save.notice.pages.map((page) => ({ ...page, applicationId: id })),
        );
      return 201;
    });
  }
  const [row] = await db
    .select({
      hash: applications.noticeVersion,
      revision: applications.revision,
      review: applications.review,
    })
    .from(applications)
    .where(owned(owner, id));
  if (!row) return 404;
  if (row.revision !== save.revision) return 409;
  // Earlier saved provenance is immutable. Edits may append history or add a clause.
  const nextEntries = new Map(
    save.batch.entries.map((entry) => [entry.current.id, entry]),
  );
  for (const previous of row.review.entries) {
    const next = nextEntries.get(previous.current.id);
    if (
      !next ||
      !isDeepStrictEqual(previous.original, next.original) ||
      !isDeepStrictEqual(
        previous.history,
        next.history.slice(0, previous.history.length),
      )
    )
      return 422;
  }
  const review = checkReview(
    { hash: row.hash, pages: await noticePages(owner, id) },
    save.batch,
  );
  if (!review) return 422;
  const updated = await db
    .update(applications)
    .set({
      review,
      revision: sql`${applications.revision} + 1`,
      updatedAt: new Date(),
    })
    .where(and(owned(owner, id), eq(applications.revision, save.revision)))
    .returning({ id: applications.id });
  return updated.length ? 200 : 409;
}
export async function deleteWorkspace(
  owner: string,
  id: string,
  revision: number,
) {
  const deleted = await database()
    .delete(applications)
    .where(and(owned(owner, id), eq(applications.revision, revision)))
    .returning({ id: applications.id });
  if (deleted.length) return 204;
  const [existing] = await database()
    .select({ id: applications.id })
    .from(applications)
    .where(owned(owner, id));
  return existing ? 409 : 404;
}

export async function loadPreflight(owner: string, id: string) {
  const [row] = await database()
    .select({
      title: applications.title,
      revision: applications.revision,
      batch: applications.review,
      run: applications.latestRun,
    })
    .from(applications)
    .where(owned(owner, id));
  return row;
}

export async function savePreflight(
  owner: string,
  id: string,
  revision: number,
  facts: Facts,
) {
  const db = database();
  const [row] = await db
    .select({ batch: applications.review, revision: applications.revision })
    .from(applications)
    .where(owned(owner, id));
  if (!row) return 404;
  if (row.revision !== revision) return 409;
  const fields = requestedFacts(row.batch.entries, facts);
  if (Object.keys(facts).some((key) => !fields.has(key as keyof Facts)))
    return 422;
  const now = new Date();
  const nextRevision = revision + 1;
  const run = evaluateSaved(row.batch, facts, nextRevision, now.toISOString());
  const updated = await db
    .update(applications)
    .set({ latestRun: run, revision: nextRevision, updatedAt: now })
    .where(and(owned(owner, id), eq(applications.revision, revision)))
    .returning({ id: applications.id });
  return updated.length ? 200 : 409;
}
