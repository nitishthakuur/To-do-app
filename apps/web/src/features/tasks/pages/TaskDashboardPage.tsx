import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../../../components/ThemeToggle";
import { useAuth } from "../../../contexts/AuthContext";
import { ApiError } from "../../../lib/api-client";
import { CategoryManager } from "../../categories/components/CategoryManager";
import { categoryApi } from "../../categories/category-api";
import type { Category } from "../../categories/category.schemas";
import { TaskForm } from "../components/TaskForm";
import { taskApi, type TaskListParams } from "../task-api";
import type { Task, TaskFormValues } from "../task.schemas";

const pageSize = 20;

function formatDueDate(dueDate: string): string {
  return new Date(dueDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function priorityClasses(priority: Task["priority"]): string {
  if (priority === "HIGH") return "bg-rose-50 text-rose-700 ring-rose-100";
  if (priority === "LOW") return "bg-slate-100 text-slate-600 ring-slate-200";
  return "bg-amber-50 text-amber-700 ring-amber-100";
}

export function TaskDashboardPage() {
  const { user, accessToken, signOut } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalTasks, setTotalTasks] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<NonNullable<TaskListParams["status"]>>("all");
  const [priorityFilter, setPriorityFilter] =
    useState<NonNullable<TaskListParams["priority"]>>("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dueFrom, setDueFrom] = useState("");
  const [dueTo, setDueTo] = useState("");
  const [sortBy, setSortBy] =
    useState<NonNullable<TaskListParams["sortBy"]>>("createdAt");
  const [sortOrder, setSortOrder] =
    useState<NonNullable<TaskListParams["sortOrder"]>>("desc");
  const [refreshKey, setRefreshKey] = useState(0);
  const [categoriesRefreshKey, setCategoriesRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [areCategoriesLoading, setAreCategoriesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [formTask, setFormTask] = useState<Task | null | undefined>();
  const [isManagingCategories, setIsManagingCategories] = useState(false);
  const [mutatingTaskId, setMutatingTaskId] = useState<string | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    if (!accessToken) {
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    setError(null);
    const params: TaskListParams = {
      page,
      pageSize,
      search: search || undefined,
      status,
      priority: priorityFilter,
      categoryId: categoryFilter || undefined,
      dueFrom: dueFrom || undefined,
      dueTo: dueTo || undefined,
      sortBy,
      sortOrder,
    };
    void taskApi
      .list(accessToken, params)
      .then((result) => {
        if (!active) return;
        setTasks(result.data);
        setTotalTasks(result.pagination.total);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : "Your tasks could not be loaded. Please try again.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    accessToken,
    categoryFilter,
    dueFrom,
    dueTo,
    page,
    priorityFilter,
    refreshKey,
    search,
    sortBy,
    sortOrder,
    status,
  ]);

  useEffect(() => {
    let active = true;
    if (!accessToken) {
      return () => {
        active = false;
      };
    }

    void categoryApi
      .list(accessToken)
      .then((result) => {
        if (active) {
          setCategories(result);
          setCategoryError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setCategoryError(
          requestError instanceof ApiError
            ? requestError.message
            : "Your categories could not be loaded.",
        );
      })
      .finally(() => {
        if (active) setAreCategoriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, categoriesRefreshKey]);

  function handleSignOut() {
    signOut();
    navigate("/login", { replace: true });
  }

  async function handleSave(values: TaskFormValues) {
    if (!accessToken) return;

    const dueDate = values.dueDate
      ? new Date(`${values.dueDate}T00:00:00.000Z`).toISOString()
      : null;
    const description = values.description || null;

    if (formTask) {
      await taskApi.update(accessToken, formTask.id, {
        title: values.title,
        description,
        priority: values.priority,
        dueDate,
        categoryId: values.categoryId || null,
      });
    } else {
      await taskApi.create(accessToken, {
        title: values.title,
        description: description ?? undefined,
        priority: values.priority,
        dueDate,
        categoryId: values.categoryId || null,
      });
      setPage(1);
    }

    setFormTask(undefined);
    setRefreshKey((current) => current + 1);
  }

  async function handleCreateCategory(name: string) {
    if (!accessToken) return;
    const category = await categoryApi.create(accessToken, name);
    setCategories((current) =>
      [...current, category].sort((first, second) =>
        first.name.localeCompare(second.name),
      ),
    );
    setCategoryError(null);
  }

  async function handleUpdateCategory(categoryId: string, name: string) {
    if (!accessToken) return;
    const category = await categoryApi.update(accessToken, categoryId, name);
    setCategories((current) =>
      current
        .map((item) => (item.id === categoryId ? category : item))
        .sort((first, second) => first.name.localeCompare(second.name)),
    );
    setCategoryError(null);
    setRefreshKey((current) => current + 1);
  }

  async function handleDeleteCategory(categoryId: string) {
    if (!accessToken) return;
    await categoryApi.delete(accessToken, categoryId);
    setCategories((current) => current.filter((item) => item.id !== categoryId));
    setCategoryFilter((current) => (current === categoryId ? "" : current));
    setCategoryError(null);
    setRefreshKey((current) => current + 1);
  }

  async function handleCompletion(task: Task) {
    if (!accessToken) return;

    setMutatingTaskId(task.id);
    setError(null);
    try {
      await taskApi.setCompletion(accessToken, task.id, !task.isCompleted);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "The task status could not be changed.",
      );
    } finally {
      setMutatingTaskId(null);
    }
  }

  async function handleDelete(task: Task) {
    if (!accessToken || !window.confirm(`Delete "${task.title}"?`)) return;

    setMutatingTaskId(task.id);
    setError(null);
    try {
      await taskApi.delete(accessToken, task.id);
      if (tasks.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        setRefreshKey((current) => current + 1);
      }
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "The task could not be deleted.",
      );
    } finally {
      setMutatingTaskId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalTasks / pageSize));
  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      status !== "all" ||
      priorityFilter !== "all" ||
      categoryFilter ||
      dueFrom ||
      dueTo,
  );

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setPriorityFilter("all");
    setCategoryFilter("");
    setDueFrom("");
    setDueTo("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            className="inline-flex items-center gap-3 text-sm font-bold tracking-tight text-slate-900 no-underline"
            to="/tasks"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-[#315ce8] text-white shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path
                  d="m6 12.5 4 4L18.5 8"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-base">daymark</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-48 truncate text-sm text-slate-500 sm:block">
              {user?.email}
            </span>
            <ThemeToggle />
            <button
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              type="button"
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-12 pt-9 sm:px-8 sm:pt-12">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-[#315ce8]">Your day at a glance</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-slate-900 sm:text-4xl">
              Your tasks
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Keep your next step clear, and your progress steady.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              className="min-h-[50px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              type="button"
              onClick={() => setIsManagingCategories(true)}
            >
              Manage categories
            </button>
            <button
              className="primary-button inline-flex items-center justify-center gap-2 px-5 text-sm"
              type="button"
              onClick={() => setFormTask(null)}
              aria-label="Add a task"
            >
              <span className="text-lg leading-none">+</span>
              Add a task
            </button>
          </div>
        </div>

        <section className="mb-7 grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 sm:p-6">
            <p className="text-sm font-medium text-slate-600">Matching tasks</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              {isLoading ? "—" : totalTasks}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {totalTasks === 1 ? "one thing at a time" : "one step at a time"}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 sm:min-w-56">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <svg viewBox="0 0 20 20" fill="none" className="size-5" aria-hidden="true">
                <path
                  d="m4 10 4 4 8-8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">Keep going</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Progress over perfection
              </p>
            </div>
          </div>
        </section>

        <section
          className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
          aria-label="Task search and filters"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-search"
                >
                  Search tasks
                </label>
                <input
                  className="auth-input"
                  id="task-search"
                  type="search"
                  maxLength={200}
                  placeholder="Search titles and notes"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>
              <button
                className="min-h-11 shrink-0 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                type="button"
                onClick={clearFilters}
                disabled={!hasActiveFilters && sortBy === "createdAt" && sortOrder === "desc"}
              >
                Clear filters
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-status-filter"
                >
                  Status
                </label>
                <select
                  className="auth-input"
                  id="task-status-filter"
                  value={status}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (
                      value === "all" ||
                      value === "completed" ||
                      value === "incomplete"
                    ) {
                      setStatus(value);
                    }
                    setPage(1);
                  }}
                >
                  <option value="all">All statuses</option>
                  <option value="incomplete">Incomplete</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-priority-filter"
                >
                  Priority
                </label>
                <select
                  className="auth-input"
                  id="task-priority-filter"
                  value={priorityFilter}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (
                      value === "all" ||
                      value === "LOW" ||
                      value === "MEDIUM" ||
                      value === "HIGH"
                    ) {
                      setPriorityFilter(value);
                    }
                    setPage(1);
                  }}
                >
                  <option value="all">All priorities</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </div>
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-category-filter"
                >
                  Category
                </label>
                <select
                  className="auth-input"
                  id="task-category-filter"
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option value={category.id} key={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-sort-by"
                >
                  Sort by
                </label>
                <select
                  className="auth-input"
                  id="task-sort-by"
                  value={sortBy}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (
                      value === "createdAt" ||
                      value === "dueDate" ||
                      value === "priority" ||
                      value === "title"
                    ) {
                      setSortBy(value);
                    }
                    setPage(1);
                  }}
                >
                  <option value="createdAt">Date created</option>
                  <option value="dueDate">Due date</option>
                  <option value="priority">Priority</option>
                  <option value="title">Title</option>
                </select>
              </div>
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-due-from"
                >
                  Due from
                </label>
                <input
                  className="auth-input"
                  id="task-due-from"
                  type="date"
                  max={dueTo || undefined}
                  value={dueFrom}
                  onChange={(event) => {
                    setDueFrom(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-due-to"
                >
                  Due to
                </label>
                <input
                  className="auth-input"
                  id="task-due-to"
                  type="date"
                  min={dueFrom || undefined}
                  value={dueTo}
                  onChange={(event) => {
                    setDueTo(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div>
                <label
                  className="mb-2 block text-xs font-semibold text-slate-600"
                  htmlFor="task-sort-order"
                >
                  Direction
                </label>
                <select
                  className="auth-input"
                  id="task-sort-order"
                  value={sortOrder}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "asc" || value === "desc") {
                      setSortOrder(value);
                    }
                    setPage(1);
                  }}
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-semibold text-slate-900">Your list</h2>
              <p className="mt-1 text-xs text-slate-500">
                {totalTasks} matching {totalTasks === 1 ? "task" : "tasks"}
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Page {page} of {totalPages}
            </span>
          </div>

          {error && (
            <div
              className="m-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              role="alert"
            >
              <span>{error}</span>
              <button
                className="font-semibold underline underline-offset-2"
                type="button"
                onClick={() => setRefreshKey((current) => current + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {isLoading ? (
            <p className="px-6 py-14 text-center text-sm text-slate-500" role="status">
              Loading your tasks…
            </p>
          ) : tasks.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue-50 text-[#315ce8]">
                <svg viewBox="0 0 24 24" fill="none" className="size-6" aria-hidden="true">
                  <path
                    d="M8 5h10M8 12h10M8 19h6M4 5h.01M4 12h.01M4 19h.01"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">
                {hasActiveFilters ? "No matching tasks" : "A fresh start"}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {hasActiveFilters
                  ? "Try changing your search or filters."
                  : "Add your first task and make a little room for progress."}
              </p>
              {hasActiveFilters ? (
                <button
                  className="mt-5 text-sm font-semibold text-[#315ce8] hover:underline"
                  type="button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              ) : (
                <button
                  className="mt-5 text-sm font-semibold text-[#315ce8] hover:underline"
                  type="button"
                  onClick={() => setFormTask(null)}
                >
                  Create your first task
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <li
                  className="flex items-start gap-3 px-5 py-4 transition hover:bg-slate-50/70 sm:gap-4 sm:px-6"
                  key={task.id}
                >
                  <input
                    aria-label={
                      task.isCompleted
                        ? `Mark ${task.title} incomplete`
                        : `Mark ${task.title} complete`
                    }
                    className="mt-1 size-[18px] shrink-0 cursor-pointer accent-[#315ce8]"
                    type="checkbox"
                    checked={task.isCompleted}
                    disabled={mutatingTaskId === task.id}
                    onChange={() => void handleCompletion(task)}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`break-words text-sm font-semibold ${
                        task.isCompleted
                          ? "text-slate-400 line-through"
                          : "text-slate-800"
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-1 break-words text-sm leading-5 text-slate-500">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${priorityClasses(task.priority)}`}
                      >
                        {task.priority.toLowerCase()}
                      </span>
                      {task.category && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-100">
                          {task.category.name}
                        </span>
                      )}
                      {task.dueDate && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <svg viewBox="0 0 16 16" fill="none" className="size-3.5" aria-hidden="true">
                            <path
                              d="M5 2v2m6-2v2M3 6h10M4 3h8a1 1 0 0 1 1 1v9H3V4a1 1 0 0 1 1-1Z"
                              stroke="currentColor"
                              strokeWidth="1.3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Due {formatDueDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-blue-50 hover:text-[#315ce8] disabled:opacity-40"
                      type="button"
                      aria-label={`Edit ${task.title}`}
                      disabled={mutatingTaskId === task.id}
                      onClick={() => setFormTask(task)}
                    >
                      <svg viewBox="0 0 20 20" fill="none" className="size-4" aria-hidden="true">
                        <path
                          d="m12.8 4.2 3 3M4 16l3.3-.7L16.3 6.3a1.4 1.4 0 0 0-2-2L5.3 13.3 4 16Z"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <button
                      className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      type="button"
                      aria-label={`Delete ${task.title}`}
                      disabled={mutatingTaskId === task.id}
                      onClick={() => void handleDelete(task)}
                    >
                      <svg viewBox="0 0 20 20" fill="none" className="size-4" aria-hidden="true">
                        <path
                          d="M4.5 6h11m-9.5 0 .6 10h7.8L15 6M8 6V4h4v2m-3 3v4m2-4v4"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!isLoading && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
              <p className="text-xs text-slate-500">
                Showing page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>
                <button
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {formTask !== undefined && (
        <TaskForm
          task={formTask ?? undefined}
          categories={categories}
          onSave={handleSave}
          onCancel={() => setFormTask(undefined)}
        />
      )}
      {isManagingCategories && (
        <CategoryManager
          categories={categories}
          isLoading={areCategoriesLoading}
          loadError={categoryError}
          onCreate={handleCreateCategory}
          onUpdate={handleUpdateCategory}
          onDelete={handleDeleteCategory}
          onRetry={() => {
            setAreCategoriesLoading(true);
            setCategoryError(null);
            setCategoriesRefreshKey((current) => current + 1);
          }}
          onClose={() => setIsManagingCategories(false)}
        />
      )}
    </div>
  );
}
