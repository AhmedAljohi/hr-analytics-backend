export const ROLES = {
  EMPLOYEE: "EMPLOYEE",
  ADMIN: "ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = {
  DEPARTMENTS_READ: "departments:read",
  DEPARTMENTS_CREATE: "departments:create",
  DEPARTMENTS_UPDATE: "departments:update",
  DEPARTMENTS_DELETE: "departments:delete",
  JOB_TITLES_READ: "job_titles:read",
  JOB_TITLES_CREATE: "job_titles:create",
  JOB_TITLES_UPDATE: "job_titles:update",
  JOB_TITLES_DELETE: "job_titles:delete",
  EMPLOYEES_READ: "employees:read",
  EMPLOYEES_CREATE: "employees:create",
  EMPLOYEES_UPDATE: "employees:update",
  EMPLOYEES_DELETE: "employees:delete",
  EMPLOYEES_READ_SELF: "employees:read_self",
} as const;

export type PermissionName = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type PermissionDefinition = {
  name: PermissionName;
  resource: string;
  action: string;
  scope: string;
  description: string;
};

function permission(
  name: PermissionName,
  description: string,
  scope = "all",
): PermissionDefinition {
  const [resource, action] = name.split(":");
  return { name, resource, action, scope, description };
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  permission(PERMISSIONS.DEPARTMENTS_READ, "View departments"),
  permission(PERMISSIONS.DEPARTMENTS_CREATE, "Create departments"),
  permission(PERMISSIONS.DEPARTMENTS_UPDATE, "Update departments"),
  permission(PERMISSIONS.DEPARTMENTS_DELETE, "Delete departments"),
  permission(PERMISSIONS.JOB_TITLES_READ, "View job titles"),
  permission(PERMISSIONS.JOB_TITLES_CREATE, "Create job titles"),
  permission(PERMISSIONS.JOB_TITLES_UPDATE, "Update job titles"),
  permission(PERMISSIONS.JOB_TITLES_DELETE, "Delete job titles"),
  permission(PERMISSIONS.EMPLOYEES_READ, "View employees"),
  permission(PERMISSIONS.EMPLOYEES_CREATE, "Create employees"),
  permission(PERMISSIONS.EMPLOYEES_UPDATE, "Update employees"),
  permission(PERMISSIONS.EMPLOYEES_DELETE, "Delete employees"),
  permission(PERMISSIONS.EMPLOYEES_READ_SELF, "View own employee record", "self"),
];

const allPermissions = Object.values(PERMISSIONS);

export const ROLE_PERMISSIONS: Record<RoleName, readonly PermissionName[]> = {
  EMPLOYEE: [
    PERMISSIONS.DEPARTMENTS_READ,
    PERMISSIONS.JOB_TITLES_READ,
    PERMISSIONS.EMPLOYEES_READ_SELF,
  ],
  ADMIN: allPermissions,
  SUPER_ADMIN: allPermissions,
};

export const ROLE_DEFINITIONS: ReadonlyArray<{ name: RoleName; description: string }> = [
  { name: ROLES.EMPLOYEE, description: "Can view reference data and own employee record" },
  { name: ROLES.ADMIN, description: "Can manage departments, job titles, and employees" },
  { name: ROLES.SUPER_ADMIN, description: "Full access to all implemented modules" },
];
