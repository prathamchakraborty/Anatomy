"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";
import { ACCENTS, getTheme, saveTheme } from "@/lib/theme";

export default function SettingsPage() {
  return (
    <AuthGate>
      <Settings />
    </AuthGate>
  );
}

function Settings() {
  const router = useRouter();
  const [theme, setTheme] = useState({ mode: "system", accent: "red" });
  const [email, setEmail] = useState("");
  const [confirm, setConfirm] = useState(null); // "clear" | "delete" | null
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setTheme(getTheme());
    getSupabase()
      .auth.getUser()
      .then(({ data }) => setEmail(data?.user?.email || ""));
  }, []);

  function pick(next) {
    setTheme(saveTheme(next));
  }

  function wipeDrafts() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("anatomycbt:")).forEach((k) => localStorage.removeItem(k));
    } catch {}
  }

  async function signOut() {
    wipeDrafts();
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  function openConfirm(kind) {
    setConfirm(kind);
    setTyped("");
    setMsg("");
    setError("");
  }

  async function clearData() {
    setBusy(true);
    setError("");
    const { error: e } = await getSupabase().rpc("clear_my_data");
    setBusy(false);
    if (e) return setError(e.message);
    wipeDrafts();
    setConfirm(null);
    setMsg("Done. All your test attempts and spotting results were cleared.");
  }

  async function deleteAccount() {
    setBusy(true);
    setError("");
    const sb = getSupabase();
    const { error: e } = await sb.rpc("delete_my_account");
    if (e) {
      setBusy(false);
      return setError(e.message);
    }
    wipeDrafts();
    await sb.auth.signOut({ scope: "local" }).catch(() => {});
    router.replace("/login");
  }

  const modes = [
    ["system", "System"],
    ["light", "Light"],
    ["dark", "Dark"],
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <div className="muted">{email}</div>
        </div>
      </div>

      <div className="card section">
        <h2>Appearance</h2>
        <div className="muted small">Light or dark, plus an accent colour.</div>
        <div className="seg">
          {modes.map(([id, label]) => (
            <button
              key={id}
              className={`btn${theme.mode === id ? " active" : ""}`}
              onClick={() => pick({ mode: id })}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="swatches">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              className={`swatch${theme.accent === a.id ? " on" : ""}`}
              style={{ background: a.color }}
              onClick={() => pick({ accent: a.id })}
              aria-label={a.name}
              title={a.name}
            />
          ))}
        </div>
      </div>

      <div className="card section">
        <h2>Account</h2>
        <div className="muted small" style={{ marginBottom: 12 }}>
          Signed in as {email}
        </div>
        <button className="btn" onClick={signOut}>
          Sign out
        </button>
      </div>

      <div className="card section danger">
        <h2>Danger zone</h2>
        {msg && <div className="notice">{msg}</div>}
        {error && <div className="error">{error}</div>}

        <div className="danger-row">
          <div>
            <strong>Clear my data</strong>
            <div className="muted small">
              Deletes all your test attempts, scores and spotting results. Your account stays.
            </div>
            {confirm === "clear" && (
              <div className="confirm-box">
                <span className="small">This cannot be undone.</span>
                <button className="btn danger-solid" disabled={busy} onClick={clearData}>
                  {busy ? "Clearing…" : "Yes, clear everything"}
                </button>
                <button className="btn" onClick={() => setConfirm(null)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
          {confirm !== "clear" && (
            <button className="btn danger-btn" onClick={() => openConfirm("clear")}>
              Clear data
            </button>
          )}
        </div>

        <div className="danger-row">
          <div>
            <strong>Delete account</strong>
            <div className="muted small">
              Permanently deletes your account and everything in it. You will be signed out.
            </div>
            {confirm === "delete" && (
              <div className="confirm-box">
                <div className="field" style={{ margin: 0 }}>
                  <input
                    placeholder="Type DELETE"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoCapitalize="characters"
                  />
                </div>
                <button
                  className="btn danger-solid"
                  disabled={busy || typed.trim() !== "DELETE"}
                  onClick={deleteAccount}
                >
                  {busy ? "Deleting…" : "Delete my account"}
                </button>
                <button className="btn" onClick={() => setConfirm(null)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
          {confirm !== "delete" && (
            <button className="btn danger-btn" onClick={() => openConfirm("delete")}>
              Delete account
            </button>
          )}
        </div>
      </div>
    </>
  );
}
