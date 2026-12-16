import { asc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { departments } from "../../db/schema/departments.js";
import type {
  CreateDepartmentInput,
  UpdateDepartmentInput,
} from "./department.schema.js";

export async function getDepartments() {
  return db.select().from(departments).orderBy(asc(departments.createdAt));
}

export async function getDepartmentById(id: string) {
  const [department] = await db
    .select()
    .from(departments)
    .where(eq(departments.id, id))
    .limit(1);

  return department ?? null;
}

export async function createDepartment(data: CreateDepartmentInput) {
  const [department] = await db
    .insert(departments)
    .values({
      name_ar: data.name_ar,
      name_en: data.name_en,
      description: data.description ?? null,
    })
    .returning();

  return department;
}

export async function updateDepartment(id: string, data: UpdateDepartmentInput) {
  const [department] = await db
    .update(departments)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(departments.id, id))
    .returning();

  return department ?? null;
}

export async function deleteDepartment(id: string) {
  const [department] = await db
    .delete(departments)
    .where(eq(departments.id, id))
    .returning({ id: departments.id });

  return department ?? null;
}
