"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";
import spottings from "@/data/spottings.json";

export default function SpottingPage() {
  return (
    <AuthGate>
      <Spotting />
    </AuthGate>
  );
}

const MODES = [
  ["all", "All"],
  ["unseen", "Not seen yet"],
  ["missed", "Got wrong"],
];

function Spotting() {
  const [latest, setLatest] = useState(null); // spotting_id -> last result (true/false)
  const [totals, setTotals] = useState({ tries: 0, right: 0 });
  const [mode, setMode] = useState("all");
  const [currentId, setCurrentId] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const byId = useMemo(() => new Map(spottings.map((s) => [String(s.id), s])), []);

  useEffect(() => {
    (async () => {
      const { data, error: e } = await getSupabase()
        .from("spotting_attempts")
        .select("spotting_id,correct,created_at")
        .order("created_at", { ascending: true })
        .limit(20000);
      if (e) return setError(e.message);
      const map = {};
      let right = 0;
      for (const r of data || []) {
        map[r.spotting_id] = r.correct;
        if (r.correct) right += 1;
      }
      setLatest(map);
      setTotals({ tries: (data || []).length, right });
    })();
  }, []);

  const pool = useCallback(
    (m) =>
      spottings.filter((s) => {
        const r = latest?.[String(s.id)];
        if (m === "unseen") return r === undefined;
        if (m === "missed") return r === false;
        return true;
      }),
    [latest]
  );

  const next = useCallback(
    (m = mode, avoid = currentId) => {
      const p = pool(m);
      if (!p.length) return setCurrentId(null);
      let pick = p[Math.floor(Math.random() * p.length)];
      if (p.length > 1) {
        while (String(pick.id) === avoid) pick = p[Math.floor(Math.random() * p.length)];
      }
      setCurrentId(String(pick.id));
      setRevealed(false);
    },
    [pool, mode, currentId]
  );

  // First spotting once results have loaded.
  useEffect(() => {
    if (latest && currentId === null) next(mode, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest]);

  function changeMode(m) {
    setMode(m);
    next(m, null);
  }

  async function grade(correct) {
    if (saving || !currentId) return;
    setSaving(true);
    setError("");
    const { error: e } = await getSupabase()
      .from("spotting_attempts")
      .insert({ spotting_id: currentId, correct });
    setSaving(false);
    if (e) return setError(e.message);
    setLatest((l) => ({ ...l, [currentId]: correct }));
    setTotals((t) => ({ tries: t.tries + 1, right: t.right + (correct ? 1 : 0) }));
    // choose the next one from the updated state
    const p = spottings.filter((s) => {
      const r = String(s.id) === currentId ? correct : latest?.[String(s.id)];
      if (mode === "unseen") return r === undefined;
      if (mode === "missed") return r === false;
      return true;
    });
    if (!p.length) return setCurrentId(null);
    let pick = p[Math.floor(Math.random() * p.length)];
    if (p.length > 1) {
      while (String(pick.id) === currentId) pick = p[Math.floor(Math.random() * p.length)];
    }
    setCurrentId(String(pick.id));
    setRevealed(false);
  }

  if (error && !latest) return <div className="error">{error}</div>;
  if (!latest) return <p className="muted center">Loading spotting…</p>;

  const total = spottings.length;
  const seen = Object.keys(latest).filter((id) => byId.has(id)).length;
  const lastRight = Object.entries(latest).filter(([id, v]) => byId.has(id) && v).length;
  const acc = seen ? Math.round((100 * lastRight) / seen) : 0;
  const cur = currentId ? byId.get(currentId) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Spotting</h1>
          <div className="muted">Look, say the answer to yourself, then check.</div>
        </div>
      </div>

      <div className="spot-stats">
        <div className="card stat">
          <div className="num">
            {seen}/{total}
          </div>
          <div className="label">Seen</div>
        </div>
        <div className="card stat green">
          <div className="num">{acc}%</div>
          <div className="label">Right (latest)</div>
        </div>
        <div className="card stat">
          <div className="num">{totals.tries}</div>
          <div className="label">Total tries</div>
        </div>
      </div>

      <div className="chips">
        {MODES.map(([id, label]) => (
          <button
            key={id}
            className={`btn${mode === id ? " active" : ""}`}
            onClick={() => changeMode(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="error">{error}</div>}

      {!cur ? (
        <div className="card spot-card">
          <p style={{ marginTop: 0 }}>
            {total === 0
              ? "No spottings loaded yet."
              : mode === "unseen"
              ? "You have seen every spotting. Nice."
              : mode === "missed"
              ? "Nothing marked wrong right now."
              : "No spottings available."}
          </p>
          {mode !== "all" && (
            <button className="btn primary" onClick={() => changeMode("all")}>
              Show all
            </button>
          )}
        </div>
      ) : (
        <div className="card spot-card">
          <div className="spot-head">
            {cur.topic ? <span className="pill">{cur.topic}</span> : <span />}
            <span className="muted small mono-label">
              {latest[String(cur.id)] === undefined
                ? "New"
                : latest[String(cur.id)]
                ? "Last time: correct"
                : "Last time: incorrect"}
            </span>
          </div>

          <div className="spot-img-wrap">
            {cur.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="spot-img" src={`/spottings/${cur.image}`} alt="Spotting" />
            ) : (
              <div className="spot-prompt">{cur.prompt || "Identify the marked structure."}</div>
            )}
          </div>

          {!revealed ? (
            <div className="actions">
              <button className="btn primary" style={{ flex: 1 }} onClick={() => setRevealed(true)}>
                Show answer
              </button>
              <button className="btn" onClick={() => next()}>
                Skip
              </button>
            </div>
          ) : (
            <>
              <div className="spot-answer">
                <span className="section-tag">Answer</span>
                {cur.answer}
              </div>
              <div className="grade">
                <button className="btn good" disabled={saving} onClick={() => grade(true)}>
                  ✓ Correct
                </button>
                <button className="btn bad" disabled={saving} onClick={() => grade(false)}>
                  ✗ Incorrect
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
