import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { departments } from "../../db/schema/departments.js";

export async function getDepartments() {
  return db.select().from(departments);
}

export async function getDepartmentById(id: string) {
  const [department] = await db
    .select()
    .from(departments)
    .where(eq(departments.id, id));

  return department ?? null;
}

export async function createDepartment(data: {
  name: string;
  description?: string | null;
}) {
  const [department] = await db.insert(departments).values(data).returning();

  return department;
}

export async function updateDepartment(
  id: string,
  data: Partial<{
    name: string;
    description: string | null;
  }>,
) {
  const [department] = await db
    .update(departments)
    .set(data)
    .where(eq(departments.id, id))
    .returning();

  return department ?? null;
}

export async function deleteDepartment(id: string) {
  const [department] = await db
    .delete(departments)
    .where(eq(departments.id, id))
    .returning();

  return department ?? null;
}
