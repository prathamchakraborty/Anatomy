"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { getTheme, saveTheme, resolveMode } from "@/lib/theme";
import Logo from "@/components/Logo";

// Where the back button goes from each page (null = no back button).
function parentOf(path) {
  if (path === "/" || path === "/login" || path === "/tests") return null;
  if (path.startsWith("/spotting/")) return "/spotting";
  return "/tests";
}

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) =>
      setSignedIn(!!session)
    );
    setDark(resolveMode(getTheme().mode) === "dark");
    return () => sub.subscription.unsubscribe();
  }, []);

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    saveTheme({ mode: next });
    setDark(!dark);
  }

  const parent = parentOf(path);
  const item = (href, label) => (
    <Link href={href} className={path.startsWith(href) ? "active" : ""}>
      {label}
    </Link>
  );

  return (
    <header className="nav">
      <div className="nav-inner">
        <div className="nav-left">
          {signedIn && parent && (
            <button
              className="back-btn"
              onClick={() => router.push(parent)}
              aria-label="Go back"
            >
              <span aria-hidden="true">←</span>
              <span className="back-label">Back</span>
            </button>
          )}
          <Link href="/tests" className="brand" aria-label="Anatomy home">
            <Logo size={34} />
          </Link>
        </div>
        <nav>
          {signedIn && (
            <>
              {item("/tests", "Tests")}
              {item("/spotting", "Spotting")}
              {item("/atlas", "Atlas")}
              {item("/profile", "Profile")}
              {item("/settings", "Settings")}
            </>
          )}
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Switch light/dark"
            title="Switch light/dark"
          >
            {dark ? "☀" : "☾"}
          </button>
        </nav>
      </div>
    </header>
  );
}
