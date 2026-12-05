import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { User } from "@prisma/client";
import { env } from "../../config/env.js";
import { prisma } from "../../prisma/client.js";
import { HttpError } from "../../utils/http-error.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

const passwordSaltRounds = 12;

type PublicUser = Pick<User, "id" | "email" | "createdAt">;

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function createAccessToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN,
    subject: userId,
  });
}

export async function register(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, passwordSaltRounds);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
      },
    });

    return {
      user: toPublicUser(user),
      accessToken: createAccessToken(user.id),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "An account with this email already exists.");
    }

    throw error;
  }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  return {
    user: toPublicUser(user),
    accessToken: createAccessToken(user.id),
  };
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user) {
    throw new HttpError(401, "INVALID_TOKEN", "Authentication is required.");
  }

  return toPublicUser(user);
}
