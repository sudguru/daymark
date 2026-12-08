import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check } from "lucide-react";
import { createClient } from "../lib/supabase/client";

export function AppHeader() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    const { error: signOutError } = await createClient().auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    await navigate({ to: "/signin", replace: true });
  }

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Daymark home">
          <span className="brand-mark"><Check size={17} strokeWidth={2.5} /></span>
          <span>daymark</span>
        </Link>
        <nav className="account-nav" aria-label="Account">
          <Link to="/projects" className="account-link">Projects</Link>
          <Link to="/profile" className="account-link">Profile</Link>
          <button type="button" className="sign-out-button" onClick={() => void signOut()}>
            Sign out
          </button>
        </nav>
      </header>
      {error && <p className="header-error" role="alert">{error}</p>}
    </>
  );
}
