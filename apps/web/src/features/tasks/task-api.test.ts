import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequestWithEnvelope } from "../../lib/api-client";
import { taskApi } from "./task-api";

vi.mock("../../lib/api-client", () => ({
  apiRequest: vi.fn(),
  apiRequestNoContent: vi.fn(),
  apiRequestWithEnvelope: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, pageSize: 20, total: 0 },
  }),
}));

describe("taskApi.list", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("serializes supported search, filter, date, and sort parameters", async () => {
    await taskApi.list("access-token", {
      page: 2,
      pageSize: 20,
      search: "project notes",
      status: "incomplete",
      priority: "HIGH",
      categoryId: "category-1",
      dueFrom: "2026-12-01",
      dueTo: "2026-12-31",
      sortBy: "title",
      sortOrder: "asc",
    });

    const requestPath = vi.mocked(apiRequestWithEnvelope).mock.calls[0]?.[0];
    expect(typeof requestPath).toBe("string");
    const queryString = requestPath?.split("?")[1];
    expect(queryString).toBeDefined();
    const query: Record<string, string> = {};
    new URLSearchParams(queryString).forEach((value, key) => {
      query[key] = value;
    });
    expect(query).toEqual({
      page: "2",
      pageSize: "20",
      search: "project notes",
      status: "incomplete",
      priority: "HIGH",
      categoryId: "category-1",
      dueFrom: "2026-12-01",
      dueTo: "2026-12-31",
      sortBy: "title",
      sortOrder: "asc",
    });
  });

  it("omits unset optional filters", async () => {
    await taskApi.list("access-token", { page: 1, pageSize: 20 });

    const requestPath = vi.mocked(apiRequestWithEnvelope).mock.calls[0]?.[0];
    expect(requestPath).toBe("tasks?page=1&pageSize=20");
  });
});
