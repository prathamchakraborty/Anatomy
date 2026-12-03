"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";

export default function ResultsPage() {
  return (
    <AuthGate>
      <Results />
    </AuthGate>
  );
}

function optionClass(row, key) {
  const sel = row.selected.includes(key);
  const cor = row.correct.includes(key);
  if (cor && sel) return "opt static correct";
  if (cor) return "opt static missed";
  if (sel) return "opt static wrong";
  return "opt static";
}

function optionTag(row, key) {
  const sel = row.selected.includes(key);
  const cor = row.correct.includes(key);
  if (cor && sel) return "Your answer · correct";
  if (cor) return "Correct answer";
  if (sel) return "Your answer";
  return "";
}

function Results() {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const [a, r] = await Promise.all([
        sb
          .from("attempts")
          .select("score,total,started_at,submitted_at,test_id,tests(title)")
          .eq("id", id)
          .single(),
        sb.rpc("get_review", { p_attempt_id: id }),
      ]);
      if (a.error || r.error) {
        setError((a.error || r.error).message);
        return;
      }
      setAttempt(a.data);
      setRows(r.data || []);
    })();
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!attempt || !rows) return <p className="muted center">Loading results…</p>;

  const pct = attempt.total ? Math.round((100 * attempt.score) / attempt.total) : 0;
  const seconds = attempt.submitted_at
    ? Math.max(0, Math.round((new Date(attempt.submitted_at) - new Date(attempt.started_at)) / 1000))
    : null;
  const shown = tab === "wrong" ? rows.filter((r) => !r.is_correct) : rows;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{attempt.tests?.title || "Results"}</h1>
          <div className="muted">Review your answers below.</div>
        </div>
      </div>

      <div className="card score-card">
        <div>
          <div className="score-big">{pct}%</div>
          <div className="muted small">
            {attempt.score} of {attempt.total} correct
          </div>
        </div>
        {seconds !== null && (
          <div>
            <div style={{ fontWeight: 700 }}>
              {Math.floor(seconds / 60)}m {seconds % 60}s
            </div>
            <div className="muted small">time taken</div>
          </div>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn primary" href={`/tests/${attempt.test_id}`}>
            Retake
          </Link>
          <Link className="btn" href="/tests">
            All tests
          </Link>
        </div>
      </div>

      <div className="tabs">
        <button className={`btn ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>
          All ({rows.length})
        </button>
        <button className={`btn ${tab === "wrong" ? "active" : ""}`} onClick={() => setTab("wrong")}>
          Incorrect ({rows.filter((r) => !r.is_correct).length})
        </button>
      </div>

      {shown.length === 0 && <p className="muted">Nothing to show here. Nice work.</p>}

      {shown.map((r) => (
        <div key={r.question_id} className="card review-item">
          <div className="q-head">
            <span className="muted small">
              Question {r.pos}
              {r.topic ? ` · ${r.topic}` : ""}
            </span>
            <span className={r.is_correct ? "verdict-ok" : "verdict-bad"}>
              {r.is_correct ? "Correct" : r.selected.length ? "Incorrect" : "Unanswered"}
            </span>
          </div>
          <div className="q-text">{r.body}</div>
          <div style={{ marginTop: 10 }}>
            {r.options.map((o) => (
              <div key={o.key} className={optionClass(r, o.key)}>
                <span className="letter">{o.key.toUpperCase()}</span>
                <span>{o.text}</span>
                <span className="tag">{optionTag(r, o.key)}</span>
              </div>
            ))}
          </div>
          {r.explanation && <div className="explain">{r.explanation}</div>}
        </div>
      ))}
    </>
  );
}
