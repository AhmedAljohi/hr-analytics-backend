import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";

import { db } from "../../db/index.js";
import { employees } from "../../db/schema/employees.js";
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from "./employee.schema.js";

type Database = typeof db;

function buildFilters(query: ListEmployeesQuery): SQL | undefined {
  const filters: SQL[] = [];

  if (query.departmentId) {
    filters.push(eq(employees.departmentId, query.departmentId));
  }

  if (query.jobTitleId) {
    filters.push(eq(employees.jobTitleId, query.jobTitleId));
  }

  if (query.employmentStatus) {
    filters.push(eq(employees.employmentStatus, query.employmentStatus));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchFilter = or(
      ilike(employees.firstName, pattern),
      ilike(employees.lastName, pattern),
      ilike(employees.email, pattern),
      ilike(employees.employeeNumber, pattern),
    );
    if (searchFilter) filters.push(searchFilter);
  }

  return filters.length ? and(...filters) : undefined;
}

export function createEmployeeService(database: Database = db) {
  return {
    async list(query: ListEmployeesQuery) {
      const where = buildFilters(query);
      const offset = (query.page - 1) * query.limit;

      const [totalResult] = await database.select({ total: count() }).from(employees).where(where);

      const data = await database
        .select()
        .from(employees)
        .where(where)
        .orderBy(desc(employees.createdAt))
        .limit(query.limit)
        .offset(offset);

      const total = Number(totalResult?.total ?? 0);

      return {
        data,
        meta: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      };
    },

    async getById(id: string) {
      const [employee] = await database
        .select()
        .from(employees)
        .where(eq(employees.id, id))
        .limit(1);

      return employee ?? null;
    },

    async getByUserId(userId: string) {
      const [employee] = await database
        .select()
        .from(employees)
        .where(eq(employees.userId, userId))
        .limit(1);

      return employee ?? null;
    },

    async create(input: CreateEmployeeInput) {
      const [employee] = await database.insert(employees).values(input).returning();

      return employee;
    },

    async update(id: string, input: UpdateEmployeeInput) {
      const [employee] = await database
        .update(employees)
        .set({ ...input, updatedAt: new Date() })
        .where(eq(employees.id, id))
        .returning();

      return employee ?? null;
    },

    async remove(id: string) {
      const [employee] = await database
        .delete(employees)
        .where(eq(employees.id, id))
        .returning({ id: employees.id });

      return employee ?? null;
    },
  };
}

export const employeeService = createEmployeeService();
export type EmployeeService = ReturnType<typeof createEmployeeService>;
