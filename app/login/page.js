"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { LogoMark } from "@/components/Logo";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMsg("");
    const sb = getSupabase();

    if (mode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else router.replace("/tests");
    } else {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { display_name: name.trim() } },
      });
      if (error) setError(error.message);
      else if (data.session) router.replace("/tests");
      else setMsg("Account created. Check your email to confirm it, then sign in.");
    }
    setBusy(false);
  }

  return (
    <div className="auth card">
      <div className="auth-logo">
        <LogoMark size={64} />
        <div className="auth-title">Anatomy</div>
        <div className="muted small">Tests and spotting, in one place.</div>
      </div>
      <h1>{mode === "signin" ? "Sign in" : "Create account"}</h1>
      <form onSubmit={onSubmit}>
        {error && <div className="error">{error}</div>}
        {msg && <div className="notice">{msg}</div>}

        {mode === "signup" && (
          <label className="field">
            <span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            minLength={6}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button className="btn primary" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
      </form>
      <p className="switch muted small">
        {mode === "signin" ? "New here? " : "Already have an account? "}
        <button
          className="link"
          style={{ color: "var(--primary)" }}
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError("");
            setMsg("");
          }}
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </div>
  );
}
