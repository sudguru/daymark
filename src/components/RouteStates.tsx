import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft, CircleAlert, LoaderCircle } from "lucide-react";

export function RoutePending() {
  return (
    <div className="route-state" role="status" aria-live="polite">
      <LoaderCircle className="spin" size={20} aria-hidden="true" />
      <span>Getting things ready…</span>
    </div>
  );
}

export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const message =
    error instanceof Error
      ? error.message
      : error !== null &&
          typeof error === "object" &&
          "message" in error &&
          typeof error.message === "string"
        ? error.message
        : String(error);

  return (
    <main className="route-state route-state--error" role="alert">
      <CircleAlert size={24} aria-hidden="true" />
      <div>
        <h1>That didn’t go as planned</h1>
        <p>{message || "An unexpected error occurred."}</p>
        <button className="text-button" onClick={() => router.invalidate()}>
          Try again
        </button>
      </div>
    </main>
  );
}

export function NotFound() {
  return (
    <main className="route-state route-state--error">
      <div>
        <h1>We couldn’t find that task</h1>
        <p>It may have been removed, or the link may be out of date.</p>
        <Link className="text-button" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Back to your list
        </Link>
      </div>
    </main>
  );
}
