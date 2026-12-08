import { createRootRoute, Outlet, redirect } from "@tanstack/react-router";
import { NotFound } from "../components/RouteStates";
import { createClient } from "../lib/supabase/client";

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    if (/^\/projects\/[^/]+\/view\/?$/.test(location.pathname)) return;

    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") throw error;

    if (location.pathname === "/signin") {
      if (user) throw redirect({ to: "/" });
      return;
    }

    if (!user) throw redirect({ to: "/signin" });
  },
  component: () => <Outlet />,
  notFoundComponent: NotFound,
});
