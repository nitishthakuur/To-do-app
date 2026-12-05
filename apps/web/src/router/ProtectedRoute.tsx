import type { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function ProtectedRoute({
  children,
  requireGuest = false,
}: PropsWithChildren<{ requireGuest?: boolean }>) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8fc]">
        <p className="text-sm font-medium text-slate-500" role="status">
          Checking your session…
        </p>
      </main>
    );
  }

  if (requireGuest && user) {
    return <Navigate to="/tasks" replace />;
  }

  if (!requireGuest && !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
