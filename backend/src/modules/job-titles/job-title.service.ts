import { asc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { jobTitles } from "../../db/schema/job_titles.js";
import type { CreateJobTitleInput, UpdateJobTitleInput } from "./job-title.schema.js";

export async function getJobTitles() {
  return db.select().from(jobTitles).orderBy(asc(jobTitles.createdAt));
}

export async function getJobTitleById(id: string) {
  const [jobTitle] = await db
    .select()
    .from(jobTitles)
    .where(eq(jobTitles.id, id))
    .limit(1);

  return jobTitle ?? null;
}

export async function createJobTitle(data: CreateJobTitleInput) {
  const [jobTitle] = await db
    .insert(jobTitles)
    .values({
      name_ar: data.name_ar,
      name_en: data.name_en,
      description: data.description ?? null,
    })
    .returning();

  return jobTitle;
}

export async function updateJobTitle(id: string, data: UpdateJobTitleInput) {
  const [jobTitle] = await db
    .update(jobTitles)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(jobTitles.id, id))
    .returning();

  return jobTitle ?? null;
}

export async function deleteJobTitle(id: string) {
  const [jobTitle] = await db
    .delete(jobTitles)
    .where(eq(jobTitles.id, id))
    .returning({ id: jobTitles.id });

  return jobTitle ?? null;
}
