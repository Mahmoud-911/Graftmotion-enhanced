import { check, ready, session, loggedIn, save, root } from "@/lib/server";
import { schema } from "@/lib/content";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, open } from "node:fs/promises";
import path from "node:path";
import { NextRequest } from "next/server";
import { changeBrief, days, inbox } from "@/lib/activity";
import { z } from "zod";

const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const types: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "image/png": "png",
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/avif": "avif",
};
const loginAttempts = new Map<string, number[]>();
async function upload(req: NextRequest) {
  const type = req.headers.get("content-type")?.split(";")[0] || "";
  if (!Object.hasOwn(types, type) || !req.body)
    return fail("Choose an MP4, MOV, WebM, JPEG, PNG, WebP, AVIF or GIF file.");
  const name = randomUUID() + "." + types[type];
  const folder = path.join(root, "media");
  const target = path.join(folder, name);
  await mkdir(folder, { recursive: true });
  const file = await open(target, "wx");
  let size = 0,
    success = false;
  try {
    const reader = req.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024 ** 3) return fail("File exceeds 1 GB.", 413);
      await file.writeFile(value);
    }
    if (!size) return fail("Empty file.");
    success = true;
    return Response.json({ url: "/media/" + name });
  } finally {
    await file.close();
    if (!success) await unlink(target).catch(() => {});
  }
}
const cloud = process.env.CLOUDINARY_CLOUD_NAME;
async function authorize() {
  if (!cloud) {
    if (process.env.VERCEL || process.env.FIREBASE_SERVICE_ACCOUNT)
      return fail("Configure Cloudinary before uploading on this host.", 503);
    return Response.json({ local: true });
  }
  const { v2 } = await import("cloudinary");
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    folder: "graftmotion-polo",
    public_id: randomUUID(),
  };
  return Response.json({
    ...params,
    api_key: process.env.CLOUDINARY_API_KEY,
    cloud,
    signature: v2.utils.api_sign_request(
      params,
      process.env.CLOUDINARY_API_SECRET!,
    ),
  });
}
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  const origin = req.headers.get("origin");
  if (
    !origin ||
    !/^https?:\/\//.test(origin) ||
    URL.parse(origin)?.host !== req.headers.get("host") ||
    req.headers.get("x-gm") !== "editor"
  )
    return fail("Invalid origin.", 403);
  const secure = origin.startsWith("https:");
  try {
    if (action === "login") {
      if (!ready()) return fail("Configure admin credentials first.", 503);
      const key = process.env.VERCEL
        ? req.headers.get("x-real-ip") || "unknown"
        : "local";
      const recent = (loginAttempts.get(key) || []).filter(
        (n) => Date.now() - n < 60000,
      );
      if (recent.length >= 8) return fail("Try again in a minute.", 429);
      const { password } = await req.json();
      if (typeof password !== "string" || !check(password)) {
        loginAttempts.set(key, [...recent, Date.now()]);
        return fail("Incorrect password.", 401);
      }
      loginAttempts.delete(key);
      await session(true, secure);
    } else if (action === "logout") {
      await session(false, secure);
    } else {
      if (!(await loggedIn()))
        return fail("Session expired. Please sign in again.", 401);
      if (action === "analytics") return Response.json(await days());
      if (action === "inbox") {
        const { before } = await req.json();
        const rows = await inbox(
          Number.isSafeInteger(before) ? before : Number.MAX_SAFE_INTEGER,
        );
        return Response.json({
          rows: rows.slice(0, 50),
          more: rows.length > 50,
        });
      }
      if (action === "brief") {
        const edit = z
          .object({
            id: z.string().uuid(),
            op: z.enum(["read", "unread", "delete"]),
          })
          .safeParse(await req.json());
        if (!edit.success) return fail("Invalid request.");
        await changeBrief(edit.data.id, edit.data.op);
        return Response.json({ ok: true });
      }
      if (action === "authorize") return await authorize();
      if (
        action === "upload" &&
        !cloud &&
        !process.env.VERCEL &&
        !process.env.FIREBASE_SERVICE_ACCOUNT
      )
        return await upload(req);
      if (action !== "save" && action !== "publish")
        return fail("Unknown action.", 404);
      const parsed = schema.safeParse(await req.json());
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return fail(issue.path.join(" › ") + " — " + issue.message);
      }
      if (action === "publish" && !parsed.data.intro.video)
        return fail("Please choose a showreel first.");
      if (action === "publish") {
        for (const [
          index,
          p,
        ] of parsed.data.sections.projects.items.entries()) {
          if (!p.hidden && (!p.title.trim() || !p.video))
            return fail(
              "Project " +
                (index + 1) +
                " needs a title and a video. Hide unfinished projects before publishing.",
            );
        }
      }
      await save(parsed.data, action === "publish");
    }
    return Response.json({ ok: true });
  } catch {
    return fail(
      "Could not complete the request. Check storage settings and file size.",
      500,
    );
  }
}
