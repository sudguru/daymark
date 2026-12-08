import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { LockKeyhole, UserRound } from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { createClient } from "../lib/supabase/client";

export const Route = createFileRoute("/profile")({
  loader: async () => {
    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!user) throw new Error("Your session has expired. Please sign in again.");

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw error;

    return { email: user.email ?? "", fullName: profile?.full_name ?? "" };
  },
  component: ProfilePage,
});

function ProfilePage() {
  const { email, fullName } = Route.useLoaderData();
  const router = useRouter();
  const [name, setName] = useState(fullName);
  const [nameMessage, setNameMessage] = useState("");
  const [nameError, setNameError] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameError("");
    setNameMessage("");
    setIsSavingName(true);

    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setNameError(userError?.message ?? "Your session has expired. Please sign in again.");
      setIsSavingName(false);
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, full_name: name.trim() }, { onConflict: "id" });
    setIsSavingName(false);
    if (error) {
      setNameError(error.message);
      return;
    }
    setNameMessage("Your profile has been saved.");
    await router.invalidate();
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new password and confirmation do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Your new password must be at least 8 characters.");
      return;
    }

    setIsChangingPassword(true);
    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email,
      password: oldPassword,
    });
    if (verifyError) {
      setPasswordError(verifyError.message);
      setIsChangingPassword(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsChangingPassword(false);
    if (error) {
      setPasswordError(error.message);
      return;
    }

    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMessage("Your password has been changed.");
  }

  return (
    <main className="app-shell profile-shell">
      <AppHeader />
      <section className="profile-heading">
        <div className="eyebrow"><UserRound size={14} /> ACCOUNT SETTINGS</div>
        <h1>Your profile</h1>
        <p>Update your details and keep your account secure.</p>
      </section>

      <section className="settings-card" aria-labelledby="profile-details-heading">
        <div className="settings-title">
          <UserRound size={18} />
          <div>
            <h2 id="profile-details-heading">Personal details</h2>
            <p>Your account email is managed by Supabase authentication.</p>
          </div>
        </div>
        <form className="account-form" onSubmit={(event) => void saveProfile(event)}>
          <label>
            Email
            <input type="email" value={email} readOnly />
          </label>
          <label>
            Name
            <input
              type="text"
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          {nameError && <p className="form-error" role="alert">{nameError}</p>}
          {nameMessage && <p className="form-success" role="status">{nameMessage}</p>}
          <button className="primary-button" type="submit" disabled={isSavingName}>
            {isSavingName ? "Saving…" : "Save profile"}
          </button>
        </form>
      </section>

      <section className="settings-card" aria-labelledby="password-heading">
        <div className="settings-title">
          <LockKeyhole size={18} />
          <div>
            <h2 id="password-heading">Change password</h2>
            <p>Confirm your current password before choosing a new one.</p>
          </div>
        </div>
        <form className="account-form" onSubmit={(event) => void changePassword(event)}>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={oldPassword}
              onChange={(event) => setOldPassword(event.target.value)}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>
          {passwordError && <p className="form-error" role="alert">{passwordError}</p>}
          {passwordMessage && <p className="form-success" role="status">{passwordMessage}</p>}
          <button className="primary-button" type="submit" disabled={isChangingPassword}>
            {isChangingPassword ? "Changing password…" : "Change password"}
          </button>
        </form>
      </section>
    </main>
  );
}
