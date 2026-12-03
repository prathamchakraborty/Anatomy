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

  const all = CATEGORIES.map((c) => ({ c, s: categoryStats(c, summary) }));
  const total = all.reduce((n, x) => n + x.s.total, 0);
  const seen = all.reduce((n, x) => n + x.s.seen, 0);
  const right = all.reduce((n, x) => n + x.s.right, 0);
  const acc = seen ? Math.round((100 * right) / seen) : 0;

  return (
    <>
      <section className="banner">
        <div className="banner-text">
          <div className="eyebrow">Spotting</div>
          <h1>Name every structure.</h1>
          <p className="muted">
            Pick a group, choose how many to practise, and grade yourself honestly.
          </p>
        </div>
        <div className="banner-stats">
          <div className="mini">
            <b>{total}</b>
            <span>Spottings</span>
          </div>
          <div className="mini">
            <b>{seen}</b>
            <span>Seen</span>
          </div>
          <div className="mini good">
            <b>{acc}%</b>
            <span>Right</span>
          </div>
        </div>
      </section>

      <div className="grid cat-grid">
        {all.map(({ c, s }) => (
          <Link key={c.id} href={`/spotting/${c.id}`} className="card cat-card lift">
            <div className="cat-top">
              <span className="cat-icon">{c.icon}</span>
              <span className="score-badge new">{s.total}</span>
            </div>
            <h2>{c.name}</h2>
            <div className="bar-track">
              <div
                className="bar-fill high"
                style={{ width: `${s.total ? (100 * s.seen) / s.total : 0}%` }}
              />
            </div>
            <div className="muted small">
              {s.seen}/{s.total} seen · {s.seen ? `${s.acc}% right` : "not started"}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
