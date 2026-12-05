import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../App";
import { authApi } from "./auth-api";
import type { AuthUser } from "./auth.schemas";

vi.mock("./auth-api", () => ({
  authApi: {
    signIn: vi.fn(),
    signUp: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

const user: AuthUser = {
  id: "user-1",
  email: "learner@example.com",
  createdAt: "2026-12-05T00:00:00.000Z",
};
const session = {
  user,
  accessToken: "test-access-token",
};

describe("frontend authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/login");
    vi.mocked(authApi.getCurrentUser).mockResolvedValue(user);
    vi.mocked(authApi.signIn).mockResolvedValue(session);
    vi.mocked(authApi.signUp).mockResolvedValue(session);
  });

  afterEach(() => {
    cleanup();
  });

  it("validates matching passwords before sending a signup request", async () => {
    const userActions = userEvent.setup();
    render(<App />);

    await userActions.click(
      screen.getByRole("link", { name: "Create an account" }),
    );
    await userActions.type(
      screen.getByLabelText("Email address"),
      "learner@example.com",
    );
    await userActions.type(
      screen.getByLabelText("Password"),
      "very-long-password-123",
    );
    await userActions.type(
      screen.getByLabelText("Confirm password"),
      "different-password-123",
    );
    await userActions.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    expect(await screen.findByText("Passwords do not match.")).toBeVisible();
    expect(authApi.signUp).not.toHaveBeenCalled();
  });

  it("rejects passwords that exceed the backend hashing limit", async () => {
    const userActions = userEvent.setup();
    render(<App />);

    await userActions.type(
      screen.getByLabelText("Email address"),
      "learner@example.com",
    );
    await userActions.type(
      screen.getByLabelText("Password", { exact: true }),
      "😀".repeat(19),
    );
    await userActions.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Use no more than 72 UTF-8 bytes.")).toBeVisible();
    expect(authApi.signIn).not.toHaveBeenCalled();
  });

  it("signs in, stores the token for the tab, and clears it on sign out", async () => {
    const userActions = userEvent.setup();
    render(<App />);

    await userActions.type(
      screen.getByLabelText("Email address"),
      "learner@example.com",
    );
    await userActions.type(
      screen.getByLabelText("Password"),
      "very-long-password-123",
    );
    await userActions.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole("heading", { name: "Your tasks" }),
    ).toBeVisible();
    expect(window.sessionStorage.getItem("todo-app.access-token")).toBe(
      session.accessToken,
    );

    await userActions.click(screen.getByRole("button", { name: "Sign out" }));
    expect(
      await screen.findByRole("heading", { name: "Sign in to daymark" }),
    ).toBeVisible();
    expect(window.sessionStorage.getItem("todo-app.access-token")).toBeNull();
  });

  it("restores a valid tab session and redirects signed-in users away from login", async () => {
    window.sessionStorage.setItem("todo-app.access-token", session.accessToken);
    window.history.replaceState({}, "", "/login");

    render(<App />);

    expect(await screen.findByText("learner@example.com")).toBeVisible();
    await waitFor(() => {
      expect(authApi.getCurrentUser).toHaveBeenCalledWith(session.accessToken);
    });
  });
});
