"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";

export default function TestsPage() {
  return (
    <AuthGate>
      <TestList />
    </AuthGate>
  );
}

function TestList() {
  const [tests, setTests] = useState(null);
  const [stats, setStats] = useState({});
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const [t, a] = await Promise.all([
        sb
          .from("tests")
          .select("id,title,topic,description,duration_minutes,questions(count)")
          .order("created_at", { ascending: false }),
        sb.from("attempts").select("test_id,score,total"),
      ]);
      if (t.error) {
        setError(t.error.message);
        return;
      }
      const s = {};
      for (const r of a.data || []) {
        const pct = r.total ? Math.round((100 * r.score) / r.total) : 0;
        const cur = s[r.test_id] || { n: 0, best: 0 };
        cur.n += 1;
        cur.best = Math.max(cur.best, pct);
        s[r.test_id] = cur;
      }
      setStats(s);
      setTests(t.data || []);
    })();
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!tests) return <p className="muted center">Loading tests…</p>;

  const q = filter.trim().toLowerCase();
  const shown = tests.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      (t.topic || "").toLowerCase().includes(q)
  );

  return (
    <>
      <section className="banner">
        <div className="banner-text">
          <div className="eyebrow">Practice</div>
          <h1>Tests</h1>
          <p className="muted">Pick a test, beat the clock, review what you missed.</p>
          <input
            className="search banner-search"
            placeholder="Search tests or topics"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <Link href="/spotting" className="promo lift">
          <span className="promo-icon">🦴</span>
          <span>
            <b>Spotting</b>
            <small>Name every structure, group by group</small>
          </span>
          <span className="promo-go">→</span>
        </Link>
      </section>

      {shown.length === 0 ? (
        <p className="muted">No tests found.</p>
      ) : (
        <div className="grid">
          {shown.map((t) => {
            const count = t.questions?.[0]?.count ?? 0;
            const s = stats[t.id];
            return (
              <div key={t.id} className="card test-card">
                <span className={`score-badge${s ? "" : " new"}`}>{s ? `BEST ${s.best}%` : "NEW"}</span>
                {t.topic && <span className="pill">{t.topic}</span>}
                <h2>{t.title}</h2>
                {t.description && <div className="muted small">{t.description}</div>}
                <div className="muted small">
                  {count} questions · {t.duration_minutes} min
                  {s ? ` · ${s.n} attempt${s.n === 1 ? "" : "s"}, best ${s.best}%` : ""}
                </div>
                <div className="meta">
                  <span />
                  <Link className="btn primary" href={`/tests/${t.id}`}>
                    {s ? "Try again" : "Start"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
