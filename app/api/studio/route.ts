import { z } from "zod";
import { briefSchema } from "@/lib/studio";
import { addBrief, count } from "@/lib/activity";
import { content } from "@/lib/server";

const report = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("visit") }),
  z.object({
    kind: z.literal("video"),
    src: z.string().min(1).max(4000),
    plays: z.union([z.literal(0), z.literal(1)]),
    seconds: z.number().int().min(0).max(60),
  }),
  z.object({ kind: z.literal("brief"), fields: briefSchema }),
]);
const requests = new Map<string, { hits: number; end: number }>();
const reply = (status: number) => new Response(null, { status });
export async function POST(req: Request) {
  const origin = URL.parse(req.headers.get("origin") || "");
  if (
    !origin ||
    origin.host !== req.headers.get("host") ||
    req.headers.get("x-gm") !== "studio"
  )
    return reply(403);
  if (
    !req.body ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(400);
  const ip = process.env.VERCEL
    ? req.headers.get("x-real-ip") || "unknown"
    : "local";
  const now = Date.now();
  const limit = requests.get(ip);
  if (!limit || limit.end < now) {
    if (requests.size >= 4096) requests.clear();
    requests.set(ip, { hits: 1, end: now + 60000 });
  } else if (++limit.hits > 80) return reply(429);
  const reader = req.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if ((size += value.length) > 20000) {
      await reader.cancel();
      return reply(413);
    }
    chunks.push(value);
  }
  let body;
  try {
    body = report.safeParse(JSON.parse(Buffer.concat(chunks).toString()));
  } catch {
    return reply(400);
  }
  if (!body.success) return reply(400);
  const event = body.data;
  try {
    const d = await content();
    if (event.kind === "brief") {
      if (!d.studio.inquiry) return reply(409);
      const { website, ...fields } = event.fields;
      return reply((await addBrief(fields, ip)) ? 201 : 429);
    }
    if (!d.studio.analytics) return reply(204);
    if (event.kind === "visit") await count();
    else {
      const p = d.sections.projects.items.find(
        (p) => !p.hidden && p.video === event.src,
      );
      if (!p || (!event.plays && !event.seconds)) return reply(400);
      await count({ ...event, title: p.title });
    }
    return reply(204);
  } catch {
    return reply(503);
  }
}
