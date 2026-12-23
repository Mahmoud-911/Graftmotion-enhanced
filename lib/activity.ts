import "server-only";
import { createHash, randomUUID, createHmac } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { collection, root } from "./server";
import type { Brief, Day } from "./studio";

const remote = !!process.env.FIREBASE_SERVICE_ACCOUNT;
const file = join(root, "studio-activity.json");
type Local = { inbox: Brief[]; days: Record<string, Day> };
let queue = Promise.resolve();
// Serialize local edits so simultaneous reports cannot overwrite each other.
function local<T>(run: (db: Local) => T, write = false) {
  const job = queue.then(async () => {
    if (process.env.VERCEL) throw Error("Storage unavailable");
    let db: Local;
    try {
      db = JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      db = { inbox: [], days: {} };
    }
    const result = run(db);
    if (write) {
      await mkdir(root, { recursive: true });
      const tmp = file + "." + randomUUID();
      await writeFile(tmp, JSON.stringify(db));
      await rename(tmp, file);
    }
    return result;
  });
  queue = job.then(
    () => {},
    () => {},
  );
  return job;
}
async function records(name: string) {
  return (await collection()).doc("studio").collection(name);
}
export async function addBrief(
  fields: Omit<Brief, "id" | "time" | "read">,
  ip: string,
) {
  const brief: Brief = {
    ...fields,
    id: randomUUID(),
    time: Date.now(),
    read: false,
  };
  if (!remote)
    return local((db) => {
      db.inbox.unshift(brief);
      return true;
    }, true);
  const inbox = await records("inbox");
  // A short rolling window with a private key. Never save the sender's IP to their brief.
  const token = createHmac("sha256", process.env.SESSION_SECRET!)
    .update(ip)
    .digest("hex");
  const limit = (await records("limits")).doc(token);
  return inbox.firestore.runTransaction(async (tx) => {
    const now = Date.now();
    const recent: number[] = ((await tx.get(limit)).get("times") || []).filter(
      (time: number) => time > now - 600000,
    );
    if (recent.length >= 4) return false;
    tx.set(limit, { times: [...recent, now], expires: new Date(now + 600000) });
    tx.create(inbox.doc(brief.id), brief);
    return true;
  });
}
export async function inbox(before: number) {
  if (!remote)
    return local((db) => db.inbox.filter((b) => b.time < before).slice(0, 51));
  const rows = await (
    await records("inbox")
  )
    .where("time", "<", before)
    .orderBy("time", "desc")
    .limit(51)
    .get();
  return rows.docs.map((r) => r.data() as Brief);
}
export async function changeBrief(
  id: string,
  action: "delete" | "read" | "unread",
) {
  if (!remote)
    return local((db) => {
      if (action === "delete") db.inbox = db.inbox.filter((b) => b.id !== id);
      else {
        const row = db.inbox.find((b) => b.id === id);
        if (row) row.read = action === "read";
      }
    }, true);
  const ref = (await records("inbox")).doc(id);
  if (action === "delete") await ref.delete();
  else await ref.update({ read: action === "read" });
}
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export async function count(video?: {
  title: string;
  src: string;
  seconds: number;
  plays: number;
}) {
  const date = day(Date.now());
  const key = video
    ? createHash("sha256").update(video.src).digest("hex").slice(0, 24)
    : "";
  if (!remote)
    return local((db) => {
      const d = (db.days[date] ??= { date, views: 0, projects: {} });
      if (!video) d.views++;
      else {
        const v = (d.projects[key] ??= {
          title: video.title,
          plays: 0,
          seconds: 0,
        });
        v.title = video.title;
        v.seconds += video.seconds;
        v.plays += video.plays;
      }
    }, true);
  const { FieldValue } = await import("firebase-admin/firestore");
  const ref = (await records("days")).doc(date);
  await ref.set(
    video
      ? {
          date,
          projects: {
            [key]: {
              title: video.title,
              plays: FieldValue.increment(video.plays),
              seconds: FieldValue.increment(video.seconds),
            },
          },
        }
      : { date, views: FieldValue.increment(1) },
    { merge: true },
  );
}
export async function days() {
  const from = day(Date.now() - 29 * 86400000);
  if (!remote)
    return local((db) => Object.values(db.days).filter((d) => d.date >= from));
  const rows = await (await records("days")).where("date", ">=", from).get();
  return rows.docs.map((s) => ({ views: 0, projects: {}, ...s.data() }) as Day);
}
