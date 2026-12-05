import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { ApiError } from "../../../lib/api-client";
import { signInSchema, signUpSchema } from "../auth.schemas";
import { AuthLayout } from "./AuthLayout";

type AuthMode = "signIn" | "signUp";
type FieldErrors = Record<string, string>;

interface AuthFormProps {
  mode: AuthMode;
}

function firstFieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.reduce<FieldErrors>((errors, issue) => {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) {
      errors[field] = issue.message;
    }
    return errors;
  }, {});
}

export function AuthForm({ mode }: AuthFormProps) {
  const { signIn, signUp, sessionError } = useAuth();
  const navigate = useNavigate();
  const isSignUp = mode === "signUp";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    if (isSignUp) {
      const result = signUpSchema.safeParse({ email, password, confirmPassword });
      if (!result.success) {
        setFieldErrors(firstFieldErrors(result.error.issues));
        return;
      }

      setIsSubmitting(true);
      try {
        await signUp({ email: result.data.email, password: result.data.password });
        navigate("/tasks", { replace: true });
      } catch (error) {
        setFormError(
          error instanceof ApiError
            ? error.message
            : "We could not create your account. Please try again.",
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const result = signInSchema.safeParse({ email, password });
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error.issues));
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn(result.data);
      navigate("/tasks", { replace: true });
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "We could not sign you in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mb-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#315ce8]">
          {isSignUp ? "Start fresh" : "Welcome back"}
        </p>
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-slate-900 sm:text-[2.1rem]">
          {isSignUp ? "Create your account" : "Sign in to daymark"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          {isSignUp
            ? "A more organized day is just a few details away."
            : "Pick up where you left off and make today count."}
        </p>
      </div>

      {sessionError && (
        <p
          className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          role="status"
        >
          {sessionError}
        </p>
      )}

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
          <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
            Email address
          </label>
          <input
            autoComplete="email"
            className="auth-input"
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
          {fieldErrors.email && (
            <p className="mt-2 text-xs text-rose-600" id="email-error">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="auth-input"
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={isSignUp ? "At least 12 characters" : "Enter your password"}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
          {fieldErrors.password && (
            <p className="mt-2 text-xs text-rose-600" id="password-error">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {isSignUp && (
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Confirm password
            </label>
            <input
              autoComplete="new-password"
              className="auth-input"
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Enter your password again"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword ? "confirm-password-error" : undefined
              }
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-2 text-xs text-rose-600" id="confirm-password-error">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        )}

        {isSignUp && (
          <p className="-mt-2 text-xs leading-5 text-slate-500">
            Use 12 or more characters. A memorable phrase works well.
          </p>
        )}

        <button
          className="primary-button w-full"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Please wait…"
            : isSignUp
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-500">
        {isSignUp ? "Already have an account?" : "New to daymark?"}{" "}
        <Link
          className="font-semibold text-[#315ce8] underline-offset-4 hover:underline"
          to={isSignUp ? "/login" : "/signup"}
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>

      <p className="mt-8 text-center text-[11px] leading-5 text-slate-400">
        By continuing, you agree to use your account responsibly and keep your
        sign-in details private.
      </p>
    </AuthLayout>
  );
}
