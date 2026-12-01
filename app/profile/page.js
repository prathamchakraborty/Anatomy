"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";

export default function ProfilePage() {
  return (
    <AuthGate>
      <Profile />
    </AuthGate>
  );
}

const pctOf = (score, total) => (total ? Math.round((100 * score) / total) : 0);
const level = (p) => (p >= 75 ? "high" : p >= 50 ? "mid" : "low");

function Profile() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [attempts, setAttempts] = useState(null);
  const [topics, setTopics] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: u } = await sb.auth.getUser();
      const user = u?.user;
      if (!user) return;
      setEmail(user.email || "");

      const [p, a, t] = await Promise.all([
        sb.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
        sb
          .from("attempts")
          .select("id,score,total,started_at,submitted_at,tests(title)")
          .not("submitted_at", "is", null)
          .order("submitted_at", { ascending: false }),
        sb.rpc("topic_accuracy"),
      ]);
      if (a.error) {
        setError(a.error.message);
        return;
      }
      setName(p.data?.display_name || "");
      setAttempts(a.data || []);
      setTopics(t.data || []);
    })();
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!attempts) return <p className="muted center">Loading profile…</p>;

  const n = attempts.length;
  const percents = attempts.map((x) => pctOf(x.score, x.total));
  const avg = n ? Math.round(percents.reduce((s, v) => s + v, 0) / n) : 0;
  const best = n ? Math.max(...percents) : 0;
  const totalQ = attempts.reduce((s, x) => s + x.total, 0);
  const totalCorrect = attempts.reduce((s, x) => s + x.score, 0);
  const overall = pctOf(totalCorrect, totalQ);
  const recent = attempts.slice(0, 10).reverse();

  const topicRows = topics
    .map((t) => ({ topic: t.topic, correct: Number(t.correct), total: Number(t.total) }))
    .map((t) => ({ ...t, pct: pctOf(t.correct, t.total) }))
    .sort((a, b) => a.pct - b.pct);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{name || "Profile"}</h1>
          <div className="muted">{email}</div>
        </div>
      </div>

      {n === 0 ? (
        <div className="card">
          <p style={{ marginTop: 0 }}>You have not completed any tests yet.</p>
          <Link className="btn primary" href="/tests">
            Browse tests
          </Link>
        </div>
      ) : (
        <>
          <div className="stats">
            <div className="card stat">
              <div className="num">{avg}%</div>
              <div className="label">Average score</div>
            </div>
            <div className="card stat">
              <div className="num">{best}%</div>
              <div className="label">Best score</div>
            </div>
            <div className="card stat">
              <div className="num">{n}</div>
              <div className="label">Tests taken</div>
            </div>
            <div className="card stat">
              <div className="num">{overall}%</div>
              <div className="label">Accuracy over {totalQ} questions</div>
            </div>
          </div>

          <div className="two-col">
            <div className="card">
              <h2>Recent scores</h2>
              <div className="trend">
                {recent.map((x) => {
                  const p = pctOf(x.score, x.total);
                  return (
                    <div key={x.id} className="col" title={`${x.tests?.title || "Test"}: ${p}%`}>
                      <span>{p}</span>
                      <div className="b" style={{ height: `${p}%` }} />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <h2>Accuracy by topic</h2>
              {topicRows.length === 0 && <div className="muted small">No topic data yet.</div>}
              {topicRows.map((t) => (
                <div key={t.topic} className="bar-row">
                  <span>{t.topic}</span>
                  <div className="bar-track">
                    <div className={`bar-fill ${level(t.pct)}`} style={{ width: `${t.pct}%` }} />
                  </div>
                  <span className="muted">{t.pct}%</span>
                </div>
              ))}
              <div className="muted small">Weakest topics are listed first.</div>
            </div>
          </div>

          <div className="card">
            <h2>History</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Date</th>
                    <th>Score</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((x) => (
                    <tr key={x.id}>
                      <td>{x.tests?.title || "Test"}</td>
                      <td>{new Date(x.submitted_at).toLocaleString()}</td>
                      <td>
                        {x.score}/{x.total} ({pctOf(x.score, x.total)}%)
                      </td>
                      <td>
                        <Link href={`/results/${x.id}`}>Review</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
