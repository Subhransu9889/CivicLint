import type { SavedRun } from "../../features/preflight-engine/saved";
import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  index,
  jsonb,
  primaryKey,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import type { ReviewBatch } from "../../schemas/workspace";

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    noticeVersion: text("notice_version").notNull(),
    review: jsonb("review").$type<ReviewBatch>().notNull(),
    latestRun: jsonb("latest_run").$type<SavedRun>(),
    revision: integer("revision").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("applications_owner_updated_idx").on(t.ownerId, t.updatedAt)],
);
export const sourcePages = pgTable(
  "source_pages",
  {
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    number: integer("page_number").notNull(),
    text: text("text").notNull(),
    issue: text("issue"),
  },
  (t) => [primaryKey({ columns: [t.applicationId, t.number] })],
);
