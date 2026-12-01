"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) =>
      setSignedIn(!!session)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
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
        {signedIn && (
          <nav>
            {item("/tests", "Tests")}
            {item("/profile", "Profile")}
            <button className="link" onClick={signOut}>
              Sign out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
