
import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const jobTitles = pgTable("job_titles", {
  id: uuid("id").defaultRandom().primaryKey(),

  name_ar: varchar("name_ar", { length: 255 })
    .notNull()
    .unique(),
  name_en: varchar("name_en", { length: 255 })
    .notNull()
    .unique(),

  description: text("description"),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});
