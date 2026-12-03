"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";

export default function TestPage() {
  return (
    <AuthGate>
      <Runner />
    </AuthGate>
  );
}

function fmt(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function Runner() {
  const { id } = useParams();
  const router = useRouter();
  const storeKey = `anatomycbt:${id}`;

  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState({});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const startRef = useRef(null);
  const answersRef = useRef({});
  const submittingRef = useRef(false);

  // Load test + questions, restore an unfinished attempt if there is one.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const sb = getSupabase();
      const { data: t, error: e1 } = await sb.from("tests").select("*").eq("id", id).single();
      if (e1 || !t) {
        setError("Test not found.");
        return;
      }
      const { data: qs, error: e2 } = await sb
        .from("questions")
        .select("id,position,text,options,multi,topic")
        .eq("test_id", id)
        .order("position");
      if (e2) {
        setError(e2.message);
        return;
      }
      if (cancelled) return;

      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem(storeKey) || "null");
      } catch {}
      const limitMs = t.duration_minutes * 60 * 1000;
      if (saved && Date.now() - saved.startedAt < limitMs) {
        startRef.current = saved.startedAt;
        answersRef.current = saved.answers || {};
        setAnswers(saved.answers || {});
        setFlags(saved.flags || {});
        setIdx(Math.min(saved.idx || 0, Math.max((qs || []).length - 1, 0)));
      } else {
        startRef.current = Date.now();
      }
      setTest(t);
      setQuestions(qs || []);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, storeKey]);

  // Save progress so a refresh does not lose the attempt.
  useEffect(() => {
    if (!test || startRef.current == null) return;
    try {
      localStorage.setItem(
        storeKey,
        JSON.stringify({ startedAt: startRef.current, answers, flags, idx })
      );
    } catch {}
  }, [test, answers, flags, idx, storeKey]);

  const submit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    const { data, error } = await getSupabase().rpc("submit_attempt", {
      p_test_id: id,
      p_answers: answersRef.current,
      p_started_at: new Date(startRef.current).toISOString(),
    });
    if (error) {
      submittingRef.current = false;
      setSubmitting(false);
      setError(error.message);
      return;
    }
    try {
      localStorage.removeItem(storeKey);
    } catch {}
    router.push(`/results/${data}`);
  }, [id, router, storeKey]);

  // Countdown; auto-submits at zero.
  useEffect(() => {
    if (!test) return;
    const tick = () => {
      const limitMs = test.duration_minutes * 60 * 1000;
      const rem = Math.max(0, Math.ceil((limitMs - (Date.now() - startRef.current)) / 1000));
      setLeft(rem);
      if (rem === 0) submit();
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [test, submit]);

  function choose(q, key) {
    const cur = answersRef.current[q.id] || [];
    let next;
    if (q.multi) next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
    else next = cur.includes(key) ? [] : [key];
    const out = { ...answersRef.current, [q.id]: next };
    answersRef.current = out;
    setAnswers(out);
  }

  function clearAnswer(q) {
    const out = { ...answersRef.current, [q.id]: [] };
    answersRef.current = out;
    setAnswers(out);
  }

  function onSubmitClick() {
    const unanswered = questions.filter((q) => !(answers[q.id] && answers[q.id].length)).length;
    const flagged = Object.values(flags).filter(Boolean).length;
    let message = "Submit your answers?";
    if (unanswered) message = `${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered. Submit anyway?`;
    else if (flagged) message = `${flagged} question${flagged === 1 ? " is" : "s are"} flagged for review. Submit anyway?`;
    if (window.confirm(message)) submit();
  }

  if (error) return <div className="error">{error}</div>;
  if (!test || left === null) return <p className="muted center">Loading test…</p>;
  if (questions.length === 0) return <p className="muted center">This test has no questions yet.</p>;

  const q = questions[idx];
  const selected = answers[q.id] || [];
  const answeredCount = questions.filter((x) => (answers[x.id] || []).length).length;

  return (
    <>
      <div className="runner-head">
        <div>
          <h1>{test.title}</h1>
          <div className="muted small">
            {answeredCount} of {questions.length} answered
          </div>
        </div>
        <div className={`timer ${left <= 60 ? "low" : ""}`}>{fmt(left)}</div>
      </div>

      <div className="runner">
        <div className="card">
          <div className="muted small">
            Question {idx + 1} of {questions.length}
            {q.topic ? ` · ${q.topic}` : ""}
          </div>
          <div className="q-text">{q.text}</div>
          <div className="hint">{q.multi ? "Select all that apply." : "Select one answer."}</div>

          {q.options.map((o) => (
            <button
              key={o.key}
              className={`opt ${selected.includes(o.key) ? "selected" : ""}`}
              onClick={() => choose(q, o.key)}
            >
              <span className="letter">{o.key.toUpperCase()}</span>
              <span>{o.text}</span>
            </button>
          ))}

          <div className="actions">
            <button className="btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
              Previous
            </button>
            <button
              className="btn"
              disabled={idx === questions.length - 1}
              onClick={() => setIdx(idx + 1)}
            >
              Next
            </button>
            <span className="spacer" />
            <button
              className={`btn ${flags[q.id] ? "flag-on" : ""}`}
              onClick={() => setFlags({ ...flags, [q.id]: !flags[q.id] })}
            >
              {flags[q.id] ? "Flagged" : "Flag"}
            </button>
            <button className="btn" disabled={!selected.length} onClick={() => clearAnswer(q)}>
              Clear
            </button>
          </div>
        </div>

        <aside className="card navigator">
          <h2>Questions</h2>
          <div className="nav-grid">
            {questions.map((x, i) => {
              const cls = [
                (answers[x.id] || []).length ? "answered" : "",
                flags[x.id] ? "flagged" : "",
                i === idx ? "current" : "",
              ].join(" ");
              return (
                <button key={x.id} className={cls} onClick={() => setIdx(i)}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="legend">
            <span>Filled = answered</span>
            <span>Dot = flagged</span>
          </div>
          <button className="btn primary" style={{ width: "100%" }} disabled={submitting} onClick={onSubmitClick}>
            {submitting ? "Submitting…" : "Submit test"}
          </button>
        </aside>
      </div>
    </>
  );
}
