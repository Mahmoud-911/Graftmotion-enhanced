"use client";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  RefreshCw,
  Mail,
  Trash2,
  Inbox,
  ChartNoAxesCombined,
} from "lucide-react";
import type { Day, Brief } from "@/lib/studio";
import "./activity.css";
type Api = (action: string, data?: unknown) => Promise<any>;
function duration(n: number) {
  if (n < 60) return n + "s";
  if (n < 3600) return Math.floor(n / 60) + "m " + (n % 60) + "s";
  return Math.floor(n / 3600) + "h " + Math.floor((n % 3600) / 60) + "m";
}
function Analytics({ days }: { days: Day[] }) {
  const [range, set] = useState(7);
  const timeline = Array.from({ length: range }, (_, i) => {
    const date = new Date(Date.now() - (range - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    return (
      days.find((d) => d.date === date) ?? {
        date,
        views: 0,
        projects: {} as Day["projects"],
      }
    );
  });
  const peak = Math.max(1, ...timeline.map((d) => d.views));
  const totals: Day = { date: "", views: 0, projects: {} };
  let plays = 0,
    seconds = 0;
  for (const d of timeline) {
    totals.views += d.views;
    for (const [k, v] of Object.entries(d.projects)) {
      const p = (totals.projects[k] ??= {
        title: v.title,
        plays: 0,
        seconds: 0,
      });
      p.title = v.title;
      p.plays += v.plays;
      p.seconds += v.seconds;
      plays += v.plays;
      seconds += v.seconds;
    }
  }
  const rows = Object.entries(totals.projects).sort(
    ([, a], [, b]) => b.plays - a.plays || b.seconds - a.seconds,
  );
  return (
    <>
      <div className="stats-range">
        {[7, 30].map((n) => (
          <button key={n} aria-pressed={n === range} onClick={() => set(n)}>
            Last {n} days
          </button>
        ))}
      </div>
      <div className="figures">
        {[
          ["Page views", totals.views],
          ["Project plays", plays],
          ["Watch time", duration(seconds)],
        ].map(([k, v]) => (
          <div key={k}>
            {k}
            <strong>{v.toLocaleString()}</strong>
          </div>
        ))}
      </div>
      <div className="report">
        <h2>Daily views</h2>
        <div className="daily">
          {timeline.map((d) => (
            <div
              key={d.date}
              title={d.date + " · " + d.views + " views"}
              aria-label={d.date + " · " + d.views + " views"}
            >
              <span style={{ height: (d.views / peak) * 100 + "%" }}>
                {range === 7 && <b>{d.views}</b>}
              </span>
            </div>
          ))}
        </div>
        <div className="chart-labels">
          <span>{timeline[0].date}</span>
          <span>Today · UTC</span>
        </div>
      </div>
      <div className="report">
        <h2>Most watched</h2>
        {rows.length ? (
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Plays</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([id, v]) => (
                <tr key={id}>
                  <td>{v.title}</td>
                  <td>{v.plays}</td>
                  <td>{duration(v.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">
            <ChartNoAxesCombined size={18} /> Project plays will appear here
            after someone watches a video.
          </p>
        )}
      </div>
      <p className="muted">
        Page views include repeat visits. Plays start when a project video plays
        in the viewer. Hover previews, the looping showreel and draft previews
        are excluded. Watch time is approximate.
      </p>
    </>
  );
}

export function Activity({
  kind,
  api,
}: {
  kind: "analytics" | "inbox";
  api: Api;
}) {
  const [days, setDays] = useState<Day[]>([]);
  const [rows, setRows] = useState<Brief[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, warn] = useState("");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    setBusy(true);
    warn("");
    api(kind, {})
      .then((data) => {
        if (!active) return;
        if (kind === "analytics") setDays(data);
        else {
          setRows(data.rows);
          setMore(data.more);
        }
      })
      .catch((e) => {
        if (active) warn(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [kind, revision, api]);
  async function edit(row: Brief, op: "read" | "unread" | "delete") {
    if (op === "delete" && !confirm("Permanently delete this inquiry?")) return;
    setBusy(true);
    warn("");
    try {
      await api("brief", { id: row.id, op });
      setRows((prev) =>
        op === "delete"
          ? prev.filter((b) => b.id !== row.id)
          : prev.map((b) =>
              b.id === row.id ? { ...b, read: op === "read" } : b,
            ),
      );
      if (op === "delete" && rows.length === 1 && more) refresh((n) => n + 1);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="activity">
      <div className="activity-top">
        <span>
          {busy
            ? "Updating…"
            : kind === "inbox"
              ? rows.filter((b) => !b.read).length + " unread in this list"
              : "Published site"}
        </span>
        <button disabled={busy} onClick={() => refresh((n) => n + 1)}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {kind === "analytics" ? (
        <Analytics days={days} />
      ) : (
        <>
          {!busy && !error && rows.length === 0 && (
            <div className="report">
              <Inbox size={30} />
              <h2>No inquiries yet</h2>
              <p className="muted">
                When a client sends a project brief, it will appear here. Edit
                your form in Contact.
              </p>
            </div>
          )}
          {rows.map((b) => (
            <article className="report brief-card" key={b.id}>
              <div className="sender">
                <b>
                  {!b.read && <i />}
                  {b.name}
                </b>
                <time>{new Date(b.time).toLocaleString()}</time>
              </div>
              <a href={"mailto:" + encodeURIComponent(b.email)}>{b.email}</a>
              <dl>
                {[
                  ["Project", b.type],
                  ["Budget", b.budget],
                  ["Length", b.duration],
                  ["Deadline", b.deadline],
                ].map(([key, val]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
              <p>{b.message}</p>
              <div className="brief-tools">
                <a
                  href={
                    "mailto:" +
                    encodeURIComponent(b.email) +
                    "?subject=" +
                    encodeURIComponent("Re: " + b.type)
                  }
                >
                  Reply by email <ArrowUpRight size={16} />
                </a>
                <button
                  disabled={busy}
                  onClick={() => edit(b, b.read ? "unread" : "read")}
                >
                  <Mail size={15} />
                  Mark {b.read ? "unread" : "read"}
                </button>
                <button
                  disabled={busy}
                  aria-label="Delete inquiry"
                  onClick={() => edit(b, "delete")}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
          {more && rows.length > 0 && (
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const r = await api("inbox", { before: rows.at(-1)!.time });
                  setRows([...rows, ...r.rows]);
                  setMore(r.more);
                } catch (e) {
                  warn((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Load older inquiries
            </button>
          )}
        </>
      )}
    </div>
  );
}
