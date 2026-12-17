import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  from: vi.fn(),
  orderBy: vi.fn(),
  where: vi.fn(),
  limit: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
  returning: vi.fn(),
  update: vi.fn(),
  set: vi.fn(),
  updateWhere: vi.fn(),
  delete: vi.fn(),
  deleteWhere: vi.fn(),
}));

vi.mock("../../db/index.js", () => ({
  db: {
    select: mocks.select,
    insert: mocks.insert,
    update: mocks.update,
    delete: mocks.delete,
  },
}));

import {
  createJobTitle,
  deleteJobTitle,
  getJobTitleById,
  getJobTitles,
  updateJobTitle,
} from "./job-title.service.js";

describe("Job Title Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.select.mockReturnValue({ from: mocks.from });
    mocks.from.mockReturnValue({ orderBy: mocks.orderBy, where: mocks.where });
    mocks.where.mockReturnValue({ limit: mocks.limit, returning: mocks.returning });
    mocks.limit.mockResolvedValue([]);

    mocks.insert.mockReturnValue({ values: mocks.values });
    mocks.values.mockReturnValue({ returning: mocks.returning });

    mocks.update.mockReturnValue({ set: mocks.set });
    mocks.set.mockReturnValue({ where: mocks.updateWhere });
    mocks.updateWhere.mockReturnValue({ returning: mocks.returning });

    mocks.delete.mockReturnValue({ where: mocks.deleteWhere });
    mocks.deleteWhere.mockReturnValue({ returning: mocks.returning });
  });

  it("returns all job titles ordered by creation time", async () => {
    const jobTitles = [
      { id: "1", name_ar: "مهندس برمجيات", name_en: "Software Engineer" },
      { id: "2", name_ar: "محلل أعمال", name_en: "Business Analyst" },
    ];
    mocks.orderBy.mockResolvedValue(jobTitles);

    const result = await getJobTitles();

    expect(mocks.select).toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalled();
    expect(mocks.orderBy).toHaveBeenCalled();
    expect(result).toEqual(jobTitles);
  });

  it("returns a job title by id when it exists", async () => {
    const jobTitle = {
      id: "job-title-1",
      name_ar: "مهندس برمجيات",
      name_en: "Software Engineer",
    };
    mocks.limit.mockResolvedValue([jobTitle]);

    const result = await getJobTitleById("job-title-1");

    expect(mocks.where).toHaveBeenCalled();
    expect(mocks.limit).toHaveBeenCalledWith(1);
    expect(result).toEqual(jobTitle);
  });

  it("returns null when job title does not exist", async () => {
    mocks.limit.mockResolvedValue([]);

    await expect(getJobTitleById("missing-id")).resolves.toBeNull();
  });

  it("creates a job title with bilingual names", async () => {
    const input = {
      name_ar: "مهندس برمجيات",
      name_en: "Software Engineer",
      description: "Builds and maintains software",
    };
    const createdJobTitle = { id: "job-title-uuid", ...input };
    mocks.returning.mockResolvedValue([createdJobTitle]);

    const result = await createJobTitle(input);

    expect(mocks.insert).toHaveBeenCalled();
    expect(mocks.values).toHaveBeenCalledWith({
      name_ar: "مهندس برمجيات",
      name_en: "Software Engineer",
      description: "Builds and maintains software",
    });
    expect(result).toEqual(createdJobTitle);
  });

  it("stores a null description when none is provided", async () => {
    const createdJobTitle = {
      id: "job-title-uuid",
      name_ar: "محلل أعمال",
      name_en: "Business Analyst",
      description: null,
    };
    mocks.returning.mockResolvedValue([createdJobTitle]);

    const result = await createJobTitle({
      name_ar: "محلل أعمال",
      name_en: "Business Analyst",
    });

    expect(mocks.values).toHaveBeenCalledWith({
      name_ar: "محلل أعمال",
      name_en: "Business Analyst",
      description: null,
    });
    expect(result).toEqual(createdJobTitle);
  });

  it("updates a job title and stamps updatedAt", async () => {
    const updatedJobTitle = { id: "job-title-1", name_en: "Senior Software Engineer" };
    mocks.returning.mockResolvedValue([updatedJobTitle]);

    const result = await updateJobTitle("job-title-1", {
      name_en: "Senior Software Engineer",
    });

    expect(mocks.update).toHaveBeenCalled();
    expect(mocks.set).toHaveBeenCalledWith(
      expect.objectContaining({
        name_en: "Senior Software Engineer",
        updatedAt: expect.any(Date),
      }),
    );
    expect(result).toEqual(updatedJobTitle);
  });

  it("returns null when updating a missing job title", async () => {
    mocks.returning.mockResolvedValue([]);

    await expect(updateJobTitle("missing-id", { name_en: "X" })).resolves.toBeNull();
  });

  it("deletes a job title and returns its id", async () => {
    mocks.returning.mockResolvedValue([{ id: "job-title-1" }]);

    const result = await deleteJobTitle("job-title-1");

    expect(mocks.delete).toHaveBeenCalled();
    expect(result).toEqual({ id: "job-title-1" });
  });

  it("returns null when deleting a missing job title", async () => {
    mocks.returning.mockResolvedValue([]);

    await expect(deleteJobTitle("missing-id")).resolves.toBeNull();
  });
});
