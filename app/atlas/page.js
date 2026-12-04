"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AuthGate from "@/components/AuthGate";
import { CATEGORIES } from "@/lib/spotting";

// Free reference images from Wikimedia Commons (no key, no cost).
const cache = new Map();

function clean(name) {
  return name
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(on|of) (a |the )?(section|cross-section|sagittal section)( of)?( the)?\b.*$/i, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function commonsSearch(q) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search" +
    "&gsrnamespace=6&gsrlimit=14&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=520" +
    "&gsrsearch=" +
    encodeURIComponent(q);
  const r = await fetch(url);
  if (!r.ok) throw new Error("Image search failed");
  const j = await r.json();
  const pages = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index);
  return pages
    .map((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii || !/^image\/(jpeg|png|svg\+xml)$/.test(ii.mime)) return null;
      const m = ii.extmetadata || {};
      return {
        title: p.title.replace(/^File:/, "").replace(/\.\w+$/, ""),
        thumb: ii.thumburl || ii.url,
        page: ii.descriptionurl,
        license: m.LicenseShortName?.value || "",
      };
    })
    .filter(Boolean);
}

async function findImages(name) {
  const base = clean(name);
  if (cache.has(base)) return cache.get(base);
  let res = await commonsSearch(`${base} anatomy`);
  if (res.length < 3) {
    const more = await commonsSearch(base);
    const seen = new Set(res.map((x) => x.page));
    res = res.concat(more.filter((x) => !seen.has(x.page)));
  }
  res = res.slice(0, 8);
  cache.set(base, res);
  return res;
}

export default function AtlasPage() {
  return (
    <AuthGate>
      <Atlas />
    </AuthGate>
  );
}

function Atlas() {
  const [catId, setCatId] = useState("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const [imgs, setImgs] = useState(null);
  const [err, setErr] = useState("");
  const tok = useRef(0);

  const list = useMemo(() => {
    const cats = catId === "all" ? CATEGORIES : CATEGORIES.filter((c) => c.id === catId);
    const t = q.trim().toLowerCase();
    return cats.flatMap((c) =>
      c.items.filter((i) => !t || i.name.toLowerCase().includes(t)).map((i) => ({ ...i, cat: c }))
    );
  }, [catId, q]);

  useEffect(() => {
    if (!sel) return;
    const my = ++tok.current;
    setImgs(null);
    setErr("");
    findImages(sel.name)
      .then((r) => tok.current === my && setImgs(r))
      .catch((e) => tok.current === my && setErr(e.message));
  }, [sel]);

  function randomPick() {
    if (list.length) setSel(list[Math.floor(Math.random() * list.length)]);
  }

  const wiki = sel
    ? `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(clean(sel.name))}`
    : "";

  return (
    <>
      <section className="banner">
        <div className="banner-text">
          <div className="eyebrow">Spotting prebuild</div>
          <h1>
            <span className="h-icon">🔬</span>Atlas
          </h1>
          <p className="muted">
            Look up any spotting and see free reference images before you practise it.
          </p>
          <input
            className="search banner-search"
            placeholder="Search structures"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="banner-stats">
          <div className="mini">
            <b>{list.length}</b>
            <span>Structures</span>
          </div>
          <button className="btn primary" onClick={randomPick}>
            🎲 Random
          </button>
        </div>
      </section>

      <div className="chips atlas-chips">
        <button className={`btn ${catId === "all" ? "active" : ""}`} onClick={() => setCatId("all")}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`btn ${catId === c.id ? "active" : ""}`}
            onClick={() => setCatId(c.id)}
          >
            {c.icon} {c.name}
          </button>
        ))}
      </div>

      <div className="atlas">
        <div className="card atlas-list">
          {list.length === 0 && <p className="muted">No matches.</p>}
          {list.slice(0, 400).map((i) => (
            <button
              key={i.id}
              className={`atlas-item ${sel?.id === i.id ? "on" : ""}`}
              onClick={() => setSel(i)}
            >
              <span>{i.name}</span>
              <small className="muted">{i.cat.icon}</small>
            </button>
          ))}
          {list.length > 400 && <p className="muted small">Showing 400 — search to narrow down.</p>}
        </div>

        <div className="card atlas-view">
          {!sel ? (
            <p className="muted">Pick a structure on the left, or press Random.</p>
          ) : (
            <>
              <div className="eyebrow">{sel.cat.name}</div>
              <h2 className="atlas-title">{sel.name}</h2>
              <div className="atlas-links">
                <a className="btn" href={wiki} target="_blank" rel="noreferrer">
                  Wikipedia ↗
                </a>
                <a
                  className="btn"
                  href={`https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(clean(sel.name) + " anatomy")}&ns6=1`}
                  target="_blank"
                  rel="noreferrer"
                >
                  More images ↗
                </a>
              </div>
              {err && <div className="error">{err}</div>}
              {!imgs && !err && <p className="muted">Loading images…</p>}
              {imgs && imgs.length === 0 && (
                <p className="muted">
                  No images found for this name. Try &quot;More images&quot; or Wikipedia.
                </p>
              )}
              {imgs && imgs.length > 0 && (
                <div className="atlas-grid">
                  {imgs.map((m) => (
                    <a key={m.page} className="atlas-img" href={m.page} target="_blank" rel="noreferrer">
                      <img src={m.thumb} alt={m.title} loading="lazy" />
                      <small className="muted">
                        {m.title.slice(0, 60)}
                        {m.license ? ` · ${m.license}` : ""}
                      </small>
                    </a>
                  ))}
                </div>
              )}
              <p className="muted small">
                Images come from Wikimedia Commons and are found by name, so some may not match
                exactly. Tap one for its source and licence.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}
