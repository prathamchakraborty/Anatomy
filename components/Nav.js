"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { getTheme, saveTheme, resolveMode } from "@/lib/theme";

export default function Nav() {
  const path = usePathname();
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

  const item = (href, label) => (
    <Link href={href} className={path.startsWith(href) ? "active" : ""}>
      {label}
    </Link>
  );

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/tests" className="brand">
          AnatomyCBT
        </Link>
        <nav>
          {signedIn && (
            <>
              {item("/tests", "Tests")}
              {item("/spotting", "Spotting")}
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
