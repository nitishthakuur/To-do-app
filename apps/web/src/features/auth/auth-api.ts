import { apiRequest } from "../../lib/api-client";
import {
  authSessionSchema,
  currentUserSchema,
  type SignInInput,
  type SignUpInput,
} from "./auth.schemas";

export const authApi = {
  signIn(credentials: SignInInput) {
    return apiRequest(
      "auth/login",
      authSessionSchema,
      {
        method: "POST",
        body: JSON.stringify(credentials),
      },
    );
  },

  signUp(credentials: Pick<SignUpInput, "email" | "password">) {
    return apiRequest(
      "auth/register",
      authSessionSchema,
      {
        method: "POST",
        body: JSON.stringify(credentials),
      },
    );
  },

  async getCurrentUser(accessToken: string) {
    const result = await apiRequest(
      "auth/me",
      currentUserSchema,
      { method: "GET" },
      accessToken,
    );
    return result.user;
  },
};
