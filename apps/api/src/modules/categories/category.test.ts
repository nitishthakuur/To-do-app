import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "../../app.js";
import { prisma } from "../../prisma/client.js";

const emailPrefix = `test-categories-${randomUUID()}`;
const ownerEmail = `owner-${emailPrefix}@example.com`;
const otherEmail = `other-${emailPrefix}@example.com`;
const password = "correct-horse-battery-42";

let ownerToken: string;
let otherToken: string;
let ownerCategoryId: string;
let secondOwnerCategoryId: string;
let otherCategoryId: string;
let taskId: string;

describe("category API", () => {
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

  it("validates category names and isolates category lists by user", async () => {
    const unauthenticatedResponse = await request(app).get("/api/categories");
    expect(unauthenticatedResponse.status).toBe(401);

    const invalidResponse = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "   " });
    expect(invalidResponse.status).toBe(422);

    const ownerCategory = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "  Work  " });
    expect(ownerCategory.status).toBe(201);
    expect(ownerCategory.body.data.name).toBe("Work");
    ownerCategoryId = ownerCategory.body.data.id;

    const duplicateResponse = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Work" });
    expect(duplicateResponse.status).toBe(409);

    const secondCategory = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Personal" });
    secondOwnerCategoryId = secondCategory.body.data.id;

    const otherCategory = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ name: "Private" });
    otherCategoryId = otherCategory.body.data.id;

    const ownerList = await request(app)
      .get("/api/categories")
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerList.body.data.map((category: { name: string }) => category.name))
      .toEqual(["Personal", "Work"]);

    const otherList = await request(app)
      .get("/api/categories")
      .set("Authorization", `Bearer ${otherToken}`);
    expect(otherList.body.data.map((category: { name: string }) => category.name))
      .toEqual(["Private"]);
  });

  it("updates categories and prevents cross-user task assignment", async () => {
    const updateResponse = await request(app)
      .patch(`/api/categories/${ownerCategoryId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Career" });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.name).toBe("Career");

    const createTaskResponse = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Finish portfolio",
        categoryId: ownerCategoryId,
      });
    expect(createTaskResponse.status).toBe(201);
    expect(createTaskResponse.body.data.category).toEqual({
      id: ownerCategoryId,
      name: "Career",
    });
    taskId = createTaskResponse.body.data.id;

    const foreignCategoryTask = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Use another user's category",
        categoryId: otherCategoryId,
      });
    expect(foreignCategoryTask.status).toBe(404);

    const foreignCategoryUpdate = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ categoryId: otherCategoryId });
    expect(foreignCategoryUpdate.status).toBe(404);

    const duplicateRename = await request(app)
      .patch(`/api/categories/${secondOwnerCategoryId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Career" });
    expect(duplicateRename.status).toBe(409);

    const foreignCategoryRead = await request(app)
      .patch(`/api/categories/${otherCategoryId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Attempted rename" });
    expect(foreignCategoryRead.status).toBe(404);
  });

  it("clears task category references when deleting a category", async () => {
    const assignCategory = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ categoryId: secondOwnerCategoryId });
    expect(assignCategory.status).toBe(200);

    const foreignDelete = await request(app)
      .delete(`/api/categories/${secondOwnerCategoryId}`)
      .set("Authorization", `Bearer ${otherToken}`);
    expect(foreignDelete.status).toBe(404);

    const deleteResponse = await request(app)
      .delete(`/api/categories/${secondOwnerCategoryId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(deleteResponse.status).toBe(204);

    const taskResponse = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(taskResponse.status).toBe(200);
    expect(taskResponse.body.data.categoryId).toBeNull();
    expect(taskResponse.body.data.category).toBeNull();

    const missingCategory = await request(app)
      .delete(`/api/categories/${secondOwnerCategoryId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(missingCategory.status).toBe(404);
  });
});
