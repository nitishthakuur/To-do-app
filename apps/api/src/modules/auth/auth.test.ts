import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "../../app.js";
import { prisma } from "../../prisma/client.js";

const emailPrefix = `test-auth-${randomUUID()}`;
const email = `${emailPrefix}@example.com`;
const password = "correct-horse-battery-42";

describe("authentication API", () => {
  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          startsWith: emailPrefix,
        },
      },
    });
    await prisma.$disconnect();
  });

  it("validates registration input", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "short" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "email" }),
        expect.objectContaining({ field: "password" }),
      ]),
    );
  });

  it("registers users with a normalized email and no password hash in the response", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: ` ${email.toUpperCase()} `, password });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe(email);
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.accessToken).toEqual(expect.any(String));

    const savedUser = await prisma.user.findUnique({
      where: { email },
    });
    expect(savedUser?.passwordHash).not.toBe(password);
  });

  it("rejects duplicate registration and invalid login credentials", async () => {
    const duplicateResponse = await request(app)
      .post("/api/auth/register")
      .send({ email, password });

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.error.code).toBe("EMAIL_ALREADY_EXISTS");

    const invalidLoginResponse = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "incorrect-password" });

    expect(invalidLoginResponse.status).toBe(401);
    expect(invalidLoginResponse.body.error.message).toBe(
      "Invalid email or password.",
    );
  });

  it("logs in and restricts current-user access to a valid bearer token", async () => {
    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({ email: email.toUpperCase(), password });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.data.user.email).toBe(email);

    const unauthenticatedResponse = await request(app).get("/api/auth/me");
    expect(unauthenticatedResponse.status).toBe(401);

    const invalidTokenResponse = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");
    expect(invalidTokenResponse.status).toBe(401);

    const currentUserResponse = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${loginResponse.body.data.accessToken}`);

    expect(currentUserResponse.status).toBe(200);
    expect(currentUserResponse.body.data.user.email).toBe(email);
    expect(currentUserResponse.body.data.user.passwordHash).toBeUndefined();
  });
});
