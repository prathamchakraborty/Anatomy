"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { CATEGORIES, categoryStats, loadSummary } from "@/lib/spotting";

export default function SpottingHome() {
  return (
    <AuthGate>
      <Home />
    </AuthGate>
  );
}

function Home() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadSummary().then(setSummary).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!summary) return <p className="muted center">Loading spotting…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Spotting</h1>
          <div className="muted">Pick a group, then choose how many to practise.</div>
        </div>
      </div>

      <div className="grid">
        {CATEGORIES.map((c) => {
          const s = categoryStats(c, summary);
          return (
            <Link key={c.id} href={`/spotting/${c.id}`} className="card cat-card">
              <span className="score-badge new">{s.total} SPOTTINGS</span>
              <h2>{c.name}</h2>
              <div className="bar-track">
                <div className="bar-fill high" style={{ width: `${s.total ? (100 * s.seen) / s.total : 0}%` }} />
              </div>
              <div className="muted small">
                {s.seen}/{s.total} seen · {s.seen ? `${s.acc}% right` : "not started"}
              </div>
              <span className="btn primary">Open</span>
            </Link>
          );
        })}
        <div className="card cat-card soon">
          <h2>More groups</h2>
          <div className="muted small">Myology and the rest appear here as they are added.</div>
        </div>
      </div>
    </>
  );
}
