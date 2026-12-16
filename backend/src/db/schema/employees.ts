
import {
  pgTable,
  uuid,
  varchar,
  date,
  timestamp,
} from "drizzle-orm/pg-core";

import { users } from "./users";
import { departments } from "./departments";
import { jobTitles } from "./job_titles";

export const employees = pgTable("employees", {
  id: uuid("id").defaultRandom().primaryKey(),

  userId: uuid("user_id")
    .unique()
    .references(() => users.id, { onDelete: "set null" }),

  employeeNumber: varchar("employee_number", {
    length: 50,
  })
    .notNull()
    .unique(),

  firstName: varchar("first_name", {
    length: 100,
  }).notNull(),

  lastName: varchar("last_name", {
    length: 100,
  }).notNull(),

  email: varchar("email", {
    length: 255,
  })
    .notNull()
    .unique(),

  phone: varchar("phone", {
    length: 30,
  }),

  departmentId: uuid("department_id")
    .notNull()
    .references(() => departments.id, {
      onDelete: "restrict",
    }),

  jobTitleId: uuid("job_title_id")
    .notNull()
    .references(() => jobTitles.id, {
      onDelete: "restrict",
    }),

  hireDate: date("hire_date", {
    mode: "string",
  }).notNull(),

  employmentStatus: varchar("employment_status", {
    length: 30,
  }).notNull(),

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
