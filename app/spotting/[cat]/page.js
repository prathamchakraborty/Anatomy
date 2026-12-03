"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";
import { getCategory, categoryStats, loadSummary, shuffle } from "@/lib/spotting";

export default function CategoryPage() {
  return (
    <AuthGate>
      <Category />
    </AuthGate>
  );
}

const SIZES = [30, 50, 100];
const MODES = [
  ["all", "All"],
  ["unseen", "Not seen yet"],
  ["missed", "Got wrong"],
];

function Category() {
  const { cat: catId } = useParams();
  const cat = getCategory(catId);

  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [mode, setMode] = useState("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [wide] = useState(() => typeof window !== "undefined" && window.innerWidth >= 900);

  // running session
  const [run, setRun] = useState(null); // { sessionId, queue, idx, score, answers, revealed }
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null); // { score, answered, answers }

  const items = cat?.items;
  const byId = useMemo(() => new Map((items || []).map((i) => [i.id, i])), [items]);

  const refresh = useCallback(async () => {
    try {
      const sb = getSupabase();
      const [s, h] = await Promise.all([
        loadSummary(),
        sb
          .from("spotting_sessions")
          .select("id,answered,score,started_at,size")
          .eq("category", catId)
          .not("finished_at", "is", null)
          .gt("answered", 0)
          .order("started_at", { ascending: false })
          .limit(15),
      ]);
      if (h.error) throw new Error(h.error.message);
      setSummary(s);
      setHistory(h.data || []);
    } catch (e) {
      setError(e.message);
    }
  }, [catId]);

  useEffect(() => {
    if (cat) refresh();
  }, [cat, refresh]);

  if (!cat) {
    return (
      <div className="card">
        <p style={{ marginTop: 0 }}>That group does not exist.</p>
        <Link className="btn primary" href="/spotting">
          Back to spotting
        </Link>
      </div>
    );
  }
  if (error && !summary) return <div className="error">{error}</div>;
  if (!summary) return <p className="muted center">Loading…</p>;

  const stats = categoryStats(cat, summary);

  const pool = cat.items.filter((it) => {
    const r = summary[it.id];
    if (mode === "unseen") return !r;
    if (mode === "missed") return r && !r.c;
    return true;
  });
  const sizeOptions = [...SIZES.filter((n) => n < pool.length), pool.length].filter((n) => n > 0);

  async function start(ids) {
    setError("");
    setDone(null);
    const queue = shuffle(ids);
    const { data, error: e } = await getSupabase()
      .from("spotting_sessions")
      .insert({ category: catId, size: queue.length })
      .select("id")
      .single();
    if (e) return setError(e.message);
    setRun({ sessionId: data.id, queue, idx: 0, score: 0, answers: [], revealed: false });
    window.scrollTo({ top: 0 });
  }

  async function finish(r) {
    const answered = r.answers.length;
    await getSupabase()
      .from("spotting_sessions")
      .update({ answered, score: r.score, finished_at: new Date().toISOString() })
      .eq("id", r.sessionId);
    setDone({ score: r.score, answered, answers: r.answers });
    setRun(null);
    refresh();
  }

  async function grade(correct) {
    if (saving || !run) return;
    setSaving(true);
    setError("");
    const id = run.queue[run.idx];
    const { error: e } = await getSupabase()
      .from("spotting_attempts")
      .insert({ spotting_id: id, correct, session_id: run.sessionId });
    setSaving(false);
    if (e) return setError(e.message);
    const next = {
      ...run,
      score: run.score + (correct ? 1 : 0),
      answers: [...run.answers, { id, correct }],
      idx: run.idx + 1,
      revealed: false,
    };
    if (next.idx >= next.queue.length) await finish(next);
    else setRun(next);
  }

  // ---------- running a session ----------
  if (run) {
    const it = byId.get(run.queue[run.idx]);
    const total = run.queue.length;
    const answeredN = run.answers.length;
    const pctNow = answeredN ? Math.round((100 * run.score) / answeredN) : 0;
    return (
      <div className="runner spot-runner">
        <div>
          <div className="spot-head">
            <span className="pill">
              {cat.icon} {cat.name}
            </span>
            <span className="timer">
              {run.idx + 1} / {total}
            </span>
          </div>
          <div className="bar-track" style={{ marginBottom: 14 }}>
            <div className="bar-fill high" style={{ width: `${(100 * run.idx) / total}%` }} />
          </div>
          {error && <div className="error">{error}</div>}

          <div className="card spot-card pop" key={run.idx}>
            {it.image ? (
              <>
                <div className="spot-img-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="spot-img" src={`/spottings/${it.image}`} alt="Spotting" />
                </div>
                {!run.revealed ? (
                  <div className="actions">
                    <button
                      className="btn primary"
                      style={{ flex: 1 }}
                      onClick={() => setRun({ ...run, revealed: true })}
                    >
                      Show answer
                    </button>
                  </div>
                ) : (
                  <div className="spot-answer">
                    <span className="section-tag">Answer</span>
                    {it.name}
                    {it.note && <div className="muted small">{it.note}</div>}
                  </div>
                )}
              </>
            ) : (
              <div className="spot-name">
                <span className="section-tag">Find and name it</span>
                <div className="spot-title">{it.name}</div>
                {it.note && <div className="muted">= {it.note}</div>}
              </div>
            )}

            {(!it.image || run.revealed) && (
              <div className="grade">
                <button className="btn good" disabled={saving} onClick={() => grade(true)}>
                  ✓ Correct
                </button>
                <button className="btn bad" disabled={saving} onClick={() => grade(false)}>
                  ✗ Incorrect
                </button>
              </div>
            )}
          </div>
        </div>

        <aside className="card side">
          <div className="label mono-label">Session</div>
          <div className="side-score">
            {run.score}
            <span>/{answeredN}</span>
          </div>
          <div className="muted small">{pctNow}% right so far</div>
          <div className="trail">
            {run.answers.map((a, i) => (
              <span key={i} className={`dot-chip pop ${a.correct ? "ok" : "no"}`}>
                {a.correct ? "✓" : "✗"}
              </span>
            ))}
            {Array.from({ length: Math.max(0, Math.min(total - answeredN, 40)) }).map((_, i) => (
              <span key={`p${i}`} className="dot-chip" />
            ))}
          </div>
          <button className="btn" style={{ width: "100%", marginTop: 14 }} onClick={() => finish(run)}>
            End session
          </button>
        </aside>
      </div>
    );
  }

  // ---------- session finished ----------
  if (done) {
    const pct = done.answered ? Math.round((100 * done.score) / done.answered) : 0;
    const missed = done.answers.filter((a) => !a.correct).map((a) => a.id);
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Session done</h1>
            <div className="muted">{cat.name}</div>
          </div>
        </div>
        <div className="card hero">
          <div className="label mono-label">Score</div>
          <div className="hero-row">
            <div className="big">{pct}%</div>
            <div className="muted">
              {done.score} of {done.answered} correct
            </div>
          </div>
        </div>
        {missed.length > 0 && (
          <div className="card section">
            <h2>Got wrong ({missed.length})</h2>
            <ul className="item-list">
              {missed.map((id) => (
                <li key={id}>
                  <span className="mark bad">✗</span>
                  <span>{byId.get(id)?.name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="actions">
          {missed.length > 0 && (
            <button className="btn primary" onClick={() => start(missed)}>
              Retry the {missed.length} missed
            </button>
          )}
          <button className="btn" onClick={() => setDone(null)}>
            Back to {cat.name}
          </button>
        </div>
      </>
    );
  }

  // ---------- category home ----------
  const q = query.trim().toLowerCase();
  const listed = cat.items
    .map((it, i) => ({ ...it, n: i + 1 }))
    .filter((it) => !q || it.name.toLowerCase().includes(q) || (it.note || "").toLowerCase().includes(q));

  return (
    <>
      <section className="banner slim">
        <div className="banner-text">
          <div className="eyebrow">Spotting</div>
          <h1>
            <span className="h-icon">{cat.icon}</span> {cat.name}
          </h1>
          <p className="muted">{cat.items.length} spottings in this group</p>
        </div>
      </section>

      <div className="spot-stats">
        <div className="card stat">
          <div className="num">
            {stats.seen}/{stats.total}
          </div>
          <div className="label">Seen</div>
        </div>
        <div className="card stat green">
          <div className="num">{stats.acc}%</div>
          <div className="label">Right (latest)</div>
        </div>
        <div className="card stat">
          <div className="num">
            {history.length
              ? Math.max(...history.map((h) => Math.round((100 * h.score) / h.answered)))
              : 0}
            %
          </div>
          <div className="label">Best session</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="cols">
      <div className="col">
      <div className="card section">
        <h2>Start a session</h2>
        <div className="muted small">Which spottings should it draw from?</div>
        <div className="chips" style={{ marginTop: 10 }}>
          {MODES.map(([id, label]) => (
            <button key={id} className={`btn${mode === id ? " active" : ""}`} onClick={() => setMode(id)}>
              {label}
            </button>
          ))}
        </div>
        {pool.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            {mode === "unseen" ? "You have seen everything here." : "Nothing marked wrong right now."}
          </p>
        ) : (
          <>
            <div className="muted small">How many questions?</div>
            <div className="count-grid">
              {sizeOptions.map((n, i) => (
                <button key={n} className="btn primary" onClick={() => start(shuffle(pool.map((p) => p.id)).slice(0, n))}>
                  {i === sizeOptions.length - 1 ? `All (${n})` : n}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="card section">
        <h2>Attempts</h2>
        {history.length === 0 ? (
          <div className="muted small">No finished sessions yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Questions</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.started_at).toLocaleString()}</td>
                    <td>{h.answered}</td>
                    <td>
                      {h.score}/{h.answered} ({Math.round((100 * h.score) / h.answered)}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      </div>
      <div className="col">
      <details className="card section list-dropdown" open={wide}>
        <summary>
          <span>All spottings ({cat.items.length})</span>
        </summary>
        <input
          className="search"
          style={{ margin: "12px 0" }}
          placeholder="Search the list"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul className="item-list">
          {listed.map((it) => {
            const r = summary[it.id];
            return (
              <li key={it.id}>
                <span className="num">{it.n}</span>
                <span className={`mark ${r ? (r.c ? "good" : "bad") : ""}`}>{r ? (r.c ? "✓" : "✗") : "·"}</span>
                <span>
                  {it.name}
                  {it.note && <span className="muted"> — {it.note}</span>}
                </span>
              </li>
            );
          })}
          {listed.length === 0 && <li className="muted">No matches.</li>}
        </ul>
      </details>
      </div>
      </div>
    </>
  );
}
