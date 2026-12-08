import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useEffect } from "react";
import { Check, LogIn } from "lucide-react";
import { createClient } from "../lib/supabase/client";

export const Route = createFileRoute("/signin")({
  component: SignInPage,
});

function SignInPage() {
  const router = useRouter();

  useEffect(() => {
    const { data: { subscription } } = createClient().auth.onAuthStateChange(
      (event: AuthChangeEvent, session: Session | null) => {
        if (event === "SIGNED_IN" && session) {
          void router.navigate({ to: "/", replace: true });
        }
      },
    );
    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="signin-heading">
        <LinkBrand />
        <div className="auth-eyebrow"><LogIn size={14} /> YOUR PRIVATE SPACE</div>
        <h1 id="signin-heading">Welcome back.</h1>
        <p className="auth-intro">Sign in to pick up where you left off.</p>
        <Auth
          supabaseClient={createClient()}
          view="sign_in"
          showLinks={false}
          providers={[]}
          magicLink={false}
          appearance={{
            theme: ThemeSupa,
            variables: {
              default: {
                colors: {
                  brand: "#376e5a",
                  brandAccent: "#285643",
                },
              },
            },
          }}
        />
      </section>
    </main>
  );
}

function LinkBrand() {
  return (
    <div className="auth-brand">
      <span className="brand-mark"><Check size={17} strokeWidth={2.5} /></span>
      <span>daymark</span>
    </div>
  );
}
