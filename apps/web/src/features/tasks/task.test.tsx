import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../App";
import { authApi } from "../auth/auth-api";
import type { AuthUser } from "../auth/auth.schemas";
import { categoryApi } from "../categories/category-api";
import type { Category } from "../categories/category.schemas";
import { taskApi } from "./task-api";
import type { Task } from "./task.schemas";

vi.mock("../auth/auth-api", () => ({
  authApi: {
    signIn: vi.fn(),
    signUp: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

vi.mock("./task-api", () => ({
  taskApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setCompletion: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../categories/category-api", () => ({
  categoryApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const accessToken = "task-test-access-token";
const user: AuthUser = {
  id: "user-1",
  email: "learner@example.com",
  createdAt: "2026-12-05T00:00:00.000Z",
};
const category: Category = {
  id: "category-1",
  name: "Work",
  createdAt: "2026-12-05T00:00:00.000Z",
  updatedAt: "2026-12-05T00:00:00.000Z",
};
const task: Task = {
  id: "task-1",
  title: "Review project notes",
  description: "Prepare the key points",
  priority: "HIGH",
  dueDate: "2026-12-10T00:00:00.000Z",
  isCompleted: false,
  categoryId: null,
  category: null,
  createdAt: "2026-12-05T00:00:00.000Z",
  updatedAt: "2026-12-05T00:00:00.000Z",
};

describe("task dashboard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.sessionStorage.clear();
    window.sessionStorage.setItem("todo-app.access-token", accessToken);
    window.history.replaceState({}, "", "/tasks");
    vi.mocked(authApi.getCurrentUser).mockResolvedValue(user);
    vi.mocked(taskApi.list).mockResolvedValue({
      data: [task],
      pagination: { page: 1, pageSize: 20, total: 1 },
    });
    vi.mocked(taskApi.create).mockResolvedValue(task);
    vi.mocked(taskApi.update).mockResolvedValue(task);
    vi.mocked(taskApi.setCompletion).mockResolvedValue({
      ...task,
      isCompleted: true,
    });
    vi.mocked(taskApi.delete).mockResolvedValue();
    vi.mocked(categoryApi.list).mockResolvedValue([category]);
    vi.mocked(categoryApi.create).mockResolvedValue({
      ...category,
      id: "category-2",
      name: "Study",
    });
    vi.mocked(categoryApi.update).mockResolvedValue({
      ...category,
      id: "category-2",
      name: "Learning",
    });
    vi.mocked(categoryApi.delete).mockResolvedValue();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("creates a task and sends its priority and due date to the API", async () => {
    const userActions = userEvent.setup();
    vi.mocked(taskApi.list)
      .mockResolvedValueOnce({
        data: [],
        pagination: { page: 1, pageSize: 20, total: 0 },
      })
      .mockResolvedValueOnce({
        data: [task],
        pagination: { page: 1, pageSize: 20, total: 1 },
      });

    render(<App />);
    await screen.findByText("A fresh start");
    await userActions.click(screen.getByRole("button", { name: "Add a task" }));
    await userActions.type(
      screen.getByLabelText("Task title"),
      "Review project notes",
    );
    await userActions.type(
      screen.getByLabelText(/Notes/),
      "Prepare the key points",
    );
    const taskForm = within(screen.getByRole("dialog", { name: "Create a task" }));
    await userActions.selectOptions(taskForm.getByLabelText("Priority"), "HIGH");
    await userActions.selectOptions(
      taskForm.getByLabelText(/^Category/),
      category.id,
    );
    await userActions.type(
      screen.getByLabelText(/Due date/),
      "2026-12-10",
    );
    await userActions.click(screen.getByRole("button", { name: "Add task" }));

    await screen.findByText("Review project notes");
    expect(taskApi.create).toHaveBeenCalledWith(
      accessToken,
      expect.objectContaining({
        title: "Review project notes",
        description: "Prepare the key points",
        priority: "HIGH",
        dueDate: "2026-12-10T00:00:00.000Z",
        categoryId: category.id,
      }),
    );
  });

  it("creates, renames, and deletes categories", async () => {
    const userActions = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<App />);

    await screen.findByText("Review project notes");
    await userActions.click(
      screen.getByRole("button", { name: "Manage categories" }),
    );
    const categoryName = screen.getByLabelText("Category name");
    await userActions.type(categoryName, "Study");
    await userActions.click(
      screen.getByRole("button", { name: "Add category" }),
    );
    await waitFor(() => {
      expect(categoryApi.create).toHaveBeenCalledWith(accessToken, "Study");
    });

    await userActions.click(screen.getByRole("button", { name: "Edit Study" }));
    await userActions.clear(categoryName);
    await userActions.type(categoryName, "Learning");
    await userActions.click(
      screen.getByRole("button", { name: "Save name" }),
    );
    await waitFor(() => {
      expect(categoryApi.update).toHaveBeenCalledWith(
        accessToken,
        "category-2",
        "Learning",
      );
    });

    await userActions.click(
      screen.getByRole("button", { name: "Delete Learning" }),
    );
    await waitFor(() => {
      expect(categoryApi.delete).toHaveBeenCalledWith(accessToken, "category-2");
    });
    expect(window.confirm).toHaveBeenCalledWith(
      'Delete the "Learning" category?',
    );
  });

  it("shows a category badge on an assigned task", async () => {
    vi.mocked(taskApi.list).mockResolvedValue({
      data: [
        {
          ...task,
          categoryId: category.id,
          category: { id: category.id, name: category.name },
        },
      ],
      pagination: { page: 1, pageSize: 20, total: 1 },
    });

    render(<App />);

    expect(await screen.findByText("Work", { selector: "span" })).toBeVisible();
  });

  it("sends search, filters, date range, and sorting to the task API", async () => {
    const userActions = userEvent.setup();
    render(<App />);

    await screen.findByText("Review project notes");
    await userActions.type(
      screen.getByLabelText("Search tasks"),
      "project",
    );
    await userActions.selectOptions(
      screen.getByLabelText("Status"),
      "incomplete",
    );
    await userActions.selectOptions(
      screen.getByLabelText("Priority"),
      "HIGH",
    );
    await userActions.selectOptions(
      screen.getByLabelText("Category"),
      category.id,
    );
    await userActions.type(screen.getByLabelText("Due from"), "2026-12-01");
    await userActions.type(screen.getByLabelText("Due to"), "2026-12-31");
    await userActions.selectOptions(screen.getByLabelText("Sort by"), "title");
    await userActions.selectOptions(
      screen.getByLabelText("Direction"),
      "asc",
    );

    await waitFor(() => {
      expect(taskApi.list).toHaveBeenCalledWith(
        accessToken,
        expect.objectContaining({
          search: "project",
          status: "incomplete",
          priority: "HIGH",
          categoryId: category.id,
          dueFrom: "2026-12-01",
          dueTo: "2026-12-31",
          sortBy: "title",
          sortOrder: "asc",
        }),
      );
    });
  });

  it("validates a blank title before sending a task request", async () => {
    const userActions = userEvent.setup();
    render(<App />);

    await screen.findByText("Review project notes");
    await userActions.click(screen.getByRole("button", { name: "Add a task" }));
    await userActions.click(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByText("Enter a task title.")).toBeVisible();
    expect(taskApi.create).not.toHaveBeenCalled();
  });

  it("updates completion, edits tasks, and confirms deletion", async () => {
    const userActions = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<App />);

    await screen.findByText("Review project notes");
    await userActions.click(
      screen.getByRole("checkbox", {
        name: "Mark Review project notes complete",
      }),
    );
    await waitFor(() => {
      expect(taskApi.setCompletion).toHaveBeenCalledWith(
        accessToken,
        task.id,
        true,
      );
    });

    await userActions.click(
      screen.getByRole("button", { name: "Edit Review project notes" }),
    );
    const titleInput = screen.getByLabelText("Task title");
    await userActions.clear(titleInput);
    await userActions.type(titleInput, "Updated project notes");
    await userActions.click(
      screen.getByRole("button", { name: "Save changes" }),
    );
    await waitFor(() => {
      expect(taskApi.update).toHaveBeenCalledWith(
        accessToken,
        task.id,
        expect.objectContaining({ title: "Updated project notes" }),
      );
    });

    await userActions.click(
      screen.getByRole("button", { name: "Delete Review project notes" }),
    );
    expect(window.confirm).toHaveBeenCalled();
    await waitFor(() => {
      expect(taskApi.delete).toHaveBeenCalledWith(accessToken, task.id);
    });
  });
});
