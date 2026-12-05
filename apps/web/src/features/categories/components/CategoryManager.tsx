import { useState, type FormEvent } from "react";
import { ApiError } from "../../../lib/api-client";
import {
  categoryNameSchema,
  type Category,
} from "../category.schemas";

interface CategoryManagerProps {
  categories: Category[];
  isLoading: boolean;
  loadError: string | null;
  onCreate: (name: string) => Promise<void>;
  onUpdate: (categoryId: string, name: string) => Promise<void>;
  onDelete: (categoryId: string) => Promise<void>;
  onRetry: () => void;
  onClose: () => void;
}

export function CategoryManager({
  categories,
  isLoading,
  loadError,
  onCreate,
  onUpdate,
  onDelete,
  onRetry,
  onClose,
}: CategoryManagerProps) {
  const [name, setName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const result = categoryNameSchema.safeParse(name);

    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? "Enter a category name.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingCategory) {
        await onUpdate(editingCategory.id, result.data);
      } else {
        await onCreate(result.data);
      }
      setName("");
      setEditingCategory(null);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "The category could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function startEditing(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setFormError(null);
  }

  async function handleDelete(category: Category) {
    if (!window.confirm(`Delete the "${category.name}" category?`)) return;

    setFormError(null);
    try {
      await onDelete(category.id);
      if (editingCategory?.id === category.id) {
        setEditingCategory(null);
        setName("");
      }
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "The category could not be deleted.",
      );
    }
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[2px]">
      <section
        className="my-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-manager-title"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#315ce8]">
              Organize your tasks
            </p>
            <h2
              className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-slate-900"
              id="category-manager-title"
            >
              Manage categories
            </h2>
          </div>
          <button
            className="grid size-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            type="button"
            onClick={onClose}
            aria-label="Close category manager"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {loadError && (
          <div
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            role="alert"
          >
            <span>{loadError}</span>
            <button className="font-semibold underline" type="button" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}

        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit}>
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="category-name">
              Category name
            </label>
            <input
              autoFocus
              className="auth-input"
              id="category-name"
              maxLength={50}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Work or Personal"
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? "category-form-error" : undefined}
            />
          </div>
          <button className="primary-button px-4 text-sm" type="submit" disabled={isSaving}>
            {isSaving
              ? "Saving…"
              : editingCategory
                ? "Save name"
                : "Add category"}
          </button>
        </form>

        {formError && (
          <p className="mt-2 text-xs text-rose-600" id="category-form-error" role="alert">
            {formError}
          </p>
        )}

        {editingCategory && (
          <button
            className="mt-2 text-xs font-medium text-slate-500 underline underline-offset-2"
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setName("");
              setFormError(null);
            }}
          >
            Cancel rename
          </button>
        )}

        <div className="mt-7 border-t border-slate-100 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Your categories
          </p>
          {isLoading ? (
            <p className="py-5 text-center text-sm text-slate-500" role="status">
              Loading categories…
            </p>
          ) : categories.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
              No categories yet. Add one above to make tasks easier to find.
            </p>
          ) : (
            <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
              {categories.map((category) => (
                <li
                  className="flex items-center justify-between gap-3 py-3"
                  key={category.id}
                >
                  <span className="min-w-0 truncate text-sm font-medium text-slate-700">
                    {category.name}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-blue-50 hover:text-[#315ce8]"
                      type="button"
                      aria-label={`Edit ${category.name}`}
                      onClick={() => startEditing(category)}
                    >
                      Edit
                    </button>
                    <button
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      type="button"
                      aria-label={`Delete ${category.name}`}
                      onClick={() => void handleDelete(category)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
