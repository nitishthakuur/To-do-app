import { useState, type FormEvent } from "react";
import { ApiError } from "../../../lib/api-client";
import {
  taskFormSchema,
  taskPrioritySchema,
  type Task,
  type TaskFormValues,
} from "../task.schemas";
import type { Category } from "../../categories/category.schemas";

interface TaskFormProps {
  task?: Task;
  categories: Category[];
  onSave: (values: TaskFormValues) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({
  task,
  categories,
  onSave,
  onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [priority, setPriority] = useState<TaskFormValues["priority"]>(
    task?.priority ?? "MEDIUM",
  );
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? "");
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    const result = taskFormSchema.safeParse({
      title,
      description,
      priority,
      dueDate,
      categoryId,
    });

    if (!result.success) {
      setErrors(
        result.error.issues.reduce<Record<string, string>>((fieldErrors, issue) => {
          const field = issue.path[0];
          if (typeof field === "string" && !fieldErrors[field]) {
            fieldErrors[field] = issue.message;
          }
          return fieldErrors;
        }, {}),
      );
      return;
    }

    setIsSaving(true);
    try {
      await onSave(result.data);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "The task could not be saved. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[2px]">
      <section
        className="my-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#315ce8]">
              Task details
            </p>
            <h2
              className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-slate-900"
              id="task-form-title"
            >
              {task ? "Edit task" : "Create a task"}
            </h2>
          </div>
          <button
            className="grid size-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            type="button"
            onClick={onCancel}
            aria-label="Close task form"
          >
            <svg viewBox="0 0 20 20" fill="none" className="size-5" aria-hidden="true">
              <path
                d="m5 5 10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {formError && (
          <p
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            role="alert"
          >
            {formError}
          </p>
        )}

        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-title">
              Task title
            </label>
            <input
              autoFocus
              className="auth-input"
              id="task-title"
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What needs to get done?"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "task-title-error" : undefined}
            />
            {errors.title && (
              <p className="mt-2 text-xs text-rose-600" id="task-title-error">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-700"
              htmlFor="task-description"
            >
              Notes <span className="font-normal text-slate-400">· optional</span>
            </label>
            <textarea
              className="auth-input min-h-24 resize-y py-3"
              id="task-description"
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a little more detail"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "task-description-error" : undefined
              }
            />
            {errors.description && (
              <p className="mt-2 text-xs text-rose-600" id="task-description-error">
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                className="mb-2 block text-sm font-medium text-slate-700"
                htmlFor="task-priority"
              >
                Priority
              </label>
              <select
                className="auth-input"
                id="task-priority"
                value={priority}
                onChange={(event) => {
                  const result = taskPrioritySchema.safeParse(event.target.value);
                  if (result.success) setPriority(result.data);
                }}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label
                className="mb-2 block text-sm font-medium text-slate-700"
                htmlFor="task-due-date"
              >
                Due date <span className="font-normal text-slate-400">· optional</span>
              </label>
              <input
                className="auth-input"
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                aria-invalid={Boolean(errors.dueDate)}
                aria-describedby={errors.dueDate ? "task-due-date-error" : undefined}
              />
              {errors.dueDate && (
                <p className="mt-2 text-xs text-rose-600" id="task-due-date-error">
                  {errors.dueDate}
                </p>
              )}
            </div>
            <div className="sm:col-span-3">
              <label
                className="mb-2 block text-sm font-medium text-slate-700"
                htmlFor="task-category"
              >
                Category <span className="font-normal text-slate-400">· optional</span>
              </label>
              <select
                className="auth-input"
                id="task-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  Create a category from the dashboard to organize this task.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              type="button"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              className="primary-button px-5 text-sm"
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? "Saving…" : task ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
