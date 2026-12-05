import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "../../app.js";
import { prisma } from "../../prisma/client.js";

const emailPrefix = `test-tasks-${randomUUID()}`;
const ownerEmail = `owner-${emailPrefix}@example.com`;
const otherEmail = `other-${emailPrefix}@example.com`;
const password = "correct-horse-battery-42";

let ownerToken: string;
let otherToken: string;
let taskId: string;

describe("task API", () => {
  beforeAll(async () => {
    const ownerRegistration = await request(app)
      .post("/api/auth/register")
      .send({ email: ownerEmail, password });
    const otherRegistration = await request(app)
      .post("/api/auth/register")
      .send({ email: otherEmail, password });

    ownerToken = ownerRegistration.body.data.accessToken;
    otherToken = otherRegistration.body.data.accessToken;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: emailPrefix,
        },
      },
    });
    await prisma.$disconnect();
  });

  it("requires authentication and validates task input", async () => {
    const unauthenticatedResponse = await request(app)
      .post("/api/tasks")
      .send({ title: "Unauthenticated task" });
    expect(unauthenticatedResponse.status).toBe(401);

    const invalidTaskResponse = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ title: "  " });
    expect(invalidTaskResponse.status).toBe(422);
    expect(invalidTaskResponse.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates tasks for the authenticated user and lists only their tasks", async () => {
    const createResponse = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "  Prepare project review  ",
        description: "Review API behavior",
        priority: "HIGH",
        dueDate: "2026-12-10T18:00:00.000Z",
        userId: "attacker-controlled-user-id",
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data.title).toBe("Prepare project review");
    expect(createResponse.body.data.priority).toBe("HIGH");
    expect(createResponse.body.data.userId).toBeUndefined();
    taskId = createResponse.body.data.id;

    const ownerList = await request(app)
      .get("/api/tasks")
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerList.status).toBe(200);
    expect(ownerList.body.data).toHaveLength(1);
    expect(ownerList.body.data[0].id).toBe(taskId);

    const otherUserList = await request(app)
      .get("/api/tasks")
      .set("Authorization", `Bearer ${otherToken}`);
    expect(otherUserList.status).toBe(200);
    expect(otherUserList.body.data).toEqual([]);
  });

  it("updates task fields and completion state", async () => {
    const updateResponse = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Prepare final project review",
        description: null,
        dueDate: null,
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.title).toBe("Prepare final project review");
    expect(updateResponse.body.data.description).toBeNull();
    expect(updateResponse.body.data.dueDate).toBeNull();

    const completionResponse = await request(app)
      .patch(`/api/tasks/${taskId}/completion`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ isCompleted: true });

    expect(completionResponse.status).toBe(200);
    expect(completionResponse.body.data.isCompleted).toBe(true);
  });

  it("searches and filters tasks using combined query parameters", async () => {
    const fixtures = [
      {
        title: "Quarterly roadmap",
        description: "Alpha planning notes",
        priority: "HIGH",
        dueDate: "2026-12-10T12:00:00.000Z",
        isCompleted: false,
      },
      {
        title: "Alpha meeting notes",
        priority: "MEDIUM",
        dueDate: "2026-12-11T12:00:00.000Z",
        isCompleted: true,
      },
      {
        title: "Beta release plan",
        priority: "LOW",
        dueDate: "2026-12-09T12:00:00.000Z",
        isCompleted: false,
      },
    ];

    for (const fixture of fixtures) {
      const createResponse = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${ownerToken}`)
        .send(fixture);
      expect(createResponse.status).toBe(201);
    }

    const filteredResponse = await request(app)
      .get("/api/tasks")
      .query({
        search: "ALPHA",
        status: "incomplete",
        priority: "HIGH",
        dueFrom: "2026-12-10",
        dueTo: "2026-12-10",
      })
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(filteredResponse.status).toBe(200);
    expect(filteredResponse.body.data).toHaveLength(1);
    expect(filteredResponse.body.data[0].title).toBe("Quarterly roadmap");
    expect(filteredResponse.body.pagination.total).toBe(1);
  });

  it("sorts and paginates results with undated tasks last", async () => {
    const firstPage = await request(app)
      .get("/api/tasks")
      .query({
        dueFrom: "2026-12-09",
        dueTo: "2026-12-11",
        sortBy: "dueDate",
        sortOrder: "asc",
        page: "1",
        pageSize: "2",
      })
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(firstPage.body.data.map((task: { title: string }) => task.title))
      .toEqual(["Beta release plan", "Quarterly roadmap"]);
    expect(firstPage.body.pagination).toEqual({
      page: 1,
      pageSize: 2,
      total: 3,
    });

    const secondPage = await request(app)
      .get("/api/tasks")
      .query({
        dueFrom: "2026-12-09",
        dueTo: "2026-12-11",
        sortBy: "dueDate",
        sortOrder: "asc",
        page: "2",
        pageSize: "2",
      })
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(secondPage.body.data.map((task: { title: string }) => task.title))
      .toEqual(["Alpha meeting notes"]);

    const undatedLast = await request(app)
      .get("/api/tasks")
      .query({ sortBy: "dueDate", sortOrder: "asc", page: "4", pageSize: "1" })
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(undatedLast.body.data[0].id).toBe(taskId);
  });

  it("rejects invalid filters, date ranges, and pagination values", async () => {
    const invalidStatus = await request(app)
      .get("/api/tasks")
      .query({ status: "done" })
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(invalidStatus.status).toBe(422);

    const invalidPageSize = await request(app)
      .get("/api/tasks")
      .query({ pageSize: "101" })
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(invalidPageSize.status).toBe(422);

    const invalidDateRange = await request(app)
      .get("/api/tasks")
      .query({ dueFrom: "2026-12-11", dueTo: "2026-12-09" })
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(invalidDateRange.status).toBe(422);
  });

  it("does not allow another user to read, update, or delete the task", async () => {
    const otherUserGet = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${otherToken}`);
    expect(otherUserGet.status).toBe(404);

    const otherUserUpdate = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ title: "Attempted cross-user update" });
    expect(otherUserUpdate.status).toBe(404);

    const otherUserDelete = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${otherToken}`);
    expect(otherUserDelete.status).toBe(404);
  });

  it("deletes a task and rejects an empty partial update", async () => {
    const emptyUpdate = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({});
    expect(emptyUpdate.status).toBe(422);

    const deleteResponse = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(deleteResponse.status).toBe(204);

    const missingTask = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(missingTask.status).toBe(404);
  });
});
